import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis, OWNER_ID } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('admin')
    .setDescription('Bot owner administration commands')
    .addSubcommand(s => s.setName('stats').setDescription('Global bot statistics'))
    .addSubcommand(s => s.setName('premium').setDescription('Grant or revoke premium')
      .addStringOption(o => o.setName('guild_id').setDescription('Guild ID').setRequired(true))
      .addBooleanOption(o => o.setName('enabled').setDescription('Enable/disable').setRequired(true)))
    .addSubcommand(s => s.setName('ban').setDescription('Ban a user from the bot')
      .addUserOption(o => o.setName('user').setDescription('User to ban').setRequired(true))
      .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(true)))
    .addSubcommand(s => s.setName('errors').setDescription('View recent unresolved errors')),
  category: 'admin',
  ownerOnly: true,

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    if (interaction.user.id !== OWNER_ID) {
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Owner only.`)], ephemeral: true });
    }
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();

    if (sub === 'stats') {
      const [users, guilds, commands, errors] = await Promise.all([
        prisma.user.count(),
        prisma.guild.count(),
        prisma.commandUsage.count(),
        prisma.botError.count({ where: { resolved: false } }),
      ]);
      const uptime = process.uptime();
      const uptimeStr = `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m`;
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.PRIMARY).setTitle('🤖 Nexus Bot — Global Stats').addFields(
        { name: '📊 Guilds (Discord)', value: client.guilds.cache.size.toLocaleString(), inline: true },
        { name: '📊 Guilds (DB)', value: guilds.toLocaleString(), inline: true },
        { name: '👥 Users', value: users.toLocaleString(), inline: true },
        { name: '⚡ Commands Used', value: commands.toLocaleString(), inline: true },
        { name: '❌ Unresolved Errors', value: errors.toLocaleString(), inline: true },
        { name: '⏱️ Uptime', value: uptimeStr, inline: true },
        { name: '💾 Memory', value: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`, inline: true },
        { name: '🏓 Ping', value: `${client.ws.ping}ms`, inline: true },
      ).setTimestamp()] });

    } else if (sub === 'premium') {
      const guildId = interaction.options.getString('guild_id', true);
      const enabled = interaction.options.getBoolean('enabled', true);
      await prisma.guild.update({ where: { id: guildId }, data: { premium: enabled, premiumExpiry: enabled ? new Date(Date.now() + 30 * 86400000) : null } });
      await client.redis.del(`guild:${guildId}:premium`);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Premium **${enabled ? 'granted' : 'revoked'}** for \`${guildId}\``)] });

    } else if (sub === 'ban') {
      const target = interaction.options.getUser('user', true);
      const reason = interaction.options.getString('reason', true);
      await prisma.user.upsert({ where: { id: target.id }, create: { id: target.id, username: target.username }, update: { banned: true, banReason: reason } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} **${target.tag}** banned from bot.\nReason: ${reason}`)] });

    } else if (sub === 'errors') {
      const errors = await prisma.botError.findMany({ where: { resolved: false }, orderBy: { createdAt: 'desc' }, take: 10 });
      if (!errors.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription('No unresolved errors! 🎉')] });
      const lines = errors.map(e => `**${e.command || 'unknown'}**: ${e.error.slice(0, 80)} — <t:${Math.floor(new Date(e.createdAt).getTime() / 1000)}:R>`);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setTitle(`⚠️ ${errors.length} Unresolved Errors`).setDescription(lines.join('\n'))] });
    }
  },
};

export default command;
