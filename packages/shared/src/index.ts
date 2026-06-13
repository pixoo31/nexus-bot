// Shared types and constants used across bot and web

export interface DiscordUser {
  id: string;
  username: string;
  avatar: string | null;
  discriminator: string;
}

export interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  permissions: string;
  owner: boolean;
}

export type Language = 'en' | 'ar' | 'fr';

export type PremiumTier = 0 | 1 | 2;

export const PERMISSIONS = {
  MANAGE_GUILD: BigInt(0x20),
  ADMINISTRATOR: BigInt(0x8),
  BAN_MEMBERS: BigInt(0x4),
  KICK_MEMBERS: BigInt(0x2),
  MANAGE_CHANNELS: BigInt(0x10),
  MANAGE_ROLES: BigInt(0x10000000),
  MODERATE_MEMBERS: BigInt(0x400000000),
} as const;

export function hasPermission(permissions: string, permission: bigint): boolean {
  return (BigInt(permissions) & permission) === permission;
}

export const COLORS = {
  PRIMARY: '#5865F2',
  SUCCESS: '#57F287',
  WARNING: '#FEE75C',
  ERROR: '#ED4245',
  PREMIUM: '#FAA61A',
} as const;
