import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Palette, Smartphone, Monitor, RotateCcw, Save, Undo2, Search, Check, AlertCircle,
  RefreshCw, ChevronDown, Lock, Eye, ExternalLink, X, Image as ImageIcon, LayoutTemplate,
  Sparkles, Store, ShieldCheck, Zap, CheckCircle2
} from 'lucide-react';
import {
  CustomizeThemesCatalog,
  CustomizeSettings,
  BrandingObject,
  DEFAULT_BRANDING,
  DEFAULT_SETTINGS,
  ThemeItem,
  getCustomizeThemes,
  getCustomizeConfig,
  updateCustomizeConfig,
  previewCustomizeConfig,
  resetCustomizeConfig
} from '../services/customize.service';
import { CurrentPlanState, PlanDefinition } from '../types';
import { getRequiredPlanName, notifyApiOrPlanError, ShowToastFn } from '../services/plans.service';

interface CustomizePageViewProps {
  showToast: ShowToastFn;
  onOpenSidebar?: () => void;
  onViewChange?: (view: string) => void;
  merchantName?: string;
  planState?: CurrentPlanState | null;
  plansCatalog?: PlanDefinition[];
}

type Group = 'All' | 'Dark' | 'Gradient' | 'Light';
type Screen = 'landing' | 'pay' | 'success';

const SETTING_KEYS: (keyof CustomizeSettings)[] = [
  'theme', 'color', 'shape', 'font', 'layout', 'pattern', 'button',
  'brand_name', 'logo_url', 'footer', 'title', 'success_msg', 'support'
];
const LOOK_KEYS: (keyof CustomizeSettings)[] = ['theme', 'color', 'shape', 'font', 'layout', 'pattern', 'button'];
const BRAND_KEYS: (keyof CustomizeSettings)[] = ['brand_name', 'logo_url', 'footer', 'title', 'success_msg', 'support'];

const LAYOUT_FALLBACK = [
  { id: 'classic', name: 'Classic', hint: 'One column, QR first' },
  { id: 'split', name: 'Split', hint: 'Two columns on desktop' },
  { id: 'minimal', name: 'Minimal', hint: 'Only amount and QR' }
];
const PATTERN_FALLBACK = ['none', 'dots', 'grid', 'diagonal', 'glow'].map(id => ({ id, name: id === 'diagonal' ? 'Stripes' : id[0].toUpperCase() + id.slice(1) }));
const BUTTON_FALLBACK = ['gradient', 'solid', 'outline', 'glow'].map(id => ({ id, name: id[0].toUpperCase() + id.slice(1) }));
const SHAPE_RADIUS: Record<string, string> = { sharp: '6px', round: '12px', pill: '999px' };

const norm = (v: unknown) => (v === undefined || v === null || v === '' ? null : v);
const isHex = (v: string) => /^#([0-9a-fA-F]{6})$/.test(v);

// ---------- tiny deterministic QR look-alike (preview only) ----------
function fakeQr(n = 25): boolean[][] {
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const m: boolean[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => rnd() > 0.5));
  const finder = (r: number, c: number) => {
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
      const edge = i === 0 || j === 0 || i === 6 || j === 6;
      const core = i >= 2 && i <= 4 && j >= 2 && j <= 4;
      m[r + i][c + j] = edge || core;
    }
    for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) {
      if (i === -1 || j === -1 || i === 7 || j === 7) {
        const rr = r + i, cc = c + j;
        if (rr >= 0 && cc >= 0 && rr < n && cc < n) m[rr][cc] = false;
      }
    }
  };
  finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
  return m;
}
const QR = fakeQr();

const QrSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox={`0 0 ${QR.length} ${QR.length}`} shapeRendering="crispEdges" aria-hidden="true">
    <rect width={QR.length} height={QR.length} fill="#fff" />
    {QR.flatMap((row, y) => row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0a0a0a" /> : null)))}
  </svg>
);

// ---------- live preview (inline vars, independent of page CSS) ----------
interface PreviewProps {
  branding: BrandingObject;
  draft: CustomizeSettings;
  merchantName: string;
  screen: Screen;
  device: 'mobile' | 'desktop';
}

const LivePreview: React.FC<PreviewProps> = ({ branding, draft, merchantName, screen, device }) => {
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => { setLogoFailed(false); }, [draft.logo_url]);
  const v = branding.vars as Record<string, string>;
  const brand = (draft.brand_name && draft.brand_name.trim()) || merchantName || 'Your Store';
  const title = (draft.title && draft.title.trim()) || 'Product Purchase';
  const successMsg = (draft.success_msg && draft.success_msg.trim()) || 'Thank you! Your order is confirmed.';
  const minimal = draft.layout === 'minimal';
  const split = draft.layout === 'split' && device === 'desktop';
  const radiusBtn = v['--hp-radius-btn'] || SHAPE_RADIUS[draft.shape] || '12px';

  const btn: React.CSSProperties = {
    background: v['--hp-btn-bg'] || v['--hp-grad'], color: v['--hp-btn-color'] || v['--hp-on-accent'],
    border: v['--hp-btn-border'] || '1px solid transparent', boxShadow: v['--hp-btn-shadow'] || 'none',
    borderRadius: radiusBtn, fontFamily: v['--hp-font']
  };
  const panel: React.CSSProperties = { background: v['--hp-surface-2'], border: `1px solid ${v['--hp-border']}`, borderRadius: v['--hp-radius-sm'] };
  const logo = draft.logo_url && draft.logo_url.startsWith('https://') && !logoFailed ? (
    <img src={draft.logo_url} alt="" referrerPolicy="no-referrer" onError={() => setLogoFailed(true)} className="w-full h-full rounded-full object-cover" />
  ) : (
    <span style={{ color: v['--hp-accent'], fontWeight: 800, fontSize: 22 }}>{brand.charAt(0).toUpperCase()}</span>
  );

  const Foot = (
    <div className="text-center mt-4" style={{ color: v['--hp-muted'], fontSize: 11.5, lineHeight: 1.7 }}>
      {draft.footer ? <div>{draft.footer}</div> : <div>Payments processed securely</div>}
      {draft.support ? <div>Need help? {draft.support}</div> : null}
      <div>Powered by <b style={{ color: v['--hp-accent'] }}>Hamro Pay</b></div>
    </div>
  );

  let body: React.ReactNode;
  if (screen === 'landing') {
    body = (
      <>
        <div className="relative" style={{ height: 104, background: v['--hp-grad'] }}>
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 85% -20%, rgba(255,255,255,.35), transparent 55%)' }} />
        </div>
        <div className="flex items-center justify-center -mt-9 relative">
          <div className="w-[68px] h-[68px] rounded-full p-1 flex items-center justify-center overflow-hidden" style={{ background: v['--hp-surface'], boxShadow: `0 0 0 1px ${v['--hp-border']}, 0 12px 26px -6px rgba(0,0,0,.5)` }}>{logo}</div>
        </div>
        <div className="px-6 pb-6 pt-3 text-center">
          <div className="font-extrabold text-[17px] flex items-center justify-center gap-1.5">
            {brand}
            <span className="inline-flex w-4 h-4 rounded-full items-center justify-center" style={{ background: v['--hp-accent'], color: v['--hp-on-accent'] }}><Check className="w-2.5 h-2.5" /></span>
          </div>
          <div style={{ color: v['--hp-muted'], fontSize: 13 }} className="mt-0.5">{title}</div>
          <div className="mt-4 text-[11px] font-bold uppercase tracking-widest" style={{ color: v['--hp-muted'] }}>Amount to pay</div>
          <div className="text-[40px] font-extrabold tracking-tight leading-tight"><span style={{ color: v['--hp-accent'] }}>₹</span>499.00</div>
          {!minimal && (
            <>
              <div className="my-3 px-3.5 text-left text-[12.5px]" style={panel}>
                {[['Order', 'HP-8F2K91QX'], ['Pay via', 'Any UPI app'], ['Valid for', '5 minutes']].map(([a, b], i, arr) => (
                  <div key={a} className="flex justify-between py-2" style={{ borderBottom: i < arr.length - 1 ? `1px dashed ${v['--hp-border']}` : 'none' }}>
                    <span style={{ color: v['--hp-muted'] }}>{a}</span><b>{b}</b>
                  </div>
                ))}
              </div>
              <div className="flex justify-center gap-1.5 flex-wrap mb-3">
                {['Secure', 'Instant', 'UPI · QR'].map(c => (
                  <span key={c} className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: v['--hp-surface-2'], border: `1px solid ${v['--hp-border']}`, color: v['--hp-muted'] }}>{c}</span>
                ))}
              </div>
            </>
          )}
          <button type="button" className="w-full py-3.5 font-extrabold text-[15px] flex items-center justify-center gap-2 mt-2" style={btn}><Zap className="w-4 h-4" /> Pay ₹499.00</button>
          {Foot}
        </div>
      </>
    );
  } else if (screen === 'pay') {
    const qr = (
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full font-mono font-extrabold text-[13px] mb-3" style={{ ...panel, borderRadius: 999 }}>
          <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: v['--hp-accent'] }} /> 04:59
        </div>
        <div><div className="inline-block p-3 bg-white" style={{ borderRadius: v['--hp-radius-sm'], boxShadow: `0 14px 34px -10px ${v['--hp-glow']}` }}><QrSvg size={split ? 140 : 176} /></div></div>
        <div className="text-[26px] font-extrabold mt-3"><span style={{ color: v['--hp-accent'] }}>₹</span>499.00</div>
        <div style={{ color: v['--hp-muted'], fontSize: 12.5 }} className="mb-3">Scan with any UPI app to pay</div>
      </div>
    );
    body = (
      <div className="p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-full p-0.5 flex items-center justify-center overflow-hidden" style={{ background: v['--hp-surface-2'], border: `1px solid ${v['--hp-border']}` }}>{logo}</div>
          <div className="font-bold text-sm">{brand}</div>
        </div>
        {split ? (
          <div className="grid grid-cols-2 gap-6 items-center">
            {qr}
            <div className="text-left">
              <div className="text-[11px] font-bold uppercase tracking-widest mb-2" style={{ color: v['--hp-muted'] }}>Order summary</div>
              <div className="px-3.5 text-[12.5px]" style={panel}>
                {[['Merchant', brand], ['Order', 'HP-8F2K91QX'], ['Amount', '₹499.00']].map(([a, b], i) => (
                  <div key={a} className="flex justify-between gap-2 py-2" style={{ borderBottom: i < 2 ? `1px dashed ${v['--hp-border']}` : 'none' }}>
                    <span style={{ color: v['--hp-muted'] }}>{a}</span><b className="truncate">{b}</b>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : qr}
        <button type="button" className="w-full py-3 font-extrabold text-sm mt-1" style={btn}>Open UPI app</button>
        {!minimal && (
          <div className="flex gap-2 mt-3">
            <div className="flex-1 px-3 py-2.5 text-[13px]" style={{ ...panel, color: v['--hp-muted'] }}>12-digit UTR / reference</div>
            <div className="px-4 py-2.5 text-[13px] font-bold" style={panel}>Submit</div>
          </div>
        )}
        {Foot}
      </div>
    );
  } else {
    body = (
      <>
        <div className="relative flex items-center justify-center" style={{ height: 150, background: v['--hp-grad'] }}>
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 80% 0, rgba(255,255,255,.3), transparent 55%)' }} />
          <div className="relative w-[96px] h-[96px] rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,.16)' }}>
            <div className="w-[62px] h-[62px] rounded-full bg-white flex items-center justify-center shadow-lg"><Check className="w-8 h-8" style={{ color: v['--hp-accent'] }} strokeWidth={3.5} /></div>
          </div>
        </div>
        <div className="px-6 pb-6 pt-4 text-center">
          <div className="text-[19px] font-extrabold">Payment Successful!</div>
          <div style={{ color: v['--hp-muted'], fontSize: 13 }} className="mt-1">{successMsg}</div>
          <div className="mt-4 p-3.5 text-left" style={panel}>
            <div className="flex items-center justify-between text-[13px] font-bold">
              <span>Redirecting in 5 seconds…</span>
              <span className="px-4 py-1 text-[12px]" style={{ ...btn, borderRadius: 999 }}>OK</span>
            </div>
            <div className="h-1.5 rounded-full mt-2.5 overflow-hidden" style={{ background: v['--hp-border'] }}>
              <div className="h-full w-1/3 rounded-full" style={{ background: v['--hp-grad'] }} />
            </div>
          </div>
          {Foot}
        </div>
      </>
    );
  }

  return (
    <div
      className="w-full rounded-2xl overflow-hidden relative"
      style={{ ...(branding.vars as React.CSSProperties), background: v['--hp-bg'], color: v['--hp-text'], fontFamily: v['--hp-font'], border: '1px solid rgba(255,255,255,.08)' }}
    >
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: v['--hp-pattern'], backgroundSize: v['--hp-pattern-size'] }} />
      <div className={`relative p-4 sm:p-5 flex justify-center ${device === 'desktop' ? 'min-h-[430px]' : 'min-h-[520px]'}`}>
        <div className="w-full" style={{ maxWidth: device === 'desktop' ? 560 : 340 }}>
          <div style={{ background: v['--hp-surface'], border: `1px solid ${v['--hp-border']}`, borderRadius: v['--hp-radius'], overflow: 'hidden', boxShadow: '0 30px 70px -20px rgba(0,0,0,.5)' }}>
            {body}
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------- small UI helpers ----------
const Card: React.FC<{ icon: React.ReactNode; title: string; badge?: React.ReactNode; sub?: string; children: React.ReactNode }> = ({ icon, title, badge, sub, children }) => (
  <section className="rounded-2xl p-5 sm:p-6 border" style={{ background: 'rgba(255,255,255,.03)', borderColor: 'rgba(255,255,255,.08)' }}>
    <div className="flex items-start justify-between gap-3 mb-1">
      <h2 className="text-base font-bold text-white flex items-center gap-2">{icon}{title}</h2>
      {badge}
    </div>
    {sub && <p className="text-[13px] text-[#b89fa5] mb-4">{sub}</p>}
    {children}
  </section>
);

const Label: React.FC<{ children: React.ReactNode; right?: React.ReactNode }> = ({ children, right }) => (
  <div className="flex items-center justify-between mb-2 mt-5 first:mt-0">
    <span className="text-[11px] font-bold uppercase tracking-wider text-[#b89fa5]">{children}</span>
    {right}
  </div>
);

const LockNote: React.FC<{ text: string; plan: string; onUpgrade: () => void }> = ({ text, plan, onUpgrade }) => (
  <div className="mt-4 flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-[13px]" style={{ background: 'rgba(251,191,36,.08)', border: '1px solid rgba(251,191,36,.3)', color: '#fcd34d' }}>
    <Lock className="w-4 h-4 mt-0.5 shrink-0" />
    <span>{text} Needs <b>{plan}</b> plan or above. You can still preview it — <button type="button" onClick={onUpgrade} className="underline font-bold">upgrade</button> to apply it.</span>
  </div>
);

const Swatch: React.FC<{ t: ThemeItem; size?: number }> = ({ t, size = 36 }) => (
  <span className="inline-block rounded-lg shrink-0" style={{ width: size, height: size, background: `linear-gradient(135deg, ${t.preview.accent}, ${t.preview.accent2})`, boxShadow: '0 0 0 1px rgba(255,255,255,.12)' }} />
);

// ---------- page ----------
export default function CustomizePageView({
  showToast, onViewChange, merchantName = 'Demo Merchant', planState, plansCatalog = []
}: CustomizePageViewProps) {
  const activePlan = planState?.plan;
  const canLook = Boolean(activePlan && (activePlan.custom_pages || activePlan.qr_theme));
  const canBrand = Boolean(activePlan && activePlan.branding);
  const reqLook = getRequiredPlanName(plansCatalog, p => Boolean(p.custom_pages || p.qr_theme), 'BUSINESS');
  const reqBrand = getRequiredPlanName(plansCatalog, p => Boolean(p.branding), 'ADVANCE');
  const goToPlans = () => onViewChange?.('pricing');

  const [catalog, setCatalog] = useState<CustomizeThemesCatalog | null>(null);
  const [saved, setSaved] = useState<CustomizeSettings>(DEFAULT_SETTINGS);
  const [draft, setDraft] = useState<CustomizeSettings>(DEFAULT_SETTINGS);
  const [branding, setBranding] = useState<BrandingObject>(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [screen, setScreen] = useState<Screen>('landing');
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [group, setGroup] = useState<Group>('All');
  const [search, setSearch] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const changedKeys = useMemo(
    () => SETTING_KEYS.filter(k => norm(draft[k]) !== norm(saved[k])),
    [draft, saved]
  );
  const hasChanges = changedKeys.length > 0;

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (hasChanges) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [hasChanges]);

  const schedulePreview = useCallback((next: CustomizeSettings) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const b = await previewCustomizeConfig(next);
        if (b && b.vars) setBranding(b);
      } catch { /* keep last preview */ }
    }, 150);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const load = useCallback(async () => {
    setLoading(true); setLoadError(null);
    try {
      const [cat, cfg] = await Promise.all([getCustomizeThemes(), getCustomizeConfig()]);
      setCatalog(cat); setSaved(cfg.settings); setDraft(cfg.settings);
      if (cfg.branding) setBranding(cfg.branding);
    } catch (e: any) {
      setLoadError(e?.message || 'Failed to load customization data');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const update = (patch: Partial<CustomizeSettings>) => {
    setDraft(prev => { const next = { ...prev, ...patch }; schedulePreview(next); return next; });
    const ks = Object.keys(patch);
    if (ks.some(k => errors[k])) setErrors(prev => { const n = { ...prev }; ks.forEach(k => delete n[k]); return n; });
  };

  const lim = catalog?.limits;
  const themes = catalog?.themes || [];
  const currentTheme = themes.find(t => t.id === draft.theme) || themes[0];
  const shown = useMemo(() => themes.filter(t =>
    (group === 'All' || t.group === group) && (!search.trim() || t.name.toLowerCase().includes(search.trim().toLowerCase()))
  ), [themes, group, search]);

  const lockedChange =
    (!canLook && changedKeys.some(k => LOOK_KEYS.includes(k))) ||
    (!canBrand && changedKeys.some(k => BRAND_KEYS.includes(k)));

  const save = async () => {
    if (!hasChanges || saving) return;
    const e: Record<string, string> = {};
    if (draft.logo_url && !/^https:\/\/\S+$/i.test(draft.logo_url.trim())) e.logo_url = 'Logo link must start with https://';
    if (draft.color && !isHex(draft.color.trim())) e.color = 'Use a hex colour like #ff2d55';
    if (Object.keys(e).length) { setErrors(e); showToast('Please fix the highlighted fields', 'error'); return; }
    if (lockedChange) {
      showToast(`Saving these changes needs a higher plan (${!canLook ? reqLook : reqBrand}).`, 'error', { label: 'Upgrade', onClick: goToPlans });
      return;
    }
    setSaving(true); setErrors({});
    try {
      // send only what changed, so an unchanged locked field never triggers a plan error
      const payload: Record<string, unknown> = {};
      changedKeys.forEach(k => { const v = norm(draft[k]); payload[k] = typeof v === 'string' ? v.trim() || null : v; });
      const res = await updateCustomizeConfig(payload as Partial<CustomizeSettings>);
      setSaved(res.settings); setDraft(res.settings);
      if (res.branding) setBranding(res.branding);
      showToast('Saved. Customers will see the new look from their next payment.', 'success');
    } catch (err: any) {
      const arr = err?.data?.errors || err?.errors;
      if (Array.isArray(arr) && arr.length) {
        const m: Record<string, string> = {};
        arr.forEach((x: any) => { if (x.field && x.msg) m[x.field] = x.msg; });
        setErrors(m); showToast('Please fix the highlighted fields', 'error');
      } else if (err?.data?.code === 'MIGRATION_NEEDED' || /MIGRATION_NEEDED/.test(String(err?.message))) {
        showToast('Server needs migration 004 first (ask admin).', 'error');
      } else notifyApiOrPlanError(err, 'Failed to save customization', showToast, goToPlans);
    } finally { setSaving(false); }
  };

  const discard = () => { setDraft(saved); setErrors({}); schedulePreview(saved); showToast('Changes discarded', 'info'); };

  const doReset = async () => {
    setResetting(true);
    try {
      const res = await resetCustomizeConfig();
      setSaved(res.settings); setDraft(res.settings); setBranding(res.branding); setErrors({}); setResetOpen(false);
      showToast('Reset to the default look', 'success');
    } catch (err: any) {
      notifyApiOrPlanError(err, 'Failed to reset', showToast, goToPlans);
    } finally { setResetting(false); }
  };

  const openFullPreview = () => {
    const q = new URLSearchParams();
    const add = (k: string, v?: string | null) => { if (v) q.set(k, v); };
    add('theme', draft.theme); add('color', draft.color); add('shape', draft.shape); add('font', draft.font);
    add('layout', draft.layout); add('pattern', draft.pattern); add('button', draft.button);
    add('brand', draft.brand_name || merchantName); add('logo', draft.logo_url); add('footer', draft.footer);
    add('title', draft.title); add('success', draft.success_msg); add('support', draft.support);
    window.open(`/preview?${q.toString()}`, '_blank', 'noopener');
  };

  // ---------- states ----------
  if (loading) {
    return (
      <div className="page-content py-8 animate-pulse">
        <div className="h-8 w-64 bg-white/5 rounded-xl mb-4" /><div className="h-4 w-96 bg-white/5 rounded-lg mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6"><div className="h-60 bg-white/5 rounded-2xl" /><div className="h-72 bg-white/5 rounded-2xl" /></div>
          <div className="lg:col-span-5"><div className="h-[560px] bg-white/5 rounded-3xl" /></div>
        </div>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="page-content py-12 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4"><AlertCircle className="w-8 h-8" /></div>
        <h2 className="text-xl font-bold text-white mb-2">Unable to load Customize Page</h2>
        <p className="text-sm text-[#b89fa5] max-w-md mb-6">{loadError}</p>
        <button onClick={load} className="btn-primary inline-flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Try again</button>
      </div>
    );
  }

  const layouts = catalog?.layouts?.length ? catalog.layouts : LAYOUT_FALLBACK;
  const patterns = catalog?.patterns?.length ? catalog.patterns : PATTERN_FALLBACK;
  const buttons = catalog?.buttons?.length ? catalog.buttons : BUTTON_FALLBACK;
  const presets = catalog?.accent_presets || [];
  const chip = (on: boolean): React.CSSProperties => ({
    background: on ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.03)',
    border: `1.5px solid ${on ? branding.vars['--hp-accent'] : 'rgba(255,255,255,.1)'}`,
    boxShadow: on ? `0 0 0 3px ${branding.vars['--hp-accent-soft'] || 'transparent'}` : 'none'
  });
  const input = 'w-full rounded-xl px-3.5 py-2.5 text-sm text-white bg-white/5 border border-white/10 outline-none focus:border-white/30 placeholder:text-white/30';
  const counter = (v: string | null, max?: number) => <span className="text-[11px] text-[#b89fa5]">{(v || '').length}/{max ?? ''}</span>;
  const err = (k: string) => errors[k] ? <p className="text-xs text-rose-400 mt-1">{errors[k]}</p> : null;

  return (
    <div className="page-content pb-28">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: branding.vars['--hp-grad'] }}><Palette className="w-5 h-5" style={{ color: branding.vars['--hp-on-accent'] }} /></span>
            Customize Page
          </h1>
          <p className="text-sm text-[#b89fa5] mt-1.5">Your checkout, payment links and QR pages all use this look. Changes preview live.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={openFullPreview} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-white/5 border border-white/10 hover:bg-white/10"><ExternalLink className="w-4 h-4" /> Full preview</button>
          <button type="button" onClick={() => setResetOpen(true)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-[#b89fa5] bg-white/5 border border-white/10 hover:bg-white/10"><RotateCcw className="w-4 h-4" /> Reset</button>
        </div>
      </div>

      {/* mobile tabs */}
      <div className="lg:hidden flex gap-1 p-1 rounded-xl bg-white/5 mb-5">
        {(['edit', 'preview'] as const).map(t => (
          <button key={t} type="button" onClick={() => setMobileTab(t)} className={`flex-1 py-2 rounded-lg text-sm font-bold ${mobileTab === t ? 'bg-white/10 text-white' : 'text-[#b89fa5]'}`}>
            {t === 'edit' ? 'Customize' : 'Live preview'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: controls */}
        <div className={`lg:col-span-7 space-y-5 ${mobileTab === 'preview' ? 'hidden lg:block' : ''}`}>
          <Card
            icon={<Sparkles className="w-4 h-4" />} title="Theme"
            badge={<span className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: 'rgba(52,211,153,.12)', color: '#34d399' }}>Active: {themes.find(t => t.id === saved.theme)?.name || '—'}</span>}
            sub={`${themes.length} themes — dark, gradient and light. Pick one, then fine-tune the colour.`}
          >
            <Label>Theme</Label>
            <button type="button" onClick={() => setPickerOpen(true)} className="w-full flex items-center gap-3 rounded-xl p-2.5 text-left bg-white/5 border border-white/10 hover:bg-white/10">
              {currentTheme && <Swatch t={currentTheme} />}
              <span className="flex-1 min-w-0">
                <span className="block font-bold text-white text-sm truncate">{currentTheme?.name}</span>
                <span className="block text-[11px] text-[#b89fa5]">{currentTheme?.group} · {currentTheme?.mode}</span>
              </span>
              <ChevronDown className="w-4 h-4 text-[#b89fa5]" />
            </button>

            <Label right={draft.color ? <button type="button" onClick={() => update({ color: null })} className="text-[11px] font-bold text-[#b89fa5] underline">Use theme colour</button> : null}>Brand colour</Label>
            <div className="flex flex-wrap items-center gap-2">
              {presets.map(c => (
                <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => update({ color: c })}
                  className="w-7 h-7 rounded-full" style={{ background: c, boxShadow: draft.color?.toLowerCase() === c ? `0 0 0 2px #0b0508, 0 0 0 4px ${c}` : '0 0 0 1px rgba(255,255,255,.15)' }} />
              ))}
              <label className="w-7 h-7 rounded-full overflow-hidden relative cursor-pointer" style={{ background: 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)' }} title="Custom colour">
                <input type="color" value={draft.color && isHex(draft.color) ? draft.color : (currentTheme?.preview.accent || '#ff2d55')} onChange={e => update({ color: e.target.value })} className="opacity-0 absolute inset-0 w-full h-full cursor-pointer" />
              </label>
              <input value={draft.color || ''} onChange={e => update({ color: e.target.value || null })} placeholder="#hex" maxLength={7} className="w-24 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white bg-white/5 border border-white/10 outline-none" />
            </div>
            {err('color')}
            {!canLook && <LockNote text="Saving a theme or colour" plan={reqLook} onUpgrade={goToPlans} />}
          </Card>

          <Card icon={<LayoutTemplate className="w-4 h-4" />} title="Look & feel" sub="Layout, background, buttons, corners and font.">
            <Label>Layout</Label>
            <div className="grid grid-cols-3 gap-2">
              {layouts.map(l => (
                <button key={l.id} type="button" onClick={() => update({ layout: l.id })} className="rounded-xl p-2.5 text-left" style={chip(draft.layout === l.id)}>
                  <span className="flex gap-1 h-8 mb-1.5 items-stretch">
                    {l.id === 'split' ? (<><i className="flex-1 rounded bg-white/25" /><i className="flex-1 rounded bg-white/10" /></>) :
                      l.id === 'minimal' ? (<i className="w-1/2 mx-auto rounded bg-white/25" />) : (<i className="w-2/3 mx-auto rounded bg-white/20" />)}
                  </span>
                  <span className="block text-xs font-bold text-white">{l.name}</span>
                  <span className="block text-[10.5px] text-[#b89fa5] leading-tight">{l.hint}</span>
                </button>
              ))}
            </div>

            <Label>Background pattern</Label>
            <div className="flex flex-wrap gap-2">
              {patterns.map(p => (
                <button key={p.id} type="button" onClick={() => update({ pattern: p.id })} className="rounded-lg px-3 py-1.5 text-xs font-bold text-white" style={chip(draft.pattern === p.id)}>{p.name}</button>
              ))}
            </div>

            <Label>Button style</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {buttons.map(b => {
                const acc = branding.vars['--hp-accent'], acc2 = branding.vars['--hp-accent-2'], on = branding.vars['--hp-on-accent'];
                const st: Record<string, React.CSSProperties> = {
                  gradient: { background: `linear-gradient(135deg, ${acc}, ${acc2})`, color: on },
                  solid: { background: acc, color: on },
                  outline: { background: 'transparent', color: acc, border: `1.5px solid ${acc}` },
                  glow: { background: acc, color: on, boxShadow: `0 0 18px ${acc}` }
                };
                return (
                  <button key={b.id} type="button" onClick={() => update({ button: b.id })} className="rounded-xl p-2 text-center" style={chip(draft.button === b.id)}>
                    <span className="block text-xs font-bold py-1.5 mb-1" style={{ borderRadius: SHAPE_RADIUS[draft.shape] || '12px', ...st[b.id] }}>Pay now</span>
                    <span className="text-[11px] text-[#b89fa5]">{b.name}</span>
                  </button>
                );
              })}
            </div>

            <Label>Corners</Label>
            <div className="grid grid-cols-3 gap-2">
              {(catalog?.shapes || []).map(s => (
                <button key={s.id} type="button" onClick={() => update({ shape: s.id })} className="p-2.5 text-center text-xs font-bold text-white rounded-xl" style={chip(draft.shape === s.id)}>
                  <span className="block h-6 mb-1.5 border-2 border-white/40" style={{ borderRadius: s.id === 'sharp' ? 4 : s.id === 'round' ? 10 : 999 }} />{s.name}
                </button>
              ))}
            </div>

            <Label>Font</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(catalog?.fonts || []).map(f => (
                <button key={f.id} type="button" onClick={() => update({ font: f.id })} className="rounded-xl p-2.5 text-center text-white" style={{ ...chip(draft.font === f.id), fontFamily: f.stack }}>
                  <span className="block text-lg font-bold leading-none mb-1">Aa</span><span className="text-[11px] text-[#b89fa5]">{f.name}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card icon={<Store className="w-4 h-4" />} title="Branding" sub="Your name, logo and messages shown to customers.">
            <Label right={counter(draft.brand_name, lim?.brand_name)}>Brand name</Label>
            <input className={input} value={draft.brand_name || ''} maxLength={lim?.brand_name} placeholder={merchantName} onChange={e => update({ brand_name: e.target.value || null })} />
            {err('brand_name')}

            <Label right={counter(draft.logo_url, lim?.logo_url)}>Logo link (https)</Label>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                {draft.logo_url && draft.logo_url.startsWith('https://')
                  ? <img src={draft.logo_url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                  : <ImageIcon className="w-4 h-4 text-white/40" />}
              </div>
              <input className={input} value={draft.logo_url || ''} placeholder="https://yoursite.com/logo.png" onChange={e => update({ logo_url: e.target.value || null })} />
            </div>
            {err('logo_url')}

            <div className="grid sm:grid-cols-2 gap-x-4">
              <div>
                <Label right={counter(draft.title, lim?.title)}>Checkout title</Label>
                <input className={input} value={draft.title || ''} maxLength={lim?.title} placeholder="Product Purchase" onChange={e => update({ title: e.target.value || null })} />
                {err('title')}
              </div>
              <div>
                <Label right={counter(draft.support, lim?.support)}>Support text</Label>
                <input className={input} value={draft.support || ''} maxLength={lim?.support} placeholder="help@yourstore.com" onChange={e => update({ support: e.target.value || null })} />
                {err('support')}
              </div>
            </div>
            <Label right={counter(draft.success_msg, lim?.success_msg)}>Success message</Label>
            <input className={input} value={draft.success_msg || ''} maxLength={lim?.success_msg} placeholder="Thank you! Your order is confirmed." onChange={e => update({ success_msg: e.target.value || null })} />
            {err('success_msg')}
            <Label right={counter(draft.footer, lim?.footer)}>Footer</Label>
            <input className={input} value={draft.footer || ''} maxLength={lim?.footer} placeholder="Payments processed securely" onChange={e => update({ footer: e.target.value || null })} />
            {err('footer')}
            {!canBrand && <LockNote text="Saving your name, logo and messages" plan={reqBrand} onUpgrade={goToPlans} />}
          </Card>
        </div>

        {/* RIGHT: sticky live preview */}
        <div className={`lg:col-span-5 lg:sticky lg:top-4 ${mobileTab === 'edit' ? 'hidden lg:block' : ''}`}>
          <div className="rounded-2xl p-4 border" style={{ background: 'rgba(255,255,255,.03)', borderColor: 'rgba(255,255,255,.08)' }}>
            <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
              <div className="flex gap-1 p-1 rounded-xl bg-white/5">
                {([['landing', 'Landing'], ['pay', 'Payment'], ['success', 'Success']] as [Screen, string][]).map(([id, n]) => (
                  <button key={id} type="button" onClick={() => setScreen(id)} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${screen === id ? 'bg-white/10 text-white' : 'text-[#b89fa5]'}`}>{n}</button>
                ))}
              </div>
              <div className="flex gap-1 p-1 rounded-xl bg-white/5">
                <button type="button" aria-label="Phone" onClick={() => setDevice('mobile')} className={`p-1.5 rounded-lg ${device === 'mobile' ? 'bg-white/10 text-white' : 'text-[#b89fa5]'}`}><Smartphone className="w-4 h-4" /></button>
                <button type="button" aria-label="Desktop" onClick={() => setDevice('desktop')} className={`p-1.5 rounded-lg ${device === 'desktop' ? 'bg-white/10 text-white' : 'text-[#b89fa5]'}`}><Monitor className="w-4 h-4" /></button>
              </div>
            </div>
            <LivePreview branding={branding} draft={draft} merchantName={merchantName} screen={screen} device={device} />
            <p className="text-[11px] text-[#b89fa5] mt-3 flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" /> Sample order. Customers never see a UPI ID — only the QR.</p>
          </div>
        </div>
      </div>

      {/* sticky save bar */}
      <div className="fixed left-0 right-0 bottom-0 z-40 px-4 py-3 border-t backdrop-blur-xl" style={{ background: 'rgba(11,5,8,.82)', borderColor: 'rgba(255,255,255,.08)' }}>
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <span className="text-sm text-[#b89fa5] flex items-center gap-2">
            {hasChanges ? <><span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" /> {changedKeys.length} unsaved change{changedKeys.length > 1 ? 's' : ''}</> : <><CheckCircle2 className="w-4 h-4 text-emerald-400" /> All changes saved</>}
          </span>
          <div className="flex gap-2">
            <button type="button" disabled={!hasChanges || saving} onClick={discard} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-white/5 border border-white/10 disabled:opacity-40"><Undo2 className="w-4 h-4" /> Discard</button>
            <button type="button" disabled={!hasChanges || saving} onClick={save} className="btn-primary inline-flex items-center gap-2 disabled:opacity-40">
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* theme picker modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/70" onClick={e => { if (e.target === e.currentTarget) setPickerOpen(false); }} role="dialog" aria-modal="true" aria-label="Choose a theme">
          <div className="w-full sm:max-w-3xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl border" style={{ background: '#120a0d', borderColor: 'rgba(255,255,255,.1)' }}>
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/10">
              <h3 className="font-bold text-white flex items-center gap-2"><Palette className="w-4 h-4" /> Choose a theme <span className="text-xs text-[#b89fa5] font-normal">({shown.length})</span></h3>
              <button type="button" onClick={() => setPickerOpen(false)} aria-label="Close" className="p-2 rounded-lg hover:bg-white/10 text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 sm:px-5 flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search themes" className="w-full rounded-xl pl-9 pr-3 py-2 text-sm text-white bg-white/5 border border-white/10 outline-none" />
              </div>
              <div className="flex gap-1 p-1 rounded-xl bg-white/5">
                {(['All', 'Dark', 'Gradient', 'Light'] as Group[]).map(g => (
                  <button key={g} type="button" onClick={() => setGroup(g)} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${group === g ? 'bg-white/10 text-white' : 'text-[#b89fa5]'}`}>{g}</button>
                ))}
              </div>
            </div>
            <div className="overflow-y-auto p-4 sm:p-5 pt-1 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {shown.map(t => {
                const on = t.id === draft.theme;
                return (
                  <button key={t.id} type="button" onClick={() => { update({ theme: t.id, color: null }); setPickerOpen(false); }} className="text-left rounded-2xl p-2 transition-transform hover:-translate-y-0.5" style={{ background: 'rgba(255,255,255,.03)', border: `1.5px solid ${on ? t.preview.accent : 'rgba(255,255,255,.1)'}`, boxShadow: on ? `0 0 0 3px ${t.preview.accent}33` : 'none' }}>
                    <span className="block rounded-xl p-2.5 mb-2 relative overflow-hidden" style={{ background: t.preview.bg }}>
                      <span className="block rounded-lg p-2" style={{ background: t.preview.surface }}>
                        <span className="block h-2 w-1/2 rounded mb-1.5" style={{ background: t.preview.text, opacity: .85 }} />
                        <span className="block h-1.5 w-3/4 rounded mb-2" style={{ background: t.preview.text, opacity: .3 }} />
                        <span className="block h-4 rounded-md" style={{ background: `linear-gradient(135deg, ${t.preview.accent}, ${t.preview.accent2})` }} />
                      </span>
                      {on && <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: t.preview.accent, color: t.preview.on_accent }}><Check className="w-3 h-3" /></span>}
                    </span>
                    <span className="flex items-center justify-between px-1">
                      <span className="text-[13px] font-bold text-white truncate">{t.name}</span>
                      <span className="text-[10px] text-[#b89fa5] shrink-0 ml-2">{t.group}</span>
                    </span>
                  </button>
                );
              })}
              {shown.length === 0 && <div className="col-span-full text-center text-sm text-[#b89fa5] py-10">No theme matches “{search}”.</div>}
            </div>
          </div>
        </div>
      )}

      {/* reset modal */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={e => { if (e.target === e.currentTarget) setResetOpen(false); }} role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl p-6 border text-center" style={{ background: '#120a0d', borderColor: 'rgba(255,255,255,.1)' }}>
            <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center bg-rose-500/10 text-rose-400"><ShieldCheck className="w-6 h-6" /></div>
            <h3 className="font-bold text-white mb-1">Reset to default look?</h3>
            <p className="text-sm text-[#b89fa5] mb-5">Theme, colour, layout and all branding will be cleared. This is saved immediately.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setResetOpen(false)} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-white/5 border border-white/10">Cancel</button>
              <button type="button" disabled={resetting} onClick={doReset} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 disabled:opacity-50">{resetting ? 'Resetting…' : 'Reset'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
