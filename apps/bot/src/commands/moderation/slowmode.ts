import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, TextChannel } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Set channel slowmode')
    .addIntegerOption(o => o.setName('seconds').setDescription('Slowmode in seconds (0 to disable)').setMinValue(0).setMaxValue(21600).setRequired(true))
    .addChannelOption(o => o.setName('channel').setDescription('Target channel (defaults to current)'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageChannels],
  botPermissions: [PermissionFlagsBits.ManageChannels],
  cooldown: 3,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const seconds = interaction.options.getInteger('seconds', true);
    const targetChannel = (interaction.options.getChannel('channel') ?? interaction.channel) as TextChannel;
    await targetChannel.setRateLimitPerUser(seconds, `[${interaction.user.tag}] Slowmode set`);
    const msg = seconds === 0 ? `Slowmode disabled in ${targetChannel}` : `Slowmode set to **${seconds}s** in ${targetChannel}`;
    await interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} ${msg}`)], ephemeral: true });
  },
};
export default command;
