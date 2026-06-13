import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('deposit').setDescription('Deposit coins into your bank').addStringOption(o => o.setName('amount').setDescription('Amount or "all"').setRequired(true)),
  category: 'economy', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const userId = interaction.user.id; const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
    const raw = interaction.options.getString('amount', true);
    const amount = raw.toLowerCase() === 'all' ? member.balance : BigInt(parseInt(raw) || 0);
    if (amount <= 0n) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Invalid amount.`)] });
    if (amount > member.balance) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Not enough in wallet.`)] });
    const space = member.bankLimit - member.bank;
    const actual = amount > space ? space : amount;
    if (actual <= 0n) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`${Emojis.WARNING} Your bank is full!`)] });
    await prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: { decrement: actual }, bank: { increment: actual } } });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`🏦 Deposited ${Emojis.COIN} **${actual.toLocaleString()}** into your bank.`).addFields({ name: 'Wallet', value: `${Emojis.COIN} ${(member.balance - actual).toLocaleString()}`, inline: true }, { name: 'Bank', value: `${Emojis.COIN} ${(member.bank + actual).toLocaleString()}`, inline: true })] });
  },
};
export default command;
