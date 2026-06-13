import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, AttachmentBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis, LEVEL_XP_FORMULA } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('View your or another user\'s rank')
    .addUserOption((o) => o.setName('user').setDescription('User to check').setRequired(false)),
  category: 'leveling', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const target = interaction.options.getUser('user') ?? interaction.user;
    const guildId = interaction.guild!.id;

    await prisma.user.upsert({ where: { id: target.id }, create: { id: target.id, username: target.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId: target.id, guildId } }, create: { userId: target.id, guildId }, update: {} });

    const allMembers = await prisma.member.findMany({ where: { guildId }, orderBy: { xp: 'desc' }, select: { userId: true } });
    const rank = allMembers.findIndex((m) => m.userId === target.id) + 1;
    const xpNeeded = LEVEL_XP_FORMULA(member.level);
    const currentXp = Number(member.xp) % xpNeeded;
    const progress = Math.floor((currentXp / xpNeeded) * 100);

    const embed = new EmbedBuilder()
      .setColor(Colors.LEVELING)
      .setTitle(`${Emojis.RANK} ${target.username}'s Rank`)
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: '🏆 Server Rank', value: `#${rank}`, inline: true },
        { name: '📊 Level', value: `${member.level}`, inline: true },
        { name: `${Emojis.XP} XP`, value: `${Number(member.xp).toLocaleString()} / ${xpNeeded.toLocaleString()}`, inline: true },
        { name: '📈 Progress', value: `${'█'.repeat(Math.floor(progress / 5))}${'░'.repeat(20 - Math.floor(progress / 5))} ${progress}%`, inline: false },
        { name: '💬 Messages', value: Number(member.messageCount).toLocaleString(), inline: true },
        { name: '🎙️ Voice XP', value: Number(member.voiceXp).toLocaleString(), inline: true },
      )
      .setFooter({ text: `${interaction.guild!.name} Leveling` });

    await interaction.editReply({ embeds: [embed] });
  },
};
export default command;
