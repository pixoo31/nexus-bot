import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
import { ModerationService } from '../../services/ModerationService';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a member')
    .addUserOption((o) => o.setName('user').setDescription('User to warn').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ModerateMembers],
  cooldown: 3,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason', true);
    const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: target.id }, create: { id: target.id, username: target.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId: target.id, guildId } }, create: { userId: target.id, guildId }, update: {} });
    await prisma.user.upsert({ where: { id: interaction.user.id }, create: { id: interaction.user.id, username: interaction.user.username }, update: {} });
    const modMember = await prisma.member.upsert({ where: { userId_guildId: { userId: interaction.user.id, guildId } }, create: { userId: interaction.user.id, guildId }, update: {} });
    await prisma.warning.create({ data: { guildId, memberId: member.id, moderatorId: modMember.id, reason } });
    const warnCount = await prisma.warning.count({ where: { guildId, memberId: member.id, active: true } });
    const modService = new ModerationService(client);
    const caseNum = await modService.createCase({ guildId, targetId: target.id, moderatorId: interaction.user.id, type: 'WARN', reason });
    await target.send({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setTitle(`⚠️ Warning in ${interaction.guild!.name}`).addFields({ name: 'Reason', value: reason }, { name: 'Total Warnings', value: warnCount.toString() })] }).catch(() => {});
    const embed = new EmbedBuilder().setColor(Colors.WARNING).setTitle(`${Emojis.WARN} Warning Issued`).addFields({ name: 'User', value: `${target.tag}`, inline: true }, { name: 'Reason', value: reason }, { name: 'Total Warnings', value: warnCount.toString(), inline: true }, { name: 'Case', value: `#${caseNum}`, inline: true }).setTimestamp();
    await interaction.editReply({ embeds: [embed] });
    await modService.sendModLog(guildId, embed);
  },
};
export default command;
