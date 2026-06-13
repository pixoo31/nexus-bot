import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, TextChannel, PermissionsBitField } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Lock or unlock a channel')
    .addSubcommand(s => s.setName('channel').setDescription('Lock a channel').addChannelOption(o => o.setName('channel').setDescription('Channel to lock')).addStringOption(o => o.setName('reason').setDescription('Reason')))
    .addSubcommand(s => s.setName('unlock').setDescription('Unlock a channel').addChannelOption(o => o.setName('channel').setDescription('Channel to unlock')))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  category: 'moderation', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageChannels],
  botPermissions: [PermissionFlagsBits.ManageChannels],
  cooldown: 3,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const sub = interaction.options.getSubcommand();
    const channel = (interaction.options.getChannel('channel') ?? interaction.channel) as TextChannel;
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const everyone = interaction.guild!.roles.everyone;

    if (sub === 'channel') {
      await channel.permissionOverwrites.edit(everyone, { SendMessages: false }, { reason: `[${interaction.user.tag}] ${reason}` });
      await interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setTitle(`🔒 Channel Locked`).setDescription(`${channel} has been locked.\n**Reason:** ${reason}`)], ephemeral: true });
      await channel.send({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`🔒 This channel has been locked by ${interaction.user}. Reason: ${reason}`)] });
    } else {
      await channel.permissionOverwrites.edit(everyone, { SendMessages: null });
      await interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`🔓 Channel Unlocked`).setDescription(`${channel} has been unlocked.`)], ephemeral: true });
      await channel.send({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`🔓 This channel has been unlocked by ${interaction.user}.`)] });
    }
  },
};
export default command;
