import Link from 'next/link';
import { Shield, Gamepad2, Ticket, Trophy, Zap, Users, Check, Star, ArrowRight, Bot, Globe, Lock } from 'lucide-react';

const FEATURES = [
  { icon: Shield,    title: 'Advanced Moderation',  desc: 'Ban, kick, warn, timeout, jail system, anti-spam, anti-raid, AutoMod with full case tracking.', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
  { icon: Trophy,    title: 'Economy & Leveling',    desc: 'Full server economy with shop, jobs, banking, leaderboards. XP leveling with rank cards and role rewards.', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' },
  { icon: Gamepad2,  title: '30+ Mini Games',        desc: 'Blackjack, slots, Connect 4, Tic-Tac-Toe, trivia, hangman, RPG dungeon and much more.', color: 'text-pink-400', bg: 'bg-pink-500/10', border: 'border-pink-500/20' },
  { icon: Ticket,    title: 'Ticket System',         desc: 'Full support ticket system with panels, categories, transcripts, claims and analytics.', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  { icon: Globe,     title: 'Multi-Language',        desc: 'Native support for English, Arabic and French with per-server language configuration.', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/20' },
  { icon: Lock,      title: 'Jail System',           desc: 'Unique jail system that auto-creates roles and restricts jailed members across all channels with timed releases.', color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
];

const STATS = [{ label: 'Servers', value: '50K+' }, { label: 'Commands', value: '150+' }, { label: 'Members Served', value: '2M+' }, { label: 'Uptime', value: '99.9%' }];

const PLANS = [
  { name: 'Free',    price: '$0',    period: 'forever',    features: ['All core commands', '1 ticket panel', '3 giveaways', '5 reaction roles', 'Standard AutoMod', 'Community support'], popular: false, cta: 'Get Started', href: 'https://discord.com/api/oauth2/authorize' },
  { name: 'Premium', price: '$4.99', period: '/month',      features: ['Everything in Free', '10 ticket panels', '50 giveaways', '50 reaction roles', 'Advanced AutoMod', 'Server backups (10)', 'Custom rank cards', 'Priority support'], popular: true, cta: 'Start Premium', href: '/dashboard' },
  { name: 'Yearly',  price: '$39.99',period: '/year',       features: ['Everything in Premium', '2 months free ($10 saved)', 'Early feature access', 'Dedicated support'], popular: false, cta: 'Best Value', href: '/dashboard' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[--bg-primary] text-[--text-primary]">

      {/* ── Nav ── */}
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-[--border] bg-[--bg-primary]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white text-sm">N</div>
            <span className="font-bold text-lg">Nexus</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-[--text-muted]">
            {['Features','Pricing','Docs','Support'].map(l => (
              <Link key={l} href={`/${l.toLowerCase()}`} className="hover:text-[--text-primary] transition-colors">{l}</Link>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-[--text-muted] hover:text-[--text-primary] transition-colors hidden sm:block">Login</Link>
            <Link href="https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=8&scope=bot%20applications.commands" target="_blank"
              className="btn-md btn-primary text-sm rounded-lg">
              Add to Discord
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="pt-40 pb-24 px-4 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 via-transparent to-transparent pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[600px] bg-indigo-600/8 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-4xl mx-auto animate-fade-in">
          <div className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium">
            <Zap size={12} className="fill-current" />
            Now with Advanced Jail System & Custom Prefixes
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold leading-[1.1] tracking-tight mb-6">
            The Ultimate<br />
            <span className="gradient-text">Discord Bot</span>
          </h1>

          <p className="text-lg md:text-xl text-[--text-muted] mb-10 max-w-2xl mx-auto leading-relaxed">
            Everything your Discord server needs in one bot. Moderation, economy, games, tickets, leveling and more — all manageable from a beautiful dashboard.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=8&scope=bot%20applications.commands" target="_blank"
              className="btn-lg btn-discord rounded-xl group">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.1 18.08.114 18.103.133 18.117a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>
              Add to Discord — Free
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link href="/dashboard" className="btn-lg btn-secondary rounded-xl">
              View Dashboard
            </Link>
          </div>

          {/* Stats */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-2xl mx-auto">
            {STATS.map(s => (
              <div key={s.label} className="text-center">
                <div className="text-3xl font-extrabold text-[--text-primary]">{s.value}</div>
                <div className="text-sm text-[--text-muted] mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">Everything You Need</p>
          <h2 className="text-4xl font-bold mb-4">One bot to power your server</h2>
          <p className="text-[--text-muted] max-w-xl mx-auto">Replace 5+ different bots with a single, fast, reliable solution.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(f => (
            <div key={f.title} className={`card-hover p-6 border ${f.border}`}>
              <div className={`w-11 h-11 rounded-xl ${f.bg} flex items-center justify-center mb-4`}>
                <f.icon className={`${f.color} w-5 h-5`} />
              </div>
              <h3 className="font-semibold text-base mb-2">{f.title}</h3>
              <p className="text-[--text-muted] text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="py-24 px-4 bg-[--bg-secondary]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest mb-3">Pricing</p>
            <h2 className="text-4xl font-bold mb-4">Simple, transparent pricing</h2>
            <p className="text-[--text-muted]">Start free. Upgrade when you need more power.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {PLANS.map(plan => (
              <div key={plan.name} className={`card p-8 relative flex flex-col ${plan.popular ? 'border-indigo-500/50 shadow-glow-sm' : ''}`}>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-indigo-600 rounded-full text-xs font-semibold text-white">
                    Most Popular
                  </div>
                )}
                <div className="mb-6">
                  <p className="text-xs text-[--text-muted] uppercase tracking-wide mb-1">{plan.name}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold">{plan.price}</span>
                    <span className="text-[--text-muted] text-sm">{plan.period}</span>
                  </div>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-[--text-muted]">
                      <Check size={14} className="text-green-400 mt-0.5 flex-shrink-0" />{f}
                    </li>
                  ))}
                </ul>
                <Link href={plan.href}
                  className={`w-full text-center py-2.5 rounded-lg text-sm font-medium transition-colors ${plan.popular ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'btn-secondary'}`}>
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-4 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-4xl font-bold mb-4">Ready to power up your server?</h2>
          <p className="text-[--text-muted] mb-8">Join 50,000+ Discord servers already using Nexus Bot.</p>
          <Link href="https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=8&scope=bot%20applications.commands" target="_blank"
            className="btn-lg btn-discord rounded-xl inline-flex">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.1 18.08.114 18.103.133 18.117a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.030z"/></svg>
            Add Nexus for Free
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[--border] py-12 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white text-xs">N</div>
            <span className="font-bold">Nexus Bot</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-[--text-muted]">
            {['Terms','Privacy','Status','Docs','Support'].map(l => (
              <Link key={l} href={`/${l.toLowerCase()}`} className="hover:text-[--text-primary] transition-colors">{l}</Link>
            ))}
          </div>
          <p className="text-[--text-subtle] text-sm">© 2026 Nexus Bot. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
