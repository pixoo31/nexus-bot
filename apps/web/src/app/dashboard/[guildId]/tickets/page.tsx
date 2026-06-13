import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@nexus/database';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Ticket } from 'lucide-react';

const STATUS: Record<string,{label:string;cls:string}> = {
  OPEN:     { label:'Open',     cls:'badge-green'  },
  CLAIMED:  { label:'Claimed',  cls:'badge-blue'   },
  CLOSED:   { label:'Closed',   cls:'badge-gray'   },
  ARCHIVED: { label:'Archived', cls:'badge-purple' },
};

export default async function TicketsPage({ params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  const guildId = params.guildId;

  const [tickets, statGroups] = await Promise.all([
    prisma.ticket.findMany({ where: { guildId }, orderBy: { createdAt: 'desc' }, take: 30, include: { owner: { include: { user: true } }, category: true } }),
    prisma.ticket.groupBy({ by: ['status'], where: { guildId }, _count: true }),
  ]);
  const stats = Object.fromEntries(statGroups.map(s => [s.status, s._count]));

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar guildId={guildId} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader session={session} />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6">
            <h1 className="text-xl font-bold flex items-center gap-2"><Ticket size={20} className="text-blue-400" /> Tickets</h1>
            <p className="text-[--text-muted] text-sm mt-0.5">Support ticket management</p>
          </div>

          <div className="grid grid-cols-4 gap-3 mb-6">
            {['OPEN','CLAIMED','CLOSED','ARCHIVED'].map(s => (
              <div key={s} className="stat-card">
                <div className="text-2xl font-bold">{stats[s] || 0}</div>
                <div className="text-xs text-[--text-muted]">{STATUS[s].label}</div>
              </div>
            ))}
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-[--border]">
              <h2 className="font-semibold text-sm">Recent Tickets</h2>
            </div>
            {tickets.length === 0 ? (
              <div className="py-12 text-center text-[--text-muted] text-sm">No tickets yet</div>
            ) : tickets.map(t => (
              <div key={t.id} className="table-row">
                <span className="text-[--text-muted] font-mono text-xs w-12">#{t.ticketNumber.toString().padStart(4,'0')}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.subject || 'Support Request'}</p>
                  <p className="text-xs text-[--text-muted]">{t.owner.user.username} · {t.category?.name || 'General'}</p>
                </div>
                <span className={`badge ${STATUS[t.status].cls}`}>{STATUS[t.status].label}</span>
                <span className="text-xs text-[--text-subtle]">{new Date(t.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
