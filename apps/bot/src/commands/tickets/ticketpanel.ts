import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('ticketpanel').setDescription('Create a ticket panel')
    .addStringOption(o => o.setName('title').setDescription('Panel title').setRequired(true))
    .addStringOption(o => o.setName('description').setDescription('Panel description'))
    .addChannelOption(o => o.setName('channel').setDescription('Channel to post panel in'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: 'tickets', guildOnly: true, userPermissions: [PermissionFlagsBits.ManageGuild],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const title = interaction.options.getString('title', true);
    const description = interaction.options.getString('description') || 'Click the button below to open a support ticket.';
    const targetChannel = interaction.options.getChannel('channel') ?? interaction.channel;
    const channel = interaction.guild!.channels.cache.get(targetChannel!.id);
    if (!channel?.isTextBased()) return interaction.editReply({ content: 'Invalid channel.' });
    const panel = await prisma.ticketPanel.create({ data: { guildId: interaction.guild!.id, channelId: channel.id, title, description } });
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setCustomId('ticket_open').setLabel('🎫 Open Ticket').setStyle(ButtonStyle.Primary));
    const embed = new EmbedBuilder().setColor(Colors.TICKETS).setTitle(`🎫 ${title}`).setDescription(description).setFooter({ text: 'Click the button below to create a ticket' });
    const msg = await (channel as any).send({ embeds: [embed], components: [row] });
    await prisma.ticketPanel.update({ where: { id: panel.id }, data: { messageId: msg.id } });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Ticket panel created in ${channel}!`)] });
  },
};
export default command;
