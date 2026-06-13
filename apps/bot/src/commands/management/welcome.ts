import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, TextChannel } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('welcome')
    .setDescription('Configure welcome messages')
    .addSubcommand((s) => s.setName('setup').setDescription('Setup welcome channel')
      .addChannelOption((o) => o.setName('channel').setDescription('Welcome channel').setRequired(true))
      .addStringOption((o) => o.setName('message').setDescription('Welcome message. Use {user}, {username}, {server}, {memberCount}'))
    )
    .addSubcommand((s) => s.setName('disable').setDescription('Disable welcome messages'))
    .addSubcommand((s) => s.setName('test').setDescription('Test the welcome message'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: 'management', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageGuild],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild!.id;

    if (sub === 'setup') {
      const channel = interaction.options.getChannel('channel', true);
      const message = interaction.options.getString('message') || 'Welcome {user} to **{server}**! You are member #{memberCount}.';
      await prisma.welcomeConfig.upsert({ where: { guildId }, create: { guildId, welcomeEnabled: true, welcomeChannel: channel.id, welcomeMessage: message }, update: { welcomeEnabled: true, welcomeChannel: channel.id, welcomeMessage: message } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Welcome messages configured for ${channel}!`)] });
    } else if (sub === 'disable') {
      await prisma.welcomeConfig.upsert({ where: { guildId }, create: { guildId, welcomeEnabled: false }, update: { welcomeEnabled: false } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Welcome messages disabled.`)] });
    } else if (sub === 'test') {
      const config = await prisma.welcomeConfig.findUnique({ where: { guildId } });
      if (!config?.welcomeEnabled || !config.welcomeChannel) return interaction.editReply({ content: 'Welcome not configured.' });
      const ch = interaction.guild!.channels.cache.get(config.welcomeChannel) as TextChannel;
      if (!ch) return interaction.editReply({ content: 'Channel not found.' });
      const msg = (config.welcomeMessage || 'Welcome {user}!').replace('{user}', interaction.user.toString()).replace('{username}', interaction.user.username).replace('{server}', interaction.guild!.name).replace('{memberCount}', interaction.guild!.memberCount.toString());
      await ch.send({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(msg).setThumbnail(interaction.user.displayAvatarURL()).setTimestamp()] });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Test sent to ${ch}!`)] });
    }
  },
};
export default command;
