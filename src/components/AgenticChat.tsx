import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check, ChevronDown, Coins, Copy, Crown, ExternalLink, Facebook, Instagram, Key, Link2, Mail, MessageCircle, Palette,
  PanelLeft, Phone, Send, SquarePen, Trash2, Wallet, Youtube, Headphones, ArrowUp
} from 'lucide-react';
import { API_URL } from '../services/api';

export type SupportAgent = { id: string; name: string; tagline: string };
export type SupportLink = { id: string; label: string; desc: string; icon: string; url: string };
type Msg = { role: 'user' | 'assistant' | 'note'; content: string; agent?: string; needsHuman?: boolean; error?: boolean };
type Conv = { id: string; agent: string; title: string; updatedAt: number; messages: Msg[] };

const LOGO = '/hamropay-ai-logo.png';
const MAX_CONVS = 30;
const MAX_MSGS = 60;

const QUESTIONS: { icon: React.ReactNode; text: string }[] = [
  { icon: <Link2 size={18} />, text: 'Payment link kaise banau?' },
  { icon: <Key size={18} />, text: 'API key aur webhook kaise lagau?' },
  { icon: <Coins size={18} />, text: 'Hamro Credits kya hai?' },
  { icon: <Crown size={18} />, text: 'Plans aur commission kitna hai?' },
  { icon: <Palette size={18} />, text: 'Checkout page customize kaise karu?' },
  { icon: <Wallet size={18} />, text: 'Mera payment confirm kyun nahi hua?' }
];

const ICONS: Record<string, { icon: React.ReactNode; color: string }> = {
  telegram: { icon: <Send size={16} />, color: '#2AABEE' },
  whatsapp: { icon: <MessageCircle size={16} />, color: '#25D366' },
  instagram: { icon: <Instagram size={16} />, color: '#E1306C' },
  youtube: { icon: <Youtube size={16} />, color: '#FF0000' },
  facebook: { icon: <Facebook size={16} />, color: '#1877F2' },
  email: { icon: <Mail size={16} />, color: '#ff1e4b' },
  phone: { icon: <Phone size={16} />, color: '#2bf29a' },
  link: { icon: <ExternalLink size={16} />, color: '#ff1e4b' }
};

