import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  ButtonInteraction,
} from 'discord.js';
import { Command } from '../../types/Command';
import { NexusClient } from '../../structures/NexusClient';
import { Colors, Emojis } from '../../config/constants';
import { prisma } from '@nexus/database';

type Suit = '♠' | '♥' | '♦' | '♣';
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface Card {
  suit: Suit;
  rank: Rank;
}

function createDeck(): Card[] {
  const suits: Suit[] = ['♠', '♥', '♦', '♣'];
  const ranks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const deck: Card[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ suit, rank });
    }
  }
  return deck.sort(() => Math.random() - 0.5);
}

function cardValue(card: Card): number {
  if (['J', 'Q', 'K'].includes(card.rank)) return 10;
  if (card.rank === 'A') return 11;
  return parseInt(card.rank);
}

function handValue(hand: Card[]): number {
  let value = hand.reduce((sum, c) => sum + cardValue(c), 0);
  let aces = hand.filter((c) => c.rank === 'A').length;
  while (value > 21 && aces > 0) {
    value -= 10;
    aces--;
  }
  return value;
}

function renderHand(hand: Card[], hideSecond = false): string {
  return hand
    .map((c, i) => (i === 1 && hideSecond ? '🂠' : `${c.rank}${c.suit}`))
    .join(' ');
}

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('blackjack')
    .setDescription('Play a game of blackjack')
    .addIntegerOption((o) =>
      o
        .setName('bet')
        .setDescription('Amount to bet')
        .setMinValue(10)
        .setMaxValue(100000)
        .setRequired(true)
    ),
  category: 'games',
  guildOnly: true,
  cooldown: 10,

  async execute(interaction: ChatInputCommandInteraction, client: NexusClient) {
    await interaction.deferReply();

    const bet = interaction.options.getInteger('bet', true);
    const userId = interaction.user.id;
    const guildId = interaction.guild!.id;

    await prisma.user.upsert({
      where: { id: userId },
      create: { id: userId, username: interaction.user.username },
      update: {},
    });

    const member = await prisma.member.upsert({
      where: { userId_guildId: { userId, guildId } },
      create: { userId, guildId },
      update: {},
    });

    if (member.balance < BigInt(bet)) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(Colors.ERROR)
            .setDescription(
              `${Emojis.ERROR} Insufficient funds! You have ${Emojis.COIN} **${member.balance.toLocaleString()}**`
            ),
        ],
      });
    }

    const deck = createDeck();
    const playerHand: Card[] = [deck.pop()!, deck.pop()!];
    const dealerHand: Card[] = [deck.pop()!, deck.pop()!];

    const buildEmbed = (
      status: 'playing' | 'win' | 'lose' | 'push' | 'blackjack',
      finalDealerHand = false
    ) => {
      const pValue = handValue(playerHand);
      const dValue = handValue(dealerHand);

      const statusMessages = {
        playing: '🎮 Your turn!',
        win: `🎉 You win **${Emojis.COIN} ${bet.toLocaleString()}**!`,
        lose: `💸 You lose **${Emojis.COIN} ${bet.toLocaleString()}**!`,
        push: '🤝 Push! Bet returned.',
        blackjack: `🃏 Blackjack! You win **${Emojis.COIN} ${Math.floor(bet * 1.5).toLocaleString()}**!`,
      };

      const colors = {
        playing: Colors.INFO,
        win: Colors.SUCCESS,
        lose: Colors.ERROR,
        push: Colors.WARNING,
        blackjack: Colors.PREMIUM,
      };

      return new EmbedBuilder()
        .setColor(colors[status])
        .setTitle(`${Emojis.GAMES} Blackjack — Bet: ${Emojis.COIN} ${bet.toLocaleString()}`)
        .addFields(
          {
            name: `Dealer's Hand (${finalDealerHand ? dValue : '?'})`,
            value: renderHand(dealerHand, !finalDealerHand),
            inline: false,
          },
          {
            name: `Your Hand (${pValue})`,
            value: renderHand(playerHand),
            inline: false,
          }
        )
        .setDescription(statusMessages[status])
        .setFooter({ text: `Balance: ${Emojis.COIN} ${member.balance.toLocaleString()}` });
    };

    const makeButtons = (disabled = false) =>
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('bj_hit')
          .setLabel('Hit')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(disabled),
        new ButtonBuilder()
          .setCustomId('bj_stand')
          .setLabel('Stand')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabled),
        new ButtonBuilder()
          .setCustomId('bj_double')
          .setLabel('Double Down')
          .setStyle(ButtonStyle.Danger)
          .setDisabled(disabled || member.balance < BigInt(bet * 2))
      );

    // Natural blackjack
    if (handValue(playerHand) === 21) {
      const winAmount = Math.floor(bet * 1.5);
      await prisma.member.update({
        where: { userId_guildId: { userId, guildId } },
        data: { balance: { increment: BigInt(winAmount) } },
      });
      return interaction.editReply({
        embeds: [buildEmbed('blackjack', true)],
      });
    }

    const message = await interaction.editReply({
      embeds: [buildEmbed('playing')],
      components: [makeButtons()],
    });

    const collector = message.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: (i) => i.user.id === userId,
      time: 60000,
    });

    collector.on('collect', async (btn: ButtonInteraction) => {
      await btn.deferUpdate();

      if (btn.customId === 'bj_hit') {
        playerHand.push(deck.pop()!);
        const pValue = handValue(playerHand);

        if (pValue > 21) {
          collector.stop('bust');
          await prisma.member.update({
            where: { userId_guildId: { userId, guildId } },
            data: { balance: { decrement: BigInt(bet) } },
          });
          await btn.editReply({
            embeds: [buildEmbed('lose', false)],
            components: [makeButtons(true)],
          });
        } else if (pValue === 21) {
          collector.stop('stand');
        } else {
          await btn.editReply({
            embeds: [buildEmbed('playing')],
            components: [makeButtons()],
          });
        }
      } else if (btn.customId === 'bj_stand' || btn.customId === 'bj_double') {
        if (btn.customId === 'bj_double') {
          playerHand.push(deck.pop()!);
        }

        // Dealer draws
        while (handValue(dealerHand) < 17) {
          dealerHand.push(deck.pop()!);
        }

        const pValue = handValue(playerHand);
        const dValue = handValue(dealerHand);
        const effectiveBet = btn.customId === 'bj_double' ? bet * 2 : bet;

        let outcome: 'win' | 'lose' | 'push';
        if (pValue > 21) {
          outcome = 'lose';
        } else if (dValue > 21 || pValue > dValue) {
          outcome = 'win';
        } else if (pValue < dValue) {
          outcome = 'lose';
        } else {
          outcome = 'push';
        }

        if (outcome === 'win') {
          await prisma.member.update({
            where: { userId_guildId: { userId, guildId } },
            data: { balance: { increment: BigInt(effectiveBet) } },
          });
        } else if (outcome === 'lose') {
          await prisma.member.update({
            where: { userId_guildId: { userId, guildId } },
            data: { balance: { decrement: BigInt(effectiveBet) } },
          });
        }

        collector.stop('done');
        await btn.editReply({
          embeds: [buildEmbed(outcome, true)],
          components: [makeButtons(true)],
        });
      }
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') {
        await interaction.editReply({
          embeds: [
            buildEmbed('lose', true)
              .setDescription('⏰ Game timed out! Your bet has been forfeited.'),
          ],
          components: [makeButtons(true)],
        });
        await prisma.member.update({
          where: { userId_guildId: { userId, guildId } },
          data: { balance: { decrement: BigInt(bet) } },
        });
      }
    });
  },
};

export default command;
