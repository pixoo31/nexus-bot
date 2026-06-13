import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';

type Cell = '❌' | '⭕' | '⬜';
const WIN_COMBOS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function checkWin(board: Cell[], p: Cell): boolean {
  return WIN_COMBOS.some(combo => combo.every(i => board[i] === p));
}

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('tictactoe')
    .setDescription('Play Tic-Tac-Toe')
    .addUserOption(o => o.setName('opponent').setDescription('User to play against').setRequired(true)),
  category: 'games', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const opponent = interaction.options.getUser('opponent', true);
    if (opponent.id === interaction.user.id || opponent.bot) {
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Invalid opponent.`)], ephemeral: true });
    }
    const players = [interaction.user, opponent];
    const pieces: Cell[] = ['❌', '⭕'];
    const board: Cell[] = Array(9).fill('⬜');
    let turn = 0;

    const makeRows = (disabled = false) => [
      new ActionRowBuilder<ButtonBuilder>().addComponents([0,1,2].map(i => new ButtonBuilder().setCustomId(`ttt_${i}`).setLabel(board[i] === '⬜' ? '\u200B' : board[i]).setEmoji(board[i] !== '⬜' ? board[i] : undefined as any).setStyle(board[i] === '❌' ? ButtonStyle.Danger : board[i] === '⭕' ? ButtonStyle.Primary : ButtonStyle.Secondary).setDisabled(disabled || board[i] !== '⬜'))),
      new ActionRowBuilder<ButtonBuilder>().addComponents([3,4,5].map(i => new ButtonBuilder().setCustomId(`ttt_${i}`).setLabel(board[i] === '⬜' ? '\u200B' : board[i]).setStyle(board[i] === '❌' ? ButtonStyle.Danger : board[i] === '⭕' ? ButtonStyle.Primary : ButtonStyle.Secondary).setDisabled(disabled || board[i] !== '⬜'))),
      new ActionRowBuilder<ButtonBuilder>().addComponents([6,7,8].map(i => new ButtonBuilder().setCustomId(`ttt_${i}`).setLabel(board[i] === '⬜' ? '\u200B' : board[i]).setStyle(board[i] === '❌' ? ButtonStyle.Danger : board[i] === '⭕' ? ButtonStyle.Primary : ButtonStyle.Secondary).setDisabled(disabled || board[i] !== '⬜'))),
    ];

    const buildEmbed = (status = '') => new EmbedBuilder()
      .setColor(Colors.GAMES)
      .setTitle('❌⭕ Tic-Tac-Toe')
      .setDescription(status || `${pieces[turn]} ${players[turn]}'s turn`)
      .addFields({ name: `${pieces[0]} Player 1`, value: players[0].username, inline: true }, { name: `${pieces[1]} Player 2`, value: players[1].username, inline: true });

    const msg = await interaction.reply({ embeds: [buildEmbed()], components: makeRows(), fetchReply: true });
    const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 120000 });

    collector.on('collect', async btn => {
      if (btn.user.id !== players[turn].id) { await btn.reply({ content: "It's not your turn!", ephemeral: true }); return; }
      await btn.deferUpdate();
      const idx = parseInt(btn.customId.split('_')[1]);
      board[idx] = pieces[turn];
      if (checkWin(board, pieces[turn])) {
        collector.stop('win');
        return btn.editReply({ embeds: [buildEmbed(`🎉 **${players[turn].username} wins!**`)], components: makeRows(true) });
      }
      if (board.every(c => c !== '⬜')) {
        collector.stop('draw');
        return btn.editReply({ embeds: [buildEmbed('🤝 **Draw!**')], components: makeRows(true) });
      }
      turn = 1 - turn;
      await btn.editReply({ embeds: [buildEmbed()], components: makeRows() });
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') await interaction.editReply({ components: makeRows(true) }).catch(() => {});
    });
  },
};
export default command;
