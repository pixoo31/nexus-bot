import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder()
    .setName('logs')
    .setDescription('View recent server logs')
    .addStringOption(o => o.setName('type').setDescription('Log type').addChoices(
      { name: '🔨 Moderation', value: 'mod' },
      { name: '👋 Joins/Leaves', value: 'joinleave' },
      { name: '⚡ Commands', value: 'commands' },
    ).setRequired(true))
    .addIntegerOption(o => o.setName('limit').setDescription('Number of entries (1-25)').setMinValue(1).setMaxValue(25))
    .setDefaultMemberPermissions(PermissionFlagsBits.ViewAuditLog),
  category: 'management', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ViewAuditLog],
  cooldown: 10,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const type = interaction.options.getString('type', true);
    const limit = interaction.options.getInteger('limit') ?? 10;
    const guildId = interaction.guild!.id;
    if (type === 'mod') {
      const cases = await prisma.case.findMany({ where: { guildId }, orderBy: { createdAt: 'desc' }, take: limit, include: { member: { include: { user: true } }, moderator: { include: { user: true } } } });
      const typeEmoji: Record<string, string> = { BAN: '🔨', KICK: '👢', WARN: '⚠️', TIMEOUT: '⏰', MUTE: '🔇', UNBAN: '✅', SOFTBAN: '💫', JAIL: '🔒' };
      const lines = cases.map(c => `${typeEmoji[c.type] || '•'} **#${c.caseNumber}** ${c.type} — ${c.member.user.username} by ${c.moderator.user.username} — <t:${Math.floor(new Date(c.createdAt).getTime() / 1000)}:R>`);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.MODERATION).setTitle('🛡️ Recent Moderation Logs').setDescription(lines.join('\n') || 'No logs found.').setTimestamp()] });
    } else if (type === 'commands') {
      const cmds = await prisma.commandUsage.findMany({ where: { guildId }, orderBy: { createdAt: 'desc' }, take: limit });
      const lines = cmds.map(c => `\`/${c.command}\` by <@${c.userId}> — <t:${Math.floor(new Date(c.createdAt).getTime() / 1000)}:R>`);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setTitle('⚡ Recent Command Usage').setDescription(lines.join('\n') || 'No logs found.').setTimestamp()] });
    } else {
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setTitle('👋 Join/Leave Logs').setDescription('Join/leave logs are sent to your configured log channel. Use `/setlogs join` to configure.').setTimestamp()] });
    }
  },
};
export default command;
