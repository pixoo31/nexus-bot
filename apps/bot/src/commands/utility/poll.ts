import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
import ms from 'ms';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('poll')
    .setDescription('Create a poll')
    .addStringOption((o) => o.setName('question').setDescription('Poll question').setRequired(true))
    .addStringOption((o) => o.setName('options').setDescription('Options separated by | (e.g. Yes|No|Maybe)').setRequired(true))
    .addStringOption((o) => o.setName('duration').setDescription('Poll duration (e.g. 1h, 1d)'))
    .addBooleanOption((o) => o.setName('anonymous').setDescription('Hide who voted')),
  category: 'utility', guildOnly: true, cooldown: 30,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const question = interaction.options.getString('question', true);
    const optionsRaw = interaction.options.getString('options', true).split('|').map((o) => o.trim()).filter(Boolean).slice(0, 5);
    const durationStr = interaction.options.getString('duration');
    const anonymous = interaction.options.getBoolean('anonymous') ?? false;
    const duration = durationStr ? ms(durationStr) : null;
    const endsAt = duration ? new Date(Date.now() + duration) : null;
    const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
    const pollOptions = optionsRaw.map((text, i) => ({ id: String(i), text, emoji: emojis[i], votes: [] as string[] }));
    const poll = await prisma.poll.create({ data: { guildId: interaction.guild!.id, channelId: interaction.channel!.id, question, options: pollOptions, anonymous, endsAt } });
    const rows = new ActionRowBuilder<ButtonBuilder>().addComponents(
      pollOptions.map((opt, i) => new ButtonBuilder().setCustomId(`poll:${poll.id}:${i}`).setLabel(opt.text).setEmoji(opt.emoji).setStyle(ButtonStyle.Primary))
    );
    const embed = new EmbedBuilder()
      .setColor(Colors.PRIMARY)
      .setTitle(`📊 ${question}`)
      .setDescription(pollOptions.map((o) => `${o.emoji} **${o.text}** — 0 votes`).join('\n'))
      .addFields({ name: 'Total Votes', value: '0', inline: true }, ...(endsAt ? [{ name: 'Ends', value: `<t:${Math.floor(endsAt.getTime() / 1000)}:R>`, inline: true }] : []))
      .setFooter({ text: `Poll by ${interaction.user.username}` }).setTimestamp();
    const msg = await interaction.editReply({ embeds: [embed], components: [rows] });
    await prisma.poll.update({ where: { id: poll.id }, data: { messageId: msg.id } });
  },
};
export default command;
