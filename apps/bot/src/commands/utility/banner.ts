import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
const command: Command = {
  data: new SlashCommandBuilder().setName('banner').setDescription('Get a user\'s banner').addUserOption(o => o.setName('user').setDescription('Target user')),
  category: 'utility', cooldown: 3,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const target = interaction.options.getUser('user') ?? interaction.user;
    const fetched = await client.users.fetch(target.id, { force: true });
    const bannerUrl = fetched.bannerURL({ size: 4096 });
    if (!bannerUrl) return interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription(`${Emojis.WARNING} **${target.username}** has no banner.`)], ephemeral: true });
    await interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.PRIMARY).setTitle(`🖼️ ${target.username}'s Banner`).setImage(bannerUrl)] });
  },
};
export default command;
