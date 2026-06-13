import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('afk')
    .setDescription('Set your AFK status')
    .addStringOption(o => o.setName('reason').setDescription('Reason for going AFK')),
  category: 'utility', guildOnly: true, cooldown: 30,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const reason = interaction.options.getString('reason') || 'AFK';
    const existing = await prisma.afkStatus.findFirst({ where: { userId: interaction.user.id, guildId: interaction.guild!.id } });
    if (existing) {
      await prisma.afkStatus.delete({ where: { id: existing.id } });
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Your AFK status has been removed.`)], ephemeral: true });
    }
    await prisma.afkStatus.create({ data: { userId: interaction.user.id, guildId: interaction.guild!.id, reason } });
    await interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setDescription(`💤 You are now AFK: **${reason}**`)], ephemeral: true });
  },
};
export default command;
