import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('pay').setDescription('Transfer coins to another user').addUserOption(o => o.setName('user').setDescription('User to pay').setRequired(true)).addIntegerOption(o => o.setName('amount').setDescription('Amount').setMinValue(1).setRequired(true)),
  category: 'economy', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const target = interaction.options.getUser('user', true); const amount = interaction.options.getInteger('amount', true); const guildId = interaction.guild!.id; const userId = interaction.user.id;
    if (target.id === userId || target.bot) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Invalid recipient.`)] });
    await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
    await prisma.user.upsert({ where: { id: target.id }, create: { id: target.id, username: target.username }, update: {} });
    const payer = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
    if (payer.balance < BigInt(amount)) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Insufficient funds! You have ${Emojis.COIN} **${payer.balance.toLocaleString()}**.`)] });
    await prisma.member.upsert({ where: { userId_guildId: { userId: target.id, guildId } }, create: { userId: target.id, guildId }, update: {} });
    await prisma.$transaction([
      prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: { decrement: BigInt(amount) } } }),
      prisma.member.update({ where: { userId_guildId: { userId: target.id, guildId } }, data: { balance: { increment: BigInt(amount) } } }),
    ]);
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`${Emojis.COIN} Payment Sent`).setDescription(`${interaction.user} paid ${target} ${Emojis.COIN} **${amount.toLocaleString()}**`).addFields({ name: 'Your New Balance', value: `${Emojis.COIN} ${(payer.balance - BigInt(amount)).toLocaleString()}`, inline: true }).setTimestamp()] });
  },
};
export default command;
