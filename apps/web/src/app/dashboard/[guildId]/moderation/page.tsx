import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@nexus/database';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Shield, Lock } from 'lucide-react';

const TYPE_EMOJI: Record<string, string> = { BAN:'🔨', UNBAN:'✅', KICK:'👢', WARN:'⚠️', TIMEOUT:'⏰', MUTE:'🔇', UNMUTE:'🔊', SOFTBAN:'💫', JAIL:'🔒', UNJAIL:'🔓' };
const TYPE_COLOR: Record<string, string> = { BAN:'badge-red', KICK:'badge-yellow', WARN:'badge-yellow', TIMEOUT:'badge-blue', MUTE:'badge-blue', SOFTBAN:'badge-yellow', JAIL:'badge-red', UNBAN:'badge-green', UNJAIL:'badge-green' };

export default async function ModerationPage({ params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  const guildId = params.guildId;

  const [cases, warnCount, jailCount, banCount] = await Promise.all([
    prisma.case.findMany({ where: { guildId }, orderBy: { createdAt: 'desc' }, take: 25, include: { member: { include: { user: true } }, moderator: { include: { user: true } } } }),
    prisma.warning.count({ where: { guildId, active: true } }),
    prisma.mute.count({ where: { guildId, active: true } }),
    prisma.case.count({ where: { guildId, type: 'BAN', active: true } }),
  ]);

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar guildId={guildId} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader session={session} />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2"><Shield size={20} className="text-red-400" /> Moderation</h1>
              <p className="text-[--text-muted] text-sm mt-0.5">Cases, warnings and jail management</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              { label: 'Active Warnings', value: warnCount, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
              { label: 'Active Jails',    value: jailCount,  color: 'text-orange-400', bg: 'bg-orange-500/10' },
              { label: 'Active Bans',     value: banCount,   color: 'text-red-400',    bg: 'bg-red-500/10'    },
            ].map(s => (
              <div key={s.label} className="stat-card">
                <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                <div className="text-sm text-[--text-muted]">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-[--border] flex items-center justify-between">
              <h2 className="font-semibold text-sm">Recent Cases</h2>
              <span className="text-xs text-[--text-muted]">Last 25</span>
            </div>
            {cases.length === 0 ? (
              <div className="py-12 text-center text-[--text-muted] text-sm">No cases found</div>
            ) : cases.map(c => (
              <div key={c.id} className="table-row">
                <span className="text-lg">{TYPE_EMOJI[c.type] || '•'}</span>
                <span className="text-[--text-muted] font-mono text-xs w-10">#{c.caseNumber}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{c.member.user.username}</p>
                  <p className="text-xs text-[--text-muted] truncate">{c.reason || 'No reason'}</p>
                </div>
                <span className="text-xs text-[--text-muted] hidden sm:block">by {c.moderator.user.username}</span>
                <span className={`${TYPE_COLOR[c.type] || 'badge-gray'} badge hidden sm:flex`}>{c.type}</span>
                <span className="text-xs text-[--text-subtle]">{new Date(c.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
