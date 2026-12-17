import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Loader2, Plus, ShieldCheck, Server, Trash2 } from 'lucide-react';
import { DevSettings, SavedWebhook, addLabeledWebhook, deleteWebhook, getDevSettings, getSavedWebhooks, saveDevSettings } from '../services/developer.service';
import type { ShowToastFn } from '../services/plans.service';

const API_BASE = (import.meta as any).env?.VITE_API_URL || 'https://hamropay-backends-54xp.onrender.com';

const Toggle: React.FC<{ on: boolean; onChange: (v: boolean) => void; disabled?: boolean }> = ({ on, onChange, disabled }) => (
  <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}
    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${on ? 'bg-emerald-500' : 'bg-white/15'}`}>
    <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
  </button>
);

const Box: React.FC<{ title: string; hint?: string; icon?: React.ReactNode; children: React.ReactNode }> = ({ title, hint, icon, children }) => (
  <div className="mt-4 rounded-xl bg-black/40 border border-white/10 p-4">
    <div className="flex items-center gap-2 text-sm font-semibold text-white">{icon}{title}</div>
    {hint && <p className="text-xs text-white/50 mt-1 mb-3">{hint}</p>}
    {children}
  </div>
);

/** Webhook triggers, Switch webhooks (?switch=ID), Gateway IP + IP whitelist, payload example. */
const ApiWebhookExtras: React.FC<{ showToast?: ShowToastFn; webhookLimit: number | null; reloadKey?: number }> = ({ showToast, webhookLimit, reloadKey = 0 }) => {
  const [st, setSt] = useState<DevSettings | null>(null);
  const [hooks, setHooks] = useState<SavedWebhook[]>([]);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const [ipText, setIpText] = useState('');

  const load = useCallback(async () => {
    try { const [s, h] = await Promise.all([getDevSettings(), getSavedWebhooks()]); setSt(s); setHooks(h); } catch { /* ignore */ }
  }, []);
  useEffect(() => { load(); }, [load, reloadKey]);

  const copy = (t: string) => { navigator.clipboard?.writeText(t); showToast?.('Copied', 'success'); };
  const toggle = async (k: 'webhook_success' | 'webhook_failed', v: boolean) => {
    if (!st) return;
    setSt({ ...st, [k]: v });
    try { setSt(await saveDevSettings({ [k]: v })); } catch (e: any) { showToast?.(e?.message || 'Could not save', 'error'); load(); }
  };
  const saveIps = async (list: string[]) => {
    setBusy(true);
    try { const n = await saveDevSettings({ allowed_ips: list }); setSt(prev => ({ ...(prev as DevSettings), ...n })); setIpText(''); showToast?.('IP whitelist updated', 'success'); }
    catch (e: any) { showToast?.(e?.message || 'Invalid IP', 'error'); } finally { setBusy(false); }
  };
  const addHook = async () => {
    if (!url.trim()) return;
    setBusy(true);
    try { await addLabeledWebhook(url.trim(), label.trim()); setUrl(''); setLabel(''); showToast?.('Webhook added', 'success'); await load(); }
    catch (e: any) { showToast?.(e?.message || 'Could not add', 'error'); } finally { setBusy(false); }
  };
  const delHook = async (u: string) => { setBusy(true); try { await deleteWebhook(u); await load(); } catch (e: any) { showToast?.(e?.message || 'Failed', 'error'); } finally { setBusy(false); } };

  if (!st) return null;
  const sample = JSON.stringify({ event: 'payment.success', order_id: 'HP1700000000ABCD', link_id: null, utr: '412345678901', amount: 100, net_amount: 100, commission: 2 }, null, 2);
  const gw = st.gateway_ips;

  return (
    <>
      <Box title="Webhook Triggers" hint="Choose which events are sent to your webhooks. payment.test is always sent from the Test button." icon={<ShieldCheck size={16} />}>
        {([['webhook_success', 'Payment Success', 'payment.success'], ['webhook_failed', 'Payment Failed / Cancelled', 'payment.failed']] as const).map(([k, name, ev]) => (
          <div key={k} className="flex items-center justify-between py-2 border-t border-white/5 first:border-0">
            <div><div className="text-sm text-white">{name}</div><code className="text-[11px] text-white/40">{ev}</code></div>
            <Toggle on={st[k]} onChange={(v) => toggle(k, v)} />
          </div>
        ))}
      </Box>

      <Box title={`Switch Webhooks (${hooks.length}${webhookLimit === null ? '' : '/' + webhookLimit})`} hint="Add extra webhooks, then send an order to only one of them by adding ?switch=ID to create-order. Without it, all webhooks get the event.">
        {hooks.map((w) => (
          <div key={w.url} className="flex items-center gap-2 py-2 border-t border-white/5 first:border-0">
            <div className="flex-1 min-w-0">
              <div className="text-xs text-white/80 truncate">{w.label ? `${w.label} · ` : ''}{w.url}</div>
              {w.id && <button type="button" onClick={() => copy(`?switch=${w.id}`)} className="mt-1 inline-flex items-center gap-1 text-[11px] text-emerald-400 cursor-pointer"><Copy size={11} />?switch={w.id}</button>}
            </div>
            <button type="button" aria-label="Delete webhook" onClick={() => delHook(w.url)} disabled={busy} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded cursor-pointer"><Trash2 size={14} /></button>
          </div>
        ))}
        <div className="flex flex-col sm:flex-row gap-2 mt-3">
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (optional)" maxLength={40} className="sm:w-36 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white" />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://yoursite.com/webhook-2" className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white" />
          <button type="button" onClick={addHook} disabled={busy || !url.trim()} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-emerald-500 text-black text-sm font-semibold disabled:opacity-50 cursor-pointer">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}Add
          </button>
        </div>
      </Box>

      <Box title="Server Gateway IP & IP Whitelist" hint="Whitelist on your side: allow these IPs to receive our webhooks. Whitelist here: only your server IPs may call the API." icon={<Server size={16} />}>
        <div className="text-xs text-white/60 mb-1">Server Gateway IP</div>
        {gw.length ? (
          <div className="flex flex-wrap gap-2 mb-3">{gw.map((ip) => <button key={ip} type="button" onClick={() => copy(ip)} className="px-2 py-1 rounded bg-white/10 text-xs text-white font-mono cursor-pointer">{ip}</button>)}</div>
        ) : <div className="text-xs text-white/40 mb-3">Not configured yet.</div>}
        <div className="text-xs text-white/60 mb-1">Allowed API IPs {st.allowed_ips.length === 0 && <span className="text-white/40">(empty = any IP allowed)</span>}</div>
        <div className="flex flex-wrap gap-2 mb-2">
          {st.allowed_ips.map((ip) => (
            <span key={ip} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/15 text-xs text-emerald-300 font-mono">{ip}
              <button type="button" aria-label={`Remove ${ip}`} onClick={() => saveIps(st.allowed_ips.filter((x) => x !== ip))} className="cursor-pointer">×</button></span>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={ipText} onChange={(e) => setIpText(e.target.value)} placeholder={st.your_ip ? `e.g. ${st.your_ip}` : 'Server IP'} className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono" />
          <button type="button" disabled={busy || !ipText.trim()} onClick={() => saveIps([...st.allowed_ips, ipText.trim()])} className="px-3 py-2 rounded-lg bg-emerald-500 text-black text-sm font-semibold disabled:opacity-50 cursor-pointer">Add IP</button>
        </div>
        <p className="text-[11px] text-amber-300/80 mt-2">Careful: once an IP is added, calls from any other IP get IP_NOT_ALLOWED. Your current IP: <span className="font-mono">{st.your_ip}</span> (your server's IP may differ).</p>
      </Box>

      <Box title="Webhook Payload Example">
        <pre className="text-[11px] leading-relaxed text-emerald-200 bg-black/50 rounded-lg p-3 overflow-x-auto">{sample}</pre>
        <p className="text-[11px] text-white/40 mt-2">Header <code>X-HamroPay-Signature</code> = HMAC-SHA256(API key, raw body). API base: <code>{API_BASE}</code></p>
        <a href="/docs" className="inline-block mt-2 text-xs text-emerald-400 underline">View Full Docs</a>
      </Box>
    </>
  );
};

export default ApiWebhookExtras;
