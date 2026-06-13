import { EmbedBuilder, TextChannel } from 'discord.js';
import { NexusClient } from '../structures/NexusClient';
import { prisma } from '@nexus/database';
import { Colors } from '../config/constants';
import { logger } from '../utils/logger';

export class GiveawayManager {
  private interval: NodeJS.Timeout | null = null;

  constructor(private client: NexusClient) {}

  start(): void {
    // Check for expired giveaways every 10 seconds
    this.interval = setInterval(() => this.checkGiveaways(), 10000);
    logger.info('✅ GiveawayManager started');
  }

  stop(): void {
    if (this.interval) clearInterval(this.interval);
  }

  private async checkGiveaways(): Promise<void> {
    try {
      const expired = await prisma.giveaway.findMany({
        where: {
          active: true,
          endsAt: { lte: new Date() },
        },
      });

      for (const giveaway of expired) {
        await this.endGiveaway(giveaway.id).catch((err) =>
          logger.error(`Failed to end giveaway ${giveaway.id}:`, err)
        );
      }
    } catch (error) {
      logger.error('GiveawayManager check error:', error);
    }
  }

  async endGiveaway(giveawayId: string): Promise<void> {
    const giveaway = await prisma.giveaway.findUnique({
      where: { id: giveawayId },
      include: { entries: { include: { member: true } } },
    });

    if (!giveaway || !giveaway.active) return;

    // Pick winners
    const entries = giveaway.entries;
    const shuffled = [...entries].sort(() => Math.random() - 0.5);
    const winnerCount = Math.min(giveaway.winners, entries.length);
    const winners = shuffled.slice(0, winnerCount);
    const winnerIds = winners.map((w) => w.member.userId);

    // Update DB
    await prisma.giveaway.update({
      where: { id: giveawayId },
      data: {
        active: false,
        endedAt: new Date(),
        winnerIds,
      },
    });

    // Update message
    const guild = this.client.guilds.cache.get(giveaway.guildId);
    if (!guild) return;

    const channel = guild.channels.cache.get(giveaway.channelId) as TextChannel;
    if (!channel) return;

    try {
      const message = giveaway.messageId
        ? await channel.messages.fetch(giveaway.messageId).catch(() => null)
        : null;

      const winnerMentions =
        winnerIds.length > 0
          ? winnerIds.map((id) => `<@${id}>`).join(', ')
          : 'No winners (no entries)';

      const endedEmbed = new EmbedBuilder()
        .setColor(Colors.MODERATION)
        .setTitle(`🎉 GIVEAWAY ENDED — ${giveaway.prize}`)
        .setDescription(
          [
            `**Winners:** ${winnerMentions}`,
            `**Entries:** ${entries.length}`,
            `**Hosted by:** <@${giveaway.hostId}>`,
          ].join('\n')
        )
        .setTimestamp();

      if (message) {
        await message.edit({ embeds: [endedEmbed], components: [] }).catch(() => {});
      }

      if (winnerIds.length > 0) {
        await channel.send({
          content: `🎉 Congratulations ${winnerMentions}! You won **${giveaway.prize}**!`,
          embeds: [
            new EmbedBuilder()
              .setColor(Colors.SUCCESS)
              .setDescription(
                `[Jump to giveaway](https://discord.com/channels/${giveaway.guildId}/${giveaway.channelId}/${giveaway.messageId})`
              ),
          ],
        });
      } else {
        await channel.send({
          content: `😢 The giveaway for **${giveaway.prize}** ended with no valid entries.`,
        });
      }
    } catch (error) {
      logger.error('Error ending giveaway message:', error);
    }
  }

  async rerollGiveaway(giveawayId: string): Promise<void> {
    const giveaway = await prisma.giveaway.findUnique({
      where: { id: giveawayId },
      include: { entries: { include: { member: true } } },
    });

    if (!giveaway) return;

    const entries = giveaway.entries;
    if (entries.length === 0) return;

    const shuffled = [...entries].sort(() => Math.random() - 0.5);
    const winner = shuffled[0];

    const guild = this.client.guilds.cache.get(giveaway.guildId);
    const channel = guild?.channels.cache.get(giveaway.channelId) as TextChannel;

    if (channel) {
      await channel.send({
        content: `🎉 The giveaway for **${giveaway.prize}** has been rerolled! New winner: <@${winner.member.userId}>!`,
      });
    }
  }
}
