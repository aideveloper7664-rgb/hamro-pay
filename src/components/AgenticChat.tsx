import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, ExternalLink, Loader2, PanelLeft, Send, Sparkles, SquarePen, Trash2 } from 'lucide-react';
import { API_URL } from '../services/api';

export type SupportAgent = { id: string; name: string; tagline: string };
type Msg = { role: 'user' | 'assistant'; content: string; agent?: string };
type Conv = { id: string; agent: string; title: string; updatedAt: number; messages: Msg[] };

const MAX_CONVS = 30;
const MAX_MSGS = 60;
const SUGGESTIONS = ['How do payment links work?', 'How do withdrawals work?', 'What are Hamro Credits?'];

const storeKey = (email: string) => `hamropay_ai_chats_${(email || 'guest').toLowerCase()}`;
const loadConvs = (email: string): Conv[] => {
  try {
    const v = JSON.parse(localStorage.getItem(storeKey(email)) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
};
const saveConvs = (email: string, c: Conv[]) => {
  try { localStorage.setItem(storeKey(email), JSON.stringify(c.slice(0, MAX_CONVS))); } catch { /* storage full/blocked */ }
};
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ago = (t: number) => {
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
};

interface Props {
  agents: SupportAgent[];
  email: string;
  onBack?: () => void;
  fullPage?: boolean;
  initialAgent?: string;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export default function AgenticChat({ agents, email, onBack, showToast, fullPage, initialAgent }: Props) {
  const [convs, setConvs] = useState<Conv[]>(() => loadConvs(email));
  const [activeId, setActiveId] = useState<string>('');
  const [agent, setAgent] = useState<string>(agents.find((a) => a.id === initialAgent)?.id || agents[0]?.id || 'x');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [sidebar, setSidebar] = useState<boolean>(() => (typeof window === 'undefined' ? true : window.innerWidth >= 768));
  const [modelMenu, setModelMenu] = useState(false);
  const closeOnMobile = () => { if (window.innerWidth < 768) setSidebar(false); };
  const endRef = useRef<HTMLDivElement>(null);

  const active = useMemo(() => convs.find((c) => c.id === activeId) || null, [convs, activeId]);
  const messages = active?.messages || [];
  const agentName = (id?: string) => agents.find((a) => a.id === id)?.name || 'HamroPay AI';

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages.length, busy]);

  const persist = (next: Conv[]) => {
    next.sort((a, b) => b.updatedAt - a.updatedAt);
    setConvs(next);
    saveConvs(email, next);
  };

  const newChat = () => { setActiveId(''); setInput(''); closeOnMobile(); };

  const openConv = (c: Conv) => {
    setActiveId(c.id);
    if (agents.some((a) => a.id === c.agent)) setAgent(c.agent);
    closeOnMobile();
  };

  const removeConv = (id: string) => {
    persist(convs.filter((c) => c.id !== id));
    if (id === activeId) setActiveId('');
  };

  const clearAll = () => {
    if (!window.confirm('Delete all chat history?')) return;
    persist([]); setActiveId('');
  };

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput('');
    const userMsg: Msg = { role: 'user', content: t };
    let conv: Conv;
    let list: Conv[];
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
    try {
      const res = await fetch(`${API_URL}/api/support/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent, messages: conv.messages.map(({ role, content }) => ({ role, content })) })
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.reply) throw new Error(j.message || 'Something went wrong');
      const done: Conv = { ...conv, updatedAt: Date.now(), messages: [...conv.messages, { role: 'assistant' as const, content: j.reply, agent }].slice(-MAX_MSGS) };
      persist(list.map((c) => (c.id === done.id ? done : c)));
    } catch (e: any) {
      showToast(e?.message || 'Network error. Please try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const cur = agents.find((a) => a.id === agent) || agents[0];

  return (
    <div
      className={`relative flex w-full overflow-hidden bg-[#14141c] ${fullPage ? '' : 'mx-auto max-w-5xl rounded-2xl border border-white/10'}`}
      style={{ height: fullPage ? '100dvh' : 'min(80vh, 740px)' }}
    >
      {/* Sidebar (collapsible) */}
      {sidebar && <div className="absolute inset-0 z-20 bg-black/50 md:hidden" onClick={() => setSidebar(false)} />}
      <aside
        className={`${sidebar ? 'flex' : 'hidden'} absolute inset-y-0 left-0 z-30 w-72 shrink-0 flex-col border-r border-white/10 bg-[#0f0f16] md:static md:z-auto`}
      >
        <div className="flex items-center gap-2 p-3">
          <button onClick={newChat} className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-semibold text-white hover:border-[#ff1e4b]">
            <SquarePen size={16} className="text-[#ff1e4b]" /> New chat
          </button>
          <button onClick={() => setSidebar(false)} className="rounded-lg p-2 text-white/60 hover:bg-white/10" title="Close sidebar"><PanelLeft size={18} /></button>
        </div>
        <div className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-white/35">Recent chats</div>
        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-2">
          {convs.length === 0 && <div className="px-3 py-8 text-center text-xs text-white/35">No chats yet</div>}
          {convs.map((c) => (
            <div key={c.id} className={`group flex items-center gap-1 rounded-lg px-2.5 py-2 ${c.id === activeId ? 'bg-white/10' : 'hover:bg-white/5'}`}>
              <button onClick={() => openConv(c)} className="min-w-0 flex-1 text-left">
                <div className="truncate text-sm text-white/90">{c.title}</div>
                <div className="text-[10.5px] text-white/35">{agentName(c.agent)} · {ago(c.updatedAt)}</div>
              </button>
              <button onClick={() => removeConv(c.id)} className="rounded p-1 text-white/30 opacity-100 hover:text-[#ff1e4b] md:opacity-0 md:group-hover:opacity-100" aria-label="Delete chat"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        {convs.length > 0 && (
          <button onClick={clearAll} className="border-t border-white/10 px-4 py-2.5 text-left text-xs text-white/40 hover:text-[#ff1e4b]">Clear all history</button>
        )}
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1 border-b border-white/10 px-2 py-2.5">
          {onBack && <button onClick={onBack} className="rounded-lg p-2 text-white/70 hover:bg-white/10" title="Back to Support"><ArrowLeft size={18} /></button>}
          {!sidebar && <button onClick={() => setSidebar(true)} className="rounded-lg p-2 text-white/70 hover:bg-white/10" title="Open sidebar"><PanelLeft size={18} /></button>}
          {!sidebar && <button onClick={newChat} className="rounded-lg p-2 text-white/70 hover:bg-white/10" title="New chat"><SquarePen size={18} /></button>}

          {/* Model selector */}
          <div className="relative ml-1">
            <button
              onClick={() => agents.length > 1 && setModelMenu((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              <Sparkles size={15} className="text-[#ff1e4b]" />
              {cur?.name}
              {agents.length > 1 && <ChevronDown size={15} className={`text-white/50 transition ${modelMenu ? 'rotate-180' : ''}`} />}
            </button>
            {modelMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setModelMenu(false)} />
                <div className="absolute left-0 top-full z-50 mt-1 w-64 overflow-hidden rounded-xl border border-white/10 bg-[#1a1a24] p-1 shadow-2xl">
                  {agents.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => { setAgent(a.id); setModelMenu(false); }}
                      className="flex w-full items-start gap-2 rounded-lg px-3 py-2.5 text-left hover:bg-white/5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-white">{a.name}</div>
                        <div className="truncate text-xs text-white/45">{a.tagline || 'AI assistant'}</div>
                      </div>
                      {a.id === agent && <Check size={16} className="mt-0.5 text-[#ff1e4b]" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          {!fullPage && (
            <button
              onClick={() => window.open(`/support-chat?agent=${encodeURIComponent(agent)}`, '_blank', 'noopener')}
              className="ml-auto rounded-lg p-2 text-white/60 hover:bg-white/10"
              title="Open in new tab"
            ><ExternalLink size={17} /></button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff1e4b] to-[#8f0d2a] text-white"><Sparkles size={22} /></div>
              <div className="mb-1 text-base font-bold text-white">Hi! I'm {agentName(agent)}</div>
              <div className="mb-4 text-sm text-white/50">Ask me anything about HamroPay.</div>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((q) => (
                  <button key={q} onClick={() => send(q)} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/80 hover:border-[#ff1e4b]">{q}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm ${m.role === 'user' ? 'rounded-br-sm bg-gradient-to-br from-[#ff1e4b] to-[#8f0d2a] text-white' : 'rounded-bl-sm border border-white/10 bg-white/5 text-white/90'}`}>
                {m.role === 'assistant' && agents.length > 1 && <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#ff1e4b]">{agentName(m.agent)}</div>}
                {m.content}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex justify-start"><div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white/60"><Loader2 size={14} className="animate-spin" /> {agentName(agent)} is typing…</div></div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2 border-t border-white/10 bg-[#14141c] p-3">
          <textarea
            rows={1}
            value={input}
            maxLength={1500}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="Type your question…"
            className="max-h-28 flex-1 resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#ff1e4b]"
          />
          <button type="submit" disabled={busy || !input.trim()} className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff1e4b] to-[#8f0d2a] text-white disabled:opacity-40" aria-label="Send">
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
