import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis, WEEKLY_REWARD } from '../../config/constants';
import { prisma } from '@nexus/database';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const command: Command = {
  data: new SlashCommandBuilder().setName('weekly').setDescription('Claim your weekly reward'),
  category: 'economy', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const userId = interaction.user.id; const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
    const now = new Date();
    if (member.lastWeekly && now.getTime() - member.lastWeekly.getTime() < COOLDOWN_MS) {
      const rem = COOLDOWN_MS - (now.getTime() - member.lastWeekly.getTime());
      const d = Math.floor(rem / 86400000), h = Math.floor((rem % 86400000) / 3600000), m = Math.floor((rem % 3600000) / 60000);
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`${Emojis.WARNING} Come back in **${d}d ${h}h ${m}m** for your weekly reward!`)] });
    }
    const amount = Math.floor(Math.random() * (WEEKLY_REWARD.max - WEEKLY_REWARD.min + 1)) + WEEKLY_REWARD.min;
    await prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: { increment: BigInt(amount) }, lastWeekly: now } });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`${Emojis.COIN} Weekly Reward!`).setDescription(`You claimed your weekly reward of ${Emojis.COIN} **${amount.toLocaleString()}**!`).addFields({ name: 'New Balance', value: `${Emojis.COIN} ${(member.balance + BigInt(amount)).toLocaleString()}`, inline: true }).setFooter({ text: 'Come back in 7 days!' })] });
  },
};
export default command;
