import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('withdraw').setDescription('Withdraw coins from your bank').addStringOption(o => o.setName('amount').setDescription('Amount or "all"').setRequired(true)),
  category: 'economy', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const userId = interaction.user.id; const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
    const raw = interaction.options.getString('amount', true);
    const amount = raw.toLowerCase() === 'all' ? member.bank : BigInt(parseInt(raw) || 0);
    if (amount <= 0n || amount > member.bank) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Invalid amount. Bank: ${Emojis.COIN} ${member.bank.toLocaleString()}`)] });
    await prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: { increment: amount }, bank: { decrement: amount } } });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`🏦 Withdrew ${Emojis.COIN} **${amount.toLocaleString()}** from your bank.`).addFields({ name: 'Wallet', value: `${Emojis.COIN} ${(member.balance + amount).toLocaleString()}`, inline: true }, { name: 'Bank', value: `${Emojis.COIN} ${(member.bank - amount).toLocaleString()}`, inline: true })] });
  },
};
export default command;
