import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { ServerCard } from '@/components/dashboard/ServerCard';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Server, Plus } from 'lucide-react';
import Link from 'next/link';

async function getGuilds(accessToken: string) {
  try {
    const res = await fetch('https://discord.com/api/users/@me/guilds', {
      headers: { Authorization: `Bearer ${accessToken}` },
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    return res.json();
  } catch { return []; }
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');

  const guilds = await getGuilds((session.user as any)?.accessToken || '');
  const adminGuilds = guilds.filter((g: any) => (BigInt(g.permissions) & BigInt(0x20)) === BigInt(0x20));

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader session={session} />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-8">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Server size={22} className="text-indigo-400" /> My Servers
            </h1>
            <p className="text-[--text-muted] text-sm mt-1">Select a server to manage</p>
          </div>

          {adminGuilds.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {adminGuilds.map((guild: any) => <ServerCard key={guild.id} guild={guild} />)}
              <Link href="https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=8&scope=bot%20applications.commands"
                target="_blank"
                className="card border-dashed hover:border-indigo-500/40 p-5 flex flex-col items-center justify-center gap-3 text-[--text-muted] hover:text-indigo-400 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 min-h-[140px]">
                <div className="w-11 h-11 rounded-xl bg-[--bg-secondary] border border-dashed border-current flex items-center justify-center">
                  <Plus size={20} />
                </div>
                <span className="text-sm font-medium">Add New Server</span>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4">
                <Server size={28} className="text-indigo-400" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No servers found</h3>
              <p className="text-[--text-muted] text-sm max-w-sm mb-6">You need admin permissions in a server with Nexus Bot. Add the bot first!</p>
              <Link href="https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=8&scope=bot%20applications.commands"
                target="_blank" className="btn-lg btn-primary rounded-xl">
                Add Nexus Bot
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
