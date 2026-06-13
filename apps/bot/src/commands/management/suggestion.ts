import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('suggest').setDescription('Submit a suggestion').addStringOption(o => o.setName('suggestion').setDescription('Your suggestion').setRequired(true)),
  category: 'management', guildOnly: true, cooldown: 60,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const content = interaction.options.getString('suggestion', true); const guildId = interaction.guild!.id;
    const config = await prisma.guildConfig.findUnique({ where: { guildId } });
    if (!config?.suggestionChannel) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Suggestions are not set up. An admin needs to configure a suggestion channel.`)] });
    const channel = interaction.guild!.channels.cache.get(config.suggestionChannel);
    if (!channel?.isTextBased()) return interaction.editReply({ content: 'Suggestion channel not found.' });
    const suggestion = await prisma.suggestion.create({ data: { guildId, channelId: config.suggestionChannel, authorId: interaction.user.id, content } });
    const voteRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId(`suggest:up:${suggestion.id}`).setLabel('👍 Upvote').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(`suggest:down:${suggestion.id}`).setLabel('👎 Downvote').setStyle(ButtonStyle.Danger),
    );
    const embed = new EmbedBuilder().setColor(Colors.PRIMARY).setTitle('💡 New Suggestion').setDescription(content).addFields({ name: 'Author', value: `${interaction.user.tag}`, inline: true }, { name: 'Status', value: '⏳ Pending', inline: true }, { name: '👍 Upvotes', value: '0', inline: true }, { name: '👎 Downvotes', value: '0', inline: true }).setTimestamp();
    const msg = await (channel as any).send({ embeds: [embed], components: [voteRow] });
    await prisma.suggestion.update({ where: { id: suggestion.id }, data: { messageId: msg.id } });
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Your suggestion has been submitted!`)] });
  },
};
export default command;
