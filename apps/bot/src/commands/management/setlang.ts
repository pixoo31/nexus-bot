import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder()
    .setName('setlang')
    .setDescription('Set the server language')
    .addStringOption(o => o.setName('language').setDescription('Language').setRequired(true).addChoices(
      { name: '🇺🇸 English', value: 'en' },
      { name: '🇸🇦 Arabic', value: 'ar' },
      { name: '🇫🇷 French', value: 'fr' },
    ))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: 'management', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageGuild],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const lang = interaction.options.getString('language', true);
    const langNames: Record<string, string> = { en: '🇺🇸 English', ar: '🇸🇦 Arabic', fr: '🇫🇷 French' };
    await prisma.guild.upsert({ where: { id: interaction.guild!.id }, create: { id: interaction.guild!.id, name: interaction.guild!.name, ownerId: interaction.guild!.ownerId, language: lang }, update: { language: lang } });
    await client.redis.set(`guild:${interaction.guild!.id}:language`, lang, 3600);
    await interaction.reply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Server language set to **${langNames[lang]}**!`)], ephemeral: true });
  },
};
export default command;
