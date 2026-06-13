import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { ModerationService } from '../../services/ModerationService';

const TYPE_EMOJI: Record<string, string> = { BAN: '🔨', UNBAN: '✅', KICK: '👢', MUTE: '🔇', UNMUTE: '🔊', WARN: '⚠️', TIMEOUT: '⏰', SOFTBAN: '💫', JAIL: '🔒', UNJAIL: '🔓' };

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('cases')
    .setDescription('View moderation cases')
    .addSubcommand(s => s.setName('user').setDescription('View cases for a user').addUserOption(o => o.setName('user').setDescription('Target user').setRequired(true)))
    .addSubcommand(s => s.setName('view').setDescription('View a specific case').addIntegerOption(o => o.setName('case').setDescription('Case number').setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ModerateMembers],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild!.id;

    if (sub === 'user') {
      const target = interaction.options.getUser('user', true);
      const modService = new ModerationService(client);
      const cases = await modService.getMemberCases(guildId, target.id);
      if (!cases.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setDescription(`${Emojis.INFO} No cases found for ${target.tag}`)] });
      const lines = cases.slice(0, 15).map(c => `${TYPE_EMOJI[c.type] || '•'} **Case #${c.caseNumber}** — ${c.type} | ${c.reason?.slice(0, 50)} | <t:${Math.floor(new Date(c.createdAt).getTime() / 1000)}:R>`);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.MODERATION).setTitle(`📋 Cases for ${target.tag}`).setDescription(lines.join('\n')).setFooter({ text: `${cases.length} total cases` }).setTimestamp()] });
    }
  },
};
export default command;
