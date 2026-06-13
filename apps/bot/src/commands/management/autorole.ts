import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('autorole').setDescription('Manage auto-assigned roles')
    .addSubcommand(s => s.setName('add').setDescription('Add an auto role').addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true)).addStringOption(o => o.setName('type').setDescription('Type').addChoices({ name: 'All Members', value: 'join' }, { name: 'Bots Only', value: 'bot' }, { name: 'Humans Only', value: 'human' })).addIntegerOption(o => o.setName('delay').setDescription('Delay in seconds').setMinValue(0).setMaxValue(3600)))
    .addSubcommand(s => s.setName('remove').setDescription('Remove an auto role').addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true)))
    .addSubcommand(s => s.setName('list').setDescription('List all auto roles'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  category: 'management', guildOnly: true, userPermissions: [PermissionFlagsBits.ManageRoles],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand(); const guildId = interaction.guild!.id;
    if (sub === 'add') {
      const role = interaction.options.getRole('role', true); const type = interaction.options.getString('type') || 'join'; const delay = interaction.options.getInteger('delay') || 0;
      await prisma.autoRole.upsert({ where: { guildId_roleId: { guildId, roleId: role.id } }, create: { guildId, roleId: role.id, type, delay }, update: { type, delay } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Auto role **${role.name}** added (type: ${type}, delay: ${delay}s)`)] });
    } else if (sub === 'remove') {
      const role = interaction.options.getRole('role', true);
      await prisma.autoRole.deleteMany({ where: { guildId, roleId: role.id } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Auto role removed.`)] });
    } else {
      const roles = await prisma.autoRole.findMany({ where: { guildId } });
      if (!roles.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription('No auto roles configured.')] });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setTitle('⚙️ Auto Roles').setDescription(roles.map(r => `<@&${r.roleId}> — ${r.type} • ${r.delay}s delay`).join('\n'))] });
    }
  },
};
export default command;
