import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('levelreward').setDescription('Manage level-up role rewards')
    .addSubcommand(s => s.setName('add').setDescription('Add a level reward').addIntegerOption(o => o.setName('level').setDescription('Level').setMinValue(1).setRequired(true)).addRoleOption(o => o.setName('role').setDescription('Role to give').setRequired(true)))
    .addSubcommand(s => s.setName('remove').setDescription('Remove a level reward').addIntegerOption(o => o.setName('level').setDescription('Level').setMinValue(1).setRequired(true)))
    .addSubcommand(s => s.setName('list').setDescription('List all level rewards'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  category: 'leveling', guildOnly: true, userPermissions: [PermissionFlagsBits.ManageRoles],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand(); const guildId = interaction.guild!.id;
    if (sub === 'add') {
      const level = interaction.options.getInteger('level', true); const role = interaction.options.getRole('role', true);
      await prisma.levelReward.upsert({ where: { guildId_level_roleId: { guildId, level, roleId: role.id } }, create: { guildId, level, roleId: role.id }, update: {} });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Level **${level}** reward: <@&${role.id}>`)] });
    } else if (sub === 'remove') {
      const level = interaction.options.getInteger('level', true);
      await prisma.levelReward.deleteMany({ where: { guildId, level } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Level ${level} reward removed.`)] });
    } else {
      const rewards = await prisma.levelReward.findMany({ where: { guildId }, orderBy: { level: 'asc' } });
      if (!rewards.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription('No level rewards configured.')] });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.LEVELING).setTitle('🏆 Level Rewards').setDescription(rewards.map(r => `**Level ${r.level}:** <@&${r.roleId}>`).join('\n'))] });
    }
  },
};
export default command;
