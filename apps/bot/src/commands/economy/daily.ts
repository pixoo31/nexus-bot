import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis, DAILY_REWARD } from '../../config/constants';
import { prisma } from '@nexus/database';

const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('daily')
    .setDescription('Claim your daily reward'),
  category: 'economy',
  guildOnly: true,
  cooldown: 5,

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();

    const userId = interaction.user.id;
    const guildId = interaction.guild!.id;

    await prisma.user.upsert({
      where: { id: userId },
      create: { id: userId, username: interaction.user.username },
      update: {},
    });

    const member = await prisma.member.upsert({
      where: { userId_guildId: { userId, guildId } },
      create: { userId, guildId },
      update: {},
    });

    const now = new Date();
    if (member.lastDaily) {
      const diff = now.getTime() - member.lastDaily.getTime();
      if (diff < COOLDOWN_MS) {
        const remaining = COOLDOWN_MS - diff;
        const hours = Math.floor(remaining / 3600000);
        const minutes = Math.floor((remaining % 3600000) / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);

        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(Colors.WARNING)
              .setTitle(`${Emojis.COIN} Daily Reward`)
              .setDescription(
                `You've already claimed your daily reward!\nCome back in **${hours}h ${minutes}m ${seconds}s**`
              ),
          ],
        });
      }
    }

    // Calculate reward (streak bonus)
    let streak = 1;
    if (member.lastDaily) {
      const diff = now.getTime() - member.lastDaily.getTime();
      if (diff < COOLDOWN_MS * 2) {
        // Within 48 hours = maintained streak
        const streakKey = `streak:daily:${userId}:${guildId}`;
        const currentStreak = await client.redis.get(streakKey);
        streak = (parseInt(currentStreak || '0') + 1);
        await client.redis.set(streakKey, String(streak), 48 * 3600);
      }
    }

    const baseReward =
      Math.floor(Math.random() * (DAILY_REWARD.max - DAILY_REWARD.min + 1)) + DAILY_REWARD.min;
    const streakBonus = Math.floor(baseReward * Math.min(streak - 1, 30) * 0.05);
    const totalReward = baseReward + streakBonus;

    await prisma.member.update({
      where: { userId_guildId: { userId, guildId } },
      data: {
        balance: { increment: BigInt(totalReward) },
        lastDaily: now,
      },
    });

    const embed = new EmbedBuilder()
      .setColor(Colors.SUCCESS)
      .setTitle(`${Emojis.COIN} Daily Reward Claimed!`)
      .addFields(
        { name: 'Base Reward', value: `${Emojis.COIN} ${baseReward.toLocaleString()}`, inline: true },
        { name: 'Streak Bonus', value: `${Emojis.COIN} +${streakBonus.toLocaleString()}`, inline: true },
        { name: 'Total', value: `${Emojis.COIN} **${totalReward.toLocaleString()}**`, inline: true },
        { name: '🔥 Current Streak', value: `${streak} day${streak !== 1 ? 's' : ''}`, inline: true },
        {
          name: '💰 New Balance',
          value: `${Emojis.COIN} ${(member.balance + BigInt(totalReward)).toLocaleString()}`,
          inline: true,
        }
      )
      .setFooter({ text: 'Claim again in 24 hours' })
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
