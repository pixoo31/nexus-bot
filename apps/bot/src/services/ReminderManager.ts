import { NexusClient } from '../structures/NexusClient';
import { prisma } from '@nexus/database';
import { logger } from '../utils/logger';

export class ReminderManager {
  private interval: NodeJS.Timeout | null = null;

  constructor(private client: NexusClient) {}

  start(): void {
    this.interval = setInterval(() => this.checkReminders(), 15000);
    logger.info('✅ ReminderManager started');
  }

  stop(): void {
    if (this.interval) clearInterval(this.interval);
  }

  private async checkReminders(): Promise<void> {
    try {
      const due = await prisma.reminder.findMany({
        where: { sent: false, remindAt: { lte: new Date() } },
      });

      for (const reminder of due) {
        try {
          const user = await this.client.users.fetch(reminder.userId);
          await user.send({
            content: `⏰ **Reminder!**\n${reminder.content}`,
          });
          await prisma.reminder.update({ where: { id: reminder.id }, data: { sent: true } });
        } catch {
          await prisma.reminder.update({ where: { id: reminder.id }, data: { sent: true } });
        }
      }
    } catch (err) {
      logger.error('ReminderManager error:', err);
    }
  }
}
