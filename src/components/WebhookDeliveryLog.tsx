import React, { useCallback, useState } from 'react';
import { ChevronDown, Loader2, RefreshCw, RotateCcw } from 'lucide-react';
import { getWebhookDeliveries, resendWebhookDelivery, WebhookDelivery } from '../services/developer.service';
import type { ShowToastFn } from '../services/plans.service';

const ago = (iso: string) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};

/** Collapsible "what did my server answer" list for the Webhooks panel. Loads only when opened. */
const WebhookDeliveryLog: React.FC<{ showToast?: ShowToastFn; reloadKey?: number }> = ({ showToast, reloadKey = 0 }) => {
  const [openPanel, setOpenPanel] = useState(false);
  const [log, setLog] = useState<WebhookDelivery[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [resending, setResending] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setLog(await getWebhookDeliveries(30)); } catch { setLog(prev => prev ?? []); } finally { setLoading(false); }
  }, []);

  React.useEffect(() => { if (openPanel) load(); }, [openPanel, load, reloadKey]);

  const resend = async (d: WebhookDelivery) => {
    setResending(d.id);
    try {
      const r = await resendWebhookDelivery(d.id);
      showToast?.(r?.ok ? `Sent again · HTTP ${r.status}` : (r?.error || 'Resend failed'), r?.ok ? 'success' : 'error');
      load();
    } catch (e: any) { showToast?.(e?.message || 'Resend failed', 'error'); } finally { setResending(null); }
  };

  return (
    <div className="mt-4 rounded-xl bg-black/40 border border-white/10">
      <button type="button" onClick={() => setOpenPanel(v => !v)} aria-expanded={openPanel} className="w-full flex items-center justify-between gap-2 p-3 text-left cursor-pointer">
        <span className="text-[11px] font-extrabold tracking-wider text-[#b89fa5]">DELIVERY LOG <span className="font-semibold normal-case tracking-normal">(what your server answered)</span></span>
        <ChevronDown className={`w-4 h-4 text-[#b89fa5] transition-transform ${openPanel ? 'rotate-180' : ''}`} />
      </button>
      {openPanel && (
        <div className="px-3 pb-3 space-y-2">
          <div className="flex justify-end">
            <button type="button" onClick={load} disabled={loading} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-60">
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
          {log === null ? <div className="h-12 rounded-lg bg-white/[0.04] animate-pulse" />
            : log.length === 0 ? <div className="text-xs text-[#b89fa5] p-2">Nothing sent yet. Press Test or wait for a payment.</div>
            : log.map(d => {
              const isOpen = open === d.id;
              return (
                <div key={d.id} className="rounded-lg bg-black/40 border border-white/10">
                  <button type="button" onClick={() => setOpen(isOpen ? null : d.id)} aria-expanded={isOpen} className="w-full flex items-center gap-2.5 p-2.5 text-left cursor-pointer">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${d.ok ? 'bg-[#2bf29a]' : 'bg-rose-500'}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-xs font-extrabold text-white">
                        <span className="truncate">{d.event || 'event'}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${d.ok ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>{d.status_code ? `HTTP ${d.status_code}` : 'No response'}</span>
                        {d.attempt > 1 && <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px]">retry {d.attempt - 1}</span>}
                      </span>
                      <span className="block text-[11px] text-[#b89fa5] truncate">{d.order_id || '—'} · {d.duration_ms ?? 0} ms · {ago(d.created_at)}</span>
                    </span>
                    <ChevronDown className={`w-4 h-4 text-[#b89fa5] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-2.5 pb-2.5 space-y-2">
                      <div className="text-[11px] font-mono text-[#b89fa5] break-all">{d.url}</div>
                      {d.error && <div className="text-[11.5px] font-semibold text-rose-400">{d.error}</div>}
                      <pre className="text-[11px] leading-relaxed text-emerald-300 bg-black/50 rounded-lg p-2 overflow-auto max-h-40">{JSON.stringify(d.payload, null, 2)}</pre>
                      <button type="button" onClick={() => resend(d)} disabled={resending === d.id} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
                        {resending === d.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />} Resend this event
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};

export default WebhookDeliveryLog;
