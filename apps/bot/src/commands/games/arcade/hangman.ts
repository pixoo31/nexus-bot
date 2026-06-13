import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
const WORDS = ['discord','programming','javascript','typescript','database','moderation','leveling','economy','giveaway','tournament','adventure','blackjack','dungeon','achievement','developer'];
const HANGMAN = ['```\n  +---+\n  |   |\n      |\n      |\n      |\n      |\n=========```','```\n  +---+\n  |   |\n  O   |\n      |\n      |\n      |\n=========```','```\n  +---+\n  |   |\n  O   |\n  |   |\n      |\n      |\n=========```','```\n  +---+\n  |   |\n  O   |\n /|   |\n      |\n      |\n=========```','```\n  +---+\n  |   |\n  O   |\n /|\\  |\n      |\n      |\n=========```','```\n  +---+\n  |   |\n  O   |\n /|\\  |\n /    |\n      |\n=========```','```\n  +---+\n  |   |\n  O   |\n /|\\  |\n / \\  |\n      |\n=========```'];
const command: Command = {
  data: new SlashCommandBuilder().setName('hangman').setDescription('Play hangman'),
  category: 'games', guildOnly: true, cooldown: 15,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)]; const letters = word.split(''); let guessed: string[] = []; let wrong = 0;
    const display = () => letters.map(l => guessed.includes(l) ? l.toUpperCase() : '\_').join(' ');
    const makeButtons = (disabled = false, row: number = 0) => {
      const alpha = 'abcdefghijklmnopqrstuvwxyz'.split('').slice(row * 9, row * 9 + 9);
      return new ActionRowBuilder<ButtonBuilder>().addComponents(alpha.map(l => new ButtonBuilder().setCustomId(`hm_${l}`).setLabel(l.toUpperCase()).setStyle(guessed.includes(l) ? ButtonStyle.Secondary : ButtonStyle.Primary).setDisabled(disabled || guessed.includes(l))));
    };
    const buildEmbed = (status: string = '') => new EmbedBuilder().setColor(wrong >= 6 ? Colors.ERROR : wrong >= 4 ? Colors.WARNING : Colors.GAMES).setTitle('🎯 Hangman').setDescription(`${HANGMAN[wrong]}\n**Word:** \`${display()}\``).addFields({ name: 'Wrong Guesses', value: wrong === 0 ? 'None yet' : guessed.filter(g => !letters.includes(g)).join(', '), inline: true }, { name: 'Remaining', value: `${6 - wrong} lives`, inline: true }, ...(status ? [{ name: '📢', value: status, inline: false }] : []));
    const msg = await interaction.reply({ embeds: [buildEmbed()], components: [makeButtons(false, 0), makeButtons(false, 1), makeButtons(false, 2)], fetchReply: true });
    const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, filter: b => b.user.id === interaction.user.id, time: 180000 });
    collector.on('collect', async btn => {
      await btn.deferUpdate(); const letter = btn.customId.split('_')[1]; if (guessed.includes(letter)) return; guessed.push(letter);
      if (!letters.includes(letter)) wrong++;
      const won = letters.every(l => guessed.includes(l));
      const lost = wrong >= 6;
      if (won || lost) { collector.stop(); return btn.editReply({ embeds: [buildEmbed(won ? `🎉 You won! The word was **${word}**!` : `💀 You lost! The word was **${word}**!`)], components: [makeButtons(true, 0), makeButtons(true, 1), makeButtons(true, 2)] }); }
      await btn.editReply({ embeds: [buildEmbed()], components: [makeButtons(false, 0), makeButtons(false, 1), makeButtons(false, 2)] });
    });
    collector.on('end', async (_, reason) => { if (reason === 'time') await interaction.editReply({ components: [makeButtons(true, 0), makeButtons(true, 1), makeButtons(true, 2)] }).catch(() => {}); });
  },
};
export default command;
