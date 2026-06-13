import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@nexus/database';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { TrendingUp } from 'lucide-react';

export default async function LevelingPage({ params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  const guildId = params.guildId;

  const [members, rewards] = await Promise.all([
    prisma.member.findMany({ where: { guildId }, orderBy: { xp: 'desc' }, take: 20, include: { user: true } }),
    prisma.levelReward.findMany({ where: { guildId }, orderBy: { level: 'asc' } }),
  ]);

  const medals = ['🥇','🥈','🥉'];

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar guildId={guildId} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader session={session} />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6">
            <h1 className="text-xl font-bold flex items-center gap-2"><TrendingUp size={20} className="text-purple-400" /> Leveling</h1>
            <p className="text-[--text-muted] text-sm mt-0.5">XP leaderboard and level rewards</p>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-[--border]"><h2 className="font-semibold text-sm">🏆 XP Leaderboard</h2></div>
              {members.length === 0 ? (
                <div className="py-10 text-center text-[--text-muted] text-sm">No data yet</div>
              ) : members.map((m, i) => (
                <div key={m.id} className="table-row">
                  <span className="w-7 text-center text-sm">{i < 3 ? medals[i] : <span className="text-[--text-muted] font-mono">{i+1}</span>}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{m.user.username}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">Lv. {m.level}</p>
                    <p className="text-xs text-[--text-muted]">✨ {Number(m.xp).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-[--border] flex items-center justify-between">
                <h2 className="font-semibold text-sm">🎁 Level Rewards</h2>
                <span className="text-xs text-[--text-muted]">Set with /levelreward</span>
              </div>
              {rewards.length === 0 ? (
                <div className="py-10 text-center text-[--text-muted] text-sm">No rewards configured</div>
              ) : rewards.map(r => (
                <div key={r.id} className="table-row">
                  <span className="badge badge-purple">Lv. {r.level}</span>
                  <p className="text-sm text-[--text-muted] flex-1">Role ID: <code className="bg-[--bg-secondary] px-1.5 py-0.5 rounded text-xs">{r.roleId}</code></p>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
