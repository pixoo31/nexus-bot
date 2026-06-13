import { GuildMember, EmbedBuilder, TextChannel } from 'discord.js';
import { Event } from '../types/Event';
import { NexusClient } from '../structures/NexusClient';
import { prisma } from '@nexus/database';
import { Colors } from '../config/constants';

const event: Event<'guildMemberAdd'> = {
  name: 'guildMemberAdd',
  async execute(client: NexusClient, member: GuildMember) {
    const guildId = member.guild.id;

    // Ensure DB records
    await prisma.user.upsert({ where: { id: member.id }, create: { id: member.id, username: member.user.username }, update: { username: member.user.username } }).catch(() => {});
    await prisma.member.upsert({ where: { userId_guildId: { userId: member.id, guildId } }, create: { userId: member.id, guildId }, update: {} }).catch(() => {});

    const [welcomeConfig, autoRoles, logConfig] = await Promise.all([
      prisma.welcomeConfig.findUnique({ where: { guildId } }),
      prisma.autoRole.findMany({ where: { guildId, type: member.user.bot ? 'bot' : 'join' } }),
      prisma.logConfig.findUnique({ where: { guildId } }),
    ]);

    // Welcome message
    if (welcomeConfig?.welcomeEnabled && welcomeConfig.welcomeChannel) {
      const ch = member.guild.channels.cache.get(welcomeConfig.welcomeChannel) as TextChannel | undefined;
      if (ch) {
        const content = (welcomeConfig.welcomeMessage || 'Welcome {user} to **{server}**! You are member #{memberCount}.')
          .replace('{user}', member.toString())
          .replace('{username}', member.user.username)
          .replace('{server}', member.guild.name)
          .replace('{memberCount}', member.guild.memberCount.toString());
        await ch.send({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(content).setThumbnail(member.user.displayAvatarURL()).setTimestamp()] }).catch(() => {});
      }
      if (welcomeConfig.welcomeDmEnabled && welcomeConfig.welcomeDmMessage) {
        await member.send(welcomeConfig.welcomeDmMessage.replace('{server}', member.guild.name)).catch(() => {});
      }
    }

    // Auto roles
    for (const ar of autoRoles) {
      const apply = () => member.roles.add(ar.roleId).catch(() => {});
      if (ar.delay > 0) setTimeout(apply, ar.delay * 1000);
      else await apply();
    }

    // Join log
    if (logConfig?.joinLogChannel && logConfig.logJoins) {
      const logCh = member.guild.channels.cache.get(logConfig.joinLogChannel) as TextChannel | undefined;
      if (logCh) {
        await logCh.send({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle('👋 Member Joined').setThumbnail(member.user.displayAvatarURL()).addFields(
          { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
          { name: 'Account Created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
          { name: 'Member Count', value: member.guild.memberCount.toString(), inline: true },
        ).setTimestamp()] }).catch(() => {});
      }
    }
  },
};

export default event;
