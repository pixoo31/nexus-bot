import { Message, EmbedBuilder } from 'discord.js';
import { Event } from '../types/Event';
import { NexusClient } from '../structures/NexusClient';
import { prisma } from '@nexus/database';
import { XP_PER_MESSAGE, COOLDOWN_XP, LEVEL_XP_FORMULA, Colors, Emojis } from '../config/constants';
import { logger } from '../utils/logger';

const event: Event<'messageCreate'> = {
  name: 'messageCreate',
  async execute(client: NexusClient, message: Message) {
    if (message.author.bot || !message.guild) return;

    try {
      await Promise.all([
        handleAntiSpam(client, message),
        handleStickyMessage(client, message),
        handleXP(client, message),
        handleAFK(client, message),
      ]);
    } catch (error) {
      logger.error('messageCreate handler error:', error);
    }
  },
};

async function handleAntiSpam(client: NexusClient, message: Message): Promise<void> {
  const isSpam = await client.antiSpam.check(message);
  if (isSpam) {
    await message.delete().catch(() => {});
  }
}

async function handleXP(client: NexusClient, message: Message): Promise<void> {
  const guildId = message.guild!.id;
  const userId = message.author.id;
  const cooldownKey = `xp:cd:${guildId}:${userId}`;
  if (await client.redis.exists(cooldownKey)) return;

  const xpGain = Math.floor(Math.random() * (XP_PER_MESSAGE.max - XP_PER_MESSAGE.min + 1)) + XP_PER_MESSAGE.min;
  await client.redis.set(cooldownKey, '1', COOLDOWN_XP);

  await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: message.author.username }, update: {} });

  const member = await prisma.member.upsert({
    where: { userId_guildId: { userId, guildId } },
    create: { userId, guildId, xp: BigInt(xpGain), textXp: BigInt(xpGain), messageCount: 1 },
    update: { xp: { increment: BigInt(xpGain) }, textXp: { increment: BigInt(xpGain) }, messageCount: { increment: 1 } },
  });

  const currentXp = Number(member.xp) + xpGain;
  const xpRequired = LEVEL_XP_FORMULA(member.level);

  if (currentXp >= xpRequired) {
    const newLevel = member.level + 1;
    await prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { level: newLevel } });

    await message.channel.send({
      embeds: [new EmbedBuilder().setColor(Colors.LEVELING).setDescription(`${Emojis.XP} ${message.author} leveled up to **Level ${newLevel}**! 🎉`)],
    }).catch(() => {});

    const reward = await prisma.levelReward.findFirst({ where: { guildId, level: newLevel } });
    if (reward) await message.guild!.members.cache.get(userId)?.roles.add(reward.roleId).catch(() => {});
  }
}

async function handleStickyMessage(client: NexusClient, message: Message): Promise<void> {
  const sticky = await prisma.stickyMessage.findFirst({ where: { guildId: message.guild!.id, channelId: message.channel.id, active: true } });
  if (!sticky) return;

  if (sticky.messageId) {
    const old = await (message.channel as any).messages.fetch(sticky.messageId).catch(() => null);
    if (old) await old.delete().catch(() => {});
  }

  const newMsg = await (message.channel as any).send(sticky.embed ? { embeds: [sticky.embed] } : { content: sticky.content });
  await prisma.stickyMessage.update({ where: { id: sticky.id }, data: { messageId: newMsg.id } });
}

async function handleAFK(client: NexusClient, message: Message): Promise<void> {
  const afk = await prisma.afkStatus.findFirst({ where: { userId: message.author.id, guildId: message.guild!.id } });
  if (afk) {
    await prisma.afkStatus.delete({ where: { id: afk.id } });
    await message.reply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Welcome back! AFK status removed.`)], allowedMentions: { repliedUser: false } }).catch(() => {});
    return;
  }

  for (const [, user] of message.mentions.users) {
    const targetAfk = await prisma.afkStatus.findFirst({ where: { userId: user.id, guildId: message.guild!.id } });
    if (targetAfk) {
      await message.reply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`💤 **${user.username}** is AFK: ${targetAfk.reason || 'No reason'}`)], allowedMentions: { repliedUser: false } }).catch(() => {});
    }
  }
}

export default event;
