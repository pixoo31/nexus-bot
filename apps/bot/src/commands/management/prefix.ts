import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('prefix')
    .setDescription('View or change the server prefix')
    .addSubcommand(s => s.setName('set').setDescription('Set a new prefix').addStringOption(o => o.setName('prefix').setDescription('New prefix (1-5 chars)').setRequired(true)))
    .addSubcommand(s => s.setName('reset').setDescription('Reset prefix to default (!)'))
    .addSubcommand(s => s.setName('view').setDescription('View current prefix'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: 'management',
  guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageGuild],

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild!.id;

    if (sub === 'view') {
      const prefix = await client.getGuildPrefix(guildId);
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setDescription(`Current prefix: \`${prefix}\``)] });
    }

    if (sub === 'reset') {
      await prisma.guild.update({ where: { id: guildId }, data: { prefix: '!' } });
      await client.redis.del(`guild:${guildId}:prefix`);
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Prefix reset to \`!\``)] });
    }

    if (sub === 'set') {
      const newPrefix = interaction.options.getString('prefix', true).trim();
      if (newPrefix.length < 1 || newPrefix.length > 5) {
        return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Prefix must be 1–5 characters.`)] });
      }
      await prisma.guild.upsert({
        where: { id: guildId },
        create: { id: guildId, name: interaction.guild!.name, ownerId: interaction.guild!.ownerId, prefix: newPrefix },
        update: { prefix: newPrefix },
      });
      await client.redis.del(`guild:${guildId}:prefix`);
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Prefix updated to \`${newPrefix}\``)] });
    }
  },
};

export default command;
