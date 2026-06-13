import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis, MONTHLY_REWARD } from '../../config/constants';
import { prisma } from '@nexus/database';
const COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
const command: Command = {
  data: new SlashCommandBuilder().setName('monthly').setDescription('Claim your monthly reward'),
  category: 'economy', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const userId = interaction.user.id; const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
    const now = new Date();
    if (member.lastMonthly && now.getTime() - member.lastMonthly.getTime() < COOLDOWN_MS) {
      const rem = COOLDOWN_MS - (now.getTime() - member.lastMonthly.getTime());
      const d = Math.floor(rem / 86400000), h = Math.floor((rem % 86400000) / 3600000);
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`${Emojis.WARNING} Come back in **${d}d ${h}h** for your monthly reward!`)] });
    }
    const amount = Math.floor(Math.random() * (MONTHLY_REWARD.max - MONTHLY_REWARD.min + 1)) + MONTHLY_REWARD.min;
    await prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: { increment: BigInt(amount) }, lastMonthly: now } });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`${Emojis.COIN} Monthly Reward!`).setDescription(`You claimed your monthly reward of ${Emojis.COIN} **${amount.toLocaleString()}**!`).addFields({ name: 'New Balance', value: `${Emojis.COIN} ${(member.balance + BigInt(amount)).toLocaleString()}`, inline: true }).setFooter({ text: 'Come back in 30 days!' })] });
  },
};
export default command;
