import { Interaction, EmbedBuilder, ButtonInteraction } from 'discord.js';
import { Event } from '../types/Event';
import { NexusClient } from '../structures/NexusClient';
import { prisma } from '@nexus/database';
import { Colors, Emojis } from '../config/constants';
import { logger } from '../utils/logger';

const event: Event<'interactionCreate'> = {
  name: 'interactionCreate',
  async execute(client: NexusClient, interaction: Interaction) {
    if (!interaction.isButton()) return;
    const btn = interaction as ButtonInteraction;

    try {
      // ── Giveaway entry ────────────────────────────────────────
      if (btn.customId === 'giveaway_enter') {
        const giveaway = await prisma.giveaway.findFirst({ where: { messageId: btn.message.id, active: true } });
        if (!giveaway) return btn.reply({ content: 'This giveaway has ended.', ephemeral: true });

        await prisma.user.upsert({ where: { id: btn.user.id }, create: { id: btn.user.id, username: btn.user.username }, update: {} });
        const member = await prisma.member.upsert({ where: { userId_guildId: { userId: btn.user.id, guildId: giveaway.guildId } }, create: { userId: btn.user.id, guildId: giveaway.guildId }, update: {} });
        const existing = await prisma.giveawayEntry.findFirst({ where: { giveawayId: giveaway.id, memberId: member.id } });
        if (existing) return btn.reply({ content: `${Emojis.WARNING} You've already entered!`, ephemeral: true });

        await prisma.giveawayEntry.create({ data: { giveawayId: giveaway.id, memberId: member.id } });
        const count = await prisma.giveawayEntry.count({ where: { giveawayId: giveaway.id } });

        const oldEmbed = btn.message.embeds[0];
        if (oldEmbed) {
          const { EmbedBuilder: EB } = await import('discord.js');
          const updated = EB.from(oldEmbed).spliceFields(0, oldEmbed.fields.length, { name: '👥 Entries', value: count.toString(), inline: true });
          await btn.message.edit({ embeds: [updated] }).catch(() => {});
        }
        return btn.reply({ content: `${Emojis.SUCCESS} You entered for **${giveaway.prize}**! Good luck! 🎉`, ephemeral: true });
      }

      // ── Ticket Claim ─────────────────────────────────────────
      if (btn.customId === 'ticket_claim') {
        const ticket = await prisma.ticket.findFirst({ where: { channelId: btn.channel!.id } });
        if (!ticket) return btn.reply({ content: 'Ticket not found.', ephemeral: true });
        if (ticket.claimedById) return btn.reply({ content: 'This ticket is already claimed.', ephemeral: true });
        await prisma.ticket.update({ where: { id: ticket.id }, data: { claimedById: btn.user.id, status: 'CLAIMED' } });
        return btn.reply({ embeds: [new EmbedBuilder().setColor(Colors.SUCCESS).setDescription(`${Emojis.SUCCESS} Ticket claimed by ${btn.user}!`)] });
      }

      // ── Ticket Close ─────────────────────────────────────────
      if (btn.customId === 'ticket_close') {
        const ticket = await prisma.ticket.findFirst({ where: { channelId: btn.channel!.id } });
        if (!ticket) return btn.reply({ content: 'Ticket not found.', ephemeral: true });
        await prisma.ticket.update({ where: { id: ticket.id }, data: { status: 'CLOSED', closedAt: new Date() } });
        await btn.reply({ embeds: [new EmbedBuilder().setColor(Colors.ERROR).setDescription(`🔒 Ticket closed by ${btn.user}. Channel will delete in 5 seconds.`)] });
        setTimeout(() => btn.channel?.delete('Ticket closed').catch(() => {}), 5000);
        return;
      }

      // ── Ticket Open (from panel) ──────────────────────────────
      if (btn.customId === 'ticket_open') {
        // Find guild + member
        const guildId = btn.guild!.id;
        const userId = btn.user.id;
        await prisma.user.upsert({ where: { id: userId }, create: { id: userId, username: btn.user.username }, update: {} });
        const member = await prisma.member.upsert({ where: { userId_guildId: { userId, guildId } }, create: { userId, guildId }, update: {} });
        const existing = await prisma.ticket.findFirst({ where: { ownerId: member.id, guildId, status: { in: ['OPEN','CLAIMED'] } } });
        if (existing) return btn.reply({ content: `You already have an open ticket: <#${existing.channelId}>`, ephemeral: true });
        return btn.reply({ content: 'Use `/ticket` to open a support ticket.', ephemeral: true });
      }

      // ── Poll votes ────────────────────────────────────────────
      if (btn.customId.startsWith('poll:')) {
        const [, pollId, optIdx] = btn.customId.split(':');
        const poll = await prisma.poll.findUnique({ where: { id: pollId } });
        if (!poll || !poll.active) return btn.reply({ content: 'This poll has ended.', ephemeral: true });
        const options = poll.options as any[];
        if (options.some((o: any) => o.votes?.includes(btn.user.id)) && !poll.multiple) {
          return btn.reply({ content: `${Emojis.WARNING} You've already voted!`, ephemeral: true });
        }
        const idx = parseInt(optIdx);
        if (!options[idx].votes) options[idx].votes = [];
        options[idx].votes.push(btn.user.id);
        const total = options.reduce((s: number, o: any) => s + (o.votes?.length || 0), 0);
        await prisma.poll.update({ where: { id: pollId }, data: { options } });
        const { EmbedBuilder: EB } = await import('discord.js');
        const updated = EB.from(btn.message.embeds[0])
          .setDescription(options.map((o: any) => `${o.emoji} **${o.text}** — ${(o.votes?.length || 0)} votes`).join('\n'))
          .spliceFields(0, btn.message.embeds[0].fields.length, { name: 'Total Votes', value: total.toString(), inline: true });
        await btn.message.edit({ embeds: [updated] }).catch(() => {});
        return btn.reply({ content: `${Emojis.SUCCESS} Vote recorded!`, ephemeral: true });
      }

      // ── Reaction Roles (button) ───────────────────────────────
      if (btn.customId.startsWith('rr:')) {
        const [, panelId, roleId] = btn.customId.split(':');
        const member = btn.guild?.members.cache.get(btn.user.id);
        if (!member) return btn.reply({ content: 'Could not find you in this server.', ephemeral: true });
        const panel = await prisma.reactionRole.findUnique({ where: { id: panelId } });
        if (!panel) return btn.reply({ content: 'Reaction role panel not found.', ephemeral: true });

        if (member.roles.cache.has(roleId)) {
          await member.roles.remove(roleId).catch(() => {});
          return btn.reply({ content: `${Emojis.SUCCESS} Removed <@&${roleId}>`, ephemeral: true });
        }

        if (panel.exclusive) {
          const entries = await prisma.reactionRoleEntry.findMany({ where: { reactionRoleId: panelId } });
          const toRemove = entries.map(e => e.roleId).filter(r => member.roles.cache.has(r));
          if (toRemove.length) await member.roles.remove(toRemove).catch(() => {});
        }

        await member.roles.add(roleId).catch(() => {});
        return btn.reply({ content: `${Emojis.SUCCESS} Added <@&${roleId}>`, ephemeral: true });
      }

      // ── Tournament join ───────────────────────────────────────
      if (btn.customId.startsWith('tournament_join_')) {
        const tournamentId = btn.customId.replace('tournament_join_', '');
        const tournament = await prisma.tournament.findFirst({ where: { id: tournamentId, status: 'PENDING' } });
        if (!tournament) return btn.reply({ content: 'Tournament not found or already started.', ephemeral: true });
        const count = await prisma.tournamentParticipant.count({ where: { tournamentId } });
        if (count >= tournament.maxPlayers) return btn.reply({ content: 'Tournament is full!', ephemeral: true });
        const existing = await prisma.tournamentParticipant.findFirst({ where: { tournamentId, userId: btn.user.id } });
        if (existing) return btn.reply({ content: 'You already joined!', ephemeral: true });
        await prisma.tournamentParticipant.create({ data: { tournamentId, userId: btn.user.id } });
        return btn.reply({ content: `${Emojis.SUCCESS} Joined **${tournament.name}**! (${count + 1}/${tournament.maxPlayers})`, ephemeral: true });
      }

    } catch (error) {
      logger.error('Button interaction error:', error);
      await btn.reply({ content: 'An error occurred.', ephemeral: true }).catch(() => {});
    }
  },
};

export default event;
