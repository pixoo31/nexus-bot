import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
import ms from 'ms';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Manage giveaways')
    .addSubcommand((sub) =>
      sub
        .setName('start')
        .setDescription('Start a new giveaway')
        .addStringOption((o) =>
          o.setName('prize').setDescription('Prize to give away').setRequired(true)
        )
        .addStringOption((o) =>
          o.setName('duration').setDescription('Duration (e.g. 1d, 12h, 30m)').setRequired(true)
        )
        .addIntegerOption((o) =>
          o.setName('winners').setDescription('Number of winners').setMinValue(1).setMaxValue(20)
        )
        .addStringOption((o) =>
          o.setName('description').setDescription('Giveaway description')
        )
        .addChannelOption((o) =>
          o.setName('channel').setDescription('Channel to post in')
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('end')
        .setDescription('End a giveaway early')
        .addStringOption((o) =>
          o.setName('message_id').setDescription('Message ID of the giveaway').setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('reroll')
        .setDescription('Reroll giveaway winners')
        .addStringOption((o) =>
          o.setName('message_id').setDescription('Message ID of the giveaway').setRequired(true)
        )
    ),
  category: 'giveaways',
  guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageEvents],

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'start') {
      await interaction.deferReply({ ephemeral: true });

      const prize = interaction.options.getString('prize', true);
      const durationStr = interaction.options.getString('duration', true);
      const winners = interaction.options.getInteger('winners') ?? 1;
      const description = interaction.options.getString('description');
      const targetChannel =
        interaction.options.getChannel('channel') ?? interaction.channel;

      const duration = ms(durationStr);
      if (!duration || duration < 10000 || duration > ms('30d')) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(Colors.ERROR)
              .setDescription(`${Emojis.ERROR} Invalid duration. Use formats like \`1d\`, \`12h\`, \`30m\`. (10s–30d)`),
          ],
        });
      }

      const endsAt = new Date(Date.now() + duration);
      const channel = interaction.guild!.channels.cache.get(targetChannel!.id);
      if (!channel?.isTextBased()) {
        return interaction.editReply({ content: 'Invalid channel.' });
      }

      const entryButton = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('giveaway_enter')
          .setLabel('Enter Giveaway')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('🎉')
      );

      const embed = new EmbedBuilder()
        .setColor(Colors.GIVEAWAY)
        .setTitle(`🎉 GIVEAWAY — ${prize}`)
        .setDescription(
          [
            description || '',
            '',
            `**Winners:** ${winners}`,
            `**Ends:** <t:${Math.floor(endsAt.getTime() / 1000)}:R>`,
            `**Hosted by:** ${interaction.user}`,
            '',
            '> Click the button below to enter!',
          ]
            .join('\n')
            .trim()
        )
        .addFields({ name: '👥 Entries', value: '0', inline: true })
        .setFooter({ text: `Ends at` })
        .setTimestamp(endsAt);

      const msg = await channel.send({ embeds: [embed], components: [entryButton] });

      // Save to DB
      await prisma.giveaway.create({
        data: {
          guildId: interaction.guild!.id,
          channelId: channel.id,
          messageId: msg.id,
          hostId: interaction.user.id,
          prize,
          winners,
          description,
          endsAt,
        },
      });

      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.SUCCESS)
            .setDescription(`${Emojis.SUCCESS} Giveaway started in ${channel}!`),
        ],
      });
    } else if (sub === 'end') {
      await interaction.deferReply({ ephemeral: true });
      const messageId = interaction.options.getString('message_id', true);

      const giveaway = await prisma.giveaway.findFirst({
        where: { messageId, guildId: interaction.guild!.id, active: true },
        include: { entries: true },
      });

      if (!giveaway) {
        return interaction.editReply({ content: 'Giveaway not found or already ended.' });
      }

      await client.giveaways.endGiveaway(giveaway.id);
      await interaction.editReply({ content: `${Emojis.SUCCESS} Giveaway ended!` });
    } else if (sub === 'reroll') {
      await interaction.deferReply({ ephemeral: true });
      const messageId = interaction.options.getString('message_id', true);

      const giveaway = await prisma.giveaway.findFirst({
        where: { messageId, guildId: interaction.guild!.id, active: false },
        include: { entries: true },
      });

      if (!giveaway || giveaway.entries.length === 0) {
        return interaction.editReply({ content: 'No entries to reroll.' });
      }

      await client.giveaways.rerollGiveaway(giveaway.id);
      await interaction.editReply({ content: `${Emojis.SUCCESS} Winners rerolled!` });
    }
  },
};

export default command;
