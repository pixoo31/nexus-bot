import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { ModerationService } from '../../services/ModerationService';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Unban a user')
    .addStringOption(o => o.setName('user_id').setDescription('User ID to unban').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason'))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.BanMembers],
  botPermissions: [PermissionFlagsBits.BanMembers],
  cooldown: 3,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const userId = interaction.options.getString('user_id', true);
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const guild = interaction.guild!;
    try {
      const ban = await guild.bans.fetch(userId).catch(() => null);
      if (!ban) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} No ban found for that user ID.`)] });
      await guild.members.unban(userId, `[${interaction.user.tag}] ${reason}`);
      const modService = new ModerationService(client);
      const caseNum = await modService.createCase({ guildId: guild.id, targetId: userId, moderatorId: interaction.user.id, type: 'UNBAN', reason });
      const embed = new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`${Emojis.SUCCESS} User Unbanned`).addFields({ name: 'User', value: `${ban.user.tag} (${userId})`, inline: true }, { name: 'Reason', value: reason }, { name: 'Case', value: `#${caseNum}`, inline: true }).setTimestamp();
      await interaction.editReply({ embeds: [embed] });
      await modService.sendModLog(guild.id, embed);
    } catch {
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Failed to unban. Check the user ID.`)] });
    }
  },
};
export default command;
