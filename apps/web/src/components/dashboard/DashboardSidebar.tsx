'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Shield, Ticket, Coins, TrendingUp, Gift, Gamepad2, BarChart3, Settings, ChevronLeft, ExternalLink } from 'lucide-react';
import { useState } from 'react';

const NAV = [
  { label: 'Overview',  icon: LayoutDashboard, href: '' },
  { label: 'Moderation',icon: Shield,          href: '/moderation' },
  { label: 'Tickets',   icon: Ticket,          href: '/tickets' },
  { label: 'Economy',   icon: Coins,           href: '/economy' },
  { label: 'Leveling',  icon: TrendingUp,      href: '/leveling' },
  { label: 'Giveaways', icon: Gift,            href: '/giveaways' },
  { label: 'Games',     icon: Gamepad2,        href: '/games' },
  { label: 'Analytics', icon: BarChart3,       href: '/analytics' },
  { label: 'Settings',  icon: Settings,        href: '/settings' },
];

function cn(...c: (string | boolean | undefined)[]) { return c.filter(Boolean).join(' '); }

export function DashboardSidebar({ guildId }: { guildId?: string }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const base = guildId ? `/dashboard/${guildId}` : '/dashboard';

  return (
    <aside className={cn(
      'flex flex-col bg-[--bg-secondary] border-r border-[--border] shrink-0 transition-all duration-200',
      collapsed ? 'w-[60px]' : 'w-[220px]'
    )}>
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-[--border]">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white text-sm shrink-0">N</div>
        {!collapsed && <span className="ml-2.5 font-bold truncate">Nexus</span>}
        <button
          onClick={() => setCollapsed(v => !v)}
          className="ml-auto p-1 rounded hover:bg-[--bg-tertiary] text-[--text-muted] hover:text-[--text-primary] transition-colors shrink-0"
        >
          <ChevronLeft size={15} className={cn('transition-transform duration-200', collapsed && 'rotate-180')} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
        {guildId ? NAV.map(item => {
          const href = `${base}${item.href}`;
          const active = item.href === '' ? pathname === base : pathname.startsWith(href);
          return (
            <Link key={item.href} href={href}
              className={cn('nav-item', active && 'active', collapsed && 'justify-center px-2')}>
              <item.icon size={17} className="shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        }) : (
          <Link href="/dashboard" className={cn('nav-item', pathname === '/dashboard' && 'active', collapsed && 'justify-center px-2')}>
            <LayoutDashboard size={17} className="shrink-0" />
            {!collapsed && <span>My Servers</span>}
          </Link>
        )}
      </nav>

      {/* Bottom */}
      <div className="p-2 border-t border-[--border]">
        <Link href="https://discord.gg/nexus" target="_blank"
          className={cn('nav-item', collapsed && 'justify-center px-2')}>
          <ExternalLink size={15} className="shrink-0" />
          {!collapsed && <span className="text-xs">Support</span>}
        </Link>
      </div>
    </aside>
  );
}
