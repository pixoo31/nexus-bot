import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, GuildMember } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { ModerationService } from '../../services/ModerationService';
import ms from 'ms';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeout a member')
    .addUserOption((o) => o.setName('user').setDescription('User to timeout').setRequired(true))
    .addStringOption((o) => o.setName('duration').setDescription('Duration (e.g. 10m, 1h, 1d)').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ModerateMembers],
  botPermissions: [PermissionFlagsBits.ModerateMembers],
  cooldown: 3,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const target = interaction.options.getUser('user', true);
    const durationStr = interaction.options.getString('duration', true);
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const guild = interaction.guild!;
    const duration = ms(durationStr);
    if (!duration || duration > ms('28d')) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Invalid duration. Max 28 days.`)] });
    const targetMember = guild.members.cache.get(target.id) as GuildMember;
    if (!targetMember) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Member not found.`)] });
    await targetMember.timeout(duration, `[${interaction.user.tag}] ${reason}`);
    const modService = new ModerationService(client);
    const caseNum = await modService.createCase({ guildId: guild.id, targetId: target.id, moderatorId: interaction.user.id, type: 'TIMEOUT', reason, duration });
    const embed = new EmbedBuilder().setColor(Colors.WARNING).setTitle(`${Emojis.TIMEOUT} Member Timed Out`).addFields({ name: 'User', value: `${target.tag}`, inline: true }, { name: 'Duration', value: durationStr, inline: true }, { name: 'Reason', value: reason }, { name: 'Case', value: `#${caseNum}`, inline: true }).setTimestamp();
    await interaction.editReply({ embeds: [embed] });
    await modService.sendModLog(guild.id, embed);
  },
};
export default command;
