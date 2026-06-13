import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, TextChannel } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
const command: Command = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Bulk delete messages')
    .addIntegerOption(o => o.setName('amount').setDescription('Number of messages to delete (1-100)').setMinValue(1).setMaxValue(100).setRequired(true))
    .addUserOption(o => o.setName('user').setDescription('Only delete messages from this user'))
    .addStringOption(o => o.setName('filter').setDescription('Filter type').addChoices(
      { name: 'All Messages', value: 'all' },
      { name: 'Bots Only', value: 'bots' },
      { name: 'Humans Only', value: 'humans' },
      { name: 'Links Only', value: 'links' },
    ))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageMessages],
  botPermissions: [PermissionFlagsBits.ManageMessages],
  cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const amount = interaction.options.getInteger('amount', true);
    const targetUser = interaction.options.getUser('user');
    const filter = interaction.options.getString('filter') || 'all';
    const channel = interaction.channel as TextChannel;
    let messages = await channel.messages.fetch({ limit: Math.min(amount + 1, 100) });
    messages = messages.filter(m => m.id !== interaction.id);
    if (targetUser) messages = messages.filter(m => m.author.id === targetUser.id);
    if (filter === 'bots') messages = messages.filter(m => m.author.bot);
    if (filter === 'humans') messages = messages.filter(m => !m.author.bot);
    if (filter === 'links') messages = messages.filter(m => /https?:\/\//.test(m.content));
    const toDelete = [...messages.values()].slice(0, amount);
    const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
    const deletable = toDelete.filter(m => m.createdTimestamp > twoWeeksAgo);
    if (!deletable.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`${Emojis.WARNING} No messages to delete (messages older than 14 days can't be bulk deleted).`)] });
    const deleted = await channel.bulkDelete(deletable, true);
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`🗑️ Messages Purged`).addFields(
      { name: 'Deleted', value: `${deleted.size} messages`, inline: true },
      { name: 'Channel', value: `${channel}`, inline: true },
      { name: 'Filter', value: filter, inline: true },
      ...(targetUser ? [{ name: 'User', value: targetUser.tag, inline: true }] : []),
    ).setTimestamp()] });
  },
};
export default command;
