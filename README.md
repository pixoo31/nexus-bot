# 🤖 Nexus Bot v2.0

The ultimate all-in-one Discord bot platform — **without AI/music bloat**. Built for performance, security and scale.

## What's New in v2.0

- ✅ **Removed:** AI commands, Music system, Lavalink — slimmer and faster
- ✅ **Added:** Complete Jail System (auto-role creation, timed jails, voice disconnect)
- ✅ **Added:** Custom Prefix support per server
- ✅ **Improved:** Modern dark/light dashboard with theme toggle
- ✅ **Improved:** Leaner dependencies, faster startup

---

## Project Structure

```
nexus-bot/
├── apps/
│   ├── bot/            # Discord bot (Discord.js v14)
│   │   └── src/
│   │       ├── commands/
│   │       │   ├── moderation/  # ban, kick, warn, timeout, jail, unjail, jailsetup, purge...
│   │       │   ├── management/  # welcome, autorole, logs, sticky, embed, backup, prefix...
│   │       │   ├── economy/     # balance, daily, weekly, shop, work, rob, bank...
│   │       │   ├── leveling/    # rank, leaderboard, levelreward...
│   │       │   ├── tickets/     # ticket, ticketpanel...
│   │       │   ├── giveaways/   # giveaway...
│   │       │   ├── games/       # blackjack, slots, connect4, trivia, dungeon...
│   │       │   └── utility/     # help, info, poll, remind, afk, avatar...
│   │       ├── events/
│   │       ├── services/
│   │       │   ├── JailManager.ts      ← NEW
│   │       │   ├── AntiSpamManager.ts
│   │       │   ├── GiveawayManager.ts
│   │       │   └── ReminderManager.ts
│   │       └── structures/NexusClient.ts
│   └── web/            # Next.js 15 dashboard (dark + light mode)
├── packages/
│   ├── database/       # Prisma + PostgreSQL
│   └── shared/         # Shared types
├── docker-compose.yml
├── nginx/
└── .env.example
```

---

## Quick Start

### Docker (recommended)

```bash
git clone https://github.com/your-user/nexus-bot.git
cd nexus-bot
cp .env.example .env
# Fill in .env with your values
docker-compose up -d
docker-compose exec bot npx prisma migrate deploy --schema=packages/database/prisma/schema.prisma
```

### Manual Development

```bash
npm install
cp .env.example .env   # fill in values
docker-compose up -d postgres redis
npm run db:generate
npm run db:migrate
npm run dev
```

Dashboard: http://localhost:3000  
Bot API: http://localhost:4000

---

## Discord Setup

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications)
2. Create application → Bot tab → copy token to `DISCORD_TOKEN`
3. OAuth2 tab → copy Client ID/Secret
4. Add redirect: `http://localhost:3000/api/auth/callback/discord`
5. Enable **Privileged Intents**: Server Members, Message Content
6. Invite: `https://discord.com/api/oauth2/authorize?client_id=YOUR_ID&permissions=8&scope=bot%20applications.commands`

---

## 🔒 Jail System

The jail system is fully automatic:

```
/jailsetup create    — auto-creates jail role + applies channel permissions
/jailsetup channel   — set the jail channel (where jailed users can type)
/jail @user 1h Spam  — jail for 1 hour
/unjail @user        — release immediately
```

**What it does:**
- Creates a `🔒 Jailed` role automatically if it doesn't exist
- Denies SendMessages + Speak in ALL channels automatically
- Allows access only to the configured jail channel
- Disconnects from voice immediately
- DMs the user with the reason + duration
- Logs to mod log channel
- Auto-releases when duration expires (checked every 30s)

---

## Custom Prefix

```
/prefix view          — see current prefix
/prefix set ??        — change to ??
/prefix reset         — back to !
```

All slash commands (`/ban`, `/jail`, etc.) work regardless of prefix.

---

## Commands Overview

| Category | Commands |
|----------|----------|
| **Moderation** | ban, kick, warn, timeout, unban, softban, jail, unjail, jailsetup, purge, lock, slowmode, automod, cases, admin |
| **Management** | welcome, autorole, setlogs, sticky, embed, backup, reactionrole, setlang, prefix, suggestion, logs |
| **Economy** | balance, bank, daily, weekly, monthly, work, rob, pay, deposit, withdraw, shop, inventory |
| **Leveling** | rank, leaderboard, setlevel, levelreward |
| **Tickets** | ticket, ticketpanel |
| **Giveaways** | giveaway (start/end/reroll) |
| **Games** | blackjack, slots, coinflip, connect4, tictactoe, trivia, hangman, dungeon, tournament |
| **Utility** | help, info, poll, remind, afk, avatar, banner, suggestion |

---

## Production Checklist

- [ ] Fill `.env` with real values
- [ ] Set strong `POSTGRES_PASSWORD` and `REDIS_PASSWORD`
- [ ] Configure SSL via Certbot
- [ ] Set `OWNER_ID` to your Discord user ID
- [ ] Run `/jailsetup create` in each server after invite
- [ ] Set up Stripe if you want premium subscriptions
- [ ] Configure PM2 or Docker for process management

---

## Security

- All API routes require NextAuth session validation
- Rate limiting via Redis + Nginx
- Permission checks on every command (user AND bot perms)
- Role hierarchy validated before all moderation actions
- Input validation with Zod
- SQL injection prevented by Prisma ORM

---

© 2026 Nexus Bot · MIT License