const storeKey = (email: string) => `hamropay_ai_chats_${(email || 'guest').toLowerCase()}`;
const loadConvs = (email: string): Conv[] => {
  try { const v = JSON.parse(localStorage.getItem(storeKey(email)) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};
const saveConvs = (email: string, c: Conv[]) => { try { localStorage.setItem(storeKey(email), JSON.stringify(c.slice(0, MAX_CONVS))); } catch { /* ignore */ } };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ago = (t: number) => {
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return `${m}m ago`; if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
};

const CSS = `
@keyframes hpai-spin{to{transform:rotate(360deg)}}
@keyframes hpai-spin-rev{to{transform:rotate(-360deg)}}
@keyframes hpai-pulse{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.08);opacity:1}}
@keyframes hpai-glow{0%,100%{box-shadow:0 0 30px rgba(255,30,75,.45),0 0 80px rgba(143,13,42,.35)}50%{box-shadow:0 0 55px rgba(255,30,75,.8),0 0 130px rgba(143,13,42,.6)}}
@keyframes hpai-scan{0%{transform:translateY(-100%)}100%{transform:translateY(100%)}}
@keyframes hpai-bar{0%{width:0}100%{width:100%}}
@keyframes hpai-fadeup{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes hpai-fadeout{to{opacity:0;visibility:hidden}}
@keyframes hpai-shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
@keyframes hpai-blink{50%{opacity:0}}
@keyframes hpai-orbit{from{transform:rotate(0) translateX(var(--r)) rotate(0)}to{transform:rotate(360deg) translateX(var(--r)) rotate(-360deg)}}
@keyframes hpai-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.hpai-fadeup{animation:hpai-fadeup .45s ease both}
.hpai-grid{background-image:linear-gradient(rgba(255,30,75,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,30,75,.07) 1px,transparent 1px);background-size:38px 38px}
.hpai-shim{background:linear-gradient(90deg,rgba(255,255,255,.04) 25%,rgba(255,30,75,.22) 50%,rgba(255,255,255,.04) 75%);background-size:200% 100%;animation:hpai-shimmer 1.4s linear infinite;border-radius:8px}
`;

// ---------- Splash ----------
function AiSplash({ names, onDone }: { names: string[]; onDone: () => void }) {
  const steps = ['Booting HamroPay AI…', 'Loading payment knowledge…', 'Connecting models…', 'Ready!'];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t1 = setInterval(() => setI((v) => Math.min(v + 1, steps.length - 1)), 600);
    const t2 = setTimeout(onDone, 2500);
    return () => { clearInterval(t1); clearTimeout(t2); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="hpai-grid fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#07040a]" style={{ animation: 'hpai-fadeout .5s ease 2s forwards' }}>
      <div className="pointer-events-none absolute inset-x-0 h-1/3 bg-gradient-to-b from-transparent via-[#ff1e4b]/15 to-transparent" style={{ animation: 'hpai-scan 2.2s linear infinite' }} />
      <div className="relative flex h-56 w-56 items-center justify-center">
        <div className="absolute inset-0 rounded-full" style={{ background: 'conic-gradient(from 0deg,transparent,#ff1e4b,transparent 55%)', animation: 'hpai-spin 1.6s linear infinite', WebkitMask: 'radial-gradient(circle,transparent 62%,#000 63%)', mask: 'radial-gradient(circle,transparent 62%,#000 63%)' }} />
        <div className="absolute inset-4 rounded-full" style={{ background: 'conic-gradient(from 180deg,transparent,#8f0d2a,transparent 45%)', animation: 'hpai-spin-rev 2.4s linear infinite', WebkitMask: 'radial-gradient(circle,transparent 66%,#000 67%)', mask: 'radial-gradient(circle,transparent 66%,#000 67%)' }} />
        {[0, 1, 2].map((n) => (
          <span key={n} className="absolute left-1/2 top-1/2 -ml-1 -mt-1 h-2 w-2 rounded-full bg-[#ff1e4b]" style={{ ['--r' as any]: `${86 + n * 6}px`, animation: `hpai-orbit ${1.8 + n * 0.7}s linear infinite`, animationDelay: `${n * -0.4}s`, boxShadow: '0 0 12px #ff1e4b' }} />
        ))}
        <img src={LOGO} alt="HamroPay" className="relative h-28 w-28 rounded-3xl" style={{ animation: 'hpai-pulse 1.4s ease-in-out infinite, hpai-glow 1.4s ease-in-out infinite' }} />
      </div>
      <div className="mt-8 text-2xl font-extrabold tracking-wide text-white">Hamro<span className="text-[#ff1e4b]">Pay</span> <span className="text-white/60">AI</span></div>
      <div className="mt-2 h-5 text-sm text-[#ff6b8a]" key={i} style={{ animation: 'hpai-fadeup .3s ease' }}>{steps[i]}</div>
      <div className="mt-5 h-1.5 w-64 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#8f0d2a] to-[#ff1e4b]" style={{ animation: 'hpai-bar 2.2s ease-out forwards' }} /></div>
      <div className="mt-4 flex gap-2">{names.map((n) => <span key={n} className="rounded-full border border-[#ff1e4b]/40 bg-[#ff1e4b]/10 px-3 py-1 text-[11px] font-semibold text-[#ff8aa3]">● {n} online</span>)}</div>
    </div>
  );
}

// ---------- "AI thinking" loader ----------
function Thinking({ name }: { name: string }) {
  const lines = ['Reading your question…', 'Searching HamroPay knowledge…', 'Thinking…', 'Writing the answer…'];
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((v) => (v + 1) % lines.length), 1300); return () => clearInterval(t); }, []);
  return (
    <div className="hpai-fadeup flex items-start gap-3">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
        <div className="absolute inset-0 rounded-full" style={{ background: 'conic-gradient(from 0deg,transparent,#ff1e4b,transparent 60%)', animation: 'hpai-spin .9s linear infinite', WebkitMask: 'radial-gradient(circle,transparent 58%,#000 60%)', mask: 'radial-gradient(circle,transparent 58%,#000 60%)' }} />
        <img src={LOGO} alt="" className="h-7 w-7 rounded-lg" style={{ animation: 'hpai-pulse 1s ease-in-out infinite' }} />
      </div>
      <div className="w-full max-w-sm rounded-2xl rounded-tl-sm border border-[#ff1e4b]/20 bg-white/[0.04] p-3.5">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#ff8aa3]">
          <span>{name}</span><span className="text-white/30">•</span>
          <span key={i} style={{ animation: 'hpai-fadeup .3s ease' }}>{lines[i]}</span>
        </div>
        <div className="space-y-2"><div className="hpai-shim h-2.5 w-full" /><div className="hpai-shim h-2.5 w-4/5" /><div className="hpai-shim h-2.5 w-3/5" /></div>
      </div>
    </div>
  );
}

