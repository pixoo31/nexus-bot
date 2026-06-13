import { VoiceState, EmbedBuilder, TextChannel } from 'discord.js';
import { Event } from '../types/Event';
import { NexusClient } from '../structures/NexusClient';
import { prisma } from '@nexus/database';
import { Colors } from '../config/constants';

const voiceTimers = new Map<string, number>(); // userId:guildId -> join timestamp

const event: Event<'voiceStateUpdate'> = {
  name: 'voiceStateUpdate',
  async execute(client: NexusClient, oldState: VoiceState, newState: VoiceState) {
    const guildId = newState.guild.id;
    const userId = newState.member?.id;
    if (!userId || newState.member?.user.bot) return;

    const key = `${userId}:${guildId}`;

    // User joined a voice channel
    if (!oldState.channelId && newState.channelId) {
      voiceTimers.set(key, Date.now());
    }

    // User left a voice channel
    if (oldState.channelId && !newState.channelId) {
      const joinTime = voiceTimers.get(key);
      if (joinTime) {
        const minutes = Math.floor((Date.now() - joinTime) / 60000);
        voiceTimers.delete(key);
        if (minutes > 0) {
          const XP_PER_MIN = 5;
          const xpGain = minutes * XP_PER_MIN;
          await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: newState.member?.user.username || 'Unknown' }, update: {} }).catch(() => {});
          await prisma.member.upsert({
            where: { userId_guildId: { userId, guildId } },
            create: { userId, guildId, voiceXp: BigInt(xpGain), voiceTime: BigInt(minutes * 60) },
            update: { voiceXp: { increment: BigInt(xpGain) }, xp: { increment: BigInt(xpGain) }, voiceTime: { increment: BigInt(minutes * 60) } },
          }).catch(() => {});
        }
      }
    }

    // Voice logging
    const logConfig = await prisma.logConfig.findUnique({ where: { guildId } }).catch(() => null);
    if (!logConfig?.voiceLogChannel || !logConfig.logVoice) return;
    const ch = newState.guild.channels.cache.get(logConfig.voiceLogChannel) as TextChannel | undefined;
    if (!ch) return;

    let description = '';
    if (!oldState.channelId && newState.channelId) {
      description = `🔊 ${newState.member} **joined** <#${newState.channelId}>`;
    } else if (oldState.channelId && !newState.channelId) {
      description = `🔇 ${newState.member} **left** <#${oldState.channelId}>`;
    } else if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
      description = `🔄 ${newState.member} **moved** from <#${oldState.channelId}> to <#${newState.channelId}>`;
    }

    if (description) {
      await ch.send({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setDescription(description).setTimestamp()] }).catch(() => {});
    }
  },
};

export default event;
