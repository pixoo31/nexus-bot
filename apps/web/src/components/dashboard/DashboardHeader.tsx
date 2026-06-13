'use client';
import { Session } from 'next-auth';
import { signOut } from 'next-auth/react';
import Image from 'next/image';
import { Bell, LogOut, ChevronDown, Sun, Moon, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '@/app/ThemeProvider';

export function DashboardHeader({ session }: { session: Session }) {
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const user = session.user as any;

  return (
    <header className="h-16 border-b border-[--border] flex items-center justify-between px-6 bg-[--bg-secondary]/60 backdrop-blur-sm shrink-0">
      <div />
      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button onClick={toggle} className="p-2 rounded-lg hover:bg-[--bg-tertiary] text-[--text-muted] hover:text-[--text-primary] transition-colors">
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Notifications */}
        <button className="p-2 rounded-lg hover:bg-[--bg-tertiary] text-[--text-muted] hover:text-[--text-primary] transition-colors relative">
          <Bell size={16} />
        </button>

        {/* User menu */}
        <div className="relative">
          <button onClick={() => setOpen(v => !v)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[--bg-tertiary] transition-colors">
            {user.image ? (
              <Image src={user.image} alt={user.name || ''} width={26} height={26} className="rounded-full" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">{user.name?.[0]}</div>
            )}
            <span className="text-sm font-medium max-w-[120px] truncate hidden sm:block">{user.name}</span>
            <ChevronDown size={13} className="text-[--text-muted]" />
          </button>

          {open && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-52 card shadow-xl py-1.5 z-20 animate-slide-down">
                <div className="px-4 py-2 border-b border-[--border] mb-1">
                  <p className="text-xs font-semibold truncate">{user.name}</p>
                  <p className="text-xs text-[--text-muted] truncate">{user.email}</p>
                </div>
                <button
                  onClick={() => { signOut({ callbackUrl: '/' }); setOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[--text-muted] hover:text-red-400 hover:bg-red-500/5 transition-colors">
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
