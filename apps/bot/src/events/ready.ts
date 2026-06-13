import { Event } from '../types/Event';
import { NexusClient } from '../structures/NexusClient';
import { logger } from '../utils/logger';
import { prisma } from '@nexus/database';

const event: Event<'ready'> = {
  name: 'ready',
  once: true,
  async execute(client: NexusClient) {
    logger.info(`✅ Logged in as ${client.user!.tag}`);
    logger.info(`📊 ${client.guilds.cache.size} guilds | ${client.users.cache.size} cached users`);
    logger.info(`⚡ ${client.commands.size} commands loaded`);

    // Sync guilds to DB
    const upserts = client.guilds.cache.map(g =>
      prisma.guild.upsert({
        where: { id: g.id },
        create: { id: g.id, name: g.name, icon: g.iconURL(), ownerId: g.ownerId },
        update: { name: g.name, icon: g.iconURL() },
      }).catch(() => {})
    );
    await Promise.allSettled(upserts);
    logger.info(`✅ Synced ${client.guilds.cache.size} guilds to database`);
  },
};

export default event;
