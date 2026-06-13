import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('setlogs').setDescription('Configure server logging channels')
    .addSubcommand(s => s.setName('mod').setDescription('Set moderation log channel').addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true)))
    .addSubcommand(s => s.setName('join').setDescription('Set join log channel').addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true)))
    .addSubcommand(s => s.setName('leave').setDescription('Set leave log channel').addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true)))
    .addSubcommand(s => s.setName('message').setDescription('Set message log channel').addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true)))
    .addSubcommand(s => s.setName('voice').setDescription('Set voice log channel').addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true)))
    .addSubcommand(s => s.setName('status').setDescription('View current log config'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: 'management', guildOnly: true, userPermissions: [PermissionFlagsBits.ManageGuild],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand(); const guildId = interaction.guild!.id;
    if (sub === 'status') {
      const config = await prisma.logConfig.findUnique({ where: { guildId } });
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setTitle('📋 Log Configuration').addFields(
        { name: 'Mod Logs', value: config?.modLogChannel ? `<#${config.modLogChannel}>` : 'Not set', inline: true },
        { name: 'Join Logs', value: config?.joinLogChannel ? `<#${config.joinLogChannel}>` : 'Not set', inline: true },
        { name: 'Leave Logs', value: config?.leaveLogChannel ? `<#${config.leaveLogChannel}>` : 'Not set', inline: true },
        { name: 'Message Logs', value: config?.messageLogChannel ? `<#${config.messageLogChannel}>` : 'Not set', inline: true },
        { name: 'Voice Logs', value: config?.voiceLogChannel ? `<#${config.voiceLogChannel}>` : 'Not set', inline: true },
      )] });
    }
    const channel = interaction.options.getChannel('channel', true);
    const fieldMap: Record<string, string> = { mod: 'modLogChannel', join: 'joinLogChannel', leave: 'leaveLogChannel', message: 'messageLogChannel', voice: 'voiceLogChannel' };
    await prisma.logConfig.upsert({ where: { guildId }, create: { guildId, [fieldMap[sub]]: channel.id }, update: { [fieldMap[sub]]: channel.id } });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} **${sub} logs** set to ${channel}`)] });
  },
};
export default command;
