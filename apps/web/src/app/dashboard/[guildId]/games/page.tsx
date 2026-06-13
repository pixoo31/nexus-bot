import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@nexus/database';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Gamepad2 } from 'lucide-react';

export default async function GamesPage({ params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  const guildId = params.guildId;
  const topPlayers = await prisma.gameStats.findMany({ where: { member: { guildId } }, orderBy: { gamesWon: 'desc' }, take: 15, include: { member: { include: { user: true } } } });

  const medals = ['🥇','🥈','🥉'];
  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar guildId={guildId} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader session={session} />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6">
            <h1 className="text-xl font-bold flex items-center gap-2"><Gamepad2 size={20} className="text-pink-400" /> Games</h1>
            <p className="text-[--text-muted] text-sm mt-0.5">Game statistics and leaderboards</p>
          </div>
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-[--border]"><h2 className="font-semibold text-sm">🏆 Top Players</h2></div>
            {topPlayers.length === 0 ? (
              <div className="py-12 text-center text-[--text-muted] text-sm">No game data yet</div>
            ) : topPlayers.map((s, i) => {
              const wr = s.gamesPlayed > 0 ? Math.floor(s.gamesWon / s.gamesPlayed * 100) : 0;
              return (
                <div key={s.id} className="table-row">
                  <span className="w-7 text-center">{i < 3 ? medals[i] : <span className="text-[--text-muted] text-xs font-mono">{i+1}</span>}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{s.member.user.username}</p>
                    <p className="text-xs text-[--text-muted]">RPG Lv. {s.rpgLevel}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{s.gamesWon}W / {s.gamesLost}L</p>
                    <p className="text-xs text-[--text-muted]">{wr}% WR</p>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
}
