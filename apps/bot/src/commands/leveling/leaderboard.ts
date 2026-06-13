import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('View server leaderboards')
    .addStringOption((o) => o.setName('type').setDescription('Leaderboard type').setRequired(false)
      .addChoices(
        { name: '📊 XP/Levels', value: 'xp' },
        { name: '💰 Economy', value: 'economy' },
        { name: '🎮 Games', value: 'games' },
      )),
  category: 'leveling', guildOnly: true, cooldown: 10,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const type = interaction.options.getString('type') || 'xp';
    const guildId = interaction.guild!.id;
    const medals = ['🥇', '🥈', '🥉'];

    if (type === 'xp') {
      const members = await prisma.member.findMany({ where: { guildId }, orderBy: { xp: 'desc' }, take: 10 });
      const lines = await Promise.all(members.map(async (m, i) => {
        const user = await client.users.fetch(m.userId).catch(() => null);
        const medal = medals[i] || `**${i + 1}.**`;
        return `${medal} ${user?.username ?? 'Unknown'} — Level ${m.level} • ${Number(m.xp).toLocaleString()} XP`;
      }));
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.LEVELING).setTitle(`${Emojis.RANK} XP Leaderboard`).setDescription(lines.join('\n') || 'No data yet.').setFooter({ text: interaction.guild!.name }).setTimestamp()] });
    } else if (type === 'economy') {
      const members = await prisma.member.findMany({ where: { guildId }, orderBy: { balance: 'desc' }, take: 10 });
      const lines = await Promise.all(members.map(async (m, i) => {
        const user = await client.users.fetch(m.userId).catch(() => null);
        const medal = medals[i] || `**${i + 1}.**`;
        return `${medal} ${user?.username ?? 'Unknown'} — ${Emojis.COIN} ${(m.balance + m.bank).toLocaleString()}`;
      }));
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ECONOMY).setTitle(`${Emojis.COIN} Economy Leaderboard`).setDescription(lines.join('\n') || 'No data yet.').setFooter({ text: interaction.guild!.name }).setTimestamp()] });
    } else {
      const stats = await prisma.gameStats.findMany({ where: { member: { guildId } }, orderBy: { gamesWon: 'desc' }, take: 10, include: { member: true } });
      const lines = await Promise.all(stats.map(async (s, i) => {
        const user = await client.users.fetch(s.member.userId).catch(() => null);
        const medal = medals[i] || `**${i + 1}.**`;
        const wr = s.gamesPlayed > 0 ? Math.floor((s.gamesWon / s.gamesPlayed) * 100) : 0;
        return `${medal} ${user?.username ?? 'Unknown'} — ${s.gamesWon}W/${s.gamesLost}L (${wr}% WR)`;
      }));
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.GAMES).setTitle(`${Emojis.GAMES} Games Leaderboard`).setDescription(lines.join('\n') || 'No data yet.').setFooter({ text: interaction.guild!.name }).setTimestamp()] });
    }
  },
};
export default command;
