import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import AgenticChat, { SupportAgent } from '../components/AgenticChat';
import { API_URL } from '../services/api';

const readEmail = (): string => {
  for (const k of ['hamro_profile', 'hamropay_merchant']) {
    try {
      const v = JSON.parse(localStorage.getItem(k) || 'null');
      if (v && typeof v.email === 'string' && v.email) return v.email;
    } catch { /* ignore */ }
  }
  return '';
};

// Standalone full-page chat: /support-chat  (optional ?agent=x)
export default function SupportChatPage() {
  const [agents, setAgents] = useState<SupportAgent[] | null>(null);
  const initialAgent = new URLSearchParams(window.location.search).get('agent') || undefined;

  useEffect(() => {
    document.title = 'HamroPay Support Chat';
    fetch(`${API_URL}/api/support/config`)
      .then((r) => r.json())
      .then((j) => setAgents(Array.isArray(j?.agents) ? j.agents : []))
      .catch(() => setAgents([]));
  }, []);

  if (agents === null) {
    return <div className="flex h-screen items-center justify-center bg-[#0b0b10] text-white/60"><Loader2 className="animate-spin" /></div>;
  }
  if (agents.length === 0) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-[#0b0b10] px-6 text-center text-white">
        <div className="text-lg font-bold">Assistant not available right now</div>
        <div className="text-sm text-white/50">Please use another support channel from the Support page.</div>
        <a href="/" className="rounded-xl bg-gradient-to-br from-[#ff1e4b] to-[#8f0d2a] px-4 py-2 text-sm font-semibold">Back to HamroPay</a>
      </div>
    );
  }
  return (
    <div className="bg-[#0b0b10]">
      <AgenticChat agents={agents} email={readEmail()} initialAgent={initialAgent} fullPage showToast={(m, t) => (t === 'error' ? toast.error(m) : toast(m))} onBack={() => { window.location.href = '/'; }} />
    </div>
  );
}
