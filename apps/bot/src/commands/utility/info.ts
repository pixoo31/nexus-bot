import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, GuildMember } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors } from '../../config/constants';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('info')
    .setDescription('Get information about server or user')
    .addSubcommand((s) => s.setName('server').setDescription('View server information'))
    .addSubcommand((s) => s.setName('user').setDescription('View user information').addUserOption((o) => o.setName('user').setDescription('Target user'))),
  category: 'utility', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;

    if (sub === 'server') {
      const channels = guild.channels.cache;
      const roles = guild.roles.cache.filter((r) => r.id !== guild.roles.everyone.id);
      const embed = new EmbedBuilder()
        .setColor(Colors.PRIMARY)
        .setTitle(`📊 ${guild.name}`)
        .setThumbnail(guild.iconURL())
        .addFields(
          { name: '👤 Owner', value: `<@${guild.ownerId}>`, inline: true },
          { name: '🆔 ID', value: guild.id, inline: true },
          { name: '📅 Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
          { name: '👥 Members', value: `${guild.memberCount}`, inline: true },
          { name: '💬 Channels', value: `${channels.filter((c) => c.isTextBased()).size} text • ${channels.filter((c) => c.isVoiceBased()).size} voice`, inline: true },
          { name: '🎭 Roles', value: `${roles.size}`, inline: true },
          { name: '😀 Emojis', value: `${guild.emojis.cache.size}`, inline: true },
          { name: '⭐ Boosts', value: `${guild.premiumSubscriptionCount ?? 0} (Tier ${guild.premiumTier})`, inline: true },
          { name: '🔒 Verification', value: ['None', 'Low', 'Medium', 'High', 'Highest'][guild.verificationLevel], inline: true },
        )
        .setImage(guild.bannerURL({ size: 1024 }))
        .setTimestamp();
      return interaction.editReply({ embeds: [embed] });
    }

    if (sub === 'user') {
      const target = interaction.options.getUser('user') ?? interaction.user;
      const member = guild.members.cache.get(target.id) as GuildMember | undefined;
      const roles = member?.roles.cache.filter((r) => r.id !== guild.roles.everyone.id).sort((a, b) => b.position - a.position).map((r) => r.toString()).slice(0, 10).join(', ') || 'None';
      const embed = new EmbedBuilder()
        .setColor(member?.displayHexColor || Colors.PRIMARY)
        .setTitle(`👤 ${target.username}`)
        .setThumbnail(target.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: '🆔 ID', value: target.id, inline: true },
          { name: '📅 Account Created', value: `<t:${Math.floor(target.createdTimestamp / 1000)}:D>`, inline: true },
          { name: '📥 Joined Server', value: member?.joinedAt ? `<t:${Math.floor(member.joinedTimestamp! / 1000)}:D>` : 'Unknown', inline: true },
          { name: '🎭 Roles', value: roles, inline: false },
          { name: '🤖 Bot', value: target.bot ? 'Yes' : 'No', inline: true },
        )
        .setImage(target.bannerURL({ size: 1024 }))
        .setTimestamp();
      return interaction.editReply({ embeds: [embed] });
    }
  },
};
export default command;
