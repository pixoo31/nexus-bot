import {
  ChatInputCommandInteraction,
  AutocompleteInteraction,
  EmbedBuilder,
  PermissionsBitField,
  Interaction,
} from 'discord.js';
import { Event } from '../types/Event';
import { NexusClient } from '../structures/NexusClient';
import { logger } from '../utils/logger';
import { prisma } from '@nexus/database';
import { Colors, Emojis } from '../config/constants';

const event: Event<'interactionCreate'> = {
  name: 'interactionCreate',
  async execute(client: NexusClient, interaction: Interaction) {
    // ── Autocomplete ──────────────────────────────────────────────
    if (interaction.isAutocomplete()) {
      const command = client.commands.get(interaction.commandName);
      if (command?.autocomplete) {
        await command.autocomplete(interaction as AutocompleteInteraction, client).catch(() => {});
      }
      return;
    }

    // ── Slash commands ────────────────────────────────────────────
    if (!interaction.isChatInputCommand()) return;
    const cmd = interaction as ChatInputCommandInteraction;
    const command = client.commands.get(cmd.commandName);
    if (!command) return;

    try {
      // Owner only
      if (command.ownerOnly && cmd.user.id !== client.ownerId) {
        return cmd.reply({ embeds: [err('This command is for the bot owner only.')], ephemeral: true });
      }

      // Guild only
      if (command.guildOnly && !cmd.guild) {
        return cmd.reply({ embeds: [err('This command can only be used in a server.')], ephemeral: true });
      }

      // Premium
      if (command.premium && cmd.guild && !(await client.isPremium(cmd.guild.id))) {
        return cmd.reply({
          embeds: [new EmbedBuilder().setColor(Colors.PREMIUM).setTitle(`${Emojis.PREMIUM} Premium Required`)
            .setDescription('This command requires **Nexus Premium**.\nUpgrade at [nexusbot.gg/premium](https://nexusbot.gg/premium)')],
          ephemeral: true,
        });
      }

      // User permissions
      if (command.userPermissions?.length && cmd.guild) {
        const member = cmd.guild.members.cache.get(cmd.user.id);
        if (!member?.permissions.has(command.userPermissions)) {
          const missing = new PermissionsBitField(command.userPermissions).toArray().map(p => `\`${p}\``).join(', ');
          return cmd.reply({ embeds: [err(`You need: ${missing}`)], ephemeral: true });
        }
      }

      // Bot permissions
      if (command.botPermissions?.length && cmd.guild) {
        const bot = cmd.guild.members.cache.get(client.user!.id);
        if (!bot?.permissions.has(command.botPermissions)) {
          const missing = new PermissionsBitField(command.botPermissions).toArray().map(p => `\`${p}\``).join(', ');
          return cmd.reply({ embeds: [err(`I need: ${missing}`)], ephemeral: true });
        }
      }

      // Cooldown
      if (command.cooldown) {
        const now = Date.now();
        if (!client.cooldowns.has(cmd.commandName)) client.cooldowns.set(cmd.commandName, new Map());
        const timestamps = client.cooldowns.get(cmd.commandName)!;
        const cooldownMs = command.cooldown * 1000;
        const expiry = (timestamps.get(cmd.user.id) ?? 0) + cooldownMs;
        if (now < expiry) {
          const left = ((expiry - now) / 1000).toFixed(1);
          return cmd.reply({ embeds: [err(`Please wait **${left}s** before using this again.`)], ephemeral: true });
        }
        timestamps.set(cmd.user.id, now);
        setTimeout(() => timestamps.delete(cmd.user.id), cooldownMs);
      }

      // Ensure guild in DB
      if (cmd.guild) {
        prisma.guild.upsert({
          where: { id: cmd.guild.id },
          create: { id: cmd.guild.id, name: cmd.guild.name, icon: cmd.guild.iconURL(), ownerId: cmd.guild.ownerId },
          update: { name: cmd.guild.name, icon: cmd.guild.iconURL() },
        }).catch(() => {});
      }

      // Execute
      await command.execute(cmd, client);

      // Log usage
      prisma.commandUsage.create({ data: { guildId: cmd.guild?.id, userId: cmd.user.id, command: cmd.commandName } }).catch(() => {});

    } catch (error) {
      logger.error(`Error in /${cmd.commandName}:`, error);
      prisma.botError.create({ data: { guildId: cmd.guild?.id, userId: cmd.user.id, command: cmd.commandName, error: String(error), stack: error instanceof Error ? error.stack : undefined } }).catch(() => {});
      const reply = { embeds: [err('An unexpected error occurred. It has been logged.')], ephemeral: true };
      if (cmd.replied || cmd.deferred) cmd.followUp(reply).catch(() => {});
      else cmd.reply(reply).catch(() => {});
    }
  },
};

function err(description: string) {
  return new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} ${description}`);
}

export default event;
