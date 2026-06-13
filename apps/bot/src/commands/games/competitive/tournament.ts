import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('tournament')
    .setDescription('Manage game tournaments')
    .addSubcommand(s => s.setName('create').setDescription('Create a tournament')
      .addStringOption(o => o.setName('name').setDescription('Tournament name').setRequired(true))
      .addStringOption(o => o.setName('game').setDescription('Game type').setRequired(true).addChoices(
        { name: '♟️ Chess', value: 'chess' },
        { name: '🔴 Connect 4', value: 'connect4' },
        { name: '❌ Tic-Tac-Toe', value: 'tictactoe' },
        { name: '🎲 General', value: 'general' },
      ))
      .addIntegerOption(o => o.setName('max_players').setDescription('Max players (4-32)').setMinValue(4).setMaxValue(32))
      .addIntegerOption(o => o.setName('prize').setDescription('Prize pool in coins')))
    .addSubcommand(s => s.setName('join').setDescription('Join a tournament').addStringOption(o => o.setName('id').setDescription('Tournament ID').setRequired(true)))
    .addSubcommand(s => s.setName('start').setDescription('Start a tournament').addStringOption(o => o.setName('id').setDescription('Tournament ID').setRequired(true)))
    .addSubcommand(s => s.setName('list').setDescription('List active tournaments')),
  category: 'games', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild!.id;

    if (sub === 'create') {
      const name = interaction.options.getString('name', true);
      const gameType = interaction.options.getString('game', true);
      const maxPlayers = interaction.options.getInteger('max_players') ?? 8;
      const prizePool = interaction.options.getInteger('prize') ?? 0;
      const tournament = await prisma.tournament.create({ data: { guildId, name, gameType, maxPlayers, prizePool: BigInt(prizePool) } });
      const joinBtn = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`tournament_join_${tournament.id}`).setLabel('Join Tournament').setStyle(ButtonStyle.Primary).setEmoji('🏆')
      );
      const embed = new EmbedBuilder().setColor(Colors.GAMES).setTitle(`🏆 Tournament: ${name}`).addFields(
        { name: '🎮 Game', value: gameType, inline: true },
        { name: '👥 Max Players', value: maxPlayers.toString(), inline: true },
        { name: `${Emojis.COIN} Prize Pool`, value: prizePool.toLocaleString(), inline: true },
        { name: '📋 Status', value: '🟡 Waiting for players', inline: true },
        { name: '🆔 ID', value: tournament.id.slice(0, 8), inline: true },
      ).setFooter({ text: `Hosted by ${interaction.user.username}` }).setTimestamp();
      await interaction.editReply({ embeds: [embed], components: [joinBtn] });
    } else if (sub === 'list') {
      const tournaments = await prisma.tournament.findMany({ where: { guildId, status: { in: ['PENDING', 'ACTIVE'] } }, include: { _count: { select: { participants: true } } } });
      if (!tournaments.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription('No active tournaments.')] });
      const lines = tournaments.map(t => `🏆 **${t.name}** (${t.gameType}) — ${t._count.participants}/${t.maxPlayers} players — ${t.status} — ID: \`${t.id.slice(0, 8)}\``);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.GAMES).setTitle('🏆 Active Tournaments').setDescription(lines.join('\n'))] });
    } else if (sub === 'join') {
      const id = interaction.options.getString('id', true);
      const tournament = await prisma.tournament.findFirst({ where: { guildId, id: { startsWith: id }, status: 'PENDING' } });
      if (!tournament) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Tournament not found or already started.`)] });
      const existing = await prisma.tournamentParticipant.findFirst({ where: { tournamentId: tournament.id, userId: interaction.user.id } });
      if (existing) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription('You\'ve already joined this tournament!')] });
      const count = await prisma.tournamentParticipant.count({ where: { tournamentId: tournament.id } });
      if (count >= tournament.maxPlayers) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription('Tournament is full!')] });
      await prisma.tournamentParticipant.create({ data: { tournamentId: tournament.id, userId: interaction.user.id } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} You joined **${tournament.name}**! (${count + 1}/${tournament.maxPlayers} players)`)] });
    } else if (sub === 'start') {
      const id = interaction.options.getString('id', true);
      const tournament = await prisma.tournament.findFirst({ where: { guildId, id: { startsWith: id }, status: 'PENDING' } });
      if (!tournament) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription('Tournament not found.')] });
      await prisma.tournament.update({ where: { id: tournament.id }, data: { status: 'ACTIVE', startAt: new Date() } });
      const participants = await prisma.tournamentParticipant.findMany({ where: { tournamentId: tournament.id } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`🏆 Tournament Started: ${tournament.name}`).setDescription(`**${participants.length} players** are competing!\n\n${participants.map((p, i) => `${i + 1}. <@${p.userId}>`).join('\n')}`)] });
    }
  },
};
export default command;
