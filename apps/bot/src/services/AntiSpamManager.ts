import { Message, GuildMember, TextChannel } from 'discord.js';
import { NexusClient } from '../structures/NexusClient';
import { prisma } from '@nexus/database';
import { logger } from '../utils/logger';

interface SpamEntry {
  count: number;
  lastMessage: number;
  messages: string[]; // message IDs
}

export class AntiSpamManager {
  private cache = new Map<string, SpamEntry>();

  constructor(private client: NexusClient) {}

  async check(message: Message): Promise<boolean> {
    if (!message.guild || !message.member) return false;
    if (message.member.permissions.has('Administrator')) return false;

    const config = await prisma.moderationConfig.findUnique({
      where: { guildId: message.guild.id },
    });

    if (!config?.antiSpamEnabled) return false;

    const key = `${message.guild.id}:${message.author.id}`;
    const now = Date.now();
    const interval = config.antiSpamInterval;
    const threshold = config.antiSpamThreshold;

    const entry = this.cache.get(key) ?? { count: 0, lastMessage: now, messages: [] };

    // Reset if interval passed
    if (now - entry.lastMessage > interval) {
      this.cache.set(key, {
        count: 1,
        lastMessage: now,
        messages: [message.id],
      });
      return false;
    }

    entry.count++;
    entry.messages.push(message.id);
    entry.lastMessage = now;
    this.cache.set(key, entry);

    if (entry.count >= threshold) {
      this.cache.delete(key);
      await this.punish(message, config.antiSpamAction, entry.messages);
      return true;
    }

    return false;
  }

  private async punish(
    message: Message,
    action: string,
    messageIds: string[]
  ): Promise<void> {
    try {
      const member = message.member as GuildMember;
      const channel = message.channel as TextChannel;
      const reason = 'Anti-Spam: Sending messages too fast';

      // Delete spam messages
      await channel.bulkDelete(messageIds, true).catch(() => {});

      switch (action) {
        case 'warn':
          await channel.send({
            content: `⚠️ ${member} you are sending messages too fast! Please slow down.`,
          });
          break;
        case 'mute':
          await member.timeout(5 * 60 * 1000, reason).catch(() => {});
          await channel.send({
            content: `🔇 ${member} has been muted for 5 minutes for spamming.`,
          });
          break;
        case 'kick':
          await member.kick(reason).catch(() => {});
          break;
        case 'ban':
          await message.guild!.members.ban(member.id, { reason }).catch(() => {});
          break;
      }
    } catch (error) {
      logger.error('AntiSpam punish error:', error);
    }
  }
}
