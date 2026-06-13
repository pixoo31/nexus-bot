import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, GuildMember } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { ModerationService } from '../../services/ModerationService';
const command: Command = {
  data: new SlashCommandBuilder()
    .setName('softban')
    .setDescription('Ban and immediately unban a user to delete their messages')
    .addUserOption(o => o.setName('user').setDescription('User to softban').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason'))
    .addIntegerOption(o => o.setName('days').setDescription('Days of messages to delete (1-7)').setMinValue(1).setMaxValue(7))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.BanMembers],
  botPermissions: [PermissionFlagsBits.BanMembers],
  cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const days = interaction.options.getInteger('days') ?? 1;
    const guild = interaction.guild!;
    if (target.id === interaction.user.id || target.id === guild.ownerId) {
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Cannot softban this user.`)] });
    }
    const targetMember = guild.members.cache.get(target.id) as GuildMember | undefined;
    const mod = guild.members.cache.get(interaction.user.id) as GuildMember;
    if (targetMember && targetMember.roles.highest.position >= mod.roles.highest.position) {
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Cannot softban a member with equal or higher role.`)] });
    }
    try {
      await targetMember?.send({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setTitle(`Softbanned from ${guild.name}`).setDescription(`You were temporarily banned to clear your messages.\nReason: ${reason}`)] }).catch(() => {});
      await guild.members.ban(target.id, { reason: `[SOFTBAN] [${interaction.user.tag}] ${reason}`, deleteMessageDays: days });
      await guild.members.unban(target.id, `Softban - messages deleted`);
      const modService = new ModerationService(client);
      const caseNum = await modService.createCase({ guildId: guild.id, targetId: target.id, moderatorId: interaction.user.id, type: 'SOFTBAN', reason });
      const embed = new EmbedBuilder().setColor(Colors.WARNING).setTitle(`💫 User Softbanned`).setThumbnail(target.displayAvatarURL()).addFields(
        { name: 'User', value: `${target.tag} (${target.id})`, inline: true },
        { name: 'Reason', value: reason },
        { name: 'Messages Deleted', value: `${days} day(s)`, inline: true },
        { name: 'Case', value: `#${caseNum}`, inline: true },
      ).setTimestamp();
      await interaction.editReply({ embeds: [embed] });
      await modService.sendModLog(guild.id, embed);
    } catch {
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Softban failed. Check my permissions.`)] });
    }
  },
};
export default command;
