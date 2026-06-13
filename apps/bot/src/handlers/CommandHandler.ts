import { readdirSync, statSync } from 'fs';
import path from 'path';
import { NexusClient } from '../structures/NexusClient';
import { Command } from '../types/Command';
import { logger } from '../utils/logger';

export class CommandHandler {
  constructor(private client: NexusClient) {}

  async load(dir: string): Promise<void> {
    let loaded = 0;
    let failed = 0;

    const loadDir = (directory: string) => {
      const items = readdirSync(directory);

      for (const item of items) {
        const fullPath = path.join(directory, item);
        const stat = statSync(fullPath);

        if (stat.isDirectory()) {
          loadDir(fullPath);
          continue;
        }

        if (!item.endsWith('.ts') && !item.endsWith('.js')) continue;
        if (item.startsWith('_') || item.startsWith('index')) continue;

        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const module = require(fullPath);
          const command: Command = module.default || module;

          if (!command?.data?.name) {
            logger.warn(`Invalid command file: ${fullPath}`);
            failed++;
            continue;
          }

          this.client.commands.set(command.data.name, command);
          loaded++;
        } catch (error) {
          logger.error(`Failed to load command ${fullPath}:`, error);
          failed++;
        }
      }
    };

    loadDir(dir);
    logger.info(`✅ Loaded ${loaded} commands (${failed} failed)`);
  }
}
