import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors } from '../../config/constants';
const command: Command = {
  data: new SlashCommandBuilder().setName('avatar').setDescription('Get a user\'s avatar').addUserOption(o => o.setName('user').setDescription('Target user')),
  category: 'utility', cooldown: 3,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const target = interaction.options.getUser('user') ?? interaction.user;
    const url = target.displayAvatarURL({ size: 4096 });
    await interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.PRIMARY).setTitle(`🖼️ ${target.username}'s Avatar`).setImage(url).addFields({ name: 'Links', value: `[PNG](${target.displayAvatarURL({ size: 4096, extension: 'png' })}) | [WEBP](${target.displayAvatarURL({ size: 4096, extension: 'webp' })}) | [JPEG](${target.displayAvatarURL({ size: 4096, extension: 'jpg' })})` })] });
  },
};
export default command;
