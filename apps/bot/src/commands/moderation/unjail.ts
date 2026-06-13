import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('unjail')
    .setDescription('Release a jailed member')
    .addUserOption(o => o.setName('user').setDescription('Member to unjail').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason for release'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  category: 'moderation',
  guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageRoles],
  botPermissions: [PermissionFlagsBits.ManageRoles],
  cooldown: 3,

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();

    const target = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') || 'Released from jail';

    const result = await client.jailManager.unjailMember(
      interaction.guild!.id,
      target.id,
      interaction.user.id,
      reason,
    );

    if (!result.success) {
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} ${result.error}`)] });
    }

    await interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setColor(Colors.SUCCESS)
          .setTitle(`🔓 Member Unjailed`)
          .setThumbnail(target.displayAvatarURL())
          .addFields(
            { name: 'Member', value: `${target.tag} (${target.id})`, inline: true },
            { name: 'Moderator', value: `${interaction.user.tag}`, inline: true },
            { name: 'Reason', value: reason, inline: false },
            { name: 'Case', value: `#${result.caseNumber}`, inline: true },
          )
          .setTimestamp(),
      ],
    });
  },
};

export default command;
