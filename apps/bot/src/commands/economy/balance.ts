import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('balance')
    .setDescription('Check your or another user\'s balance')
    .addUserOption((o) =>
      o.setName('user').setDescription('User to check balance of').setRequired(false)
    ),
  category: 'economy',
  guildOnly: true,
  cooldown: 3,

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();

    const targetUser = interaction.options.getUser('user') ?? interaction.user;
    const guildId = interaction.guild!.id;

    // Ensure user + member
    await prisma.user.upsert({
      where: { id: targetUser.id },
      create: { id: targetUser.id, username: targetUser.username },
      update: { username: targetUser.username },
    });

    const member = await prisma.member.upsert({
      where: { userId_guildId: { userId: targetUser.id, guildId } },
      create: { userId: targetUser.id, guildId },
      update: {},
    });

    // Get leaderboard rank
    const richMembers = await prisma.member.findMany({
      where: { guildId },
      orderBy: [{ balance: 'desc' }],
      select: { userId: true },
    });
    const rank = richMembers.findIndex((m) => m.userId === targetUser.id) + 1;

    const embed = new EmbedBuilder()
      .setColor(Colors.ECONOMY)
      .setTitle(`${Emojis.ECONOMY} ${targetUser.username}'s Balance`)
      .setThumbnail(targetUser.displayAvatarURL())
      .addFields(
        {
          name: '💵 Wallet',
          value: `${Emojis.COIN} **${member.balance.toLocaleString()}**`,
          inline: true,
        },
        {
          name: '🏦 Bank',
          value: `${Emojis.COIN} **${member.bank.toLocaleString()}** / ${member.bankLimit.toLocaleString()}`,
          inline: true,
        },
        {
          name: '💎 Net Worth',
          value: `${Emojis.COIN} **${(member.balance + member.bank).toLocaleString()}**`,
          inline: true,
        },
        {
          name: '🏆 Server Rank',
          value: rank > 0 ? `#${rank}` : 'Unranked',
          inline: true,
        }
      )
      .setFooter({ text: `${interaction.guild!.name} Economy` })
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
