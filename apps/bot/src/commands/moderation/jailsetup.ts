import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, ChannelType } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('jailsetup')
    .setDescription('Configure the jail system')
    .addSubcommand(s => s.setName('channel').setDescription('Set the jail channel').addChannelOption(o => o.setName('channel').setDescription('Channel for jailed members').setRequired(true)))
    .addSubcommand(s => s.setName('role').setDescription('Set an existing role as the jail role').addRoleOption(o => o.setName('role').setDescription('Jail role').setRequired(true)))
    .addSubcommand(s => s.setName('create').setDescription('Auto-create jail role and apply channel permissions'))
    .addSubcommand(s => s.setName('status').setDescription('View current jail configuration'))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: 'moderation',
  guildOnly: true,
  userPermissions: [PermissionFlagsBits.Administrator],
  botPermissions: [PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ManageChannels],

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild!.id;

    if (sub === 'channel') {
      const channel = interaction.options.getChannel('channel', true);
      await prisma.guildConfig.upsert({ where: { guildId }, create: { guildId, jailChannel: channel.id }, update: { jailChannel: channel.id } });
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Jail channel set to ${channel}!`)] });
    }

    if (sub === 'role') {
      const role = interaction.options.getRole('role', true);
      await prisma.guildConfig.upsert({ where: { guildId }, create: { guildId, jailRole: role.id }, update: { jailRole: role.id } });
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Jail role set to ${role}!`)] });
    }

    if (sub === 'create') {
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`⏳ Creating jail role and applying permissions to all channels... This may take a moment.`)] });
      const jailRole = await client.jailManager.ensureJailRole(interaction.guild!);
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`${Emojis.SUCCESS} Jail System Configured`).setDescription(`Jail role created: ${jailRole}\n\nAll channels now deny jailed members from sending messages or speaking.\n\nUse \`/jailsetup channel\` to set a dedicated jail channel.`)] });
    }

    if (sub === 'status') {
      const config = await prisma.guildConfig.findUnique({ where: { guildId } });
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setTitle('🔒 Jail Configuration').addFields(
        { name: 'Jail Role', value: config?.jailRole ? `<@&${config.jailRole}>` : '❌ Not set (use /jailsetup create)', inline: true },
        { name: 'Jail Channel', value: config?.jailChannel ? `<#${config.jailChannel}>` : '❌ Not set', inline: true },
      )] });
    }
  },
};

export default command;
