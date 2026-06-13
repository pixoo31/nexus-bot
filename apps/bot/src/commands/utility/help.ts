import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ComponentType } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';

const CATEGORIES: Record<string, { label: string; emoji: string; description: string }> = {
  moderation: { label: 'Moderation', emoji: '🛡️', description: 'Ban, kick, mute, warn, automod and more' },
  management: { label: 'Management', emoji: '⚙️', description: 'Welcome, logs, autoroles, verification' },
  music: { label: 'Music', emoji: '🎵', description: 'Play, queue, filters, lyrics and DJ controls' },
  economy: { label: 'Economy', emoji: '💰', description: 'Balance, shop, daily, work, rob and more' },
  leveling: { label: 'Leveling', emoji: '📈', description: 'Rank, leaderboard, XP and level rewards' },
  tickets: { label: 'Tickets', emoji: '🎫', description: 'Support ticket system with panels' },
  giveaways: { label: 'Giveaways', emoji: '🎉', description: 'Create and manage server giveaways' },
  games: { label: 'Games', emoji: '🎮', description: 'Blackjack, slots, trivia, RPG and more' },
  ai: { label: 'AI', emoji: '🤖', description: 'AI chat, trivia generator, story creator' },
  utility: { label: 'Utility', emoji: '🔧', description: 'Info, polls, reminders, AFK and more' },
};

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('View all commands and features')
    .addStringOption(o => o.setName('category').setDescription('Specific category').addChoices(...Object.entries(CATEGORIES).map(([v, c]) => ({ name: `${c.emoji} ${c.label}`, value: v })))),
  category: 'utility', cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    const category = interaction.options.getString('category');

    if (category) {
      const cat = CATEGORIES[category];
      const cmds = [...client.commands.values()].filter(c => c.category === category);
      const embed = new EmbedBuilder()
        .setColor(Colors.PRIMARY)
        .setTitle(`${cat.emoji} ${cat.label} Commands`)
        .setDescription(cat.description)
        .addFields(cmds.map(c => ({ name: `/${(c.data as any).name}`, value: (c.data as any).description || 'No description', inline: true })));
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setColor(Colors.PRIMARY)
      .setTitle('🤖 Nexus Bot — Help')
      .setDescription('The ultimate all-in-one Discord bot!\nSelect a category below to see its commands.')
      .addFields(Object.entries(CATEGORIES).map(([, c]) => ({ name: `${c.emoji} ${c.label}`, value: c.description, inline: true })))
      .addFields({ name: `${Emojis.PREMIUM} Premium`, value: 'Unlock more features at nexusbot.gg/premium', inline: false })
      .setFooter({ text: `${client.commands.size} commands loaded • nexusbot.gg` })
      .setThumbnail(client.user?.displayAvatarURL() ?? null);

    const menu = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('help_category')
        .setPlaceholder('Select a category...')
        .addOptions(Object.entries(CATEGORIES).map(([v, c]) => ({ label: c.label, description: c.description.slice(0, 50), value: v, emoji: c.emoji })))
    );

    const msg = await interaction.reply({ embeds: [embed], components: [menu], ephemeral: true });
    const collector = msg.createMessageComponentCollector({ componentType: ComponentType.StringSelect, time: 60000 });

    collector.on('collect', async sel => {
      const cat = CATEGORIES[sel.values[0]];
      const cmds = [...client.commands.values()].filter(c => c.category === sel.values[0]);
      await sel.update({ embeds: [new EmbedBuilder().setColor(Colors.PRIMARY).setTitle(`${cat.emoji} ${cat.label} Commands`).setDescription(cat.description).addFields(cmds.map(c => ({ name: `/${(c.data as any).name}`, value: (c.data as any).description || 'No description', inline: true })))], components: [menu] });
    });
  },
};
export default command;
