import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder()
    .setName('backup')
    .setDescription('Server backup management')
    .addSubcommand(s => s.setName('create').setDescription('Create a server backup').addStringOption(o => o.setName('name').setDescription('Backup name').setRequired(true)))
    .addSubcommand(s => s.setName('list').setDescription('List all backups'))
    .addSubcommand(s => s.setName('delete').setDescription('Delete a backup').addStringOption(o => o.setName('id').setDescription('Backup ID').setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: 'management', guildOnly: true, premium: true,
  userPermissions: [PermissionFlagsBits.Administrator],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;
    if (sub === 'create') {
      const name = interaction.options.getString('name', true);
      const channels = guild.channels.cache.map(c => ({ id: c.id, name: c.name, type: c.type, position: c.position }));
      const roles = guild.roles.cache.filter(r => !r.managed && r.id !== guild.roles.everyone.id).map(r => ({ id: r.id, name: r.name, color: r.color, permissions: r.permissions.bitfield.toString(), position: r.position }));
      const backupData = { channels, roles, name: guild.name, icon: guild.iconURL(), createdAt: new Date().toISOString() };
      const backup = await prisma.guildBackup.create({ data: { guildId: guild.id, name, size: JSON.stringify(backupData).length, data: backupData } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`${Emojis.SUCCESS} Backup Created`).addFields({ name: 'Name', value: name, inline: true }, { name: 'ID', value: backup.id.slice(0, 8), inline: true }, { name: 'Channels', value: channels.length.toString(), inline: true }, { name: 'Roles', value: roles.length.toString(), inline: true }).setTimestamp()] });
    } else if (sub === 'list') {
      const backups = await prisma.guildBackup.findMany({ where: { guildId: guild.id }, orderBy: { createdAt: 'desc' }, take: 10 });
      if (!backups.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription('No backups found.')] });
      const lines = backups.map(b => `**${b.name}** — ID: \`${b.id.slice(0, 8)}\` — ${new Date(b.createdAt).toLocaleDateString()}`);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setTitle('📦 Server Backups').setDescription(lines.join('\n'))] });
    } else if (sub === 'delete') {
      const id = interaction.options.getString('id', true);
      const backup = await prisma.guildBackup.findFirst({ where: { guildId: guild.id, id: { startsWith: id } } });
      if (!backup) return interaction.editReply({ content: 'Backup not found.' });
      await prisma.guildBackup.delete({ where: { id: backup.id } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Backup **${backup.name}** deleted.`)] });
    }
  },
};
export default command;
