import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';
const command: Command = {
  data: new SlashCommandBuilder().setName('coinflip').setDescription('Flip a coin — heads or tails').addStringOption(o => o.setName('choice').setDescription('Heads or Tails').setRequired(true).addChoices({ name: '🪙 Heads', value: 'heads' }, { name: '🪙 Tails', value: 'tails' })).addIntegerOption(o => o.setName('bet').setDescription('Amount to bet').setMinValue(10).setMaxValue(50000)),
  category: 'games', guildOnly: true, cooldown: 5,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const choice = interaction.options.getString('choice', true); const bet = interaction.options.getInteger('bet'); const result = Math.random() < 0.5 ? 'heads' : 'tails'; const won = choice === result;
    if (bet) {
      const userId = interaction.user.id; const guildId = interaction.guild!.id;
      await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
      const member = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
      if (member.balance < BigInt(bet)) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Insufficient funds!`)] });
      await prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: won ? { increment: BigInt(bet) } : { decrement: BigInt(bet) } } });
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(won ? Colors.SUCCESS : Colors.ERROR).setTitle(`🪙 Coin Flip — ${result.toUpperCase()}`).setDescription(`You chose **${choice}** and the coin landed on **${result}**!\n\n${won ? `${Emojis.SUCCESS} You won ${Emojis.COIN} **${bet.toLocaleString()}**!` : `${Emojis.ERROR} You lost ${Emojis.COIN} **${bet.toLocaleString()}**!`}`).addFields({ name: 'New Balance', value: `${Emojis.COIN} ${(member.balance + (won ? BigInt(bet) : -BigInt(bet))).toLocaleString()}`, inline: true })] });
    } else {
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(won ? Colors.SUCCESS : Colors.WARNING).setTitle(`🪙 Coin Flip — ${result.toUpperCase()}`).setDescription(`You chose **${choice}** — the coin landed on **${result}**! ${won ? '✅ Correct!' : '❌ Wrong!'}`)] });
    }
  },
};
export default command;
