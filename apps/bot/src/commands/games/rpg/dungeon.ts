import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const ENEMIES = [
  { name: 'Goblin', hp: 30, atk: 8, def: 2, xp: 50, gold: 25, emoji: '👺' },
  { name: 'Skeleton', hp: 45, atk: 12, def: 5, xp: 80, gold: 40, emoji: '💀' },
  { name: 'Orc', hp: 70, atk: 18, def: 8, xp: 120, gold: 60, emoji: '👹' },
  { name: 'Dragon', hp: 150, atk: 35, def: 15, xp: 300, gold: 200, emoji: '🐉' },
];

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('dungeon')
    .setDescription('Enter the dungeon for adventure')
    .addSubcommand(s => s.setName('explore').setDescription('Explore the dungeon'))
    .addSubcommand(s => s.setName('stats').setDescription('View your RPG stats')),
  category: 'games', guildOnly: true, cooldown: 10,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const sub = interaction.options.getSubcommand();
    const userId = interaction.user.id;
    const guildId = interaction.guild!.id;

    await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
    let stats = await prisma.gameStats.findUnique({ where: { memberId: member.id } });
    if (!stats) stats = await prisma.gameStats.create({ data: { memberId: member.id } });

    if (sub === 'stats') {
      const hpBar = `${'❤️'.repeat(Math.ceil(stats.rpgHp / 10))}${'🖤'.repeat(Math.max(0, Math.ceil((stats.rpgMaxHp - stats.rpgHp) / 10)))}`;
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.GAMES).setTitle(`⚔️ ${interaction.user.username}'s Hero`).addFields(
        { name: '❤️ HP', value: `${stats.rpgHp}/${stats.rpgMaxHp} ${hpBar}`, inline: false },
        { name: '📊 Level', value: `${stats.rpgLevel}`, inline: true },
        { name: '⚔️ Attack', value: `${stats.rpgAtk}`, inline: true },
        { name: '🛡️ Defense', value: `${stats.rpgDef}`, inline: true },
        { name: '💰 Gold', value: stats.rpgGold.toLocaleString(), inline: true },
        { name: '✨ XP', value: `${stats.rpgXp}`, inline: true },
        { name: '🏆 Games Won', value: `${stats.gamesWon}`, inline: true },
      )] });
    }

    if (stats.rpgHp <= 0) {
      await prisma.gameStats.update({ where: { memberId: member.id }, data: { rpgHp: Math.floor(stats.rpgMaxHp * 0.5) } });
      return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription('💀 You were unconscious! You\'ve been healed to 50% HP. Try again!')] });
    }

    const enemy = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
    let playerHp = stats.rpgHp;
    let enemyHp = enemy.hp;
    const battleLog: string[] = [];

    const battleEmbed = () => new EmbedBuilder()
      .setColor(Colors.GAMES)
      .setTitle(`⚔️ Dungeon Battle!`)
      .setDescription(`**${interaction.user.username}** vs **${enemy.emoji} ${enemy.name}**`)
      .addFields(
        { name: '❤️ Your HP', value: `${playerHp}/${stats!.rpgMaxHp}`, inline: true },
        { name: `${enemy.emoji} Enemy HP`, value: `${enemyHp}/${enemy.hp}`, inline: true },
        { name: '📜 Battle Log', value: battleLog.slice(-5).join('\n') || 'Battle begins!', inline: false },
      );

    const makeButtons = (disabled = false) => new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId('rpg_attack').setLabel('⚔️ Attack').setStyle(ButtonStyle.Danger).setDisabled(disabled),
      new ButtonBuilder().setCustomId('rpg_flee').setLabel('🏃 Flee').setStyle(ButtonStyle.Secondary).setDisabled(disabled),
    );

    const msg = await interaction.editReply({ embeds: [battleEmbed()], components: [makeButtons()] });
    const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, filter: b => b.user.id === userId, time: 120000 });

    collector.on('collect', async btn => {
      await btn.deferUpdate();
      if (btn.customId === 'rpg_flee') {
        collector.stop('fled');
        await btn.editReply({ embeds: [new EmbedBuilder().setColor(Colors.WARNING).setDescription('🏃 You fled from battle!')], components: [makeButtons(true)] });
        return;
      }

      // Player attacks
      const playerDmg = Math.max(1, stats!.rpgAtk - enemy.def + Math.floor(Math.random() * 5));
      enemyHp -= playerDmg;
      battleLog.push(`⚔️ You dealt **${playerDmg}** damage!`);

      if (enemyHp <= 0) {
        collector.stop('win');
        const xpGain = enemy.xp;
        const goldGain = enemy.gold;
        const newXp = Number(stats!.rpgXp) + xpGain;
        const levelUp = newXp >= stats!.rpgLevel * 100;
        await prisma.gameStats.update({ where: { memberId: member.id }, data: { rpgHp: playerHp, rpgXp: { increment: xpGain }, rpgGold: { increment: BigInt(goldGain) }, gamesPlayed: { increment: 1 }, gamesWon: { increment: 1 }, totalEarnings: { increment: BigInt(goldGain) }, ...(levelUp ? { rpgLevel: { increment: 1 }, rpgMaxHp: { increment: 10 }, rpgAtk: { increment: 2 }, rpgDef: { increment: 1 } } : {}) } });
        await btn.editReply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setTitle(`🎉 Victory!`).setDescription(`You defeated the **${enemy.name}**!\n\n+${xpGain} XP | +${goldGain} Gold${levelUp ? '\n\n⬆️ **LEVEL UP!**' : ''}`).addFields({ name: '❤️ HP Remaining', value: `${playerHp}/${stats!.rpgMaxHp}`, inline: true })], components: [makeButtons(true)] });
        return;
      }

      // Enemy attacks
      const enemyDmg = Math.max(1, enemy.atk - stats!.rpgDef + Math.floor(Math.random() * 4));
      playerHp -= enemyDmg;
      battleLog.push(`💥 ${enemy.emoji} dealt **${enemyDmg}** damage!`);

      if (playerHp <= 0) {
        playerHp = 0;
        collector.stop('lose');
        await prisma.gameStats.update({ where: { memberId: member.id }, data: { rpgHp: 0, gamesPlayed: { increment: 1 }, gamesLost: { increment: 1 } } });
        await btn.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setTitle('💀 Defeated!').setDescription(`You were defeated by the **${enemy.name}**! Rest to recover HP.`)], components: [makeButtons(true)] });
        return;
      }

      await btn.editReply({ embeds: [battleEmbed()], components: [makeButtons()] });
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') { await interaction.editReply({ components: [makeButtons(true)] }).catch(() => {}); }
      if (!['win', 'lose', 'fled'].includes(reason)) {
        await prisma.gameStats.update({ where: { memberId: member.id }, data: { rpgHp: playerHp } }).catch(() => {});
      }
    });
  },
};
export default command;
