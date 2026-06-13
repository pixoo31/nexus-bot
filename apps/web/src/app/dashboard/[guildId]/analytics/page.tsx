import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@nexus/database';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { BarChart3, Zap, Users, AlertTriangle } from 'lucide-react';

export default async function AnalyticsPage({ params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  const guildId = params.guildId;

  const [totalCmds, today7d, topCmds, totalMembers] = await Promise.all([
    prisma.commandUsage.count({ where: { guildId } }),
    prisma.commandUsage.count({ where: { guildId, createdAt: { gte: new Date(Date.now() - 7*86400000) } } }),
    prisma.commandUsage.groupBy({ by: ['command'], where: { guildId }, _count: true, orderBy: { _count: { command: 'desc' } }, take: 10 }),
    prisma.member.count({ where: { guildId } }),
  ]);

  const stats = [
    { label:'Total Commands', value: totalCmds.toLocaleString(),  icon: Zap,       color:'text-indigo-400', bg:'bg-indigo-500/10' },
    { label:'Last 7 Days',   value: today7d.toLocaleString(),    icon: BarChart3,  color:'text-blue-400',   bg:'bg-blue-500/10'   },
    { label:'Members',       value: totalMembers.toLocaleString(), icon: Users,    color:'text-green-400',  bg:'bg-green-500/10'  },
  ];

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar guildId={guildId} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader session={session} />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6">
            <h1 className="text-xl font-bold flex items-center gap-2"><BarChart3 size={20} className="text-indigo-400" /> Analytics</h1>
            <p className="text-[--text-muted] text-sm mt-0.5">Command usage and activity</p>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            {stats.map(s => (
              <div key={s.label} className="stat-card">
                <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center`}><s.icon className={`${s.color} w-4 h-4`} /></div>
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-xs text-[--text-muted]">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-[--border]"><h2 className="font-semibold text-sm">Top Commands</h2></div>
            {topCmds.map((c, i) => (
              <div key={c.command} className="table-row">
                <span className="text-[--text-muted] text-xs w-5">{i+1}</span>
                <p className="flex-1 text-sm font-mono">/{c.command}</p>
                <div className="flex items-center gap-3">
                  <div className="h-1.5 bg-[--bg-tertiary] rounded-full overflow-hidden w-24">
                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${(c._count/topCmds[0]._count)*100}%` }} />
                  </div>
                  <span className="text-sm text-[--text-muted] w-10 text-right">{c._count}</span>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