// ---------- typewriter ----------
function Typewriter({ text, animate, onTick }: { text: string; animate: boolean; onTick?: () => void }) {
  const [n, setN] = useState(animate ? 0 : text.length);
  useEffect(() => {
    if (!animate) { setN(text.length); return; }
    let cur = 0;
    const step = Math.max(2, Math.ceil(text.length / 160));
    const t = setInterval(() => { cur = Math.min(text.length, cur + step); setN(cur); onTick?.(); if (cur >= text.length) clearInterval(t); }, 16);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, animate]);
  return <>{text.slice(0, n)}{n < text.length && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-[#ff1e4b]" style={{ animation: 'hpai-blink .8s steps(1) infinite' }} />}</>;
}

function SupportButtons({ links }: { links: SupportLink[] }) {
  if (!links.length) return null;
  return (
    <div className="mt-3 rounded-xl border border-[#ff1e4b]/25 bg-[#ff1e4b]/[0.06] p-3">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/80"><Headphones size={14} className="text-[#ff1e4b]" /> Talk to our team directly</div>
      <div className="flex flex-wrap gap-2">
        {links.map((l) => {
          const ic = ICONS[l.icon] || ICONS.link;
          return (
            <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3.5 py-2 text-xs font-semibold text-white transition hover:scale-[1.03]"
              style={{ borderColor: ic.color + '66' }}>
              <span style={{ color: ic.color }}>{ic.icon}</span>{l.label}
            </a>
          );
        })}
      </div>
    </div>
  );
}

interface Props {
  agents: SupportAgent[];
  links: SupportLink[];
  email: string;
  onBack?: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  initialAgent?: string;
}

export default function AgenticChat({ agents, links, email, showToast, initialAgent }: Props) {
  const [showSplash, setShowSplash] = useState(true);
  const [convs, setConvs] = useState<Conv[]>(() => loadConvs(email));
  const [activeId, setActiveId] = useState('');
  const [agent, setAgent] = useState<string>(agents.find((a) => a.id === initialAgent)?.id || agents[0]?.id || 'x');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [sidebar, setSidebar] = useState<boolean>(() => window.innerWidth >= 900);
  const [modelMenu, setModelMenu] = useState(false);
  const [typingIdx, setTypingIdx] = useState<number>(-1);
  const scroller = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const active = useMemo(() => convs.find((c) => c.id === activeId) || null, [convs, activeId]);
  const messages = active?.messages || [];
  const cur = agents.find((a) => a.id === agent) || agents[0];
  const nameOf = (id?: string) => agents.find((a) => a.id === id)?.name || 'HamroPay AI';
  const closeOnMobile = () => { if (window.innerWidth < 900) setSidebar(false); };
  const toBottom = () => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight; };

  useEffect(() => { if (messages.length === 0) { const el = scroller.current; if (el) el.scrollTop = 0; } else toBottom(); }, [messages.length, busy, activeId]);
  useEffect(() => { const t = taRef.current; if (t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 140) + 'px'; } }, [input]);

  const persist = (next: Conv[]) => { next.sort((a, b) => b.updatedAt - a.updatedAt); setConvs(next); saveConvs(email, next); };
  const newChat = () => { setActiveId(''); setInput(''); setTypingIdx(-1); closeOnMobile(); };
  const openConv = (c: Conv) => { setActiveId(c.id); setTypingIdx(-1); if (agents.some((a) => a.id === c.agent)) setAgent(c.agent); closeOnMobile(); };
  const removeConv = (id: string) => { persist(convs.filter((c) => c.id !== id)); if (id === activeId) setActiveId(''); };
  const clearAll = () => { if (!window.confirm('Delete all chat history?')) return; persist([]); setActiveId(''); };

  const switchAgent = (id: string) => {
    setModelMenu(false);
    if (id === agent) return;
    setAgent(id);
    if (active && active.messages.length) {
      const note: Msg = { role: 'note', content: `Switched to ${nameOf(id)}` };
      persist(convs.map((c) => (c.id === active.id ? { ...c, agent: id, updatedAt: Date.now(), messages: [...c.messages, note] } : c)));
    }
  };

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput('');
    const userMsg: Msg = { role: 'user', content: t };
    let conv: Conv, list: Conv[];
    if (active) {
      conv = { ...active, agent, updatedAt: Date.now(), messages: [...active.messages, userMsg].slice(-MAX_MSGS) };
      list = convs.map((c) => (c.id === conv.id ? conv : c));
    } else {
      conv = { id: newId(), agent, title: t.slice(0, 48), updatedAt: Date.now(), messages: [userMsg] };
      list = [conv, ...convs];
      setActiveId(conv.id);
    }
    persist(list);
    setBusy(true);
    const finish = (m: Msg) => {
      const done: Conv = { ...conv, updatedAt: Date.now(), messages: [...conv.messages, m].slice(-MAX_MSGS) };
      setTypingIdx(done.messages.length - 1);
      persist(list.map((c) => (c.id === done.id ? done : c)));
    };
    try {
      const res = await fetch(`${API_URL}/api/support/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent, messages: conv.messages.filter((m) => m.role !== 'note' && !m.error).map(({ role, content }) => ({ role, content })) })
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.reply) {
        finish({ role: 'assistant', content: j.message || 'Something went wrong. Please try again.', agent, error: true, needsHuman: j.needs_human !== false });
      } else {
        finish({ role: 'assistant', content: j.reply, agent, needsHuman: !!j.needs_human });
      }
    } catch {
      finish({ role: 'assistant', content: 'Network error. Please check your connection and try again.', agent, error: true });
    } finally { setBusy(false); }
  };

  const copy = (txt: string) => { navigator.clipboard?.writeText(txt).then(() => showToast('Copied', 'success')).catch(() => { /* ignore */ }); };

  return (
    <div className="relative flex w-full overflow-hidden bg-[#0b0b10] text-white" style={{ height: '100dvh' }}>
      <style>{CSS}</style>
      {showSplash && <AiSplash names={agents.map((a) => a.name)} onDone={() => setShowSplash(false)} />}

      {/* Sidebar */}
      {sidebar && <div className="absolute inset-0 z-20 bg-black/60 md:hidden" onClick={() => setSidebar(false)} />}
      <aside className={`${sidebar ? 'flex' : 'hidden'} absolute inset-y-0 left-0 z-30 w-72 shrink-0 flex-col border-r border-white/10 bg-[#0f0f16] md:static md:z-auto`}>
        <div className="flex items-center gap-2 p-3">
          <img src={LOGO} alt="" className="h-9 w-9 rounded-xl" />
          <div className="min-w-0 flex-1 text-sm font-extrabold">Hamro<span className="text-[#ff1e4b]">Pay</span> AI</div>
          <button onClick={() => setSidebar(false)} className="rounded-lg p-2 text-white/60 hover:bg-white/10" title="Close sidebar"><PanelLeft size={18} /></button>
        </div>
        <div className="px-3 pb-2">
          <button onClick={newChat} className="flex w-full items-center gap-2 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#8f0d2a] px-3 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#ff1e4b]/20 hover:brightness-110"><SquarePen size={16} /> New chat</button>
        </div>
        <div className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-white/35">Recent chats</div>
        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-2">
          {convs.length === 0 && <div className="px-3 py-8 text-center text-xs text-white/35">No chats yet</div>}
          {convs.map((c) => (
            <div key={c.id} className={`group flex items-center gap-1 rounded-lg px-2.5 py-2 ${c.id === activeId ? 'bg-white/10' : 'hover:bg-white/5'}`}>
              <button onClick={() => openConv(c)} className="min-w-0 flex-1 text-left">
                <div className="truncate text-sm text-white/90">{c.title}</div>
                <div className="text-[10.5px] text-white/35">{nameOf(c.agent)} · {ago(c.updatedAt)}</div>
              </button>
              <button onClick={() => removeConv(c.id)} className="rounded p-1 text-white/30 hover:text-[#ff1e4b] md:opacity-0 md:group-hover:opacity-100" aria-label="Delete chat"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        {convs.length > 0 && <button onClick={clearAll} className="border-t border-white/10 px-4 py-2.5 text-left text-xs text-white/40 hover:text-[#ff1e4b]">Clear all history</button>}
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1 border-b border-white/10 bg-gradient-to-b from-[#2a0a14]/70 to-transparent px-2 py-2.5">
          {!sidebar && <button onClick={() => setSidebar(true)} className="rounded-lg p-2 text-white/70 hover:bg-white/10" title="Open sidebar"><PanelLeft size={18} /></button>}
          {!sidebar && <button onClick={newChat} className="rounded-lg p-2 text-white/70 hover:bg-white/10" title="New chat"><SquarePen size={18} /></button>}
          <div className="relative ml-1">
            <button onClick={() => agents.length > 1 && setModelMenu((v) => !v)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-bold hover:border-[#ff1e4b]/60">
              <img src={LOGO} alt="" className="h-5 w-5 rounded-md" />
              {cur?.name}
              {agents.length > 1 && <ChevronDown size={15} className={`text-white/50 transition ${modelMenu ? 'rotate-180' : ''}`} />}
            </button>
            {modelMenu && (<>
              <div className="fixed inset-0 z-40" onClick={() => setModelMenu(false)} />
              <div className="hpai-fadeup absolute left-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-white/10 bg-[#171722] p-1.5 shadow-2xl">
                <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-widest text-white/35">Choose assistant</div>
                {agents.map((a) => (
                  <button key={a.id} onClick={() => switchAgent(a.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${a.id === agent ? 'bg-[#ff1e4b]/15' : 'hover:bg-white/5'}`}>
                    <img src={LOGO} alt="" className="h-9 w-9 rounded-xl" />
                    <div className="min-w-0 flex-1"><div className="text-sm font-bold">{a.name}</div><div className="truncate text-xs text-white/45">{a.tagline || 'AI assistant'}</div></div>
                    {a.id === agent && <Check size={17} className="text-[#ff1e4b]" />}
                  </button>
                ))}
              </div>
            </>)}
          </div>
          <div className="ml-auto flex items-center gap-1.5 pr-2 text-[11px] text-white/40"><span className="h-2 w-2 rounded-full bg-[#2bf29a] shadow-[0_0_8px_#2bf29a]" /> Online</div>
        </div>

        {/* Messages */}
        <div ref={scroller} className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-5">
            {messages.length === 0 && (
              <div className="hpai-fadeup py-6 text-center">
                <img src={LOGO} alt="HamroPay" className="mx-auto mb-4 h-20 w-20 rounded-3xl" style={{ animation: 'hpai-float 3s ease-in-out infinite, hpai-glow 3s ease-in-out infinite' }} />
                <h1 className="text-2xl font-extrabold">Hi! I'm <span className="text-[#ff1e4b]">{cur?.name}</span></h1>
                <p className="mx-auto mt-1 max-w-md text-sm text-white/50">HamroPay ke baare mein kuch bhi poochho — payment links, API, credits, plans. Aap jis language mein likhoge, usi mein jawab milega.</p>

                {agents.length > 1 && (
                  <div className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
                    {agents.map((a) => (
                      <button key={a.id} onClick={() => switchAgent(a.id)}
                        className={`relative rounded-2xl border p-4 text-left transition ${a.id === agent ? 'border-[#ff1e4b] bg-[#ff1e4b]/10 shadow-[0_0_30px_rgba(255,30,75,.18)]' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
                        <div className="flex items-center gap-3">
                          <img src={LOGO} alt="" className="h-10 w-10 rounded-xl" />
                          <div className="min-w-0"><div className="text-sm font-extrabold">{a.name}</div><div className="truncate text-xs text-white/50">{a.tagline || 'AI assistant'}</div></div>
                        </div>
                        {a.id === agent && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#ff1e4b]"><Check size={12} /></span>}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mx-auto mt-6 grid max-w-2xl grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                  {QUESTIONS.map((q, i) => (
                    <button key={q.text} onClick={() => send(q.text)} style={{ animationDelay: `${i * 60}ms` }}
                      className="hpai-fadeup group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-sm text-white/85 transition hover:-translate-y-0.5 hover:border-[#ff1e4b]/60 hover:bg-[#ff1e4b]/10">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ff1e4b]/15 text-[#ff1e4b] group-hover:bg-[#ff1e4b] group-hover:text-white">{q.icon}</span>
                      {q.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => {
              if (m.role === 'note') return <div key={i} className="flex items-center gap-3 py-1 text-[11px] text-white/35"><span className="h-px flex-1 bg-white/10" />{m.content}<span className="h-px flex-1 bg-white/10" /></div>;
              if (m.role === 'user') return (
                <div key={i} className="hpai-fadeup flex justify-end">
                  <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-gradient-to-br from-[#ff1e4b] to-[#8f0d2a] px-4 py-2.5 text-sm text-white shadow-lg shadow-[#ff1e4b]/10">{m.content}</div>
                </div>
              );
              return (
                <div key={i} className="hpai-fadeup flex items-start gap-3">
                  <img src={LOGO} alt="" className="h-9 w-9 shrink-0 rounded-xl" />
                  <div className="min-w-0 max-w-[88%]">
                    <div className="mb-1 text-[11px] font-bold text-[#ff8aa3]">{nameOf(m.agent)}</div>
                    <div className={`whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm border px-4 py-3 text-sm leading-relaxed ${m.error ? 'border-[#ff1e4b]/40 bg-[#ff1e4b]/10 text-[#ffc2cf]' : 'border-white/10 bg-white/[0.05] text-white/90'}`}>
                      <Typewriter text={m.content} animate={i === typingIdx} onTick={toBottom} />
                    </div>
                    {m.needsHuman && <SupportButtons links={links} />}
                    {!m.error && <button onClick={() => copy(m.content)} className="mt-1 flex items-center gap-1 text-[11px] text-white/30 hover:text-white/70"><Copy size={12} /> Copy</button>}
                  </div>
                </div>
              );
            })}
            {busy && <Thinking name={nameOf(agent)} />}
          </div>
        </div>

        {/* Input */}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t border-white/10 bg-[#0b0b10] px-3 pb-3 pt-2">
          <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-white/10 bg-white/[0.05] p-2 focus-within:border-[#ff1e4b]/70">
            <textarea ref={taRef} rows={1} value={input} maxLength={1500} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
              placeholder={`Message ${cur?.name || 'HamroPay AI'}…`}
              className="max-h-36 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-white/30" />
            <button type="submit" disabled={busy || !input.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff1e4b] to-[#8f0d2a] text-white transition disabled:opacity-30" aria-label="Send"><ArrowUp size={18} /></button>
          </div>
          <div className="mx-auto mt-1.5 max-w-3xl text-center text-[10.5px] text-white/25">AI can make mistakes. For account-specific help, use the support buttons.</div>
        </form>
      </div>
    </div>
  );
}
