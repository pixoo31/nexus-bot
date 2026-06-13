'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Settings, ExternalLink, Users } from 'lucide-react';

interface Guild { id: string; name: string; icon: string | null; approximate_member_count?: number; }

export function ServerCard({ guild }: { guild: Guild }) {
  const iconUrl = guild.icon
    ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.webp?size=128`
    : null;

  return (
    <div className="card-hover p-5 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {iconUrl ? (
          <Image src={iconUrl} alt={guild.name} width={44} height={44} className="rounded-xl" />
        ) : (
          <div className="w-11 h-11 rounded-xl bg-indigo-600/20 border border-indigo-500/20 flex items-center justify-center font-bold text-indigo-400 text-lg">
            {guild.name[0]}
          </div>
        )}
        <div className="min-w-0">
          <p className="font-semibold text-sm truncate">{guild.name}</p>
          <p className="text-xs text-[--text-muted] font-mono">{guild.id}</p>
        </div>
      </div>

      {guild.approximate_member_count && (
        <div className="flex items-center gap-1.5 text-xs text-[--text-muted]">
          <Users size={12} />
          {guild.approximate_member_count.toLocaleString()} members
        </div>
      )}

      <div className="flex gap-2">
        <Link href={`/dashboard/${guild.id}`}
          className="flex-1 btn-md btn-primary rounded-lg text-center">
          <Settings size={14} /> Manage
        </Link>
        <Link href={`https://discord.com/api/oauth2/authorize?client_id=${process.env.NEXT_PUBLIC_CLIENT_ID}&permissions=8&scope=bot%20applications.commands&guild_id=${guild.id}`}
          target="_blank"
          className="btn-md btn-secondary rounded-lg p-2">
          <ExternalLink size={14} />
        </Link>
      </div>
    </div>
  );
}
