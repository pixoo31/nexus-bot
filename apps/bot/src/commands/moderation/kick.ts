import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, GuildMember } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { ModerationService } from '../../services/ModerationService';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member from the server')
    .addUserOption((o) => o.setName('user').setDescription('User to kick').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.KickMembers],
  botPermissions: [PermissionFlagsBits.KickMembers],
  cooldown: 3,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const guild = interaction.guild!;
    const mod = interaction.member as GuildMember;
    const targetMember = guild.members.cache.get(target.id);
    if (!targetMember) return interaction.editReply({ embeds: [errEmbed('User not found in server.')] });
    if (targetMember.roles.highest.position >= mod.roles.highest.position) return interaction.editReply({ embeds: [errEmbed('Cannot kick a member with equal/higher role.')] });
    await targetMember.send({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setTitle(`Kicked from ${guild.name}`).addFields({ name: 'Reason', value: reason })] }).catch(() => {});
    await targetMember.kick(`[${interaction.user.tag}] ${reason}`);
    const modService = new ModerationService(client);
    const caseNum = await modService.createCase({ guildId: guild.id, targetId: target.id, moderatorId: interaction.user.id, type: 'KICK', reason });
    const embed = new EmbedBuilder().setColor(Colors.WARNING).setTitle(`${Emojis.KICK} User Kicked`).addFields({ name: 'User', value: `${target.tag}`, inline: true }, { name: 'Reason', value: reason }, { name: 'Case', value: `#${caseNum}`, inline: true }).setTimestamp();
    await interaction.editReply({ embeds: [embed] });
    await modService.sendModLog(guild.id, embed);
  },
};
export default command;

function errEmbed(desc: string) { return new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} ${desc}`); }
