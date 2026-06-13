import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@nexus/database';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Coins } from 'lucide-react';

export default async function EconomyPage({ params }: { params: { guildId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  const guildId = params.guildId;

  const [rich, shopItems] = await Promise.all([
    prisma.member.findMany({ where: { guildId }, orderBy: { balance: 'desc' }, take: 10, include: { user: true } }),
    prisma.economyItem.findMany({ where: { guildId, active: true } }),
  ]);

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar guildId={guildId} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader session={session} />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6">
            <h1 className="text-xl font-bold flex items-center gap-2"><Coins size={20} className="text-yellow-400" /> Economy</h1>
            <p className="text-[--text-muted] text-sm mt-0.5">Balance leaderboard and shop management</p>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-[--border]"><h2 className="font-semibold text-sm">💰 Richest Members</h2></div>
              {rich.map((m, i) => (
                <div key={m.id} className="table-row">
                  <span className="text-[--text-muted] text-xs w-5">{i+1}</span>
                  <p className="flex-1 text-sm font-medium truncate">{m.user.username}</p>
                  <span className="text-sm font-mono text-yellow-400">🪙 {(m.balance + m.bank).toLocaleString()}</span>
                </div>
              ))}
            </div>

            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-[--border] flex items-center justify-between">
                <h2 className="font-semibold text-sm">🛍️ Shop</h2>
                <span className="text-xs text-[--text-muted]">{shopItems.length} items</span>
              </div>
              {shopItems.length === 0 ? (
                <div className="py-10 text-center text-[--text-muted] text-sm">No shop items. Use /shop add in Discord.</div>
              ) : shopItems.map(item => (
                <div key={item.id} className="table-row">
                  <span className="text-lg">{item.emoji || '🔹'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <p className="text-xs text-[--text-muted]">{item.type}</p>
                  </div>
                  <span className="text-sm font-mono text-yellow-400">🪙 {item.price.toLocaleString()}</span>
                  <span className="text-xs text-[--text-muted]">{item.stock !== null ? `${item.stock} left` : '∞'}</span>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
