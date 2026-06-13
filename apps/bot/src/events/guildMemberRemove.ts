import { GuildMember, EmbedBuilder, TextChannel } from 'discord.js';
import { Event } from '../types/Event';
import { NexusClient } from '../structures/NexusClient';
import { prisma } from '@nexus/database';
import { Colors } from '../config/constants';

const event: Event<'guildMemberRemove'> = {
  name: 'guildMemberRemove',
  async execute(client: NexusClient, member: GuildMember) {
    const guildId = member.guild.id;
    const [welcomeConfig, logConfig] = await Promise.all([
      prisma.welcomeConfig.findUnique({ where: { guildId } }),
      prisma.logConfig.findUnique({ where: { guildId } }),
    ]);

    if (welcomeConfig?.goodbyeEnabled && welcomeConfig.goodbyeChannel) {
      const channel = member.guild.channels.cache.get(welcomeConfig.goodbyeChannel) as TextChannel;
      if (channel) {
        const content = (welcomeConfig.goodbyeMessage || 'Goodbye {username}! We\'ll miss you.')
          .replace('{user}', member.toString())
          .replace('{username}', member.user.username)
          .replace('{server}', member.guild.name)
          .replace('{memberCount}', member.guild.memberCount.toString());
        await channel.send({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(content).setThumbnail(member.user.displayAvatarURL()).setTimestamp()] }).catch(() => {});
      }
    }

    if (logConfig?.leaveLogChannel && logConfig.logLeaves) {
      const logChannel = member.guild.channels.cache.get(logConfig.leaveLogChannel) as TextChannel;
      if (logChannel) {
        await logChannel.send({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setTitle('👋 Member Left').setThumbnail(member.user.displayAvatarURL()).addFields(
          { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
          { name: 'Joined', value: member.joinedAt ? `<t:${Math.floor(member.joinedTimestamp! / 1000)}:R>` : 'Unknown', inline: true },
          { name: 'Member Count', value: member.guild.memberCount.toString(), inline: true },
        ).setTimestamp()] }).catch(() => {});
      }
    }
  },
};
export default event;
