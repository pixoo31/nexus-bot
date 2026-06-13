import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@nexus/database';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Gift } from 'lucide-react';

export default async function GiveawaysPage({ params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  const guildId = params.guildId;
  const giveaways = await prisma.giveaway.findMany({ where: { guildId }, orderBy: { createdAt: 'desc' }, take: 25, include: { _count: { select: { entries: true } } } });

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar guildId={guildId} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader session={session} />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6">
            <h1 className="text-xl font-bold flex items-center gap-2"><Gift size={20} className="text-pink-400" /> Giveaways</h1>
            <p className="text-[--text-muted] text-sm mt-0.5">Active and past giveaways</p>
          </div>
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-[--border]"><h2 className="font-semibold text-sm">All Giveaways</h2></div>
            {giveaways.length === 0 ? (
              <div className="py-12 text-center text-[--text-muted] text-sm">No giveaways yet. Use /giveaway start in Discord.</div>
            ) : giveaways.map(g => (
              <div key={g.id} className="table-row">
                <span className="text-lg">🎉</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{g.prize}</p>
                  <p className="text-xs text-[--text-muted]">{g._count.entries} entries · {g.winners} winner{g.winners > 1 ? 's' : ''}</p>
                </div>
                <span className={`badge ${g.active ? 'badge-green' : 'badge-gray'}`}>{g.active ? 'Active' : 'Ended'}</span>
                <span className="text-xs text-[--text-subtle]">{new Date(g.endsAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
