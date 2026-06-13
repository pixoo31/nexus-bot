import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder()
    .setName('reactionrole')
    .setDescription('Create button-based reaction roles')
    .addSubcommand(s => s.setName('create').setDescription('Create a reaction role message')
      .addStringOption(o => o.setName('title').setDescription('Title').setRequired(true))
      .addStringOption(o => o.setName('description').setDescription('Description').setRequired(true))
      .addBooleanOption(o => o.setName('exclusive').setDescription('Only one role at a time')))
    .addSubcommand(s => s.setName('add').setDescription('Add a role button to existing message')
      .addStringOption(o => o.setName('message_id').setDescription('Message ID').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true))
      .addStringOption(o => o.setName('label').setDescription('Button label').setRequired(true))
      .addStringOption(o => o.setName('emoji').setDescription('Button emoji')))
    .addSubcommand(s => s.setName('list').setDescription('List all reaction roles'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  category: 'management', guildOnly: true,
  userPermissions: [PermissionFlagsBits.ManageRoles],
  botPermissions: [PermissionFlagsBits.ManageRoles],
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply({ ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild!.id;
    if (sub === 'create') {
      const title = interaction.options.getString('title', true);
      const description = interaction.options.getString('description', true);
      const exclusive = interaction.options.getBoolean('exclusive') ?? false;
      const embed = new EmbedBuilder().setColor(Colors.PRIMARY).setTitle(title).setDescription(description).setFooter({ text: 'Click a button below to get/remove a role' });
      const msg = await (interaction.channel as any).send({ embeds: [embed] });
      await prisma.reactionRole.create({ data: { guildId, messageId: msg.id, channelId: interaction.channel!.id, type: 'BUTTON', exclusive } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Reaction role panel created! Use \`/reactionrole add\` to add role buttons.`)] });
    } else if (sub === 'add') {
      const messageId = interaction.options.getString('message_id', true);
      const role = interaction.options.getRole('role', true);
      const label = interaction.options.getString('label', true);
      const emoji = interaction.options.getString('emoji');
      const rrPanel = await prisma.reactionRole.findFirst({ where: { guildId, messageId } });
      if (!rrPanel) return interaction.editReply({ content: 'Reaction role panel not found.' });
      await prisma.reactionRoleEntry.create({ data: { reactionRoleId: rrPanel.id, emoji: emoji || '🎭', roleId: role.id, label } });
      const entries = await prisma.reactionRoleEntry.findMany({ where: { reactionRoleId: rrPanel.id } });
      const rows: ActionRowBuilder<ButtonBuilder>[] = [];
      for (let i = 0; i < entries.length; i += 5) {
        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          entries.slice(i, i + 5).map(e => new ButtonBuilder().setCustomId(`rr:${rrPanel.id}:${e.roleId}`).setLabel(e.label || 'Role').setStyle(ButtonStyle.Primary).setEmoji(e.emoji || '🎭'))
        );
        rows.push(row);
      }
      const ch = interaction.guild!.channels.cache.get(rrPanel.channelId);
      if (ch?.isTextBased()) {
        const msg = await (ch as any).messages.fetch(messageId).catch(() => null);
        if (msg) await msg.edit({ components: rows.slice(0, 5) });
      }
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Added **${role.name}** button to reaction role panel!`)] });
    } else {
      const panels = await prisma.reactionRole.findMany({ where: { guildId }, include: { entries: true } });
      if (!panels.length) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription('No reaction role panels found.')] });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.INFO).setTitle('🎭 Reaction Role Panels').setDescription(panels.map(p => `**Message:** ${p.messageId} in <#${p.channelId}>\nRoles: ${p.entries.map(e => `<@&${e.roleId}>`).join(', ') || 'none'}`).join('\n\n'))] });
    }
  },
};
export default command;
