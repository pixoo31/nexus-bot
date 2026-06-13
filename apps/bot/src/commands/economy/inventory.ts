import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('inventory').setDescription('View your inventory').addUserOption(o => o.setName('user').setDescription('User to check')),
  category: 'economy', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const target = interaction.options.getUser('user') ?? interaction.user;
    const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: target.id }, create: { id: target.id, username: target.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId: target.id, guildId } }, create: { userId: target.id, guildId }, update: {} });
    const items = await prisma.inventoryItem.findMany({ where: { memberId: member.id }, include: { item: true }, take: 20 });
    if (!items.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`${target.username}'s inventory is empty.`)] });
    const lines = items.map(i => `${i.item.emoji || '🔹'} **${i.item.name}** x${i.quantity}${i.equipped ? ' *(equipped)*' : ''}`);
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ECONOMY).setTitle(`🎒 ${target.username}'s Inventory`).setDescription(lines.join('\n')).setThumbnail(target.displayAvatarURL()).setFooter({ text: `${items.length} unique items` })] });
  },
};
export default command;
