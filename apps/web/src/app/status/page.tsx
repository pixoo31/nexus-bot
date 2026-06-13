export default function StatusPage() {
  const services = [
    { name: 'Discord Bot', status: 'operational', uptime: '99.98%' },
    { name: 'Web Dashboard', status: 'operational', uptime: '99.95%' },
    { name: 'Database', status: 'operational', uptime: '99.99%' },
    { name: 'Music (Lavalink)', status: 'operational', uptime: '99.90%' },
    { name: 'Redis Cache', status: 'operational', uptime: '99.99%' },
    { name: 'AI Services', status: 'operational', uptime: '99.85%' },
  ];
  const colors: Record<string, string> = { operational: 'bg-green-400', degraded: 'bg-yellow-400', outage: 'bg-red-400' };
  return (
    <div className="min-h-screen bg-dark-300 text-white p-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-brand-600 flex items-center justify-center text-2xl font-bold mx-auto mb-4">N</div>
          <h1 className="text-3xl font-bold mb-2">System Status</h1>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-500/20 border border-green-500/30 rounded-full text-green-400 text-sm">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" /> All systems operational
          </div>
        </div>
        <div className="space-y-3">
          {services.map(s => (
            <div key={s.name} className="card p-4 flex items-center gap-4">
              <div className={`w-3 h-3 rounded-full ${colors[s.status]}`} />
              <div className="flex-1"><p className="font-medium">{s.name}</p><p className="text-xs text-gray-500 capitalize">{s.status}</p></div>
              <span className="text-sm text-gray-400">{s.uptime} uptime</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
