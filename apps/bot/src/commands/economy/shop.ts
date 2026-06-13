import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('shop')
    .setDescription('Browse and buy items from the server shop')
    .addSubcommand(s => s.setName('browse').setDescription('Browse the shop'))
    .addSubcommand(s => s.setName('buy').setDescription('Buy an item').addStringOption(o => o.setName('item_id').setDescription('Item ID').setRequired(true)).addIntegerOption(o => o.setName('quantity').setDescription('How many to buy').setMinValue(1).setMaxValue(100))),
  category: 'economy', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild!.id;

    if (sub === 'browse') {
      const items = await prisma.economyItem.findMany({ where: { guildId, active: true }, take: 15 });
      if (!items.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`${Emojis.WARNING} The shop is empty. Admins can add items with \`/shop add\`.`)] });
      const embed = new EmbedBuilder().setColor(Colors.ECONOMY).setTitle(`🛍️ ${interaction.guild!.name} Shop`).setDescription(items.map(i => `**${i.emoji || '🔹'} ${i.name}** — ${Emojis.COIN} ${i.price.toLocaleString()}\n*${i.description || 'No description'}*${i.stock !== null ? ` • Stock: ${i.stock}` : ''}`).join('\n\n')).setFooter({ text: 'Use /shop buy <item_id> to purchase' });
      await interaction.editReply({ embeds: [embed] });
    } else if (sub === 'buy') {
      const itemId = interaction.options.getString('item_id', true);
      const qty = interaction.options.getInteger('quantity') ?? 1;
      const item = await prisma.economyItem.findFirst({ where: { id: itemId, guildId, active: true } });
      if (!item) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Item not found.`)] });
      if (item.stock !== null && item.stock < qty) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Only **${item.stock}** left in stock.`)] });
      const totalCost = item.price * BigInt(qty);
      await prisma.user.upsert({ where: { id: interaction.user.id }, create: { id: interaction.user.id, username: interaction.user.username }, update: {} });
      const member = await prisma.member.upsert({ where: { userId_guildId: { userId: interaction.user.id, guildId } }, create: { userId: interaction.user.id, guildId }, update: {} });
      if (member.balance < totalCost) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Insufficient funds! You need ${Emojis.COIN} **${totalCost.toLocaleString()}** but have ${Emojis.COIN} **${member.balance.toLocaleString()}**.`)] });
      await prisma.$transaction([
        prisma.member.update({ where: { userId_guildId: { userId: interaction.user.id, guildId } }, data: { balance: { decrement: totalCost } } }),
        prisma.inventoryItem.upsert({ where: { memberId_itemId: { memberId: member.id, itemId: item.id } }, create: { memberId: member.id, itemId: item.id, quantity: qty }, update: { quantity: { increment: qty } } }),
        ...(item.stock !== null ? [prisma.economyItem.update({ where: { id: item.id }, data: { stock: { decrement: qty } } })] : []),
      ]);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`${Emojis.SUCCESS} Purchase Successful!`).addFields({ name: 'Item', value: `${item.emoji || '🔹'} ${item.name} x${qty}`, inline: true }, { name: 'Cost', value: `${Emojis.COIN} ${totalCost.toLocaleString()}`, inline: true }, { name: 'Remaining Balance', value: `${Emojis.COIN} ${(member.balance - totalCost).toLocaleString()}`, inline: true })] });
    }
  },
};
export default command;
