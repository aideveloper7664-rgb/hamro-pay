import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import AgenticChat, { SupportAgent, SupportLink } from '../components/AgenticChat';
import { API_URL } from '../services/api';

const readEmail = (): string => {
  for (const k of ['hamro_profile', 'hamropay_merchant']) {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); if (v && typeof v.email === 'string' && v.email) return v.email; } catch { /* ignore */ }
  }
  return '';
};

// Standalone full-page chat: /support-chat  (optional ?agent=x)
export default function SupportChatPage() {
  const [data, setData] = useState<{ agents: SupportAgent[]; links: SupportLink[] } | null>(null);
  const initialAgent = new URLSearchParams(window.location.search).get('agent') || undefined;

  useEffect(() => {
    document.title = 'HamroPay AI Support';
    fetch(`${API_URL}/api/support/config`)
      .then((r) => r.json())
      .then((j) => setData({ agents: Array.isArray(j?.agents) ? j.agents : [], links: Array.isArray(j?.links) ? j.links : [] }))
      .catch(() => setData({ agents: [], links: [] }));
  }, []);

  if (data === null) return <div className="h-screen bg-[#07040a]" />;
  if (data.agents.length === 0) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-[#0b0b10] px-6 text-center text-white">
        <img src="/hamropay-ai-logo.png" alt="HamroPay" className="h-16 w-16 rounded-2xl" />
        <div className="text-lg font-bold">Assistant not available right now</div>
        <div className="text-sm text-white/50">Please use another support channel.</div>
        <div className="flex flex-wrap justify-center gap-2">
          {data.links.map((l) => <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold hover:border-[#ff1e4b]">{l.label}</a>)}
        </div>
        <a href="/" className="rounded-xl bg-gradient-to-br from-[#ff1e4b] to-[#8f0d2a] px-4 py-2 text-sm font-semibold">Back to HamroPay</a>
      </div>
    );
  }
  return <AgenticChat agents={data.agents} links={data.links} email={readEmail()} initialAgent={initialAgent} showToast={(m, t) => (t === 'error' ? toast.error(m) : toast(m))} />;
}
