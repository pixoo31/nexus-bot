import {
  SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType,
} from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';

const QUESTIONS = [
  { q: 'What is the capital of France?', opts: ['A) London','B) Berlin','C) Paris','D) Rome'], ans: 'C', exp: 'Paris is the capital and most populous city of France.' },
  { q: 'Which planet is the largest in our Solar System?', opts: ['A) Saturn','B) Jupiter','C) Neptune','D) Uranus'], ans: 'B', exp: 'Jupiter is the largest planet in our Solar System.' },
  { q: 'What is 7 × 8?', opts: ['A) 54','B) 56','C) 58','D) 52'], ans: 'B', exp: '7 × 8 = 56.' },
  { q: 'What element has the symbol "Au"?', opts: ['A) Silver','B) Aluminum','C) Gold','D) Copper'], ans: 'C', exp: '"Au" comes from the Latin word "Aurum", meaning Gold.' },
  { q: 'How many sides does a hexagon have?', opts: ['A) 5','B) 7','C) 8','D) 6'], ans: 'D', exp: 'A hexagon has exactly 6 sides.' },
  { q: 'Which ocean is the largest?', opts: ['A) Atlantic','B) Indian','C) Arctic','D) Pacific'], ans: 'D', exp: 'The Pacific Ocean is the largest and deepest ocean.' },
  { q: 'Who wrote "Romeo and Juliet"?', opts: ['A) Dickens','B) Shakespeare','C) Hemingway','D) Twain'], ans: 'B', exp: 'William Shakespeare wrote Romeo and Juliet around 1594–1596.' },
  { q: 'What is the chemical formula for water?', opts: ['A) CO2','B) O2','C) H2O','D) NaCl'], ans: 'C', exp: 'Water is composed of two hydrogen atoms and one oxygen atom: H₂O.' },
  { q: 'In what year did World War II end?', opts: ['A) 1943','B) 1944','C) 1945','D) 1946'], ans: 'C', exp: 'World War II ended in 1945 with Germany surrendering in May and Japan in September.' },
  { q: 'What is the fastest land animal?', opts: ['A) Lion','B) Horse','C) Cheetah','D) Leopard'], ans: 'C', exp: 'The cheetah can reach speeds up to 120 km/h (75 mph).' },
  { q: 'How many bones are in the adult human body?', opts: ['A) 196','B) 206','C) 216','D) 226'], ans: 'B', exp: 'An adult human body has 206 bones.' },
  { q: 'What is the smallest prime number?', opts: ['A) 0','B) 1','C) 2','D) 3'], ans: 'C', exp: '2 is the smallest and only even prime number.' },
  { q: 'Which country invented pizza?', opts: ['A) Greece','B) USA','C) Italy','D) Spain'], ans: 'C', exp: 'Pizza originated in Naples, Italy in the 18th century.' },
  { q: 'What gas do plants absorb from the atmosphere?', opts: ['A) Oxygen','B) Nitrogen','C) Carbon Dioxide','D) Hydrogen'], ans: 'C', exp: 'Plants absorb CO₂ during photosynthesis.' },
  { q: 'How many strings does a standard guitar have?', opts: ['A) 4','B) 5','C) 6','D) 7'], ans: 'C', exp: 'A standard guitar has 6 strings.' },
];

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('trivia')
    .setDescription('Answer a trivia question')
    .addIntegerOption(o => o.setName('time').setDescription('Seconds to answer (10–60)').setMinValue(10).setMaxValue(60)),
  category: 'games',
  guildOnly: true,
  cooldown: 10,

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const time = (interaction.options.getInteger('time') ?? 20) * 1000;
    const q = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
    const correctIdx = ['A','B','C','D'].indexOf(q.ans);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      q.opts.map((opt, i) =>
        new ButtonBuilder()
          .setCustomId(`trivia_${i}`)
          .setLabel(opt)
          .setStyle(ButtonStyle.Primary)
      )
    );

    const embed = new EmbedBuilder()
      .setColor(Colors.GAMES)
      .setTitle('🧠 Trivia Question')
      .setDescription(`**${q.q}**`)
      .setFooter({ text: `${time / 1000}s to answer • Click a button!` });

    const msg = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });
    const answered = new Map<string, boolean>();

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time,
    });

    collector.on('collect', async btn => {
      if (answered.has(btn.user.id)) {
        return btn.reply({ content: 'You already answered!', ephemeral: true });
      }
      const idx = parseInt(btn.customId.split('_')[1]);
      answered.set(btn.user.id, idx === correctIdx);
      await btn.reply({
        embeds: [new EmbedBuilder()
          .setColor(idx === correctIdx ? Colors.SUCCESS : Colors.ERROR)
          .setDescription(idx === correctIdx ? `${Emojis.SUCCESS} Correct!` : `${Emojis.ERROR} Wrong! The answer was **${q.opts[correctIdx]}**`)],
        ephemeral: true,
      });
    });

    collector.on('end', async () => {
      const winners = [...answered.entries()].filter(([, v]) => v).map(([k]) => `<@${k}>`);
      const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        q.opts.map((opt, i) =>
          new ButtonBuilder()
            .setCustomId(`trivia_end_${i}`)
            .setLabel(opt)
            .setStyle(i === correctIdx ? ButtonStyle.Success : ButtonStyle.Secondary)
            .setDisabled(true)
        )
      );
      await interaction.editReply({
        embeds: [new EmbedBuilder()
          .setColor(Colors.GAMES)
          .setTitle('🧠 Trivia — Time\'s Up!')
          .setDescription(`**${q.q}**\n\n✅ **Answer:** ${q.opts[correctIdx]}\n📖 ${q.exp}\n\n🏆 **Got it right (${winners.length}):** ${winners.join(', ') || 'Nobody'}`)],
        components: [disabledRow],
      }).catch(() => {});
    });
  },
};

export default command;
