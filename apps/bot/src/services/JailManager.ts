import { Guild, GuildMember, Role, PermissionFlagsBits, ChannelType, TextChannel, VoiceChannel } from 'discord.js';
import { NexusClient } from '../structures/NexusClient';
import { prisma } from '@nexus/database';
import { logger } from '../utils/logger';
import { Colors, Emojis } from '../config/constants';

export interface JailOptions {
  guildId: string;
  targetId: string;
  moderatorId: string;
  reason?: string;
  duration?: number; // milliseconds, null = permanent
}

export class JailManager {
  private interval: NodeJS.Timeout | null = null;

  constructor(private client: NexusClient) {}

  start(): void {
    // Check expired jails every 30 seconds
    this.interval = setInterval(() => this.checkExpiredJails(), 30_000);
    logger.info('✅ JailManager started');
  }

  stop(): void {
    if (this.interval) clearInterval(this.interval);
  }

  /**
   * Ensure a jail role exists in the guild.
   * Creates it automatically if missing and locks it in all channels.
   */
  async ensureJailRole(guild: Guild): Promise<Role> {
    // Check config for existing role
    const config = await prisma.guildConfig.findUnique({ where: { guildId: guild.id } });

    if (config?.jailRole) {
      const existing = guild.roles.cache.get(config.jailRole);
      if (existing) return existing;
    }

    // Create the jail role
    logger.info(`Creating jail role for guild ${guild.id}`);
    const jailRole = await guild.roles.create({
      name: '🔒 Jailed',
      color: 0x808080,
      reason: 'Nexus Bot - Jail system',
      permissions: [],
      position: 1,
    });

    // Deny permissions in every text and voice channel
    await this.applyJailPermissions(guild, jailRole);

    // Save to config
    await prisma.guildConfig.upsert({
      where: { guildId: guild.id },
      create: { guildId: guild.id, jailRole: jailRole.id },
      update: { jailRole: jailRole.id },
    });

    return jailRole;
  }

  /**
   * Apply deny overwrites for the jail role in all channels
   */
  async applyJailPermissions(guild: Guild, jailRole: Role): Promise<void> {
    const channels = guild.channels.cache;
    for (const [, channel] of channels) {
      try {
        if (channel.type === ChannelType.GuildText || channel.type === ChannelType.GuildForum) {
          await channel.permissionOverwrites.edit(jailRole, {
            SendMessages: false,
            AddReactions: false,
            CreatePublicThreads: false,
            CreatePrivateThreads: false,
            SendMessagesInThreads: false,
          });
        } else if (channel.type === ChannelType.GuildVoice || channel.type === ChannelType.GuildStageVoice) {
          await channel.permissionOverwrites.edit(jailRole, {
            Speak: false,
            SendMessages: false,
            Stream: false,
          });
        }
      } catch {
        // Ignore permission errors on individual channels
      }
    }

    // If a jail channel exists, allow viewing it
    const jailChannelId = (await prisma.guildConfig.findUnique({ where: { guildId: guild.id } }))?.jailChannel;
    if (jailChannelId) {
      const jailChannel = guild.channels.cache.get(jailChannelId);
      if (jailChannel?.isTextBased()) {
        await jailChannel.permissionOverwrites.edit(jailRole, {
          ViewChannel: true,
          SendMessages: true,
          ReadMessageHistory: true,
        }).catch(() => {});
      }
    }
  }

  /**
   * Jail a member - assigns the jail role and saves to DB
   */
  async jailMember(options: JailOptions): Promise<{ success: boolean; caseNumber?: number; error?: string }> {
    const { guildId, targetId, moderatorId, reason = 'No reason provided', duration } = options;

    const guild = this.client.guilds.cache.get(guildId);
    if (!guild) return { success: false, error: 'Guild not found' };

    const member = guild.members.cache.get(targetId) || await guild.members.fetch(targetId).catch(() => null);
    if (!member) return { success: false, error: 'Member not found in server' };

    if (!member.manageable) return { success: false, error: 'I cannot manage this member (insufficient permissions)' };

    // Ensure jail role exists
    const jailRole = await this.ensureJailRole(guild);

    if (member.roles.cache.has(jailRole.id)) {
      return { success: false, error: 'Member is already jailed' };
    }

    const expiresAt = duration ? new Date(Date.now() + duration) : null;

    // Ensure DB records
    await this.ensureDbRecords(guildId, targetId, moderatorId, guild);

    const targetMember = await prisma.member.findFirst({ where: { userId: targetId, guildId } });
    const modMember = await prisma.member.findFirst({ where: { userId: moderatorId, guildId } });

    if (!targetMember || !modMember) return { success: false, error: 'Database error - members not found' };

    // Create case
    const lastCase = await prisma.case.findFirst({ where: { guildId }, orderBy: { caseNumber: 'desc' }, select: { caseNumber: true } });
    const caseNumber = (lastCase?.caseNumber ?? 0) + 1;

    await prisma.$transaction([
      prisma.case.create({
        data: { caseNumber, guildId, memberId: targetMember.id, moderatorId: modMember.id, type: 'JAIL', reason, duration: duration ? BigInt(duration) : null },
      }),
      prisma.mute.create({
        data: { guildId, memberId: targetMember.id, reason, expiresAt, active: true },
      }),
    ]);

    // Assign role
    await member.roles.add(jailRole, `[Nexus Jail] ${reason}`);

    // Disconnect from voice if connected
    if (member.voice.channel) {
      await member.voice.disconnect('Jailed').catch(() => {});
    }

    // DM the user
    await member.send({
      embeds: [{
        color: Colors.ERROR,
        title: `🔒 You have been jailed in ${guild.name}`,
        fields: [
          { name: 'Reason', value: reason, inline: true },
          { name: 'Duration', value: duration ? this.formatDuration(duration) : 'Permanent', inline: true },
          ...(expiresAt ? [{ name: 'Expires', value: `<t:${Math.floor(expiresAt.getTime() / 1000)}:R>`, inline: true }] : []),
        ],
        timestamp: new Date().toISOString(),
      }],
    }).catch(() => {});

    // Log to mod channel
    await this.sendJailLog(guildId, {
      action: 'JAIL',
      target: member,
      moderatorId,
      reason,
      duration,
      caseNumber,
    });

    return { success: true, caseNumber };
  }

