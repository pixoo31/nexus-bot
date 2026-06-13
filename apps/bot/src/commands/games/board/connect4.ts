import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';

const ROWS = 6, COLS = 7;
const EMPTY = '⚫', P1 = '🔴', P2 = '🟡';
const NUM_EMOJIS = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣'];

type Cell = typeof EMPTY | typeof P1 | typeof P2;

function createBoard(): Cell[][] { return Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY)); }

function renderBoard(board: Cell[][]): string {
  return board.map(row => row.join('')).join('\n') + '\n' + NUM_EMOJIS.join('');
}

function dropPiece(board: Cell[][], col: number, piece: Cell): boolean {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === EMPTY) { board[r][col] = piece; return true; }
  }
  return false;
}

function checkWin(board: Cell[][], piece: Cell): boolean {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (c + 3 < COLS && [0,1,2,3].every(i => board[r][c+i] === piece)) return true;
    if (r + 3 < ROWS && [0,1,2,3].every(i => board[r+i][c] === piece)) return true;
    if (r + 3 < ROWS && c + 3 < COLS && [0,1,2,3].every(i => board[r+i][c+i] === piece)) return true;
    if (r + 3 < ROWS && c - 3 >= 0 && [0,1,2,3].every(i => board[r+i][c-i] === piece)) return true;
  }
  return false;
}

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('connect4')
    .setDescription('Play Connect 4 against another user')
    .addUserOption(o => o.setName('opponent').setDescription('User to play against').setRequired(true)),
  category: 'games', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const opponent = interaction.options.getUser('opponent', true);
    if (opponent.id === interaction.user.id || opponent.bot) return interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Invalid opponent.`)], ephemeral: true });

    await interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setDescription(`🎮 ${opponent}, you've been challenged to Connect 4! Accepting...`)] });

    const board = createBoard();
    const players = [interaction.user, opponent];
    let turn = 0;

    const makeRows = (disabled = false) => [
      new ActionRowBuilder<ButtonBuilder>().addComponents([0,1,2,3,4,5,6].map(c => new ButtonBuilder().setCustomId(`c4_${c}`).setLabel(NUM_EMOJIS[c]).setStyle(ButtonStyle.Secondary).setDisabled(disabled))),
    ];

    const msg = await interaction.editReply({
      embeds: [new EmbedBuilder().setColor(Colors.GAMES).setTitle('🔴🟡 Connect 4').setDescription(renderBoard(board)).addFields({ name: 'Turn', value: `${P1} ${players[0]}` })],
      components: makeRows(),
    });

    const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 120000 });

    collector.on('collect', async btn => {
      if (btn.user.id !== players[turn].id) { await btn.reply({ content: "It's not your turn!", ephemeral: true }); return; }
      await btn.deferUpdate();
      const col = parseInt(btn.customId.split('_')[1]);
      const piece = turn === 0 ? P1 : P2;
      const placed = dropPiece(board, col, piece);
      if (!placed) return;

      if (checkWin(board, piece)) {
        collector.stop('win');
        await btn.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle('🔴🟡 Connect 4').setDescription(renderBoard(board) + `\n\n🎉 **${players[turn].username} wins!**`)], components: makeRows(true) });
        return;
      }

      if (board[0].every(c => c !== EMPTY)) {
        collector.stop('draw');
        await btn.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setTitle('🔴🟡 Connect 4').setDescription(renderBoard(board) + '\n\n🤝 **It\'s a draw!**')], components: makeRows(true) });
        return;
      }

      turn = 1 - turn;
      await btn.editReply({ embeds: [new EmbedBuilder().setColor(Colors.GAMES).setTitle('🔴🟡 Connect 4').setDescription(renderBoard(board)).addFields({ name: 'Turn', value: `${turn === 0 ? P1 : P2} ${players[turn]}` })], components: makeRows() });
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription('⏰ Game timed out!')], components: makeRows(true) }).catch(() => {});
    });
  },
};
export default command;
