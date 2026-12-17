import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus, Trash2, Eye, EyeOff, AtSign, Smartphone, Mail, KeyRound, ShieldCheck,
  RefreshCw, X, ChevronDown, Info, Power
} from 'lucide-react';
import { FamPayIcon, PaytmIcon, AmazonPayIcon } from './BrandIcons';
import { CurrentPlanState, PlanDefinition } from '../types';
import { ShowToastFn, getRequiredPlanName, notifyApiOrPlanError } from '../services/plans.service';
import {
  CashierAccount,
  getCashierList,
  addFamPayAccount,
  addAmazonAccount,
  addPaytmMidAccount,
  toggleCashier,
  deleteCashier,
  getCashierProviderMeta,
  maskUpiId
} from '../services/cashier.service';
import CashierHistoryPanel from './CashierHistoryPanel';

export type CashierApp = 'fampay' | 'paytm_mid' | 'amazon';

interface Props {
  showToast: ShowToastFn;
  onViewChange?: (view: string) => void;
  onCashierChanged?: () => void;
  planState?: CurrentPlanState | null;
  plansCatalog?: PlanDefinition[];
  initialApp?: CashierApp | '';
}

const APPS: { id: CashierApp; label: string; sub: string; example: string; gmail: boolean; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'fampay', label: 'FamPay', sub: 'Wallet · Gmail', example: '9876543210@fam', gmail: true, Icon: FamPayIcon },
  { id: 'paytm_mid', label: 'Paytm Business', sub: 'Merchant · MID + Key', example: '9876543210@paytm', gmail: false, Icon: PaytmIcon },
  { id: 'amazon', label: 'Amazon Pay', sub: 'Wallet · Gmail', example: 'yourname@yapl', gmail: true, Icon: AmazonPayIcon }
];

const isValidUpiId = (v: string) => /^[A-Za-z0-9._-]{2,}@[A-Za-z0-9]{2,}$/.test(v.trim());
const typeKey = (a: CashierAccount) => String(a.type || a.cashier_type || '').toLowerCase();
const isActive = (a: CashierAccount) => Boolean(a.is_active ?? a.isActive);

const field = 'w-full h-11 rounded-[10px] bg-[#0b0306] border border-white/10 px-3 pl-10 text-sm text-[#fff2f4] placeholder-[#7f666c] font-mono focus:outline-none focus:border-[#ff4d6d]/70';

