import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@nexus/database';
import { Users, Server, Zap, AlertTriangle, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

const OWNER_ID = process.env.OWNER_ID || '1395016650880843928';

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (!session || userId !== OWNER_ID) redirect('/dashboard');

  const [totalUsers, totalGuilds, cmdToday, unresolvedErrors, topGuilds] = await Promise.all([
    prisma.user.count(),
    prisma.guild.count(),
    prisma.commandUsage.count({ where: { createdAt: { gte: new Date(Date.now()-86400000) } } }),
    prisma.botError.count({ where: { resolved: false } }),
    prisma.guild.findMany({ include: { _count: { select: { members: true } } }, orderBy: { members: { _count: 'desc' } }, take: 10 }),
  ]);

  const stats = [
    { label:'Total Users',     value: totalUsers.toLocaleString(),  icon: Users,        color:'text-blue-400',   bg:'bg-blue-500/10'   },
    { label:'Total Servers',   value: totalGuilds.toLocaleString(), icon: Server,       color:'text-green-400',  bg:'bg-green-500/10'  },
    { label:'Commands Today',  value: cmdToday.toLocaleString(),    icon: Zap,          color:'text-purple-400', bg:'bg-purple-500/10' },
    { label:'Unresolved Errs', value: unresolvedErrors.toString(),  icon: AlertTriangle,color:'text-red-400',    bg:'bg-red-500/10'    },
  ];

  return (
    <div className="min-h-screen bg-[--bg-primary] p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center"><ShieldCheck size={20} className="text-white" /></div>
          <div>
            <h1 className="text-2xl font-bold">Admin Panel</h1>
            <p className="text-[--text-muted] text-sm">Owner-only control center</p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map(s => (
            <div key={s.label} className="stat-card">
              <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center`}><s.icon className={`${s.color} w-4 h-4`} /></div>
              <div className="text-2xl font-bold">{s.value}</div>
              <div className="text-xs text-[--text-muted]">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-[--border]"><h2 className="font-semibold text-sm">Top Servers</h2></div>
          {topGuilds.map((g, i) => (
            <div key={g.id} className="table-row">
              <span className="text-[--text-muted] text-xs w-5">{i+1}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{g.name}</p>
                <p className="text-xs text-[--text-muted] font-mono">{g.id}</p>
              </div>
              <span className="text-sm">{g._count.members.toLocaleString()} members</span>
              <span className={`badge ${g.premium ? 'badge-purple' : 'badge-gray'}`}>{g.premium ? '⭐ Premium' : 'Free'}</span>
              <Link href={`/dashboard/${g.id}`} className="btn-sm btn-secondary rounded-lg">Manage</Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
