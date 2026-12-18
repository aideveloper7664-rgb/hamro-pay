import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Palette, RotateCcw, Save, Undo2, Search, Check, AlertCircle,
  RefreshCw, ChevronDown, Lock, Eye, X, Image as ImageIcon, LayoutTemplate,
  Sparkles, Store, ShieldCheck, CheckCircle2, Smartphone, Monitor,
  ChevronUp, Info, ShoppingBag, Link2
} from 'lucide-react';
import {
  CustomizeThemesCatalog,
  CustomizeSettings,
  CustomizeScope,
  BrandingObject,
  DEFAULT_BRANDING,
  DEFAULT_SETTINGS,
  getFallbackTemplatesForScope,
  TemplateItem,
  ThemeItem,
  getCustomizeThemes,
  getCustomizeConfig,
  updateCustomizeConfig,
  previewCustomizeConfig,
  resetCustomizeConfig
} from '../services/customize.service';
import { CurrentPlanState, PlanDefinition } from '../types';
import { getRequiredPlanName, notifyApiOrPlanError, ShowToastFn } from '../services/plans.service';
import PaymentFlowShell from './PaymentFlowShell';
import { isValidTemplateId } from './pay/templates';

interface CustomizePageViewProps {
  showToast: ShowToastFn;
  onOpenSidebar?: () => void;
  onViewChange?: (view: string) => void;
  merchantName?: string;
  planState?: CurrentPlanState | null;
  plansCatalog?: PlanDefinition[];
  section?: TabKey;
}

type Group = 'All' | 'Dark' | 'Gradient' | 'Light';
type TabKey = 'templates' | 'theme';

interface ScopeState {
  catalog: CustomizeThemesCatalog | null;
  saved: CustomizeSettings;
  draft: CustomizeSettings;
  branding: BrandingObject;
  loading: boolean;
  loaded: boolean;
  loadError: string | null;
}

const createEmptyScopeState = (): ScopeState => ({
  catalog: null,
  saved: DEFAULT_SETTINGS,
  draft: DEFAULT_SETTINGS,
  branding: DEFAULT_BRANDING,
  loading: false,
  loaded: false,
  loadError: null,
});

const SETTING_KEYS: (keyof CustomizeSettings)[] = [
  'template', 'theme', 'color', 'shape', 'font', 'layout', 'pattern', 'button',
  'brand_name', 'logo_url', 'footer', 'title', 'success_msg', 'support'
];
// Templates are 100% free for every plan — 'template' is intentionally NOT in LOOK_KEYS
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
const SAMPLE_UPI_URL = 'upi://pay?pa=sample@upi&pn=Sample%20Shop&am=499.00';

const noopAsync = async () => {};
const noop = () => {};

const norm = (v: unknown) => (v === undefined || v === null || v === '' ? null : v);
const isHex = (v: string) => /^#([0-9a-fA-F]{6})$/.test(v);

const getInitialScope = (): CustomizeScope => {
  if (typeof window === 'undefined') return 'order';
  try {
    const qTab = new URLSearchParams(window.location.search).get('tab');
    if (qTab === 'link' || qTab === 'order') return qTab;
    const saved = localStorage.getItem('hp_customize_scope');
    if (saved === 'link' || saved === 'order') return saved;
  } catch {
    // ignore storage errors
  }
  return 'order';
};

// ---------- small UI helpers ----------
const Card: React.FC<{ icon: React.ReactNode; title: string; badge?: React.ReactNode; sub?: string; children: React.ReactNode }> = ({ icon, title, badge, sub, children }) => (
  <section className="rounded-2xl p-5 sm:p-6 border" style={{ background: 'rgba(255,255,255,.03)', borderColor: 'rgba(255,255,255,.08)' }}>
    <div className="flex items-start justify-between gap-3 mb-1">
      <h2 className="text-base font-bold text-white flex items-center gap-2">{icon}{title}</h2>
      {badge}
    </div>
    {sub && <p className="text-[13px] text-[#b89fa5] mb-4">{sub}</p>}
    <div className="[&>*:first-child]:mt-0">{children}</div>
  </section>
);

