import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis, LEVEL_XP_FORMULA } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('setlevel').setDescription('Set a user\'s level (admin)')
    .addUserOption(o => o.setName('user').setDescription('Target user').setRequired(true))
    .addIntegerOption(o => o.setName('level').setDescription('New level').setMinValue(0).setMaxValue(500).setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: 'leveling', guildOnly: true, userPermissions: [PermissionFlagsBits.Administrator],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const target = interaction.options.getUser('user', true); const level = interaction.options.getInteger('level', true); const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: target.id }, create: { id: target.id, username: target.username }, update: {} });
    const totalXp = BigInt(Array.from({ length: level }, (_, i) => LEVEL_XP_FORMULA(i)).reduce((a, b) => a + b, 0));
    await prisma.member.upsert({ where: { userId_guildId: { userId: target.id, guildId } }, create: { userId: target.id, guildId, level, xp: totalXp }, update: { level, xp: totalXp } });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Set **${target.username}**'s level to **${level}**.`)] });
  },
};
export default command;
