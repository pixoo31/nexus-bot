import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
import ms from 'ms';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('remind')
    .setDescription('Set a reminder')
    .addStringOption((o) => o.setName('time').setDescription('When to remind (e.g. 10m, 1h, 2d)').setRequired(true))
    .addStringOption((o) => o.setName('message').setDescription('What to remind you of').setRequired(true)),
  category: 'utility', cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const timeStr = interaction.options.getString('time', true);
    const message = interaction.options.getString('message', true);
    const duration = ms(timeStr);
    if (!duration || duration < 10000 || duration > ms('30d')) {
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Invalid time. Use formats like \`10m\`, \`1h\`, \`2d\`. (min 10s, max 30d)`)], ephemeral: true });
    }
    const remindAt = new Date(Date.now() + duration);
    await prisma.reminder.create({ data: { userId: interaction.user.id, guildId: interaction.guild?.id, channelId: interaction.channel?.id, content: message, remindAt } });
    await interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`${Emojis.TIMEOUT} Reminder Set`).setDescription(`I'll remind you in **${timeStr}**!\n> ${message}`).addFields({ name: 'Reminds At', value: `<t:${Math.floor(remindAt.getTime() / 1000)}:F>`, inline: true }).setTimestamp()], ephemeral: true });
  },
};
export default command;
