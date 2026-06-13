import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
  GuildMember,
} from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
import { ModerationService } from '../../services/ModerationService';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from the server')
    .addUserOption((o) =>
      o.setName('user').setDescription('The user to ban').setRequired(true)
    )
    .addStringOption((o) =>
      o.setName('reason').setDescription('Reason for the ban').setRequired(false)
    )
    .addIntegerOption((o) =>
      o
        .setName('delete_days')
        .setDescription('Days of messages to delete (0-7)')
        .setMinValue(0)
        .setMaxValue(7)
        .setRequired(false)
    )
    .addStringOption((o) =>
      o
        .setName('duration')
        .setDescription('Temporary ban duration (e.g. 7d, 24h, 30m)')
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  category: 'moderation',
  guildOnly: true,
  userPermissions: [PermissionFlagsBits.BanMembers],
  botPermissions: [PermissionFlagsBits.BanMembers],
  cooldown: 3,

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();

    const targetUser = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const deleteDays = interaction.options.getInteger('delete_days') ?? 0;
    const duration = interaction.options.getString('duration');
    const guild = interaction.guild!;
    const moderator = interaction.member as GuildMember;

    // Can't ban yourself
    if (targetUser.id === interaction.user.id) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.ERROR)
            .setDescription(`${Emojis.ERROR} You cannot ban yourself.`),
        ],
      });
    }

    // Can't ban the bot
    if (targetUser.id === client.user!.id) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.ERROR)
            .setDescription(`${Emojis.ERROR} I cannot ban myself.`),
        ],
      });
    }

    // Can't ban the owner
    if (targetUser.id === guild.ownerId) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.ERROR)
            .setDescription(`${Emojis.ERROR} You cannot ban the server owner.`),
        ],
      });
    }

    // Check hierarchy
    const targetMember = guild.members.cache.get(targetUser.id);
    if (targetMember) {
      if (targetMember.roles.highest.position >= moderator.roles.highest.position) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(Colors.ERROR)
              .setDescription(
                `${Emojis.ERROR} You cannot ban someone with an equal or higher role.`
              ),
          ],
        });
      }

      // Send DM before ban
      const guildConfig = await prisma.moderationConfig.findUnique({
        where: { guildId: guild.id },
      });

      if (guildConfig?.dmOnPunishment) {
        await targetMember
          .send({
            embeds: [
              new EmbedBuilder()
                .setColor(Colors.MODERATION)
                .setTitle(`${Emojis.BAN} You have been banned from ${guild.name}`)
                .addFields(
                  { name: 'Reason', value: reason, inline: true },
                  {
                    name: 'Duration',
                    value: duration || 'Permanent',
                    inline: true,
                  }
                )
                .setTimestamp(),
            ],
          })
          .catch(() => {});
      }
    }

    // Execute ban
    try {
      await guild.members.ban(targetUser.id, {
        reason: `[${interaction.user.tag}] ${reason}`,
        deleteMessageDays: deleteDays,
      });

      // Create case
      const modService = new ModerationService(client);
      const caseNum = await modService.createCase({
        guildId: guild.id,
        targetId: targetUser.id,
        moderatorId: interaction.user.id,
        type: 'BAN',
        reason,
      });

      const embed = new EmbedBuilder()
        .setColor(Colors.MODERATION)
        .setTitle(`${Emojis.BAN} User Banned`)
        .setThumbnail(targetUser.displayAvatarURL())
        .addFields(
          { name: 'User', value: `${targetUser.tag} (${targetUser.id})`, inline: true },
          { name: 'Moderator', value: `${interaction.user.tag}`, inline: true },
          { name: 'Reason', value: reason, inline: false },
          { name: 'Duration', value: duration || 'Permanent', inline: true },
          { name: 'Case #', value: `#${caseNum}`, inline: true },
          { name: 'Messages Deleted', value: `${deleteDays} day(s)`, inline: true },
        )
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

      // Log to mod channel
      await modService.sendModLog(guild.id, embed);
    } catch (error) {
      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.ERROR)
            .setDescription(`${Emojis.ERROR} Failed to ban user. Check my permissions.`),
        ],
      });
    }
  },
};

export default command;
