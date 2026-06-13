import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('bank').setDescription('View your bank account details').addUserOption(o => o.setName('user').setDescription('User to check').setRequired(false)),
  category: 'economy', guildOnly: true, cooldown: 3,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const target = interaction.options.getUser('user') ?? interaction.user;
    const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: target.id }, create: { id: target.id, username: target.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId: target.id, guildId } }, create: { userId: target.id, guildId }, update: {} });
    const usedPct = Number(member.bank) / Number(member.bankLimit) * 100;
    const bar = `${'█'.repeat(Math.floor(usedPct / 5))}${'░'.repeat(20 - Math.floor(usedPct / 5))}`;
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ECONOMY).setTitle(`🏦 ${target.username}'s Bank`).setThumbnail(target.displayAvatarURL()).addFields(
      { name: '💵 Wallet', value: `${Emojis.COIN} ${member.balance.toLocaleString()}`, inline: true },
      { name: '🏦 Bank', value: `${Emojis.COIN} ${member.bank.toLocaleString()}`, inline: true },
      { name: '🏦 Bank Limit', value: `${Emojis.COIN} ${member.bankLimit.toLocaleString()}`, inline: true },
      { name: '📊 Bank Usage', value: `\`${bar}\` ${usedPct.toFixed(1)}%`, inline: false },
      { name: '💎 Net Worth', value: `${Emojis.COIN} ${(member.balance + member.bank).toLocaleString()}`, inline: true },
    ).setFooter({ text: 'Use /deposit and /withdraw to move coins' }).setTimestamp()] });
  },
};
export default command;
