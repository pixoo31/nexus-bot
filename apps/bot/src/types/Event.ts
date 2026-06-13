import { ClientEvents } from 'discord.js';
import { NexusClient } from '../structures/NexusClient';

export interface Event<K extends keyof ClientEvents = keyof ClientEvents> {
  name: K;
  once?: boolean;
  execute: (client: NexusClient, ...args: ClientEvents[K]) => Promise<void>;
}