export default function CashierConnectView({ showToast, onViewChange, onCashierChanged, planState, plansCatalog, initialApp = 'fampay' }: Props) {
  const [accounts, setAccounts] = useState<CashierAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [app, setApp] = useState<CashierApp | ''>(initialApp);
  const [menuOpen, setMenuOpen] = useState(false);
  const [upi, setUpi] = useState('');
  const [phone, setPhone] = useState('');
  const [gmail, setGmail] = useState('');
  const [pass, setPass] = useState('');
  const [mid, setMid] = useState('');
  const [key, setKey] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [busy, setBusy] = useState(false);
  const [togId, setTogId] = useState<string | null>(null);
  const [delAcc, setDelAcc] = useState<CashierAccount | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [histKey, setHistKey] = useState(0);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setApp(initialApp); }, [initialApp]);

  const load = async () => {
    setLoading(true);
    try { setAccounts(await getCashierList()); }
    catch (e) { showToast((e as { message?: string })?.message || 'Failed to load accounts', 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const meta = APPS.find((a) => a.id === app) || null;
  const limitOf = (t: CashierApp): number | null => {
    const acc = planState?.plan?.accounts as unknown as Record<string, number | null> | undefined;
    return acc ? (acc[t] ?? null) : 1;
  };
  const countOf = (t: CashierApp) => accounts.filter((a) => typeKey(a) === t).length;
  const maxApp = app ? limitOf(app) : null;
  const atLimit = !!app && maxApp !== null && countOf(app) >= maxApp;
  const totalLimit = useMemo(() => {
    const ls = APPS.map((a) => limitOf(a.id));
    return ls.some((l) => l === null) ? null : ls.reduce<number>((s, l) => s + (l || 0), 0);
    // eslint-disable-next-line
  }, [planState]);

  const activeAccount = accounts.find(isActive) || null;
  const activeKey = activeAccount ? typeKey(activeAccount) : '';
  const historyAccount = activeKey === 'fampay' || activeKey === 'amazon' ? activeAccount : null;

  const resetSecrets = () => { setPass(''); setKey(''); setShowSecret(false); };
  const pickApp = (a: CashierApp) => { setApp(a); setMenuOpen(false); resetSecrets(); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) { showToast('Please select a cashier app first', 'error'); return; }
    const upiClean = upi.trim();
    const phoneClean = phone.trim().replace(/\D/g, '');
    if (atLimit) {
      const nextPlan = getRequiredPlanName(plansCatalog || [], (p) => (p.accounts as unknown as Record<string, number | null> | undefined)?.[app] === null || Number((p.accounts as unknown as Record<string, number | null> | undefined)?.[app] || 0) > (maxApp ?? 0), 'BASIC');
      showToast(`Your ${planState?.plan?.name || 'FREE'} plan allows ${maxApp} ${meta.label} account${maxApp === 1 ? '' : 's'}. Upgrade to ${nextPlan}.`, 'error', onViewChange ? { label: 'Upgrade', onClick: () => onViewChange('pricing') } : undefined);
      return;
    }
    if (!isValidUpiId(upiClean)) return showToast(`Enter a valid UPI ID (like ${meta.example})`, 'error');
    if (!/^[6-9]\d{9}$/.test(phoneClean)) return showToast('Enter a valid 10-digit mobile number starting with 6–9', 'error');
    setBusy(true);
    try {
      if (meta.gmail) {
        const passClean = pass.replace(/\s+/g, '');
        if (!gmail.trim().includes('@')) { setBusy(false); return showToast('Enter a valid Gmail address', 'error'); }
        if (passClean.length !== 16) { setBusy(false); return showToast('Google App Password must be 16 characters', 'error'); }
        const payload = { upi_id: upiClean, phone: phoneClean, gmail_email: gmail.trim(), gmail_app_password: passClean };
        if (app === 'fampay') await addFamPayAccount(payload); else await addAmazonAccount(payload);
      } else {
        if (!/^[A-Za-z0-9]{6,30}$/.test(mid.trim())) { setBusy(false); return showToast('Merchant ID looks invalid', 'error'); }
        if (key.trim().length !== 16) { setBusy(false); return showToast('Paytm Merchant Key must be exactly 16 characters', 'error'); }
        await addPaytmMidAccount({ upi_id: upiClean, phone: phoneClean, paytm_mid: mid.trim(), paytm_merchant_key: key.trim() });
      }
      showToast(`${meta.label} cashier connected`, 'success');
      setUpi(''); setPhone(''); setGmail(''); setMid(''); resetSecrets();
      await load(); setHistKey((k) => k + 1); onCashierChanged?.();
    } catch (err) {
      notifyApiOrPlanError(err, `Failed to connect ${meta.label}`, showToast, onViewChange ? () => onViewChange('pricing') : undefined);
    } finally { resetSecrets(); setBusy(false); }
  };

  const toggle = async (a: CashierAccount) => {
    const id = a.id || a._id; if (!id) return;
    setTogId(id);
    try { await toggleCashier(id); showToast('Active cashier updated', 'success'); await load(); setHistKey((k) => k + 1); onCashierChanged?.(); }
    catch (e) { showToast((e as { message?: string })?.message || 'Failed to update', 'error'); }
    finally { setTogId(null); }
  };
  const confirmDelete = async () => {
    const id = delAcc && (delAcc.id || delAcc._id); if (!id) return;
    setDeleting(true);
    try { await deleteCashier(id); showToast('Cashier removed', 'success'); setDelAcc(null); await load(); setHistKey((k) => k + 1); onCashierChanged?.(); }
    catch (e) { showToast((e as { message?: string })?.message || 'Failed to delete', 'error'); }
    finally { setDeleting(false); }
  };
  const reconnect = () => {
    if (!activeAccount) return;
    const k = activeKey as CashierApp;
    setApp(k);
    setUpi(activeAccount.upi_id || activeAccount.upiId || '');
    setPhone(activeAccount.phone || '');
    setGmail(activeAccount.gmail_email || activeAccount.gmail || activeAccount.email || '');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const card = 'rounded-2xl border border-[rgba(255,45,85,0.22)] bg-gradient-to-b from-[#17060a] to-[#0d0205] shadow-[0_18px_50px_rgba(0,0,0,0.55)]';
  const Label = ({ children }: { children: React.ReactNode }) => <label className="block text-xs text-[#e6d5d9] font-semibold mb-1.5">{children}</label>;

  return (
    <div className="min-h-screen bg-[#050003] text-[#f5eef0] font-sans antialiased">
      <main className="max-w-[900px] mx-auto px-4 sm:px-6 py-6 pb-20 space-y-5">
        {/* Add cashier */}
        <section ref={formRef} className={`${card} p-5 sm:p-6`}>
          <h1 className="text-xl font-black tracking-tight mb-4">Add Cashier Account</h1>
          <form onSubmit={submit} className="space-y-4">
            <div>
                <Label>Cashier Mobile Number</Label>
              <div className="relative"><Smartphone className="w-4 h-4 absolute left-3 top-3.5 text-[#7f666c]" /><input className={field} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="Enter 10-digit mobile number" inputMode="numeric" /></div>
            </div>

            <div>
              <Label>Select Cashier App</Label>
              <div className="relative">
                <button type="button" onClick={() => setMenuOpen((o) => !o)} className="w-full h-11 rounded-[10px] bg-[#0b0306] border border-white/10 px-3 flex items-center gap-2.5 text-sm text-left cursor-pointer hover:border-white/25">
                  <span className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center shrink-0">{meta ? <meta.Icon className="w-4 h-4" /> : <Plus className="w-4 h-4 text-[#7f666c]" />}</span>
                  {meta ? <><span className="font-semibold">{meta.label}</span><span className="text-[#a39498] text-xs truncate">{meta.sub}</span></> : <span className="text-[#7f666c]">Select Cashier App</span>}
                  <ChevronDown className={`w-4 h-4 ml-auto text-[#a39498] transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
                </button>
                {menuOpen && (
                  <div className="absolute z-20 mt-1 w-full rounded-xl border border-white/10 bg-[#120408] shadow-2xl overflow-hidden">
                    {APPS.map((a) => (
                      <button type="button" key={a.id} onClick={() => pickApp(a.id)} className={`w-full px-3 py-2.5 flex items-center gap-2.5 text-sm text-left cursor-pointer hover:bg-white/5 ${a.id === app ? 'bg-white/5' : ''}`}>
                        <span className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center shrink-0"><a.Icon className="w-4 h-4" /></span>
                        <span className="font-semibold">{a.label}</span><span className="text-[#a39498] text-xs">{a.sub}</span>
                        <span className="ml-auto text-[11px] text-[#a39498] font-mono">{countOf(a.id)}/{limitOf(a.id) === null ? '∞' : limitOf(a.id)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {meta && <p className="text-[11px] text-[#a39498] mt-1.5">{meta.label}: {countOf(app)} of {maxApp === null ? 'unlimited' : maxApp} on your {planState?.plan?.name || 'FREE'} plan.</p>}
            </div>


            {meta && (<>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>UPI ID</Label>
                <div className="relative"><AtSign className="w-4 h-4 absolute left-3 top-3.5 text-[#7f666c]" /><input className={field} value={upi} onChange={(e) => setUpi(e.target.value)} placeholder={meta.example} autoComplete="off" /></div>
              </div>
              {meta.gmail ? (
                <>
                  <div>
                    <Label>Gmail address</Label>
                    <div className="relative"><Mail className="w-4 h-4 absolute left-3 top-3.5 text-[#7f666c]" /><input className={field} type="email" value={gmail} onChange={(e) => setGmail(e.target.value)} placeholder="you@gmail.com" autoComplete="off" /></div>
                  </div>
                  <div>
                    <Label>Google App Password (16 letters)</Label>
                    <div className="relative"><KeyRound className="w-4 h-4 absolute left-3 top-3.5 text-[#7f666c]" />
                      <input className={`${field} pr-10`} type={showSecret ? 'text' : 'password'} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="xxxx xxxx xxxx xxxx" autoComplete="new-password" />
                      <button type="button" onClick={() => setShowSecret((s) => !s)} className="absolute right-3 top-3 text-[#7f666c] cursor-pointer" aria-label="Show or hide">{showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <Label>Paytm Merchant ID (MID)</Label>
                    <div className="relative"><ShieldCheck className="w-4 h-4 absolute left-3 top-3.5 text-[#7f666c]" /><input className={field} value={mid} onChange={(e) => setMid(e.target.value)} placeholder="Enter Paytm Merchant ID" autoComplete="off" /></div>
                  </div>
                  <div>
                    <Label>Paytm Merchant Key (16 characters)</Label>
                    <div className="relative"><KeyRound className="w-4 h-4 absolute left-3 top-3.5 text-[#7f666c]" />
                      <input className={`${field} pr-10`} type={showSecret ? 'text' : 'password'} value={key} onChange={(e) => setKey(e.target.value)} placeholder="Enter 16-character key" autoComplete="new-password" />
                      <button type="button" onClick={() => setShowSecret((s) => !s)} className="absolute right-3 top-3 text-[#7f666c] cursor-pointer" aria-label="Show or hide">{showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-start gap-2 text-[11.5px] text-[#a39498] leading-relaxed">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{meta.gmail
                ? <>Payments are detected from the “payment received” emails of this Gmail. Create the App Password at <a className="text-[#ff7a93] underline" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">myaccount.google.com/apppasswords</a>. It is stored encrypted and checked once by logging in.</>
                : <>Paytm is verified with the official Paytm status API. Your Merchant Key is stored encrypted and never shown again.</>}</span>
            </div>


            <div className="flex items-start gap-2 text-[11.5px] text-[#a39498] leading-relaxed">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{meta.gmail
                ? <>Payments are detected from the “payment received” emails of this Gmail. Create the App Password at <a className="text-[#ff7a93] underline" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">myaccount.google.com/apppasswords</a>. It is stored encrypted and checked once by logging in.</>
                : <>Paytm is verified with the official Paytm status API. Your Merchant Key is stored encrypted and never shown again.</>}</span>
            </div>

            <div className="flex justify-center">
              <button type="submit" disabled={busy} className="inline-flex items-center gap-2 px-6 h-11 rounded-[10px] text-sm font-bold text-white bg-gradient-to-r from-[#ff1e4b] to-[#c4002f] shadow-[0_8px_24px_rgba(255,30,75,0.35)] cursor-pointer disabled:opacity-60 active:scale-[0.98] transition">
                {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {busy ? 'Verifying…' : 'Add Cashier'}
              </button>
            </div>
            </>)}
          </form>
        </section>

        {/* My cashiers */}
        <section className={`${card} p-5 sm:p-6`}>
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-lg font-black tracking-tight">My Cashiers</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#ff2d55]/15 border border-[#ff2d55]/30 text-xs font-bold font-mono">{accounts.length} / {totalLimit === null ? '∞' : totalLimit}</span>
            <button onClick={load} className="ml-auto text-[#a39498] hover:text-white cursor-pointer" aria-label="Refresh"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button>
          </div>
          {loading ? (
            <div className="py-10 text-center text-sm text-[#a39498]">Loading cashiers…</div>
          ) : accounts.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#a39498]">No cashiers found. Add your first cashier!</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-sm min-w-[620px]">
                <thead><tr className="bg-white/5 text-[11px] uppercase tracking-wider text-[#a39498]">
                  {['ID', 'App', 'Mobile', 'UPI', 'Method', 'Status', 'Actions'].map((h) => <th key={h} className="text-left font-bold px-3 py-2.5">{h}</th>)}
                </tr></thead>
                <tbody>
                  {accounts.map((a) => {
                    const id = a.id || a._id || '';
                    const t = typeKey(a);
                    const m = getCashierProviderMeta(t);
                    const Icon = (APPS.find((x) => x.id === t)?.Icon) || null;
                    const act = isActive(a);
                    return (
                      <tr key={id} className="border-t border-white/5">
                        <td className="px-3 py-3 font-mono text-xs text-[#a39498]">{String(id).slice(0, 6)}</td>
                        <td className="px-3 py-3"><span className="inline-flex items-center gap-2 font-semibold">{Icon && <span className="w-5 h-5 rounded bg-white/5 flex items-center justify-center"><Icon className="w-3.5 h-3.5" /></span>}{m.label}</span></td>
                        <td className="px-3 py-3 font-mono text-xs">{a.phone || '—'}</td>
                        <td className="px-3 py-3 font-mono text-xs">{maskUpiId(a.upi_id || a.upiId)}</td>
                        <td className="px-3 py-3 text-xs text-[#d9c8cc]">{m.isGmailBased ? 'Gmail' : t === 'paytm_mid' ? 'MID + Key' : '—'}</td>
                        <td className="px-3 py-3"><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${act ? 'bg-[#2bf29a]/15 text-[#2bf29a] border border-[#2bf29a]/30' : 'bg-white/5 text-[#a39498] border border-white/10'}`}>{act ? 'Active' : 'Inactive'}</span></td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            {!act && t !== 'paytm' && <button disabled={togId === id} onClick={() => toggle(a)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-white/15 hover:bg-white/5 cursor-pointer disabled:opacity-50"><Power className="w-3 h-3" />Activate</button>}
                            <button onClick={() => setDelAcc(a)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[#ff6b86] border border-[#ff2d55]/30 hover:bg-[#ff2d55]/10 cursor-pointer"><Trash2 className="w-3 h-3" />Remove</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-[11px] text-[#a39498] mt-3">Only one cashier is active at a time. Payments go straight to the active cashier’s UPI.</p>
        </section>

        {historyAccount && (
          <CashierHistoryPanel
            activeAccount={historyAccount}
            providerLabel={activeKey === 'amazon' ? 'Amazon Pay' : 'FamPay'}
            csvFilename={`hamropay-${activeKey}-emails.csv`}
            showToast={showToast}
            onReconnect={reconnect}
            refreshTrigger={histKey}
          />
        )}
      </main>

      {delAcc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-[380px] rounded-2xl border border-[rgba(255,45,85,0.28)] bg-gradient-to-b from-[#17060a] to-[#0d0205] p-5">
            <div className="flex items-center justify-between mb-3"><h3 className="font-extrabold">Remove cashier?</h3><button onClick={() => setDelAcc(null)} className="cursor-pointer text-[#a39498]" aria-label="Close"><X className="w-4 h-4" /></button></div>
            <p className="text-sm text-[#d9c8cc] mb-4">{getCashierProviderMeta(typeKey(delAcc)).label} · {maskUpiId(delAcc.upi_id || delAcc.upiId)} will be disconnected. Payments can’t be detected through it anymore.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDelAcc(null)} className="px-4 h-10 rounded-lg text-sm font-semibold border border-white/15 cursor-pointer">Cancel</button>
              <button disabled={deleting} onClick={confirmDelete} className="px-4 h-10 rounded-lg text-sm font-bold bg-[#e5173f] text-white cursor-pointer disabled:opacity-60">{deleting ? 'Removing…' : 'Remove'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
