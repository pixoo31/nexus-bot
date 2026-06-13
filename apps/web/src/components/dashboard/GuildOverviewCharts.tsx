'use client';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';

const memberData = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(Date.now() - (29 - i) * 86400000).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
  joins: Math.floor(Math.random() * 18 + 3),
  leaves: Math.floor(Math.random() * 8 + 1),
}));

const cmdData = [
  { cmd: 'ban', uses: 312 }, { cmd: 'warn', uses: 245 }, { cmd: 'rank', uses: 631 },
  { cmd: 'balance', uses: 590 }, { cmd: 'daily', uses: 478 }, { cmd: 'ticket', uses: 156 },
];

const tooltipStyle = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.3)' };
const axisStyle = { fill: 'var(--text-subtle)', fontSize: 11 };

export function GuildOverviewCharts({ guildId }: { guildId: string }) {
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <div className="card p-5">
        <h3 className="font-semibold text-sm mb-0.5">Member Activity</h3>
        <p className="text-xs text-[--text-muted] mb-5">Joins vs leaves — last 30 days</p>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={memberData}>
            <defs>
              <linearGradient id="jg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={axisStyle} tickLine={false} axisLine={false} interval={9} />
            <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area type="monotone" dataKey="joins" stroke="#6366f1" fill="url(#jg)" strokeWidth={2} name="Joins" />
            <Area type="monotone" dataKey="leaves" stroke="#ef4444" fill="url(#lg)" strokeWidth={2} name="Leaves" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-sm mb-0.5">Top Commands</h3>
        <p className="text-xs text-[--text-muted] mb-5">Most used this month</p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={cmdData} layout="vertical" barSize={10}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="cmd" tick={{ ...axisStyle, fontSize: 12 }} tickLine={false} axisLine={false} width={60} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="uses" fill="#6366f1" radius={[0, 5, 5, 0]} name="Uses" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
