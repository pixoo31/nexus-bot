import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '🍀', '⭐', '💎', '7️⃣'];
const WEIGHTS =  [20,   18,   15,   12,   10,   8,    5,    3]; // lower weight = rarer
const PAYOUTS: Record<string, number> = { '🍒': 2, '🍋': 2.5, '🍊': 3, '🍇': 4, '🍀': 5, '⭐': 7, '💎': 15, '7️⃣': 50 };

function spin(): string {
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  const rand = Math.random() * total;
  let cum = 0;
  for (let i = 0; i < SYMBOLS.length; i++) { cum += WEIGHTS[i]; if (rand < cum) return SYMBOLS[i]; }
  return SYMBOLS[0];
}

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('slots')
    .setDescription('Play the slot machine')
    .addIntegerOption(o => o.setName('bet').setDescription('Amount to bet').setMinValue(10).setMaxValue(50000).setRequired(true)),
  category: 'games', guildOnly: true, cooldown: 8,
  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();
    const bet = interaction.options.getInteger('bet', true);
    const userId = interaction.user.id;
    const guildId = interaction.guild!.id;
    await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: interaction.user.username }, update: {} });
    const member = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
    if (member.balance < BigInt(bet)) return interaction.editReply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`${Emojis.ERROR} Insufficient funds! You have ${Emojis.COIN} **${member.balance.toLocaleString()}**`)] });

    const reels = [spin(), spin(), spin()];
    const display = `[ ${reels.join(' | ')} ]`;

    let multiplier = 0;
    let resultMsg = '';

    if (reels[0] === reels[1] && reels[1] === reels[2]) {
      multiplier = PAYOUTS[reels[0]];
      resultMsg = `🎉 **JACKPOT!** Three ${reels[0]} — ${multiplier}x!`;
    } else if (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]) {
      multiplier = 1.5;
      resultMsg = '✨ **Two of a kind!** 1.5x!';
    } else {
      multiplier = 0;
      resultMsg = '😢 No match. Better luck next time!';
    }

    const payout = multiplier > 0 ? Math.floor(bet * multiplier) : 0;
    const net = payout - bet;
    await prisma.member.update({ where: { userId_guildId: { userId, guildId } }, data: { balance: { increment: BigInt(net) } } });

    const embed = new EmbedBuilder()
      .setColor(multiplier >= 5 ? Colors.PREMIUM : multiplier > 0 ? Colors.SUCCESS : Colors.ERROR)
      .setTitle('🎰 Slot Machine')
      .setDescription(`${display}\n\n${resultMsg}`)
      .addFields(
        { name: 'Bet', value: `${Emojis.COIN} ${bet.toLocaleString()}`, inline: true },
        { name: 'Payout', value: `${Emojis.COIN} ${payout.toLocaleString()}`, inline: true },
        { name: net >= 0 ? '📈 Profit' : '📉 Loss', value: `${Emojis.COIN} ${Math.abs(net).toLocaleString()}`, inline: true },
        { name: 'Balance', value: `${Emojis.COIN} ${(member.balance + BigInt(net)).toLocaleString()}`, inline: true },
      );
    await interaction.editReply({ embeds: [embed] });
  },
};
export default command;
