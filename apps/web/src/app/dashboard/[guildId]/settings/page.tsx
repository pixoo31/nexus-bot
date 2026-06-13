'use client';
import { useState } from 'react';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { Settings, Save } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SettingsPage({ params }: { params: { guildId: string } }) {
  const [language, setLanguage] = useState('en');
  const [prefix, setPrefix]     = useState('!');
  const [saving, setSaving]     = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await fetch(`/api/guilds/${params.guildId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, prefix }),
      });
      toast.success('Settings saved!');
    } catch { toast.error('Failed to save settings.'); }
    setSaving(false);
  };

  return (
    <div className="flex h-screen bg-[--bg-primary] overflow-hidden">
      <DashboardSidebar guildId={params.guildId} />
      <main className="flex-1 overflow-auto p-6">
        <div className="mb-6">
          <h1 className="text-xl font-bold flex items-center gap-2"><Settings size={20} className="text-[--text-muted]" /> Settings</h1>
          <p className="text-[--text-muted] text-sm mt-0.5">General server configuration</p>
        </div>

        <div className="max-w-lg space-y-5">
          <div className="card p-5 space-y-5">
            <h2 className="font-semibold text-sm border-b border-[--border] pb-3">General</h2>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[--text-muted] uppercase tracking-wide">Language</label>
              <select value={language} onChange={e => setLanguage(e.target.value)} className="select">
                <option value="en">🇺🇸 English</option>
                <option value="ar">🇸🇦 Arabic</option>
                <option value="fr">🇫🇷 French</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[--text-muted] uppercase tracking-wide">Custom Prefix</label>
              <input value={prefix} onChange={e => setPrefix(e.target.value)} maxLength={5} placeholder="!" className="input max-w-[120px]" />
              <p className="text-xs text-[--text-subtle]">1–5 characters. Slash commands always work regardless.</p>
            </div>

            <button onClick={save} disabled={saving} className="btn-md btn-primary rounded-lg gap-2">
              <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
