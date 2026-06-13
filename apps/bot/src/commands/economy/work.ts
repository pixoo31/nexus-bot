import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const JOBS = [
  { name: 'Programmer', min: 300, max: 800, messages: ['You fixed a critical bug and got paid!', 'You deployed to production without breaking anything!', 'You wrote clean code for once!'] },
  { name: 'Chef', min: 200, max: 600, messages: ['Your cooking was a hit tonight!', 'The restaurant was packed!', 'You invented a new dish!'] },
  { name: 'Streamer', min: 100, max: 1500, messages: ['Your stream went viral!', 'You got 500 new subscribers!', 'A generous donation came in!'] },
  { name: 'Miner', min: 250, max: 700, messages: ['You found a rich ore vein!', 'A long but productive shift!', 'You discovered rare minerals!'] },
  { name: 'Artist', min: 150, max: 900, messages: ['Your artwork sold for a great price!', 'You got a commission!', 'Your NFT sold (somehow)!'] },
];

const WORK_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour

const command: Command = {
  data: new SlashCommandBuilder().setName('work').setDescription('Work to earn coins'),
  category: 'economy', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const userId = interaction.user.id;
    const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
    const now = new Date();
    if (member.lastWork && now.getTime() - member.lastWork.getTime() < WORK_COOLDOWN_MS) {
      const remaining = WORK_COOLDOWN_MS - (now.getTime() - member.lastWork.getTime());
      const mins = Math.ceil(remaining / 60000);
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`${Emojis.WARNING} You're tired! Come back in **${mins} minute${mins !== 1 ? 's' : ''}**.`)] });
    }
    const job = JOBS[Math.floor(Math.random() * JOBS.length)];
    const earned = Math.floor(Math.random() * (job.max - job.min + 1)) + job.min;
    const msg = job.messages[Math.floor(Math.random() * job.messages.length)];
    await prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: { increment: BigInt(earned) }, lastWork: now } });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`💼 ${job.name}`).setDescription(`${msg}\n\nYou earned ${Emojis.COIN} **${earned.toLocaleString()}**!`).addFields({ name: 'New Balance', value: `${Emojis.COIN} ${(member.balance + BigInt(earned)).toLocaleString()}`, inline: true }).setFooter({ text: 'You can work again in 1 hour' })] });
  },
};
export default command;
