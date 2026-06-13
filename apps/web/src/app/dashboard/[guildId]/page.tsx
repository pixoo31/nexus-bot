import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect, notFound } from 'next/navigation';
import { prisma } from '@nexus/database';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { GuildOverviewCharts } from '@/components/dashboard/GuildOverviewCharts';
import { Users, ShieldAlert, Ticket, Zap, TrendingUp, Lock } from 'lucide-react';

export default async function GuildOverviewPage({ params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');

  const guild = await prisma.guild.findUnique({
    where: { id: params.guildId },
    include: { _count: { select: { members: true, cases: true, tickets: true } } },
  });
  if (!guild) notFound();

  const [openTickets, cmdToday, activeJails] = await Promise.all([
    prisma.ticket.count({ where: { guildId: guild.id, status: { in: ['OPEN','CLAIMED'] } } }),
    prisma.commandUsage.count({ where: { guildId: guild.id, createdAt: { gte: new Date(Date.now() - 86400000) } } }),
    prisma.mute.count({ where: { guildId: guild.id, active: true } }),
  ]);

  const stats = [
    { label: 'Total Members',    value: guild._count.members,  icon: Users,       color: 'text-blue-400',   bg: 'bg-blue-500/10'   },
    { label: 'Mod Cases',        value: guild._count.cases,    icon: ShieldAlert,  color: 'text-red-400',    bg: 'bg-red-500/10'    },
    { label: 'Open Tickets',     value: openTickets,           icon: Ticket,       color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
    { label: 'Commands Today',   value: cmdToday,              icon: Zap,          color: 'text-green-400',  bg: 'bg-green-500/10'  },
    { label: 'XP Members',       value: guild._count.members,  icon: TrendingUp,   color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { label: 'Active Jails',     value: activeJails,           icon: Lock,         color: 'text-orange-400', bg: 'bg-orange-500/10' },
  ];

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar guildId={params.guildId} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader session={session} />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-7">
            <h1 className="text-xl font-bold">{guild.name}</h1>
            <p className="text-[--text-muted] text-sm mt-0.5">Server Overview</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
            {stats.map(s => (
              <div key={s.label} className="stat-card">
                <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center`}>
                  <s.icon className={`${s.color} w-4 h-4`} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{s.value.toLocaleString()}</div>
                  <div className="text-xs text-[--text-muted]">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          <GuildOverviewCharts guildId={params.guildId} />
        </main>
      </div>
    </div>
  );
}
