import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getApiOrders, getWebhookDeliveries, createApiOrder, WebhookDelivery } from '../services/developer.service';

type Order = {
  id: string; order_id: string; title?: string | null; amount: number; pay_amount: number;
  status: string; reason?: string | null; utr?: string | null; mode: 'test' | 'live'; created_at: string;
};
type Stats = { total: number; success: number; pending: number; failed: number };
export type ZapKind = 'summary' | 'cashier' | 'test' | 'collections';

const inr = (n: number) => '₹' + (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const fmt = (d: string) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const statusCls = (s: string) => (s === 'success' ? 'ok' : s === 'pending' ? 'wa' : 'er');

function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try {
      const res: any = await getApiOrders();
      setOrders(Array.isArray(res?.data) ? res.data : []);
      setStats(res?.stats || null);
    } catch (e: any) { setErr(e?.message || 'Failed to load'); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  return { orders, stats, loading, err, reload: load };
}

function exportCsv(name: string, rows: Order[]) {
  const head = ['Order ID', 'Title', 'Amount', 'Pay amount', 'Status', 'UTR', 'Mode', 'Date'];
  const body = rows.map((o) => [o.order_id, o.title || '', o.amount, o.pay_amount, o.status, o.utr || '', o.mode, o.created_at]);
  const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = name; a.click();
}

function Shell({ title, sub, right, children }: { title: string; sub?: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="zp-page">
      <div className="zp-head">
        <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
        <div className="zp-head-r">{right}</div>
      </div>
      {children}
    </div>
  );
}

function StatBox({ label, value, note, color }: { label: string; value: string; note?: string; color: string }) {
  return (
    <div className="zp-stat" style={{ borderTopColor: color }}>
      <div className="zp-stat-l">{label}</div>
      <div className="zp-stat-v">{value}</div>
      {note && <div className="zp-stat-n" style={{ color }}>{note}</div>}
    </div>
  );
}

function Donut({ s, p, f }: { s: number; p: number; f: number }) {
  const total = s + p + f;
  const R = 52, C = 2 * Math.PI * R;
  const seg = [[s, '#2bf29a'], [p, '#ffb834'], [f, '#ff4d6d']] as const;
  let off = 0;
  return (
    <svg viewBox="0 0 140 140" width="150" height="150">
      <circle cx="70" cy="70" r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="16" />
      {total > 0 && seg.map(([v, c], i) => {
        const len = (v / total) * C; const el = (
          <circle key={i} cx="70" cy="70" r={R} fill="none" stroke={c} strokeWidth="16"
            strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />);
        off += len; return el;
      })}
      <text x="70" y="68" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="800">{total}</text>
      <text x="70" y="86" textAnchor="middle" fill="#b89fa5" fontSize="9" fontWeight="700">TOTAL</text>
    </svg>
  );
}

export function ZapReportView({ kind }: { kind: ZapKind }) {
  const { orders, loading, err, reload } = useOrders();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [mode, setMode] = useState<'all' | 'live' | 'test'>('all');

  const rows = useMemo(() => orders.filter((o) => {
    if (kind === 'test' && o.mode !== 'test') return false;
    if ((kind === 'cashier' || kind === 'collections') && o.mode === 'test') return false;
    if (kind === 'summary' && mode !== 'all' && o.mode !== mode) return false;
    const t = new Date(o.created_at).getTime();
    if (from && t < new Date(from).getTime()) return false;
    if (to && t > new Date(to).getTime() + 86399999) return false;
    if (q && !`${o.order_id} ${o.title || ''} ${o.utr || ''}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }), [orders, kind, mode, from, to, q]);

  const agg = useMemo(() => {
    const a = { s: 0, p: 0, f: 0, sa: 0, pa: 0, fa: 0 };
    rows.forEach((o) => {
      if (o.status === 'success') { a.s++; a.sa += o.amount; }
      else if (o.status === 'pending') { a.p++; a.pa += o.amount; }
      else { a.f++; a.fa += o.amount; }
    });
    return a;
  }, [rows]);

  const byDay = useMemo(() => {
    const m = new Map<string, { s: number; p: number; f: number; amt: number }>();
    rows.forEach((o) => {
      const k = o.created_at.slice(0, 10);
      const e = m.get(k) || { s: 0, p: 0, f: 0, amt: 0 };
      if (o.status === 'success') { e.s++; e.amt += o.amount; } else if (o.status === 'pending') e.p++; else e.f++;
      m.set(k, e);
    });
    return [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [rows]);

  const titles: Record<ZapKind, [string, string]> = {
    summary: ['Summary Report', 'All API transactions combined'],
    cashier: ['Cashier History', 'Live orders collected through your cashiers'],
    test: ['Test History', 'Sandbox orders created in test mode'],
    collections: ['Collections Report', 'Collection totals and day-wise summary'],
  };
  const filters = (
    <div className="zp-filters">
      <input className="zp-in" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" />
      <input className="zp-in" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To" />
      {kind === 'summary' && (
        <select className="zp-in" value={mode} onChange={(e) => setMode(e.target.value as any)}>
          <option value="all">Live + Test</option><option value="live">Live</option><option value="test">Test</option>
        </select>
      )}
      <button className="zp-btn ghost" onClick={reload}>Refresh</button>
    </div>
  );

  const maxDay = Math.max(1, ...byDay.map(([, v]) => v.s + v.p + v.f));

  return (
    <Shell title={titles[kind][0]} sub={titles[kind][1]} right={filters}>
      {err && <div className="zp-err">{err}</div>}
      {(kind === 'summary' || kind === 'collections') && (
        <div className="zp-stats">
          <StatBox label="Successful" value={inr(agg.sa)} note={`${agg.s} transactions`} color="#2bf29a" />
          <StatBox label="Failed" value={inr(agg.fa)} note={`${agg.f} transactions`} color="#ff4d6d" />
          <StatBox label="Pending" value={inr(agg.pa)} note={`${agg.p} transactions`} color="#ffb834" />
          <StatBox label="Total orders" value={String(rows.length)} note="in selected range" color="#a78bfa" />
        </div>
      )}
      {kind === 'summary' && (
        <div className="zp-grid2">
          <div className="zp-card"><h3>Orders distribution</h3>
            <div className="zp-donut"><Donut s={agg.s} p={agg.p} f={agg.f} />
              <ul><li><i style={{ background: '#2bf29a' }} />Success <b>{agg.s}</b></li><li><i style={{ background: '#ffb834' }} />Pending <b>{agg.p}</b></li><li><i style={{ background: '#ff4d6d' }} />Failed <b>{agg.f}</b></li></ul>
            </div></div>
          <div className="zp-card"><h3>Trend over time</h3>
            <div className="zp-bars">
              {byDay.length === 0 && <div className="zp-empty">No data</div>}
              {[...byDay].reverse().slice(-14).map(([d, v]) => (
                <div key={d} className="zp-bar" title={`${d}: ${v.s} ok / ${v.p} pending / ${v.f} failed`}>
                  <div style={{ height: `${((v.s + v.p + v.f) / maxDay) * 100}%` }}>
                    <span style={{ flex: v.s, background: '#2bf29a' }} /><span style={{ flex: v.p, background: '#ffb834' }} /><span style={{ flex: v.f, background: '#ff4d6d' }} />
                  </div>
                  <em>{d.slice(5)}</em>
                </div>))}
            </div></div>
        </div>
      )}
      {kind === 'collections' && (
        <div className="zp-card"><h3>Day-wise collection</h3>
          <div className="zp-tablewrap"><table className="zp-table"><thead><tr><th>Date</th><th>Success</th><th>Pending</th><th>Failed</th><th>Collected</th></tr></thead>
            <tbody>{byDay.map(([d, v]) => (<tr key={d}><td>{d}</td><td>{v.s}</td><td>{v.p}</td><td>{v.f}</td><td>{inr(v.amt)}</td></tr>))}
              {byDay.length === 0 && <tr><td colSpan={5} className="zp-empty">{loading ? 'Loading…' : 'No collections found'}</td></tr>}</tbody></table></div></div>
      )}
      {(kind === 'cashier' || kind === 'test' || kind === 'summary') && (
        <div className="zp-card">
          <div className="zp-card-h"><h3>{kind === 'summary' ? 'All transactions' : titles[kind][0]}</h3>
            <div className="zp-filters">
              <input className="zp-in" placeholder="Search order, title, UTR…" value={q} onChange={(e) => setQ(e.target.value)} />
              <button className="zp-btn" onClick={() => exportCsv(`${kind}-history.csv`, rows)} disabled={!rows.length}>Export CSV</button>
            </div></div>
          <div className="zp-tablewrap"><table className="zp-table"><thead><tr><th>#</th><th>Order ID</th><th>Title</th><th>Date &amp; Time</th><th>Amount</th><th>Mode</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((o, i) => (<tr key={o.id}><td>{i + 1}</td><td className="mono">{o.order_id}</td><td>{o.title || '—'}</td><td>{fmt(o.created_at)}</td><td>{inr(o.amount)}</td>
                <td><span className={`zp-pill ${o.mode === 'test' ? 'wa' : 'ok'}`}>{o.mode}</span></td><td><span className={`zp-pill ${statusCls(o.status)}`}>{o.status}</span></td></tr>))}
              {rows.length === 0 && <tr><td colSpan={7} className="zp-empty">{loading ? 'Loading…' : 'No history found'}</td></tr>}
            </tbody></table></div>
        </div>
      )}
    </Shell>
  );
}

export function ZapLiveLogsView() {
  const [endAt, setEndAt] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const [logs, setLogs] = useState<WebhookDelivery[]>([]);
  const [confirm, setConfirm] = useState(false);
  const timer = useRef<number | null>(null);
  const running = endAt !== null && left > 0;

  const poll = useCallback(async () => { try { setLogs(await getWebhookDeliveries(50)); } catch { /* ignore */ } }, []);
  useEffect(() => {
    if (!endAt) return;
    const tick = () => { const l = Math.max(0, Math.round((endAt - Date.now()) / 1000)); setLeft(l); if (l === 0) setEndAt(null); };
    tick(); const a = window.setInterval(tick, 1000); const b = window.setInterval(poll, 4000); timer.current = b; poll();
    return () => { clearInterval(a); clearInterval(b); };
  }, [endAt, poll]);

  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
  return (
    <Shell title="API Logs" sub="Live request monitoring &amp; response tracking"
      right={running ? <span className="zp-timer">● {mm}:{ss}</span> : <button className="zp-btn" onClick={() => setConfirm(true)}>Start API Logs</button>}>
      <div className="zp-card">
        <div className="zp-meta">{running ? <span className="ok">● Live — collecting logs</span> : <span>○ Idle — waiting to start</span>}<span>Entries: {logs.length}</span></div>
        <div className="zp-tablewrap"><table className="zp-table"><thead><tr><th>#</th><th>Order ID</th><th>Event</th><th>Status</th><th>Reason</th><th>Time</th></tr></thead>
          <tbody>{logs.map((l, i) => (<tr key={l.id}><td>{i + 1}</td><td className="mono">{l.order_id || '—'}</td><td>{l.event || '—'}</td>
            <td><span className={`zp-pill ${l.ok ? 'ok' : 'er'}`}>{l.status_code ?? 'ERR'}</span></td><td>{l.error || (l.ok ? 'Delivered' : 'Failed')}</td><td>{fmt(l.created_at)}</td></tr>))}
            {logs.length === 0 && <tr><td colSpan={6} className="zp-empty">No Logs Yet — press Start API Logs to begin collecting live API request data</td></tr>}</tbody></table></div>
      </div>
      {confirm && (
        <div className="zp-modal-bg" onClick={() => setConfirm(false)}>
          <div className="zp-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Start API Logs Collection</h2><p>Existing logs will be cleared and collection will run for 5 minutes. Continue?</p>
            <div className="zp-modal-a"><button className="zp-btn ghost" onClick={() => setConfirm(false)}>Cancel</button>
              <button className="zp-btn" onClick={() => { setLogs([]); setEndAt(Date.now() + 5 * 60 * 1000); setConfirm(false); }}>Start</button></div>
          </div>
        </div>)}
    </Shell>
  );
}

const genId = () => 'ORD' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

export function ZapFormPayLinkView({ showToast }: { showToast?: (m: string, t?: any) => void }) {
  const [orderId, setOrderId] = useState(genId());
  const [amount, setAmount] = useState('');
  const [mobile, setMobile] = useState('');
  const [remark, setRemark] = useState('');
  const [same, setSame] = useState(false);
  const [ok, setOk] = useState(''); const [fail, setFail] = useState(''); const [tmo, setTmo] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const toast = (m: string, t: any = 'info') => showToast?.(m, t);

  const submit = async () => {
    const amt = Number(amount);
    if (!(amt >= 1)) return toast('Enter a valid amount (min ₹1)', 'error');
    if (!/^(?:\+?91|0)?[6-9]\d{9}$/.test(mobile)) return toast('Enter a valid 10-digit mobile number', 'error');
    let key = '';
    try { const m = JSON.parse(localStorage.getItem('hamropay_merchant') || '{}'); key = m.api_key || m.apiKey || localStorage.getItem('hamropay_api_key') || ''; } catch { /* noop */ }
    if (!key) return toast('Generate your API key first in Developers → Hamro API', 'error');
    setBusy(true);
    try {
      const res: any = await createApiOrder({
        amount: amt, title: remark || undefined, order_id: orderId, customer_mobile: mobile,
        redirect_success: same ? ok : ok, redirect_failed: same ? ok : fail, redirect_timeout: same ? ok : tmo,
      } as any, key);
      setResult(res); toast('Payment link created', 'success'); setOrderId(genId());
    } catch (e: any) { toast(e?.message || 'Failed to create link', 'error'); }
    setBusy(false);
  };
  const link: string = result?.payment_url || result?.pay_url || result?.url || result?.link || '';

  return (
    <Shell title="Create PayLink" sub="Generate a secure UPI payment link instantly">
      <div className="zp-card zp-form">
        <div className="zp-chip">● Gateway Active — Ready to generate</div>
        <label>Order ID *</label>
        <div className="zp-row"><input className="zp-in" value={orderId} onChange={(e) => setOrderId(e.target.value)} /><button className="zp-btn ghost" onClick={() => setOrderId(genId())}>Generate</button></div>
        <div className="zp-two">
          <div><label>Amount *</label><input className="zp-in" type="number" min="1" placeholder="₹ 0.00" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
          <div><label>Customer Mobile *</label><input className="zp-in" inputMode="numeric" placeholder="e.g. 9876543210" value={mobile} onChange={(e) => setMobile(e.target.value)} /></div>
        </div>
        <label>Remark / Identifier</label>
        <input className="zp-in" placeholder="Mobile | UID | Email | Customer Name" value={remark} onChange={(e) => setRemark(e.target.value)} />
        <div className="zp-sub">
          <div className="zp-row between"><b>Redirect URLs</b><label className="zp-check"><input type="checkbox" checked={same} onChange={(e) => setSame(e.target.checked)} /> Use same URL for all</label></div>
          <div className="zp-three">
            <input className="zp-in" placeholder="https://example.com/success" value={ok} onChange={(e) => setOk(e.target.value)} />
            <input className="zp-in" placeholder="https://example.com/failed" value={same ? ok : fail} disabled={same} onChange={(e) => setFail(e.target.value)} />
            <input className="zp-in" placeholder="https://example.com/timeout" value={same ? ok : tmo} disabled={same} onChange={(e) => setTmo(e.target.value)} />
          </div>
        </div>
        <button className="zp-btn big" disabled={busy} onClick={submit}>{busy ? 'Creating…' : '⚡ Create PayLink'}</button>
        {result && (
          <div className="zp-result"><b>Link created</b>
            {link ? (<div className="zp-row"><input className="zp-in" readOnly value={link} /><button className="zp-btn ghost" onClick={() => { navigator.clipboard?.writeText(link); toast('Copied', 'success'); }}>Copy</button></div>)
              : <pre>{JSON.stringify(result, null, 2)}</pre>}
          </div>)}
      </div>
    </Shell>
  );
}

/* ---------- Dashboard: Account Overview + System Status ---------- */
import { getCashierList } from '../services/cashier.service';
import { getTokenInfo } from '../services/developer.service';

export function ZapOverview({ credits, planName, commission, linkLimit, expiresAt, onViewChange }: {
  credits?: number; planName?: string; commission?: number | null; linkLimit?: number | null; expiresAt?: string | null; onViewChange: (v: string) => void;
}) {
  const [cashiers, setCashiers] = useState<number | null>(null);
  const [activeCashier, setActiveCashier] = useState(false);
  const [mode, setMode] = useState<string>('');
  useEffect(() => {
    let dead = false;
    getCashierList().then((l) => { if (dead) return; setCashiers(l.length); setActiveCashier(l.some((a: any) => a.is_active ?? a.isActive)); }).catch(() => {});
    getTokenInfo().then((t) => { if (!dead) setMode(t?.mode || 'live'); }).catch(() => {});
    return () => { dead = true; };
  }, []);
  const card = (icon: string, label: string, value: string, color: string, extra?: React.ReactNode, go?: string) => (
    <div className="zp-stat zp-click" style={{ borderTopColor: color }} onClick={() => go && onViewChange(go)}>
      <div className="zp-ico" style={{ background: color + '26', color }}>{icon}</div>
      <div className="zp-stat-l">{label}</div>
      <div className="zp-stat-v" style={{ fontSize: 20 }}>{value} {extra}</div>
    </div>
  );
  const daysLeft = expiresAt ? Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000)) : null;
  return (
    <div className="zp-overview">
      <div className="zp-live">
        <div><b>Live Status Updates</b><span>Real-time system notifications</span></div>
        <div className="zp-live-r"><span className="ok">● Gateway: Active &amp; Running</span><span>⚡ Instant UPI settlements</span><span>💬 24/7 Support</span></div>
      </div>
      <div className="zp-sec">Setup status</div>
      <div className="zp-stats" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
        <div className="zp-stat" style={{ borderTopColor: activeCashier ? '#2bf29a' : '#ffb834' }}>
          <div className="zp-stat-l">CASHIER <span className={`zp-pill ${activeCashier ? 'ok' : 'wa'}`}>{activeCashier ? 'Active' : 'Pending'}</span></div>
          <p className="zp-note">{activeCashier ? 'Your cashier is receiving payments.' : 'Connect a cashier to start collecting payments.'}</p>
          <button className="zp-btn" onClick={() => onViewChange('fampay')}>{activeCashier ? 'Manage cashier' : '→ Add cashier'}</button>
        </div>
        <div className="zp-stat" style={{ borderTopColor: '#5b8dff' }}>
          <div className="zp-stat-l">API KEY <span className="zp-pill ok">{mode === 'test' ? 'Test mode' : 'Live mode'}</span></div>
          <p className="zp-note">Generate your API key and set your webhook in Developers.</p>
          <button className="zp-btn" onClick={() => onViewChange('developer')}>→ Open Developers</button>
        </div>
      </div>
      <div className="zp-sec">System status</div>
      <div className="zp-stats" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }}>
        {card('⚡', 'API status', mode === 'test' ? 'Test' : 'Live', '#a78bfa', undefined, 'developer')}
        {card('▤', 'API collection', activeCashier ? 'Cashier set' : 'Set Cashier', '#2bf29a', undefined, 'fampay')}
        {card('◉', 'Account status', 'Active', '#ffb834')}
        {card('♛', 'Subscription', (planName || 'Free').toString(), '#a78bfa', <button className="zp-mini" onClick={(e) => { e.stopPropagation(); onViewChange('pricing'); }}>Upgrade</button>, 'pricing')}
        {card('∞', 'Orders / links limit', linkLimit == null ? 'Unlimited' : String(linkLimit), '#84cc16', commission != null ? <small className="zp-dim">{commission}% per order{daysLeft != null ? ` · ${daysLeft}d left` : ''}</small> : undefined)}
        {card('₹', 'Credits balance', inr(credits || 0), '#10b981', <button className="zp-mini" onClick={(e) => { e.stopPropagation(); onViewChange('wallet'); }}>Top up</button>, 'wallet')}
      </div>
      {cashiers === 0 && <div className="zp-err" style={{ background: 'rgba(255,184,52,.12)', borderColor: 'rgba(255,184,52,.4)' }}>No cashier connected yet — payments will not be detected until you add one.</div>}
    </div>
  );
}

/* ---------- Password & Security ---------- */
import { apiCall } from '../services/api';

export function ZapSecurityView({ showToast }: { showToast?: (m: string, t?: any) => void }) {
  const [cur, setCur] = useState(''); const [nw, setNw] = useState(''); const [cf, setCf] = useState(''); const [busy, setBusy] = useState(false);
  const [alerts, setAlerts] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem('hp_alert_prefs') || '{"login":true,"plan":true,"notice":true}'); } catch { return { login: true, plan: true, notice: true }; } });
  const toggle = (k: string) => { const n = { ...alerts, [k]: !alerts[k] }; setAlerts(n); localStorage.setItem('hp_alert_prefs', JSON.stringify(n)); };
  const toast = (m: string, t: any = 'info') => showToast?.(m, t);
  const submit = async () => {
    if (nw.length < 8) return toast('New password must be at least 8 characters', 'error');
    if (nw !== cf) return toast('Passwords do not match', 'error');
    setBusy(true);
    try {
      await apiCall('/auth/change-password', 'POST', { current_password: cur, new_password: nw, confirm_password: cf });
      toast('Password updated', 'success'); setCur(''); setNw(''); setCf('');
    } catch (e: any) { toast(e?.message || 'Failed to update password', 'error'); }
    setBusy(false);
  };
  const Tog = ({ k, label, sub }: { k: string; label: string; sub: string }) => (
    <div className="zp-toggle"><div><b>{label}</b><small>{sub}</small></div>
      <button type="button" className={`zp-sw ${alerts[k] ? 'on' : ''}`} onClick={() => toggle(k)} aria-pressed={alerts[k]}><i /></button></div>);
  return (
    <Shell title="Password & Security" sub="Manage your password and alert preferences">
      <div className="zp-grid2" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="zp-card zp-form"><h3>🔔 Alerts</h3>
          <Tog k="login" label="Login alert" sub="Notify me when my account logs in" />
          <Tog k="plan" label="Plan expiry alert" sub="Remind me before my plan expires" />
          <Tog k="notice" label="Popup notices" sub="Show popup notices on dashboard" />
          <small className="zp-dim">Preferences are saved on this device.</small></div>
        <div className="zp-card zp-form"><h3>🔑 Password settings</h3>
          <label>Current password</label><input className="zp-in" type="password" value={cur} onChange={(e) => setCur(e.target.value)} placeholder="Enter current password" autoComplete="current-password" />
          <label>New password</label><input className="zp-in" type="password" value={nw} onChange={(e) => setNw(e.target.value)} placeholder="Min. 8 characters" autoComplete="new-password" />
          <label>Confirm password</label><input className="zp-in" type="password" value={cf} onChange={(e) => setCf(e.target.value)} placeholder="Re-enter new password" autoComplete="new-password" />
          <button className="zp-btn big" disabled={busy || !cur || !nw} onClick={submit}>{busy ? 'Updating…' : 'Update Password'}</button></div>
      </div>
    </Shell>
  );
}
