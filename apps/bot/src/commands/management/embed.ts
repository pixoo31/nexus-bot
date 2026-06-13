import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
const command: Command = {
  data: new SlashCommandBuilder()
    .setName('embed')
    .setDescription('Create and send a custom embed')
    .addStringOption(o => o.setName('title').setDescription('Embed title').setRequired(true))
    .addStringOption(o => o.setName('description').setDescription('Embed description').setRequired(true))
    .addStringOption(o => o.setName('color').setDescription('Hex color (e.g. #5865F2)'))
    .addStringOption(o => o.setName('image').setDescription('Image URL'))
    .addStringOption(o => o.setName('thumbnail').setDescription('Thumbnail URL'))
    .addStringOption(o => o.setName('footer').setDescription('Footer text'))
    .addChannelOption(o => o.setName('channel').setDescription('Channel to send to (defaults to current)'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  category: 'management', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageMessages],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const title = interaction.options.getString('title', true);
    const description = interaction.options.getString('description', true);
    const color = interaction.options.getString('color') || '#5865F2';
    const image = interaction.options.getString('image');
    const thumbnail = interaction.options.getString('thumbnail');
    const footer = interaction.options.getString('footer');
    const targetChannel = interaction.options.getChannel('channel') ?? interaction.channel;
    const channel = interaction.guild!.channels.cache.get(targetChannel!.id);
    if (!channel?.isTextBased()) return interaction.editReply({ content: 'Invalid channel.' });
    const hexColor = /^#?[0-9A-Fa-f]{6}$/.test(color.replace('#', '')) ? color as `#${string}` : '#5865F2';
    const embed = new EmbedBuilder().setColor(hexColor).setTitle(title).setDescription(description);
    if (image) embed.setImage(image);
    if (thumbnail) embed.setThumbnail(thumbnail);
    if (footer) embed.setFooter({ text: footer });
    embed.setTimestamp();
    await (channel as any).send({ embeds: [embed] });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Embed sent to ${channel}!`)] });
  },
};
export default command;