const Label: React.FC<{ children: React.ReactNode; right?: React.ReactNode }> = ({ children, right }) => (
  <div className="flex items-center justify-between mb-2 mt-5">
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

// ---------- compact dropdown selector for Layout / Style ----------
interface FilterDropdownProps {
  label: string;
  value: string;
  options: string[];
  onChange: (val: string) => void;
  accent?: boolean;
}

const FilterDropdown: React.FC<FilterDropdownProps> = ({ label, value, options, onChange, accent = false }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const isFiltered = value !== 'All';

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
          isFiltered
            ? accent
              ? 'bg-[#ff2d55]/20 border-[#ff2d55]/60 text-white'
              : 'bg-white/15 border-white/30 text-white'
            : 'bg-white/[0.04] border-white/10 text-[#d8c4c9] hover:border-white/25 hover:text-white'
        }`}
      >
        <span className="text-[10.5px] uppercase tracking-wider text-[#b89fa5] font-bold">{label}:</span>
        <span className="font-bold text-white">{value}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-[#b89fa5] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 mt-1.5 z-40 min-w-[180px] max-h-[260px] overflow-y-auto rounded-xl p-1.5 border shadow-2xl"
          style={{ background: '#170a0f', borderColor: 'rgba(255,255,255,.14)' }}
        >
          {options.map((opt) => {
            const active = opt === value;
            return (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-left transition cursor-pointer ${
                  active
                    ? accent
                      ? 'bg-[#ff2d55]/25 text-white'
                      : 'bg-white/15 text-white'
                    : 'text-[#d8c4c9] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span className="truncate">{opt}</span>
                {active && <Check className="w-3.5 h-3.5 text-[#ff4d6d] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------- scaled live preview card for template grid ----------
interface TemplatePreviewCardProps {
  template: TemplateItem;
  scope: CustomizeScope;
  selected: boolean;
  isSaved: boolean;
  baseBranding: BrandingObject;
  sampleName: string;
  sampleLogo: string | null;
  onSelect: () => void;
}

const TemplatePreviewCard: React.FC<TemplatePreviewCardProps> = React.memo(({
  template,
  scope,
  selected,
  isSaved,
  baseBranding,
  sampleName,
  sampleLogo,
  onSelect,
}) => {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: '220px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [inView]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / 390);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cardTheme = useMemo<BrandingObject>(
    () => ({
      ...baseBranding,
      template: template.id,
      template_name: template.name,
      template_layout: template.layout,
      template_style: template.style,
    }),
    [baseBranding, template]
  );

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onSelect}
      className={`group text-left rounded-2xl p-2 transition-all cursor-pointer flex flex-col border ${
        selected
          ? 'border-[#ff2d55] bg-white/[0.08] shadow-[0_0_0_2px_rgba(255,45,85,0.28)]'
          : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.05]'
      }`}
    >
      <div
        ref={stageRef}
        className="relative w-full h-[225px] sm:h-[255px] rounded-xl overflow-hidden bg-[#150d11] pointer-events-none select-none"
      >
        {inView ? (
          <div
            style={{
              width: 390,
              minHeight: 560,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            <PaymentFlowShell
              merchantName={sampleName}
              logoUrl={sampleLogo}
              title={scope === 'order' ? 'API Order Checkout' : 'Design Service Payment'}
              note={scope === 'order' ? 'Order #8F2K91QX' : 'Payment for Design Service'}
              txnId={scope === 'order' ? 'HP-8F2K91QX' : 'lnk_8f2k91qx'}
              amountFormatted="499.00"
              paymentsLeftText={scope === 'link' ? '12 payments left' : null}
              upiPayUrl={SAMPLE_UPI_URL}
              defaultExpirySeconds={480}
              enableUtrEntry
              checkoutScope={scope}
              theme={cardTheme}
              status="active"
              isLoading={false}
              isPreview
              isPreviewDesktop={false}
              previewStep="pay"
              onExpire={noop}
              onCancelConfirm={noopAsync}
            />
          </div>
        ) : (
          <div className="w-full h-full animate-pulse bg-gradient-to-b from-white/[0.05] to-white/[0.01]" />
        )}

        {/* Badges */}
        <div className="absolute top-2 left-2 flex items-center gap-1.5 z-10">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide bg-emerald-500/90 text-white shadow">
            FREE
          </span>
          {template.is_new && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide bg-amber-400 text-black shadow">
              NEW
            </span>
          )}
        </div>

        {selected && (
          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#ff2d55] text-white flex items-center justify-center shadow-lg z-10">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
        )}
      </div>

      <div className="px-1 pt-2.5 pb-1 min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[12.5px] sm:text-[13px] font-bold text-white truncate">
            {template.no !== '—' ? `${template.no} · ` : ''}{template.name}
          </span>
          {isSaved && (
            <span className="shrink-0 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-emerald-300">
              LIVE
            </span>
          )}
        </div>
        <div className="text-[11px] text-[#b89fa5] truncate mt-0.5">
          {template.layout} · {template.style}
        </div>
      </div>
    </button>
  );
});

// ---------- responsive live preview panel ----------
interface LivePreviewPanelProps {
  scope: CustomizeScope;
  previewDevice: 'mobile' | 'desktop';
  onChangeDevice: (d: 'mobile' | 'desktop') => void;
  onOpenFullPreview: () => void;
  previewBranding: BrandingObject;
  sampleName: string;
  sampleLogo: string | null;
  activeTemplateLabel: string;
}

const LivePreviewPanel: React.FC<LivePreviewPanelProps> = ({
  scope,
  previewDevice,
  onChangeDevice,
  onOpenFullPreview,
  previewBranding,
  sampleName,
  sampleLogo,
  activeTemplateLabel,
}) => {
  const desktopWrapRef = useRef<HTMLDivElement | null>(null);
  const mobileWrapRef = useRef<HTMLDivElement | null>(null);
  const [desktopScale, setDesktopScale] = useState(0.45);
  const [mobileScale, setMobileScale] = useState(0.95);

  useEffect(() => {
    const el = desktopWrapRef.current;
    if (!el || previewDevice !== 'desktop') return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setDesktopScale(Math.min(1, w / 900));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [previewDevice]);

  useEffect(() => {
    const el = mobileWrapRef.current;
    if (!el || previewDevice !== 'mobile') return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setMobileScale(Math.min(1, w / 390));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [previewDevice]);

  const commonShellProps = {
    merchantName: sampleName,
    logoUrl: sampleLogo,
    title: scope === 'order' ? 'API Order Checkout' : 'Design Service Payment',
    note: scope === 'order' ? 'Order #8F2K91QX · Instant UPI checkout' : 'Payment for Design Service',
    txnId: scope === 'order' ? 'HP-8F2K91QX' : 'lnk_8f2k91qx',
    amountFormatted: '499.00',
    paymentsLeftText: scope === 'link' ? '12 payments left' : null,
    upiPayUrl: SAMPLE_UPI_URL,
    defaultExpirySeconds: 480,
    enableUtrEntry: true,
    checkoutScope: scope,
    theme: previewBranding,
    status: 'active' as const,
    isLoading: false,
    isPreview: true,
    previewStep: 'pay' as const,
    onExpire: noop,
    onCancelConfirm: noopAsync,
  };

  return (
    <div
      className="rounded-2xl p-3.5 sm:p-4 border"
      style={{ background: 'rgba(255,255,255,.03)', borderColor: 'rgba(255,255,255,.08)' }}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-[#ff2d55]" />
            <span>{scope === 'order' ? 'Order Preview' : 'Payment Link Preview'}</span>
          </div>
          <div className="text-[11px] text-[#b89fa5] truncate mt-0.5">{activeTemplateLabel}</div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex p-0.5 rounded-xl bg-white/5 border border-white/10">
            <button
              type="button"
              onClick={() => onChangeDevice('mobile')}
              aria-label="Mobile preview"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                previewDevice === 'mobile' ? 'bg-white/15 text-white' : 'text-[#b89fa5] hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeDevice('desktop')}
              aria-label="Desktop preview"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                previewDevice === 'desktop' ? 'bg-white/15 text-white' : 'text-[#b89fa5] hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenFullPreview}
            title="Open full interactive preview"
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {previewDevice === 'mobile' ? (
        <div
          ref={mobileWrapRef}
          className="mx-auto max-w-[380px] h-[520px] rounded-[22px] border border-white/15 overflow-y-auto overflow-x-hidden bg-[#150d11] shadow-2xl"
        >
          <div
            style={{
              width: 390,
              minHeight: 540,
              transform: mobileScale < 0.999 ? `scale(${mobileScale})` : undefined,
              transformOrigin: 'top left',
            }}
          >
            <PaymentFlowShell {...commonShellProps} isPreviewDesktop={false} />
          </div>
        </div>
      ) : (
        <div
          ref={desktopWrapRef}
          className="w-full h-[520px] rounded-2xl border border-white/15 overflow-y-auto overflow-x-hidden bg-[#150d11] shadow-2xl"
        >
          <div
            style={{
              width: 900,
              minHeight: 600,
              transform: `scale(${desktopScale})`,
              transformOrigin: 'top left',
            }}
          >
            <PaymentFlowShell {...commonShellProps} isPreviewDesktop />
          </div>
        </div>
      )}
    </div>
  );
};

// ---------- page ----------
export default function CustomizePageView({
  showToast, onViewChange, merchantName = 'Demo Merchant', planState, plansCatalog = [], section = 'templates'
}: CustomizePageViewProps) {
  const activePlan = planState?.plan;
  const canLook = Boolean(activePlan && (activePlan.custom_pages || activePlan.qr_theme));
  const canBrand = Boolean(activePlan && activePlan.branding);
  const reqLook = getRequiredPlanName(plansCatalog, p => Boolean(p.custom_pages || p.qr_theme), 'BUSINESS');
  const reqBrand = getRequiredPlanName(plansCatalog, p => Boolean(p.branding), 'ADVANCE');
  const goToPlans = () => onViewChange?.('pricing');

  const [scope, setScope] = useState<CustomizeScope>(getInitialScope);
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const [scopeData, setScopeData] = useState<Record<CustomizeScope, ScopeState>>({
    order: createEmptyScopeState(),
    link: createEmptyScopeState(),
  });

  const [saving, setSaving] = useState(false);
  const [errorsByScope, setErrorsByScope] = useState<Record<CustomizeScope, Record<string, string>>>({
    order: {},
    link: {},
  });

  // Templates tab filters per scope
  const [tplSearch, setTplSearch] = useState('');
  const [tplLayout, setTplLayout] = useState('All');
  const [tplStyle, setTplStyle] = useState('All');

  // Theme tab picker modal
  const [pickerOpen, setPickerOpen] = useState(false);
  const [group, setGroup] = useState<Group>('All');
  const [search, setSearch] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const previewTimers = useRef<Partial<Record<CustomizeScope, ReturnType<typeof setTimeout>>>>({});

  useEffect(() => {
    try {
      localStorage.setItem('hp_customize_scope', scope);
    } catch {
      // ignore storage errors
    }
  }, [scope]);

  // Reset layout/style filters whenever switching scope so filter menus always stay valid
  const handleSelectScope = (nextScope: CustomizeScope) => {
    if (nextScope === scope) return;
    setScope(nextScope);
    setTplLayout('All');
    setTplStyle('All');
    setTplSearch('');
  };

  const cur = scopeData[scope];
  const { catalog, saved, draft, branding, loading, loaded, loadError } = cur;
  const errors = errorsByScope[scope];

  const getChangedKeysForScope = useCallback((st: ScopeState) => {
    return SETTING_KEYS.filter(k => norm(st.draft[k]) !== norm(st.saved[k]));
  }, []);

  const changedKeys = useMemo(
    () => getChangedKeysForScope(cur),
    [cur, getChangedKeysForScope]
  );
  const hasChanges = changedKeys.length > 0;
  const anyUnsaved =
    getChangedKeysForScope(scopeData.order).length > 0 ||
    getChangedKeysForScope(scopeData.link).length > 0;

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (anyUnsaved) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [anyUnsaved]);

  const schedulePreview = useCallback((targetScope: CustomizeScope, next: CustomizeSettings) => {
    const prevTimer = previewTimers.current[targetScope];
    if (prevTimer) clearTimeout(prevTimer);
    previewTimers.current[targetScope] = setTimeout(async () => {
      try {
        const b = await previewCustomizeConfig(next, targetScope);
        if (b && b.vars) {
          setScopeData(prev => ({
            ...prev,
            [targetScope]: { ...prev[targetScope], branding: b },
          }));
        }
      } catch {
        // keep last preview
      }
    }, 150);
  }, []);

  useEffect(() => {
    const timers = previewTimers.current;
    return () => {
      if (timers.order) clearTimeout(timers.order);
      if (timers.link) clearTimeout(timers.link);
    };
  }, []);

  const loadScope = useCallback(async (targetScope: CustomizeScope) => {
    setScopeData(prev => ({
      ...prev,
      [targetScope]: { ...prev[targetScope], loading: true, loadError: null },
    }));
    try {
      const [cat, cfg] = await Promise.all([
        getCustomizeThemes(targetScope),
        getCustomizeConfig(targetScope),
      ]);
      setScopeData(prev => ({
        ...prev,
        [targetScope]: {
          catalog: cat,
          saved: cfg.settings,
          draft: cfg.settings,
          branding: cfg.branding || DEFAULT_BRANDING,
          loading: false,
          loaded: true,
          loadError: null,
        },
      }));
    } catch (e: any) {
      setScopeData(prev => ({
        ...prev,
        [targetScope]: {
          ...prev[targetScope],
          loading: false,
          loadError: e?.message || 'Failed to load customization data',
        },
      }));
    }
  }, []);

  useEffect(() => {
    if (!cur.loaded && !cur.loading && !cur.loadError) {
      loadScope(scope);
    }
  }, [scope, cur.loaded, cur.loading, cur.loadError, loadScope]);

  const update = (patch: Partial<CustomizeSettings>) => {
    const targetScope = scope;
    setScopeData(prev => {
      const nextDraft = { ...prev[targetScope].draft, ...patch };
      schedulePreview(targetScope, nextDraft);
      return {
        ...prev,
        [targetScope]: { ...prev[targetScope], draft: nextDraft },
      };
    });
    const ks = Object.keys(patch);
    if (ks.some(k => errors[k])) {
      setErrorsByScope(prev => {
        const nextErrs = { ...prev[targetScope] };
        ks.forEach(k => delete nextErrs[k]);
        return { ...prev, [targetScope]: nextErrs };
      });
    }
  };

  const templates = useMemo(() => {
    const fallback = getFallbackTemplatesForScope(scope);
    const list = catalog?.templates?.length ? catalog.templates : fallback;
    const validForScope = list.filter(t => isValidTemplateId(t.id, scope));
    const finalList = validForScope.length ? validForScope : fallback;
    return [...finalList].sort((a, b) => {
      if (a.id === 'default') return -1;
      if (b.id === 'default') return 1;
      return a.no.localeCompare(b.no, undefined, { numeric: true });
    });
  }, [catalog, scope]);

  const layoutFilterOptions = useMemo(() => {
    const uniq = Array.from(new Set(templates.map(t => t.layout)));
    return ['All', ...uniq];
  }, [templates]);

  const styleFilterOptions = useMemo(() => {
    const uniq = Array.from(new Set(templates.map(t => t.style)));
    return ['All', ...uniq];
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    return templates.filter(t => {
      if (tplLayout !== 'All' && t.layout !== tplLayout) return false;
      if (tplStyle !== 'All' && t.style !== tplStyle) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.layout.toLowerCase().includes(q) ||
        t.style.toLowerCase().includes(q) ||
        t.no.toLowerCase().includes(q)
      );
    });
  }, [templates, tplLayout, tplStyle, tplSearch]);

  const lim = catalog?.limits;
  const themes = catalog?.themes || [];
  const currentTheme = themes.find(t => t.id === draft.theme) || themes[0];
  const shown = useMemo(() => themes.filter(t =>
    (group === 'All' || t.group === group) && (!search.trim() || t.name.toLowerCase().includes(search.trim().toLowerCase()))
  ), [themes, group, search]);

  // Only look/brand fields trigger plan checks; 'template' is always free for all plans
  const lockedChange =
    (!canLook && changedKeys.some(k => LOOK_KEYS.includes(k))) ||
    (!canBrand && changedKeys.some(k => BRAND_KEYS.includes(k)));

  const save = async () => {
    if (!hasChanges || saving) return;
    const targetScope = scope;
    const e: Record<string, string> = {};
    if (draft.logo_url && !/^https:\/\/\S+$/i.test(draft.logo_url.trim())) e.logo_url = 'Logo link must start with https://';
    if (draft.color && !isHex(draft.color.trim())) e.color = 'Use a hex colour like #ff2d55';
    if (Object.keys(e).length) {
      setErrorsByScope(prev => ({ ...prev, [targetScope]: e }));
      showToast('Please fix the highlighted fields', 'error');
      return;
    }
    if (lockedChange) {
      showToast(`Saving these changes needs a higher plan (${!canLook ? reqLook : reqBrand}).`, 'error', { label: 'Upgrade', onClick: goToPlans });
      return;
    }
    setSaving(true);
    setErrorsByScope(prev => ({ ...prev, [targetScope]: {} }));
    try {
      const payload: Record<string, unknown> = {};
      changedKeys.forEach(k => { const v = norm(draft[k]); payload[k] = typeof v === 'string' ? v.trim() || null : v; });
      const res = await updateCustomizeConfig(payload as Partial<CustomizeSettings>, targetScope);
      setScopeData(prev => ({
        ...prev,
        [targetScope]: {
          ...prev[targetScope],
          saved: res.settings,
          draft: res.settings,
          branding: res.branding || prev[targetScope].branding,
        },
      }));
      showToast(
        targetScope === 'order'
          ? 'Order Checkout look saved.'
          : 'Payment Link look saved.',
        'success'
      );
    } catch (err: any) {
      const arr = err?.data?.errors || err?.errors;
      if (Array.isArray(arr) && arr.length) {
        const m: Record<string, string> = {};
        arr.forEach((x: any) => { if (x.field && x.msg) m[x.field] = x.msg; });
        setErrorsByScope(prev => ({ ...prev, [targetScope]: m }));
        showToast('Please fix the highlighted fields', 'error');
      } else if (err?.data?.code === 'MIGRATION_NEEDED' || /MIGRATION_NEEDED/.test(String(err?.message))) {
        showToast(`Server needs migration first (ask admin).${err?.data?.detail ? ' Reason: ' + String(err.data.detail).slice(0, 140) : ''}`, 'error');
      } else notifyApiOrPlanError(err, 'Failed to save customization', showToast, goToPlans);
    } finally { setSaving(false); }
  };

  const discard = () => {
    const targetScope = scope;
    setScopeData(prev => ({
      ...prev,
      [targetScope]: { ...prev[targetScope], draft: prev[targetScope].saved },
    }));
    setErrorsByScope(prev => ({ ...prev, [targetScope]: {} }));
    schedulePreview(targetScope, saved);
    showToast('Changes discarded', 'info');
  };

  const doReset = async () => {
    const targetScope = scope;
    setResetting(true);
    try {
      const res = await resetCustomizeConfig(targetScope);
      setScopeData(prev => ({
        ...prev,
        [targetScope]: {
          ...prev[targetScope],
          saved: res.settings,
          draft: res.settings,
          branding: res.branding,
        },
      }));
      setErrorsByScope(prev => ({ ...prev, [targetScope]: {} }));
      setResetOpen(false);
      showToast(
        targetScope === 'order'
          ? 'Order Checkout reset to default look'
          : 'Payment Link reset to default look',
        'success'
      );
    } catch (err: any) {
      notifyApiOrPlanError(err, 'Failed to reset', showToast, goToPlans);
    } finally { setResetting(false); }
  };

  // Immediate merged branding object so Live Preview reflects draft template & branding at 0ms latency
  const sampleName = draft.brand_name?.trim() || merchantName || 'Sample Shop';
  const sampleLogo = draft.logo_url?.trim() && draft.logo_url.trim().startsWith('https://') ? draft.logo_url.trim() : null;
  const activeTemplateObj = templates.find(t => t.id === (draft.template || 'default')) || templates[0];

  const previewBranding = useMemo<BrandingObject>(() => ({
    ...branding,
    template: draft.template || 'default',
    template_name: activeTemplateObj?.name || 'Hamro Classic',
    template_layout: activeTemplateObj?.layout || 'Classic',
    template_style: activeTemplateObj?.style || 'Custom Theme',
    brand_name: draft.brand_name || null,
    logo_url: draft.logo_url || null,
    footer: draft.footer || null,
    title: draft.title || null,
    success_msg: draft.success_msg || null,
    support: draft.support || null,
  }), [branding, draft, activeTemplateObj]);

  const openFullPreview = () => {
    const q = new URLSearchParams();
    const add = (k: string, v?: string | null) => { if (v) q.set(k, v); };
    q.set('scope', scope);
    q.set('device', previewDevice === 'desktop' ? 'desktop' : 'phone');
    add('template', draft.template || 'default');
    add('theme', draft.theme);
    add('color', draft.color);
    add('shape', draft.shape);
    add('font', draft.font);
    add('layout', draft.layout);
    add('pattern', draft.pattern);
    add('button', draft.button);
    add('brand', draft.brand_name || merchantName);
    add('logo', draft.logo_url);
    add('footer', draft.footer);
    add('title', draft.title);
    add('success', draft.success_msg);
    add('support', draft.support);
    window.open(`/preview?${q.toString()}`, '_blank');
  };

  const orderUnsaved = getChangedKeysForScope(scopeData.order).length > 0;
  const linkUnsaved = getChangedKeysForScope(scopeData.link).length > 0;

  const limFallbackBrand = 40;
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

  const isCustomTemplateActive = Boolean(draft.template && draft.template !== 'default');
  const activeTemplateLabel = activeTemplateObj
    ? (activeTemplateObj.no !== '—' ? `${activeTemplateObj.no} · ${activeTemplateObj.name}` : activeTemplateObj.name)
    : 'Hamro Classic';

  return (
    <div className="page-content">
      <div className="max-w-7xl mx-auto pb-4">
        {/* Top Scope Switcher: Order Checkout vs Payment Link */}
        <div
          className="mb-5 rounded-2xl p-2 border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ background: 'rgba(255,255,255,.03)', borderColor: 'rgba(255,255,255,.09)' }}
        >
          <div className="grid grid-cols-2 gap-2 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => handleSelectScope('order')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left transition cursor-pointer border ${
                scope === 'order'
                  ? 'bg-[#ff2d55]/18 border-[#ff2d55]/60 text-white shadow-[0_8px_24px_-12px_rgba(255,45,85,0.75)]'
                  : 'bg-white/[0.02] border-transparent text-[#b89fa5] hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                scope === 'order' ? 'bg-[#ff2d55] text-white' : 'bg-white/10 text-[#b89fa5]'
              }`}>
                <ShoppingBag className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-xs sm:text-sm font-bold truncate">
                  <span>Order Checkout</span>
                  {orderUnsaved && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                </span>
                <span className="block text-[10.5px] text-[#b89fa5] truncate">
                  API &amp; developer orders
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectScope('link')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left transition cursor-pointer border ${
                scope === 'link'
                  ? 'bg-[#ff2d55]/18 border-[#ff2d55]/60 text-white shadow-[0_8px_24px_-12px_rgba(255,45,85,0.75)]'
                  : 'bg-white/[0.02] border-transparent text-[#b89fa5] hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                scope === 'link' ? 'bg-[#ff2d55] text-white' : 'bg-white/10 text-[#b89fa5]'
              }`}>
                <Link2 className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-xs sm:text-sm font-bold truncate">
                  <span>Payment Link</span>
                  {linkUnsaved && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                </span>
                <span className="block text-[10.5px] text-[#b89fa5] truncate">
                  /pay/&lt;link&gt; checkouts
                </span>
              </span>
            </button>
          </div>

          <div className="px-2 text-[11.5px] text-[#b89fa5] hidden md:block">
            {scope === 'order'
              ? 'Customizing API Order pages independently'
              : 'Customizing Payment Link pages independently'}
          </div>
        </div>

        {/* Loading or Error state for active scope */}
        {loading && !loaded ? (
          <div className="space-y-5 animate-pulse">
            <div className="h-12 bg-white/5 rounded-2xl w-72" />
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-5">
              <div className="h-96 bg-white/5 rounded-2xl" />
              <div className="h-96 bg-white/5 rounded-2xl" />
            </div>
          </div>
        ) : loadError && !loaded ? (
          <div className="py-12 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4"><AlertCircle className="w-8 h-8" /></div>
            <h2 className="text-xl font-bold text-white mb-2">Unable to load Customize Page</h2>
            <p className="text-sm text-[#b89fa5] max-w-md mb-6">{loadError}</p>
            <button type="button" onClick={() => loadScope(scope)} className="btn-primary inline-flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Try again</button>
          </div>
        ) : (
          <>
            {/* Mobile Live Preview toggle */}
            <div className="flex justify-end mb-3 lg:hidden">
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(v => !v)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 border border-white/10 text-white"
              >
                <Eye className="w-3.5 h-3.5 text-[#ff2d55]" />
                <span>{mobilePreviewOpen ? 'Hide Preview' : 'Live Preview'}</span>
                {mobilePreviewOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Collapsible Live Preview on Mobile/Tablet */}
            {mobilePreviewOpen && (
              <div className="lg:hidden mb-5">
                <LivePreviewPanel
                  scope={scope}
                  previewDevice={previewDevice}
                  onChangeDevice={setPreviewDevice}
                  onOpenFullPreview={openFullPreview}
                  previewBranding={previewBranding}
                  sampleName={sampleName}
                  sampleLogo={sampleLogo}
                  activeTemplateLabel={activeTemplateLabel}
                />
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-5 items-start">
              {/* Left column: Active tab workspace */}
              <div className="min-w-0">
                {section === 'templates' ? (
                  <div className="space-y-4">
                    {/* Search & Filter Bar */}
                    <div
                      className="rounded-2xl p-4 border space-y-3"
                      style={{ background: 'rgba(255,255,255,.03)', borderColor: 'rgba(255,255,255,.08)' }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                          <input
                            value={tplSearch}
                            onChange={(e) => setTplSearch(e.target.value)}
                            placeholder={`Search ${scope === 'order' ? 'order' : 'payment-link'} templates…`}
                            className="w-full rounded-xl pl-10 pr-8 py-2.5 text-sm text-white bg-white/5 border border-white/10 outline-none focus:border-white/30 placeholder:text-white/35"
                          />
                          {tplSearch && (
                            <button
                              type="button"
                              onClick={() => setTplSearch('')}
                              aria-label="Clear search"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/50 hover:text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-[#b89fa5]">
                          {filteredTemplates.length} of {templates.length} free designs
                        </span>
                      </div>

                      {/* Compact Layout & Style Dropdowns */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <FilterDropdown
                          label="Layout"
                          value={tplLayout}
                          options={layoutFilterOptions}
                          onChange={setTplLayout}
                        />
                        <FilterDropdown
                          label="Style"
                          value={tplStyle}
                          options={styleFilterOptions}
                          onChange={setTplStyle}
                          accent
                        />
                        {(tplLayout !== 'All' || tplStyle !== 'All' || tplSearch) && (
                          <button
                            type="button"
                            onClick={() => {
                              setTplLayout('All');
                              setTplStyle('All');
                              setTplSearch('');
                            }}
                            className="text-[11px] font-bold text-[#ff6b88] hover:underline px-2 py-1 cursor-pointer"
                          >
                            Clear filters
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Templates Responsive Grid (2 columns even on phones) */}
                    {filteredTemplates.length > 0 ? (
                      <div className="grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                        {filteredTemplates.map((t) => (
                          <TemplatePreviewCard
                            key={`${scope}-${t.id}`}
                            template={t}
                            scope={scope}
                            selected={(draft.template || 'default') === t.id}
                            isSaved={(saved.template || 'default') === t.id}
                            baseBranding={previewBranding}
                            sampleName={sampleName}
                            sampleLogo={sampleLogo}
                            onSelect={() => update({ template: t.id })}
                          />
                        ))}
                      </div>
                    ) : (
                      <div
                        className="rounded-2xl p-10 text-center border"
                        style={{ background: 'rgba(255,255,255,.03)', borderColor: 'rgba(255,255,255,.08)' }}
                      >
                        <p className="text-sm text-[#b89fa5] mb-3">
                          No templates match those filters.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setTplSearch('');
                            setTplLayout('All');
                            setTplStyle('All');
                          }}
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 text-white hover:bg-white/15"
                        >
                          Clear filters
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-5">
                    {isCustomTemplateActive && (
                      <div
                        className="rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        style={{
                          background: 'rgba(56, 189, 248, 0.08)',
                          borderColor: 'rgba(56, 189, 248, 0.3)',
                        }}
                      >
                        <div className="flex items-start gap-2.5 text-[13px] text-sky-100">
                          <Info className="w-4 h-4 text-sky-300 mt-0.5 shrink-0" />
                          <span>
                            Template <b>{activeTemplateLabel}</b> is active for{' '}
                            <b>{scope === 'order' ? 'Order Checkout' : 'Payment Link'}</b>. Theme colours, shape, font, pattern and button apply only to <b>Hamro Classic</b>. Brand name, logo, footer, title, success message and support still apply to every template.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => update({ template: 'default' })}
                          className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-400/20 hover:bg-sky-400/30 text-sky-100 border border-sky-300/30 transition cursor-pointer"
                        >
                          Use Hamro Classic
                        </button>
                      </div>
                    )}

                    <Card
                      icon={<Sparkles className="w-4 h-4" />} title="Theme"
                      badge={<span className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: 'rgba(52,211,153,.12)', color: '#34d399' }}>Active: {themes.find(t => t.id === saved.theme)?.name || 'Crimson Night'}</span>}
                      sub={`${themes.length} themes — dark, gradient and light. Pick one, then fine-tune the colour.`}
                    >
                      <Label>Theme</Label>
                      <button type="button" onClick={() => setPickerOpen(true)} className="w-full flex items-center gap-3 rounded-xl p-2.5 text-left bg-white/5 border border-white/10 hover:bg-white/10 cursor-pointer">
                        {currentTheme && <Swatch t={currentTheme} />}
                        <span className="flex-1 min-w-0">
                          <span className="block font-bold text-white text-sm truncate">{currentTheme?.name || 'Crimson Night'}</span>
                          <span className="block text-[11px] text-[#b89fa5]">{currentTheme ? `${currentTheme.group} · ${currentTheme.mode}` : 'Dark'}</span>
                        </span>
                        <ChevronDown className="w-4 h-4 text-[#b89fa5]" />
                      </button>

                      <Label right={draft.color ? <button type="button" onClick={() => update({ color: null })} className="text-[11px] font-bold text-[#b89fa5] underline cursor-pointer">Use theme colour</button> : null}>Brand colour</Label>
                      <div className="flex flex-wrap items-center gap-2">
                        {presets.map(c => (
                          <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => update({ color: c })}
                            className="w-7 h-7 rounded-full cursor-pointer" style={{ background: c, boxShadow: draft.color?.toLowerCase() === c ? `0 0 0 2px #0b0508, 0 0 0 4px ${c}` : '0 0 0 1px rgba(255,255,255,.15)' }} />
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
                          <button key={l.id} type="button" onClick={() => update({ layout: l.id })} className="rounded-xl p-2.5 text-left cursor-pointer" style={chip(draft.layout === l.id)}>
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
                          <button key={p.id} type="button" onClick={() => update({ pattern: p.id })} className="rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer" style={chip(draft.pattern === p.id)}>{p.name}</button>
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
                            <button key={b.id} type="button" onClick={() => update({ button: b.id })} className="rounded-xl p-2 text-center cursor-pointer" style={chip(draft.button === b.id)}>
                              <span className="block text-xs font-bold py-1.5 mb-1" style={{ borderRadius: SHAPE_RADIUS[draft.shape] || '12px', ...st[b.id] }}>Pay now</span>
                              <span className="text-[11px] text-[#b89fa5]">{b.name}</span>
                            </button>
                          );
                        })}
                      </div>

                      <Label>Corners</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {(catalog?.shapes || []).map(s => (
                          <button key={s.id} type="button" onClick={() => update({ shape: s.id })} className="p-2.5 text-center text-xs font-bold text-white rounded-xl cursor-pointer" style={chip(draft.shape === s.id)}>
                            <span className="block h-6 mb-1.5 border-2 border-white/40" style={{ borderRadius: s.id === 'sharp' ? 4 : s.id === 'round' ? 10 : 999 }} />{s.name}
                          </button>
                        ))}
                      </div>

                      <Label>Font</Label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(catalog?.fonts || []).map(f => (
                          <button key={f.id} type="button" onClick={() => update({ font: f.id })} className="rounded-xl p-2.5 text-center text-white cursor-pointer" style={{ ...chip(draft.font === f.id), fontFamily: f.stack }}>
                            <span className="block text-lg font-bold leading-none mb-1">Aa</span><span className="text-[11px] text-[#b89fa5]">{f.name}</span>
                          </button>
                        ))}
                      </div>
                    </Card>

                    <Card icon={<Store className="w-4 h-4" />} title="Branding" sub="Your name, logo and messages shown to customers.">
                      <Label right={counter(draft.brand_name, lim?.brand_name ?? limFallbackBrand)}>Brand name</Label>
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

                      <div className="grid sm:grid-cols-2 gap-x-4 gap-y-5 mt-5 [&>div>*:first-child]:mt-0">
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
                )}
              </div>

              {/* Right column (desktop): Sticky Live Preview */}
              <div className="hidden lg:block lg:sticky lg:top-4">
                <LivePreviewPanel
                  scope={scope}
                  previewDevice={previewDevice}
                  onChangeDevice={setPreviewDevice}
                  onOpenFullPreview={openFullPreview}
                  previewBranding={previewBranding}
                  sampleName={sampleName}
                  sampleLogo={sampleLogo}
                  activeTemplateLabel={activeTemplateLabel}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* save bar: sticky inside the page */}
      {loaded && (
        <div className="sticky bottom-0 z-30 -mx-4 sm:mx-0 mt-2 px-3 sm:px-4 py-2.5 sm:rounded-2xl border-t sm:border backdrop-blur-xl" style={{ background: 'rgba(11,5,8,.9)', borderColor: 'rgba(255,255,255,.1)' }}>
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm text-[#b89fa5] flex items-center gap-2 min-w-0">
              {hasChanges
                ? <><span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" /><span className="truncate">{scope === 'order' ? 'Order' : 'Link'} · {changedKeys.length} unsaved</span></>
                : <><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /><span className="truncate">{scope === 'order' ? 'Order' : 'Link'} · Saved</span></>}
            </span>
            <div className="flex gap-2 shrink-0">
              <button type="button" onClick={() => setResetOpen(true)} aria-label="Reset to default" className="inline-flex items-center justify-center gap-2 w-10 sm:w-auto sm:px-3.5 h-10 rounded-xl text-sm font-bold text-[#b89fa5] bg-white/5 border border-white/10 cursor-pointer"><RotateCcw className="w-4 h-4" /><span className="hidden sm:inline">Reset</span></button>
              <button type="button" onClick={openFullPreview} aria-label="Preview" className="inline-flex items-center justify-center gap-2 w-10 sm:w-auto sm:px-4 h-10 rounded-xl text-sm font-bold text-white bg-white/5 border border-white/10 cursor-pointer"><Eye className="w-4 h-4" /><span className="hidden sm:inline">Preview</span></button>
              <button type="button" disabled={!hasChanges || saving} onClick={discard} aria-label="Discard" className="inline-flex items-center justify-center gap-2 w-10 sm:w-auto sm:px-4 h-10 rounded-xl text-sm font-bold text-white bg-white/5 border border-white/10 disabled:opacity-40 cursor-pointer"><Undo2 className="w-4 h-4" /><span className="hidden sm:inline">Discard</span></button>
              <button type="button" disabled={!hasChanges || saving} onClick={save} className="btn-primary inline-flex items-center justify-center gap-2 h-10 px-4 disabled:opacity-40 cursor-pointer">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} {saving ? 'Saving' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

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
                  <button key={g} type="button" onClick={() => setGroup(g)} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${group === g ? 'bg-white/10 text-white' : 'text-[#b89fa5]'}`}>{g}</button>
                ))}
              </div>
            </div>
            <div className="overflow-y-auto p-4 sm:p-5 pt-1 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {shown.map(t => {
                const on = t.id === draft.theme;
                return (
                  <button key={t.id} type="button" onClick={() => { update({ theme: t.id, color: null }); setPickerOpen(false); }} className="text-left rounded-2xl p-2 transition-transform hover:-translate-y-0.5 cursor-pointer" style={{ background: 'rgba(255,255,255,.03)', border: `1.5px solid ${on ? t.preview.accent : 'rgba(255,255,255,.1)'}`, boxShadow: on ? `0 0 0 3px ${t.preview.accent}33` : 'none' }}>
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
            <h3 className="font-bold text-white mb-1">
              Reset {scope === 'order' ? 'Order Checkout' : 'Payment Link'} to default look?
            </h3>
            <p className="text-sm text-[#b89fa5] mb-5">
              Template, theme, colour, layout and branding for {scope === 'order' ? 'Order Checkout' : 'Payment Link'} will be cleared immediately. The other scope is untouched.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setResetOpen(false)} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-white/5 border border-white/10 cursor-pointer">Cancel</button>
              <button type="button" disabled={resetting} onClick={doReset} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 disabled:opacity-50 cursor-pointer">{resetting ? 'Resetting…' : 'Reset'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
