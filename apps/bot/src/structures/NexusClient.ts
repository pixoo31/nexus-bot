import {
  Client,
  Collection,
  GatewayIntentBits,
  Partials,
  Options,
  ActivityType,
  REST,
  Routes,
} from 'discord.js';
import { Command } from '../types/Command';
import { Event } from '../types/Event';
import { CommandHandler } from '../handlers/CommandHandler';
import { EventHandler } from '../handlers/EventHandler';
import { RedisManager } from '../utils/RedisManager';
import { logger } from '../utils/logger';
import { prisma } from '@nexus/database';
import { AntiSpamManager } from '../services/AntiSpamManager';
import { GiveawayManager } from '../services/GiveawayManager';
import { ReminderManager } from '../services/ReminderManager';
import { JailManager } from '../services/JailManager';
import { I18nManager } from '../utils/I18nManager';
import path from 'path';

export class NexusClient extends Client {
  public readonly commands: Collection<string, Command> = new Collection();
  public readonly cooldowns: Collection<string, Collection<string, number>> = new Collection();
  public readonly redis: RedisManager;
  public readonly antiSpam: AntiSpamManager;
  public readonly giveaways: GiveawayManager;
  public readonly reminders: ReminderManager;
  public readonly jailManager: JailManager;
  public readonly i18n: I18nManager;
  public readonly ownerId = process.env.OWNER_ID || '1395016650880843928';
  public startedAt: Date = new Date();

  constructor() {
    super({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildInvites,
      ],
      partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction,
        Partials.User,
        Partials.GuildMember,
      ],
      makeCache: Options.cacheWithLimits({
        MessageManager: 100,
        PresenceManager: 0,
        UserManager: {
          maxSize: 200,
          keepOverLimit: (user) => user.id === this.user?.id,
        },
      }),
      allowedMentions: { parse: ['users', 'roles'], repliedUser: true },
      shards: 'auto',
    });

    this.redis = new RedisManager();
    this.antiSpam = new AntiSpamManager(this);
    this.giveaways = new GiveawayManager(this);
    this.reminders = new ReminderManager(this);
    this.jailManager = new JailManager(this);
    this.i18n = new I18nManager();
  }

  async start(token: string): Promise<void> {
    await this.redis.connect();
    await this.i18n.init();

    const commandHandler = new CommandHandler(this);
    const eventHandler = new EventHandler(this);

    await commandHandler.load(path.join(__dirname, '../commands'));
    await eventHandler.load(path.join(__dirname, '../events'));

    await this.registerCommands();
    await this.login(token);

    this.reminders.start();
    this.giveaways.start();
    this.jailManager.start();

    this.setStatus();
    setInterval(() => this.setStatus(), 5 * 60 * 1000);

    logger.info(`✅ Nexus Bot started with ${this.commands.size} commands`);
  }

  private setStatus(): void {
    const statuses = [
      { name: '/help | nexusbot.gg', type: ActivityType.Watching },
      { name: `${this.guilds.cache.size} servers`, type: ActivityType.Watching },
      { name: 'your server 🛡️', type: ActivityType.Watching },
    ];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    this.user?.setActivity(status.name, { type: status.type });
  }

  private async registerCommands(): Promise<void> {
    const rest = new REST().setToken(process.env.DISCORD_TOKEN!);
    const commandData = this.commands.map((cmd) => cmd.data.toJSON());
    try {
      logger.info(`Registering ${commandData.length} slash commands...`);
      await rest.put(Routes.applicationCommands(process.env.DISCORD_CLIENT_ID!), { body: commandData });
      logger.info('✅ Slash commands registered globally');
    } catch (error) {
      logger.error('Failed to register slash commands:', error);
    }
  }

  async getGuildLanguage(guildId: string): Promise<string> {
    const cached = await this.redis.get(`guild:${guildId}:language`);
    if (cached) return cached;
    const guild = await prisma.guild.findUnique({ where: { id: guildId }, select: { language: true } });
    const lang = guild?.language || 'en';
    await this.redis.set(`guild:${guildId}:language`, lang, 3600);
    return lang;
  }

  async getGuildPrefix(guildId: string): Promise<string> {
    const cached = await this.redis.get(`guild:${guildId}:prefix`);
    if (cached) return cached;
    const guild = await prisma.guild.findUnique({ where: { id: guildId }, select: { prefix: true } });
    const prefix = guild?.prefix || '!';
    await this.redis.set(`guild:${guildId}:prefix`, prefix, 3600);
    return prefix;
  }

  async isPremium(guildId: string): Promise<boolean> {
    const cached = await this.redis.get(`guild:${guildId}:premium`);
    if (cached !== null) return cached === 'true';
    const guild = await prisma.guild.findUnique({ where: { id: guildId }, select: { premium: true, premiumExpiry: true } });
    const isPremium = guild?.premium === true && (!guild.premiumExpiry || guild.premiumExpiry > new Date());
    await this.redis.set(`guild:${guildId}:premium`, String(isPremium), 300);
    return isPremium;
  }

  async destroy(): Promise<void> {
    logger.info('Cleaning up...');
    await this.redis.disconnect();
    await prisma.$disconnect();
    super.destroy();
  }
}
