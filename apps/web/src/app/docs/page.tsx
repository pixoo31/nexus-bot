import Link from 'next/link';
const sections = [
  { title: 'Getting Started', icon: '🚀', items: ['Invite the Bot', 'Basic Setup', 'Dashboard Login', 'First Commands'] },
  { title: 'Moderation', icon: '🛡️', items: ['Ban & Kick', 'Warn System', 'AutoMod Setup', 'Anti-Spam/Raid', 'Cases & History'] },
  { title: 'Music', icon: '🎵', items: ['Playing Music', 'Queue Management', 'Filters & Effects', 'DJ Roles', 'Spotify/YouTube'] },
  { title: 'Economy', icon: '💰', items: ['Balance & Bank', 'Daily Rewards', 'Shop Setup', 'Games & Casino', 'Custom Items'] },
  { title: 'Leveling', icon: '📈', items: ['XP System', 'Level Rewards', 'Rank Cards', 'Voice XP', 'Leaderboards'] },
  { title: 'Tickets', icon: '🎫', items: ['Panel Setup', 'Categories', 'Transcripts', 'Support Roles', 'Analytics'] },
  { title: 'Games', icon: '🎮', items: ['Casino Games', 'Board Games', 'RPG Dungeon', 'Tournaments', 'Achievements'] },
  { title: 'AI Features', icon: '🤖', items: ['AI Chat', 'AI Trivia', 'AI Stories', 'AI Moderation', 'AI Dungeon Master'] },
];
export default function DocsPage() {
  return (
    <div className="min-h-screen bg-dark-300 text-white p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-3">📚 Documentation</h1>
          <p className="text-gray-400">Everything you need to know about Nexus Bot</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sections.map(s => (
            <div key={s.title} className="card p-5 hover:border-brand-500/30 transition-colors">
              <div className="text-2xl mb-2">{s.icon}</div>
              <h2 className="font-bold mb-3">{s.title}</h2>
              <ul className="space-y-1">
                {s.items.map(item => (
                  <li key={item}><a href="#" className="text-sm text-gray-400 hover:text-brand-400 transition-colors">{item}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-8 card p-6 text-center">
          <p className="text-gray-400">Need help? Join our <a href="https://discord.gg/nexus" className="text-brand-400 hover:underline" target="_blank">Discord support server</a> or email <a href="mailto:support@nexusbot.gg" className="text-brand-400 hover:underline">support@nexusbot.gg</a></p>
        </div>
      </div>
    </div>
  );
}
