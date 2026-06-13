import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('automod')
    .setDescription('Configure AutoMod settings')
    .addSubcommand(s => s.setName('antispam').setDescription('Toggle anti-spam').addBooleanOption(o => o.setName('enabled').setDescription('Enable/disable').setRequired(true)).addIntegerOption(o => o.setName('threshold').setDescription('Messages before action').setMinValue(3).setMaxValue(20)).addStringOption(o => o.setName('action').setDescription('Action').addChoices({ name: 'Warn', value: 'warn' }, { name: 'Mute', value: 'mute' }, { name: 'Kick', value: 'kick' }, { name: 'Ban', value: 'ban' })))
    .addSubcommand(s => s.setName('antilink').setDescription('Toggle anti-link').addBooleanOption(o => o.setName('enabled').setDescription('Enable/disable').setRequired(true)))
    .addSubcommand(s => s.setName('antiinvite').setDescription('Toggle anti-invite').addBooleanOption(o => o.setName('enabled').setDescription('Enable/disable').setRequired(true)))
    .addSubcommand(s => s.setName('antiraid').setDescription('Toggle anti-raid').addBooleanOption(o => o.setName('enabled').setDescription('Enable/disable').setRequired(true)))
    .addSubcommand(s => s.setName('status').setDescription('View current AutoMod settings'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageGuild],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild!.id;

    if (sub === 'status') {
      const config = await prisma.moderationConfig.findUnique({ where: { guildId } });
      const embed = new EmbedBuilder().setColor(Colors.INFO).setTitle('🛡️ AutoMod Status').addFields(
        { name: 'Anti-Spam', value: config?.antiSpamEnabled ? `✅ Enabled (threshold: ${config.antiSpamThreshold}, action: ${config.antiSpamAction})` : '❌ Disabled', inline: false },
        { name: 'Anti-Raid', value: config?.antiRaidEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
        { name: 'Anti-Link', value: config?.antiLinkEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
        { name: 'Anti-Invite', value: config?.antiInviteEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
      );
      return interaction.editReply({ embeds: [embed] });
    }

    const enabled = interaction.options.getBoolean('enabled', true);
    const updateData: any = {};
    if (sub === 'antispam') { updateData.antiSpamEnabled = enabled; if (interaction.options.getInteger('threshold')) updateData.antiSpamThreshold = interaction.options.getInteger('threshold'); if (interaction.options.getString('action')) updateData.antiSpamAction = interaction.options.getString('action'); }
    if (sub === 'antilink') updateData.antiLinkEnabled = enabled;
    if (sub === 'antiinvite') updateData.antiInviteEnabled = enabled;
    if (sub === 'antiraid') updateData.antiRaidEnabled = enabled;

    await prisma.moderationConfig.upsert({ where: { guildId }, create: { guildId, ...updateData }, update: updateData });
    await client.redis.del(`guild:${guildId}:modconfig`);
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} **${sub}** ${enabled ? 'enabled' : 'disabled'}!`)] });
  },
};
export default command;
