import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('suggestion').setDescription('Manage suggestions')
    .addSubcommand(s => s.setName('approve').setDescription('Approve a suggestion').addStringOption(o => o.setName('id').setDescription('Suggestion ID').setRequired(true)).addStringOption(o => o.setName('response').setDescription('Response message')))
    .addSubcommand(s => s.setName('deny').setDescription('Deny a suggestion').addStringOption(o => o.setName('id').setDescription('Suggestion ID').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('Denial reason'))),
  category: 'management', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const id = interaction.options.getString('id', true);
    const response = interaction.options.getString('response') || interaction.options.getString('reason') || 'No response provided';
    const suggestion = await prisma.suggestion.findFirst({ where: { guildId: interaction.guild!.id, id: { startsWith: id } } });
    if (!suggestion) return interaction.editReply({ content: 'Suggestion not found.' });
    const status = sub === 'approve' ? 'APPROVED' : 'DENIED';
    await prisma.suggestion.update({ where: { id: suggestion.id }, data: { status: status as any, response } });
    if (suggestion.messageId) {
      const ch = interaction.guild!.channels.cache.get(suggestion.channelId);
      if (ch?.isTextBased()) {
        const msg = await (ch as any).messages.fetch(suggestion.messageId).catch(() => null);
        if (msg) {
          const embed = new EmbedBuilder().setColor(status === 'APPROVED' ? Colors.SUCCESS : Colors.ERROR).setTitle(`💡 Suggestion — ${status}`).setDescription(suggestion.content).addFields({ name: 'Author', value: `<@${suggestion.authorId}>`, inline: true }, { name: 'Status', value: status === 'APPROVED' ? '✅ Approved' : '❌ Denied', inline: true }, { name: 'Response', value: response }).setTimestamp();
          await msg.edit({ embeds: [embed], components: [] }).catch(() => {});
        }
      }
    }
    await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Suggestion **${status.toLowerCase()}**.`)] });
  },
};
export default command;
