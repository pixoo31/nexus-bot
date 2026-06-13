export const Colors = {
  PRIMARY:    0x5865F2,
  SUCCESS:    0x57F287,
  WARNING:    0xFEE75C,
  ERROR:      0xED4245,
  INFO:       0x5865F2,
  PREMIUM:    0xFAA61A,
  ECONOMY:    0x2ECC71,
  MODERATION: 0xE74C3C,
  LEVELING:   0x9B59B6,
  GAMES:      0xE91E63,
  TICKETS:    0x3498DB,
  GIVEAWAY:   0xFF6B6B,
  TRANSPARENT:0x2F3136,
} as const;

export const Emojis = {
  SUCCESS:  '✅',
  ERROR:    '❌',
  WARNING:  '⚠️',
  INFO:     'ℹ️',
  LOADING:  '⏳',
  PREMIUM:  '⭐',
  ECONOMY:  '💰',
  LEVELING: '📈',
  GAMES:    '🎮',
  TICKETS:  '🎫',
  GIVEAWAY: '🎉',
  MODERATION:'🔨',
  COIN:     '🪙',
  XP:       '✨',
  RANK:     '🏆',
  BAN:      '🔨',
  KICK:     '👢',
  MUTE:     '🔇',
  WARN:     '⚠️',
  TIMEOUT:  '⏰',
  JAIL:     '🔒',
  UNJAIL:   '🔓',
  CROWN:    '👑',
  SHIELD:   '🛡️',
} as const;

export const OWNER_ID = process.env.OWNER_ID || '1395016650880843928';

export const XP_PER_MESSAGE = { min: 15, max: 25 };
export const COOLDOWN_XP = 60; // seconds between XP grants

export const LEVEL_XP_FORMULA = (level: number): number =>
  5 * level ** 2 + 50 * level + 100;

export const DAILY_REWARD   = { min: 100, max: 500 };
export const WEEKLY_REWARD  = { min: 500, max: 2000 };
export const MONTHLY_REWARD = { min: 2000, max: 10000 };

export const DEFAULT_PREFIX = '!';

export const LANGUAGES = ['en', 'ar', 'fr'] as const;
export type Language = (typeof LANGUAGES)[number];

export const PREMIUM_LIMITS = {
  FREE:    { ticketPanels: 1, giveaways: 3, reactionRoles: 5, backups: 1, automodRules: 5 },
  PREMIUM: { ticketPanels: 10, giveaways: 50, reactionRoles: 50, backups: 10, automodRules: 50 },
} as const;
