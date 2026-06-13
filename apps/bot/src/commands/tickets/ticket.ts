import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionFlagsBits,
  OverwriteType,
} from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Create a support ticket')
    .addStringOption((o) =>
      o.setName('subject').setDescription('What is your issue?').setRequired(false)
    ),
  category: 'tickets',
  guildOnly: true,
  cooldown: 30,

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });

    const subject = interaction.options.getString('subject') || 'Support Request';
    const guild = interaction.guild!;
    const userId = interaction.user.id;
    const guildId = guild.id;

    // Check if user already has open ticket
    await prisma.user.upsert({
      where: { id: userId },
      create: { id: userId, username: interaction.user.username },
      update: {},
    });

    const member = await prisma.member.upsert({
      where: { userId_guildId: { userId, guildId } },
      create: { userId, guildId },
      update: {},
    });

    const existingTicket = await prisma.ticket.findFirst({
      where: { ownerId: member.id, guildId, status: { in: ['OPEN', 'CLAIMED'] } },
    });

    if (existingTicket) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.WARNING)
            .setDescription(
              `${Emojis.TICKETS} You already have an open ticket: <#${existingTicket.channelId}>`
            ),
        ],
      });
    }

    // Get ticket panel / category
    const panels = await prisma.ticketPanel.findMany({
      where: { guildId },
      include: { categories: true },
    });

    const defaultCategory = panels[0]?.categories[0];

    // Get next ticket number
    const lastTicket = await prisma.ticket.findFirst({
      where: { guildId },
      orderBy: { ticketNumber: 'desc' },
      select: { ticketNumber: true },
    });
    const ticketNumber = (lastTicket?.ticketNumber ?? 0) + 1;

    // Get support roles
    const supportRoles = defaultCategory?.supportRoles ?? [];

    try {
      // Create ticket channel
      const channel = await guild.channels.create({
        name: `ticket-${ticketNumber.toString().padStart(4, '0')}`,
        type: ChannelType.GuildText,
        parent: defaultCategory?.categoryId ?? undefined,
        permissionOverwrites: [
          {
            id: guild.roles.everyone.id,
            deny: [PermissionFlagsBits.ViewChannel],
            type: OverwriteType.Role,
          },
          {
            id: userId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles,
            ],
            type: OverwriteType.Member,
          },
          ...supportRoles.map((roleId) => ({
            id: roleId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.ManageMessages,
              PermissionFlagsBits.AttachFiles,
            ],
            type: OverwriteType.Role,
          })),
          {
            id: client.user!.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.ManageChannels,
              PermissionFlagsBits.AttachFiles,
              PermissionFlagsBits.EmbedLinks,
            ],
            type: OverwriteType.Member,
          },
        ],
      });

      // Create DB entry
      await prisma.ticket.create({
        data: {
          ticketNumber,
          guildId,
          categoryId: defaultCategory?.id,
          channelId: channel.id,
          ownerId: member.id,
          subject,
        },
      });

      // Send welcome message
      const controlRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket_claim')
          .setLabel('Claim')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('🙋'),
        new ButtonBuilder()
          .setCustomId('ticket_close')
          .setLabel('Close')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🔒')
      );

      await channel.send({
        content: `<@${userId}> ${supportRoles.map((r) => `<@&${r}>`).join(' ')}`,
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.TICKETS)
            .setTitle(`${Emojis.TICKETS} Ticket #${ticketNumber.toString().padStart(4, '0')}`)
            .setDescription(
              `Welcome ${interaction.user}!\n\nPlease describe your issue and our support team will assist you shortly.\n\n**Subject:** ${subject}`
            )
            .addFields(
              { name: 'Ticket ID', value: `#${ticketNumber}`, inline: true },
              { name: 'Status', value: '🟢 Open', inline: true }
            )
            .setTimestamp(),
        ],
        components: [controlRow],
      });

      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.SUCCESS)
            .setDescription(
              `${Emojis.SUCCESS} Your ticket has been created: ${channel}`
            ),
        ],
      });
    } catch (error) {
      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.ERROR)
            .setDescription(`${Emojis.ERROR} Failed to create ticket. Please try again.`),
        ],
      });
    }
  },
};

export default command;