  /**
   * Unjail a member
   */
  async unjailMember(guildId: string, targetId: string, moderatorId: string, reason = 'Released from jail'): Promise<{ success: boolean; caseNumber?: number; error?: string }> {
    const guild = this.client.guilds.cache.get(guildId);
    if (!guild) return { success: false, error: 'Guild not found' };

    const config = await prisma.guildConfig.findUnique({ where: { guildId } });
    if (!config?.jailRole) return { success: false, error: 'No jail role configured' };

    const member = guild.members.cache.get(targetId) || await guild.members.fetch(targetId).catch(() => null);
    if (!member) return { success: false, error: 'Member not found in server' };

    if (!member.roles.cache.has(config.jailRole)) {
      return { success: false, error: 'Member is not jailed' };
    }

    await this.ensureDbRecords(guildId, targetId, moderatorId, guild);

    const targetMember = await prisma.member.findFirst({ where: { userId: targetId, guildId } });
    const modMember = await prisma.member.findFirst({ where: { userId: moderatorId, guildId } });

    if (!targetMember || !modMember) return { success: false, error: 'Database error' };

    const lastCase = await prisma.case.findFirst({ where: { guildId }, orderBy: { caseNumber: 'desc' }, select: { caseNumber: true } });
    const caseNumber = (lastCase?.caseNumber ?? 0) + 1;

    await prisma.$transaction([
      prisma.case.create({ data: { caseNumber, guildId, memberId: targetMember.id, moderatorId: modMember.id, type: 'UNJAIL', reason } }),
      prisma.mute.updateMany({ where: { guildId, memberId: targetMember.id, active: true }, data: { active: false } }),
    ]);

    await member.roles.remove(config.jailRole, `[Nexus Unjail] ${reason}`);

    await member.send({
      embeds: [{ color: Colors.SUCCESS, title: `🔓 You have been released in ${guild.name}`, description: reason, timestamp: new Date().toISOString() }],
    }).catch(() => {});

    await this.sendJailLog(guildId, { action: 'UNJAIL', target: member, moderatorId, reason, caseNumber });

    return { success: true, caseNumber };
  }

  private async checkExpiredJails(): Promise<void> {
    try {
      const expired = await prisma.mute.findMany({
        where: { active: true, expiresAt: { lte: new Date() } },
        include: { member: true },
      });

      for (const mute of expired) {
        await this.unjailMember(mute.guildId, mute.member.userId, this.client.user!.id, 'Jail duration expired').catch(() => {});
      }
    } catch (err) {
      logger.error('JailManager check error:', err);
    }
  }

  private async sendJailLog(guildId: string, opts: { action: string; target: GuildMember; moderatorId: string; reason: string; duration?: number; caseNumber: number }): Promise<void> {
    const config = await prisma.logConfig.findUnique({ where: { guildId } });
    if (!config?.modLogChannel) return;
    const channel = this.client.channels.cache.get(config.modLogChannel);
    if (!channel?.isTextBased()) return;

    const isJail = opts.action === 'JAIL';
    await (channel as TextChannel).send({
      embeds: [{
        color: isJail ? Colors.ERROR : Colors.SUCCESS,
        title: isJail ? `🔒 Member Jailed — Case #${opts.caseNumber}` : `🔓 Member Unjailed — Case #${opts.caseNumber}`,
        thumbnail: { url: opts.target.user.displayAvatarURL() },
        fields: [
          { name: 'Member', value: `${opts.target.user.tag} (${opts.target.id})`, inline: true },
          { name: 'Moderator', value: `<@${opts.moderatorId}>`, inline: true },
          { name: 'Reason', value: opts.reason, inline: false },
          ...(opts.duration ? [{ name: 'Duration', value: this.formatDuration(opts.duration), inline: true }] : []),
        ],
        timestamp: new Date().toISOString(),
      }],
    }).catch(() => {});
  }

  private async ensureDbRecords(guildId: string, targetId: string, moderatorId: string, guild: Guild): Promise<void> {
    const [tUser, mUser] = await Promise.all([
      this.client.users.fetch(targetId).catch(() => null),
      this.client.users.fetch(moderatorId).catch(() => null),
    ]);

    if (tUser) await prisma.user.upsert({ where: { id: targetId }, create: { id: targetId, username: tUser.username }, update: { username: tUser.username } });
    if (mUser) await prisma.user.upsert({ where: { id: moderatorId }, create: { id: moderatorId, username: mUser.username }, update: { username: mUser.username } });

    await prisma.member.upsert({ where: { userId_guildId: { userId: targetId, guildId } }, create: { userId: targetId, guildId }, update: {} });
    await prisma.member.upsert({ where: { userId_guildId: { userId: moderatorId, guildId } }, create: { userId: moderatorId, guildId }, update: {} });
  }

  formatDuration(ms: number): string {
    const s = Math.floor(ms / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    return `${d}d`;
  }
}
