import { Guild, EmbedBuilder } from 'discord.js';
import { NexusClient } from '../structures/NexusClient';
import { prisma, CaseType } from '@nexus/database';
import { logger } from '../utils/logger';

interface CreateCaseOptions {
  guildId: string;
  targetId: string;
  moderatorId: string;
  type: keyof typeof CaseType;
  reason?: string;
  duration?: number; // ms
}

export class ModerationService {
  constructor(private client: NexusClient) {}

  async createCase(options: CreateCaseOptions): Promise<number> {
    const { guildId, targetId, moderatorId, type, reason, duration } = options;

    // Ensure members exist
    await this.ensureMember(guildId, targetId);
    await this.ensureMember(guildId, moderatorId);

    // Get next case number
    const lastCase = await prisma.case.findFirst({
      where: { guildId },
      orderBy: { caseNumber: 'desc' },
      select: { caseNumber: true },
    });

    const caseNumber = (lastCase?.caseNumber ?? 0) + 1;

    const targetMember = await prisma.member.findFirst({
      where: { userId: targetId, guildId },
    });
    const modMember = await prisma.member.findFirst({
      where: { userId: moderatorId, guildId },
    });

    if (!targetMember || !modMember) {
      logger.warn(`Could not find members for case creation in guild ${guildId}`);
      return caseNumber;
    }

    await prisma.case.create({
      data: {
        caseNumber,
        guildId,
        memberId: targetMember.id,
        moderatorId: modMember.id,
        type: type as CaseType,
        reason: reason || 'No reason provided',
        duration: duration ? BigInt(duration) : null,
      },
    });

    return caseNumber;
  }

  async sendModLog(guildId: string, embed: EmbedBuilder): Promise<void> {
    try {
      const config = await prisma.logConfig.findUnique({
        where: { guildId },
        select: { modLogChannel: true },
      });

      if (!config?.modLogChannel) return;

      const channel = this.client.channels.cache.get(config.modLogChannel);
      if (!channel?.isTextBased()) return;

      await channel.send({ embeds: [embed] });
    } catch (error) {
      logger.error('Failed to send mod log:', error);
    }
  }

  private async ensureMember(guildId: string, userId: string): Promise<void> {
    const user = await this.client.users.fetch(userId).catch(() => null);
    if (!user) return;

    await prisma.user.upsert({
      where: { id: userId },
      create: {
        id: userId,
        username: user.username,
        discriminator: user.discriminator,
        avatar: user.avatar,
      },
      update: { username: user.username, avatar: user.avatar },
    });

    await prisma.member.upsert({
      where: { userId_guildId: { userId, guildId } },
      create: { userId, guildId },
      update: {},
    });
  }

  async getActiveMute(memberId: string): Promise<boolean> {
    const mute = await prisma.mute.findFirst({
      where: {
        memberId,
        active: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });
    return !!mute;
  }

  async getMemberCases(guildId: string, userId: string) {
    const member = await prisma.member.findFirst({
      where: { userId, guildId },
    });
    if (!member) return [];

    return prisma.case.findMany({
      where: { guildId, memberId: member.id },
      orderBy: { createdAt: 'desc' },
    });
  }
}
