import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('rob')
    .setDescription('Attempt to rob another user')
    .addUserOption(o => o.setName('user').setDescription('User to rob').setRequired(true)),
  category: 'economy', guildOnly: true, cooldown: 300,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const target = interaction.options.getUser('user', true);
    const guildId = interaction.guild!.id;
    const userId = interaction.user.id;
    if (target.id === userId) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} You can't rob yourself!`)] });
    if (target.bot) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} You can't rob bots!`)] });
    await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
    await prisma.user.upsert({ where: { id: target.id }, create: { id: target.id, username: target.username }, update: {} });
    const [robber, victim] = await Promise.all([
      prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} }),
      prisma.member.upsert({ where: { userId_guildId: { userId: target.id, guildId } }, create: { userId: target.id, guildId }, update: {} }),
    ]);
    if (victim.balance < 100n) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`${Emojis.WARNING} ${target.username} is too broke to rob!`)] });
    const success = Math.random() < 0.45;
    if (success) {
      const robAmount = victim.balance * BigInt(Math.floor(Math.random() * 30 + 10)) / 100n;
      await prisma.$transaction([
        prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: { increment: robAmount } } }),
        prisma.member.update({ where: { userId_guildId: { userId: target.id, guildId } }, data: { balance: { decrement: robAmount } } }),
      ]);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle('💰 Successful Robbery!').setDescription(`You successfully robbed ${target.username} and got away with ${Emojis.COIN} **${robAmount.toLocaleString()}**!`)] });
    } else {
      const fine = robber.balance > 0n ? robber.balance * BigInt(Math.floor(Math.random() * 20 + 10)) / 100n : 0n;
      if (fine > 0n) await prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: { decrement: fine } } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setTitle('👮 Caught!').setDescription(`You were caught trying to rob ${target.username}!${fine > 0n ? ` You paid a fine of ${Emojis.COIN} **${fine.toLocaleString()}**.` : ''}`)] });
    }
  },
};
export default command;
