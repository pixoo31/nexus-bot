import { readdirSync } from 'fs';
import path from 'path';
import { NexusClient } from '../structures/NexusClient';
import { Event } from '../types/Event';
import { logger } from '../utils/logger';

export class EventHandler {
  constructor(private client: NexusClient) {}

  async load(dir: string): Promise<void> {
    let loaded = 0;
    const files = readdirSync(dir).filter(
      (f) => (f.endsWith('.ts') || f.endsWith('.js')) && !f.startsWith('_')
    );

    for (const file of files) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const module = require(path.join(dir, file));
        const event: Event = module.default || module;

        if (!event?.name) {
          logger.warn(`Invalid event file: ${file}`);
          continue;
        }

        if (event.once) {
          this.client.once(event.name, (...args) =>
            event.execute(this.client, ...(args as any))
          );
        } else {
          this.client.on(event.name, (...args) =>
            event.execute(this.client, ...(args as any))
          );
        }

        loaded++;
      } catch (error) {
        logger.error(`Failed to load event ${file}:`, error);
      }
    }

    logger.info(`✅ Loaded ${loaded} events`);
  }
}
