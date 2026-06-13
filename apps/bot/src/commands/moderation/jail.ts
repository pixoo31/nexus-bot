import {
  SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits,
  EmbedBuilder, GuildMember,
} from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import ms from 'ms';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('jail')
    .setDescription('Jail a member — restricts them to the jail channel')
    .addUserOption(o => o.setName('user').setDescription('Member to jail').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason for jailing'))
    .addStringOption(o => o.setName('duration').setDescription('Duration e.g. 10m, 1h, 7d (omit for permanent)'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  category: 'moderation',
  guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageRoles],
  botPermissions: [PermissionFlagsBits.ManageRoles],
  cooldown: 3,

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();

    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const durationStr = interaction.options.getString('duration');
    const guild = interaction.guild!;
    const mod = interaction.member as GuildMember;

    // Self-jail / owner guard
    if (target.id === interaction.user.id) {
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} You cannot jail yourself.`)] });
    }
    if (target.id === guild.ownerId) {
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} You cannot jail the server owner.`)] });
    }
    if (target.id === client.user!.id) {
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} I cannot jail myself.`)] });
    }

    // Role hierarchy check
    const targetMember = guild.members.cache.get(target.id);
    if (targetMember && targetMember.roles.highest.position >= mod.roles.highest.position) {
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} You cannot jail a member with an equal or higher role.`)] });
    }

    // Parse duration
    let duration: number | undefined;
    if (durationStr) {
      duration = ms(durationStr);
      if (!duration || duration < 10_000 || duration > ms('30d')) {
        return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Invalid duration. Use formats like \`10m\`, \`1h\`, \`7d\`. (min 10s, max 30d)`)] });
      }
    }

    const result = await client.jailManager.jailMember({
      guildId: guild.id,
      targetId: target.id,
      moderatorId: interaction.user.id,
      reason,
      duration,
    });

    if (!result.success) {
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} ${result.error}`)] });
    }

    const embed = new EmbedBuilder()
      .setColor(Colors.ERROR)
      .setTitle(`🔒 Member Jailed`)
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: 'Member', value: `${target.tag} (${target.id})`, inline: true },
        { name: 'Moderator', value: `${interaction.user.tag}`, inline: true },
        { name: 'Reason', value: reason, inline: false },
        { name: 'Duration', value: duration ? client.jailManager.formatDuration(duration) : 'Permanent', inline: true },
        { name: 'Case', value: `#${result.caseNumber}`, inline: true },
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
