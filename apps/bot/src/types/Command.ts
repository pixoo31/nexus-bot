import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
  SlashCommandOptionsOnlyBuilder,
  SlashCommandSubcommandsOnlyBuilder,
  PermissionResolvable,
  AutocompleteInteraction,
} from 'discord.js';
import { NexusClient } from '../structures/NexusClient';

export type CommandData =
  | SlashCommandBuilder
  | SlashCommandOptionsOnlyBuilder
  | SlashCommandSubcommandsOnlyBuilder
  | Omit<SlashCommandBuilder, 'addSubcommand' | 'addSubcommandGroup'>;

export interface Command {
  data: CommandData;
  category: CommandCategory;
  cooldown?: number; // seconds
  premium?: boolean;
  ownerOnly?: boolean;
  guildOnly?: boolean;
  userPermissions?: PermissionResolvable[];
  botPermissions?: PermissionResolvable[];
  execute: (
    interaction: ChatInputCommandInteraction,
    client: NexusClient
  ) => Promise<void>;
  autocomplete?: (
    interaction: AutocompleteInteraction,
    client: NexusClient
  ) => Promise<void>;
}

export type CommandCategory =
  | 'moderation'
  | 'management'
  | 'music'
  | 'economy'
  | 'leveling'
  | 'tickets'
  | 'giveaways'
  | 'utility'
  | 'games'
  | 'ai'
  | 'admin';
