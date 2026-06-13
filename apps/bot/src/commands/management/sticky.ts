import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('sticky').setDescription('Manage sticky messages')
    .addSubcommand(s => s.setName('set').setDescription('Set a sticky message for this channel').addStringOption(o => o.setName('content').setDescription('Message content').setRequired(true)))
    .addSubcommand(s => s.setName('remove').setDescription('Remove the sticky message from this channel'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  category: 'management', guildOnly: true, userPermissions: [PermissionFlagsBits.ManageMessages],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand(); const guildId = interaction.guild!.id; const channelId = interaction.channel!.id;
    if (sub === 'set') {
      const content = interaction.options.getString('content', true);
      await prisma.stickyMessage.upsert({ where: { guildId_channelId: { guildId, channelId } }, create: { guildId, channelId, content, active: true }, update: { content, active: true, messageId: null } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Sticky message set for this channel.`)] });
    } else {
      await prisma.stickyMessage.updateMany({ where: { guildId, channelId }, data: { active: false } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Sticky message removed.`)] });
    }
  },
};
export default command;
