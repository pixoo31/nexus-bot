'use client';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { useState } from 'react';
import { Shield, Zap, BarChart3 } from 'lucide-react';

const PERKS = [
  { icon: Shield,    label: 'Full moderation control'     },
  { icon: Zap,       label: 'Real-time server management' },
  { icon: BarChart3, label: 'Analytics & insights'        },
];

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  return (
    <div className="min-h-screen bg-[--bg-primary] flex">
      {/* Left panel */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-indigo-600 to-purple-700 p-12 flex-col justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center font-bold text-white text-sm">N</div>
          <span className="font-bold text-white text-lg">Nexus Bot</span>
        </div>
        <div>
          <h2 className="text-4xl font-extrabold text-white mb-4">Manage your servers<br />like never before.</h2>
          <ul className="space-y-3 mt-6">
            {PERKS.map(p => (
              <li key={p.label} className="flex items-center gap-3 text-white/80 text-sm">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center"><p.icon size={14} className="text-white" /></div>
                {p.label}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-white/40 text-xs">© 2026 Nexus Bot</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white text-sm">N</div>
            <span className="font-bold text-lg">Nexus Bot</span>
          </div>
          <h1 className="text-2xl font-bold mb-1">Welcome back</h1>
          <p className="text-[--text-muted] text-sm mb-8">Sign in with Discord to access your dashboard</p>

          <div className="card p-6 space-y-4">
            <button
              onClick={async () => { setLoading(true); await signIn('discord', { callbackUrl: '/dashboard' }); }}
              disabled={loading}
              className="btn-lg btn-discord w-full rounded-xl disabled:opacity-60"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.1 18.08.114 18.103.133 18.117a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>
              )}
              {loading ? 'Redirecting...' : 'Continue with Discord'}
            </button>
            <p className="text-center text-xs text-[--text-subtle]">
              By signing in you agree to our{' '}
              <Link href="/terms" className="text-indigo-400 hover:underline">Terms</Link> and{' '}
              <Link href="/privacy" className="text-indigo-400 hover:underline">Privacy Policy</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
