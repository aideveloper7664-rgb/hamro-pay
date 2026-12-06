import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Palette,
  Smartphone,
  Monitor,
  Maximize2,
  RotateCcw,
  Save,
  Undo2,
  Search,
  Check,
  AlertCircle,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  Image as ImageIcon,
  Type,
  Square,
  X,
  PanelLeft,
  Lock,
  LayoutTemplate,
  ChevronDown,
  ChevronUp,
  Eye,
} from 'lucide-react';
import {
  CustomizeThemesCatalog,
  CustomizeSettings,
  CustomizeAccess,
  BrandingObject,
  DEFAULT_BRANDING,
  FALLBACK_LAYOUTS,
  FALLBACK_PATTERNS,
  FALLBACK_BUTTONS,
  FALLBACK_SHAPES,
  FALLBACK_FONTS,
  ThemeItem,
  buildLocalBrandingPreview,
  getCustomizeThemes,
  getCustomizeConfig,
  updateCustomizeConfig,
  previewCustomizeConfig,
  resetCustomizeConfig,
} from '../services/customize.service';
import { CurrentPlanState, PlanDefinition } from '../types';
import { getRequiredPlanName, notifyApiOrPlanError, ShowToastFn } from '../services/plans.service';
import { PaymentFlowShell } from './PaymentFlowShell';

interface CustomizePageViewProps {
  showToast: ShowToastFn;
  onOpenSidebar?: () => void;
  onViewChange?: (view: string) => void;
  merchantName?: string;
  planState?: CurrentPlanState | null;
  plansCatalog?: PlanDefinition[];
}

const DEFAULT_SETTINGS: CustomizeSettings = {
  theme: 'default',
  color: null,
  brand_name: null,
  logo_url: null,
  footer: null,
  title: null,
  success_msg: null,
  support: null,
  shape: 'round',
  font: 'modern',
  layout: 'classic',
  pattern: 'none',
  button: 'gradient',
  hide_branding: false,
};

const normStr = (v?: string | null): string | null => {
  if (v === undefined || v === null) return null;
  const trimmed = v.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const buildPatternThumbStyle = (patternId: string, accent = '#ff2d55'): React.CSSProperties => {
  switch (patternId) {
    case 'dots':
      return {
        backgroundColor: '#16090d',
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 1.2px, transparent 1.2px)',
        backgroundSize: '8px 8px',
      };
    case 'grid':
      return {
        backgroundColor: '#16090d',
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.14) 1px, transparent 1px)',
        backgroundSize: '10px 10px',
      };
    case 'diagonal':
      return {
        backgroundColor: '#16090d',
        backgroundImage:
          'repeating-linear-gradient(135deg, rgba(255,255,255,0.16) 0, rgba(255,255,255,0.16) 1px, transparent 1px, transparent 7px)',
      };
    case 'glow':
      return {
        backgroundColor: '#16090d',
        backgroundImage: `radial-gradient(circle at 30% 30%, ${accent}66, transparent 70%)`,
      };
    default:
      return {
        backgroundColor: '#16090d',
      };
  }
};

export default function CustomizePageView({
  showToast,
  onOpenSidebar,
  onViewChange,
  merchantName = 'Demo Merchant',
  planState,
  plansCatalog = [],
}: CustomizePageViewProps) {
  const activePlan = planState?.plan;
  const [customizeAccess, setCustomizeAccess] = useState<CustomizeAccess | null>(null);

  const canCustomizeThemes = customizeAccess
    ? Boolean(customizeAccess.custom_pages || customizeAccess.qr_theme)
    : Boolean(activePlan && (activePlan.custom_pages || activePlan.qr_theme));

  const canCustomizeBranding = customizeAccess
    ? Boolean(customizeAccess.branding)
    : Boolean(activePlan && activePlan.branding);

  const reqThemePlan = getRequiredPlanName(
    plansCatalog,
    (p) => Boolean(p.custom_pages || p.qr_theme),
    'BUSINESS'
  );
  const reqBrandingPlan = getRequiredPlanName(
    plansCatalog,
    (p) => Boolean(p.branding),
    'ADVANCE'
  );
  const goToPlans = () => onViewChange?.('pricing');

  // Allow users to test locked controls in live preview without unblocking Save
  const [previewLockedLook, setPreviewLockedLook] = useState<boolean>(false);
  const [previewLockedBranding, setPreviewLockedBranding] = useState<boolean>(false);

  // Page data states
  const [catalog, setCatalog] = useState<CustomizeThemesCatalog | null>(null);
  const [savedSettings, setSavedSettings] = useState<CustomizeSettings | null>(null);
  const [draft, setDraft] = useState<CustomizeSettings>(DEFAULT_SETTINGS);

  const [serverBranding, setServerBranding] = useState<BrandingObject | null>(null);
  const [serverPreviewSnapshot, setServerPreviewSnapshot] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Mobile preview collapse state (preview stays on top on mobile)
  const [isMobilePreviewCollapsed, setIsMobilePreviewCollapsed] = useState<boolean>(false);

  // Preview toolbar options
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [previewSuccess, setPreviewSuccess] = useState<boolean>(false);
  const [isFullScreenPreview, setIsFullScreenPreview] = useState<boolean>(false);

  // Theme Gallery Filters
  const [themeFilter, setThemeFilter] = useState<string>('All');
  const [themeSearch, setThemeSearch] = useState<string>('');

  // Reset Confirmation Modal
  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  // Logo live test
  const [logoTestError, setLogoTestError] = useState<boolean>(false);

  // Debounced preview timer (300ms)
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftKey = useMemo(() => JSON.stringify(draft), [draft]);

  // Compute instant local branding preview, upgrading seamlessly with backend vars when snapshot matches
  const activeBranding = useMemo<BrandingObject>(() => {
    const local = buildLocalBrandingPreview(draft, catalog, serverBranding || DEFAULT_BRANDING);
    if (serverBranding && serverBranding.vars && serverPreviewSnapshot === draftKey) {
      return {
        ...local,
        ...serverBranding,
        vars: {
          ...local.vars,
          ...serverBranding.vars,
        },
      };
    }
    return local;
  }, [draft, draftKey, catalog, serverBranding, serverPreviewSnapshot]);

  // Compute changed-only payload vs savedSettings
  const changedPayload = useMemo<Partial<CustomizeSettings>>(() => {
    if (!savedSettings) return {};
    const diff: Partial<CustomizeSettings> = {};

    if (draft.theme !== savedSettings.theme) diff.theme = draft.theme;
    if (normStr(draft.color) !== normStr(savedSettings.color)) diff.color = normStr(draft.color);
    if (draft.shape !== savedSettings.shape) diff.shape = draft.shape;
    if (draft.font !== savedSettings.font) diff.font = draft.font;
    if (draft.layout !== savedSettings.layout) diff.layout = draft.layout;
    if (draft.pattern !== savedSettings.pattern) diff.pattern = draft.pattern;
    if (draft.button !== savedSettings.button) diff.button = draft.button;

    if (normStr(draft.brand_name) !== normStr(savedSettings.brand_name)) {
      diff.brand_name = normStr(draft.brand_name);
    }
    if (normStr(draft.logo_url) !== normStr(savedSettings.logo_url)) {
      diff.logo_url = normStr(draft.logo_url);
    }
    if (normStr(draft.title) !== normStr(savedSettings.title)) {
      diff.title = normStr(draft.title);
    }
    if (normStr(draft.success_msg) !== normStr(savedSettings.success_msg)) {
      diff.success_msg = normStr(draft.success_msg);
    }
    if (normStr(draft.support) !== normStr(savedSettings.support)) {
      diff.support = normStr(draft.support);
    }
    if (normStr(draft.footer) !== normStr(savedSettings.footer)) {
      diff.footer = normStr(draft.footer);
    }
    if (Boolean(draft.hide_branding) !== Boolean(savedSettings.hide_branding)) {
      diff.hide_branding = Boolean(draft.hide_branding);
    }

    return diff;
  }, [draft, savedSettings]);

  const hasChanges = Object.keys(changedPayload).length > 0;

  // Window beforeunload prompt when unsaved
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasChanges]);

  useEffect(() => {
    return () => {
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    };
  }, []);

  // Load Catalog and Settings on Mount
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setFieldErrors({});

    try {
      const [themesRes, configRes] = await Promise.all([
        getCustomizeThemes(),
        getCustomizeConfig(),
      ]);

      setCatalog(themesRes);
      if (configRes.access) {
        setCustomizeAccess(configRes.access);
      }

      const initial: CustomizeSettings = {
        theme: configRes.settings.theme || themesRes.defaults?.theme || 'default',
        color: configRes.settings.color ?? null,
        brand_name: configRes.settings.brand_name ?? null,
        logo_url: configRes.settings.logo_url ?? null,
        footer: configRes.settings.footer ?? null,
        title: configRes.settings.title ?? null,
        success_msg: configRes.settings.success_msg ?? null,
        support: configRes.settings.support ?? null,
        shape: configRes.settings.shape || themesRes.defaults?.shape || 'round',
        font: configRes.settings.font || themesRes.defaults?.font || 'modern',
        layout: configRes.settings.layout || themesRes.defaults?.layout || 'classic',
        pattern: configRes.settings.pattern || themesRes.defaults?.pattern || 'none',
        button: configRes.settings.button || themesRes.defaults?.button || 'gradient',
        hide_branding: Boolean(configRes.settings.hide_branding),
      };

      setSavedSettings(initial);
      setDraft(initial);
      if (configRes.branding) {
        setServerBranding(configRes.branding);
        setServerPreviewSnapshot(JSON.stringify(initial));
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to load customization settings');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Debounced preview updates (300ms)
  const triggerDebouncedPreview = useCallback((nextDraft: CustomizeSettings) => {
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
    }

    const snap = JSON.stringify(nextDraft);
    previewTimerRef.current = setTimeout(async () => {
      try {
        const previewBranding = await previewCustomizeConfig(nextDraft);
        if (previewBranding && previewBranding.vars) {
          setServerBranding(previewBranding);
          setServerPreviewSnapshot(snap);
        }
      } catch {
        // Local preview stays active smoothly without flicker
      }
    }, 300);
  }, []);

  const updateDraft = (updates: Partial<CustomizeSettings>) => {
    setDraft((prev) => {
      const next = { ...prev, ...updates };
      triggerDebouncedPreview(next);
      return next;
    });

    const keys = Object.keys(updates);
    if (keys.some((k) => fieldErrors[k])) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        keys.forEach((k) => delete next[k]);
        return next;
      });
    }
  };

  const handleDiscard = () => {
    if (!savedSettings) return;
    setDraft({ ...savedSettings });
    setFieldErrors({});
    setLogoTestError(false);
    triggerDebouncedPreview(savedSettings);
    showToast('Changes discarded', 'info');
  };

  const handleReset = async () => {
    setIsResetting(true);
    try {
      const res = await resetCustomizeConfig();
      const nextSettings: CustomizeSettings = {
        ...DEFAULT_SETTINGS,
        ...res.settings,
      };
      setSavedSettings(nextSettings);
      setDraft(nextSettings);
      if (res.branding) {
        setServerBranding(res.branding);
        setServerPreviewSnapshot(JSON.stringify(nextSettings));
      }
      setFieldErrors({});
      setLogoTestError(false);
      setShowResetModal(false);
      showToast('Reset to default checkout look', 'success');
    } catch (err: any) {
      const code = String(err?.code || err?.data?.code || '').toUpperCase();
      if (err?.status === 503 || code === 'MIGRATION_NEEDED') {
        showToast(err?.message || 'Customize migration is required on the server', 'error');
      } else {
        notifyApiOrPlanError(err, 'Failed to reset settings', showToast, goToPlans);
      }
    } finally {
      setIsResetting(false);
    }
  };

  const handleSave = async () => {
    if (!hasChanges || isSaving) return;

    const trimmedLogo = normStr(draft.logo_url);
    if (trimmedLogo && !trimmedLogo.startsWith('https://')) {
      setFieldErrors((prev) => ({ ...prev, logo_url: 'Logo URL must start with https://' }));
      showToast('Please fix the highlighted fields', 'error');
      return;
    }

    const trimmedColor = normStr(draft.color);
    if (trimmedColor && !/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(trimmedColor)) {
      setFieldErrors((prev) => ({
        ...prev,
        color: 'Enter a valid hex color code (e.g. #ff2d55)',
      }));
      showToast('Please fix the highlighted fields', 'error');
      return;
    }

    setIsSaving(true);
    setFieldErrors({});

    try {
      const res = await updateCustomizeConfig(changedPayload);
      const nextSettings: CustomizeSettings = {
        ...DEFAULT_SETTINGS,
        ...res.settings,
      };
      setSavedSettings(nextSettings);
      setDraft(nextSettings);
      if (res.access) {
        setCustomizeAccess(res.access);
      }
      if (res.branding) {
        setServerBranding(res.branding);
        setServerPreviewSnapshot(JSON.stringify(nextSettings));
      }
      showToast('Saved! Live checkout pages updated.', 'success');
    } catch (err: any) {
      const status = Number(err?.status || err?.data?.status || 0);
      const code = String(err?.code || err?.data?.code || '').toUpperCase();
      const errorsArr = err?.data?.errors || err?.errors;

      if (status === 400 && Array.isArray(errorsArr) && errorsArr.length > 0) {
        const errMap: Record<string, string> = {};
        errorsArr.forEach((e: any) => {
          const field = e?.field || e?.path || e?.param;
          const msg = e?.msg || e?.message;
          if (field && msg) {
            errMap[String(field)] = String(msg);
          } else if (typeof e === 'string') {
            showToast(e, 'error');
          }
        });
        if (Object.keys(errMap).length > 0) {
          setFieldErrors(errMap);
          showToast('Please fix the highlighted fields', 'error');
        }
      } else if (status === 503 || code === 'MIGRATION_NEEDED') {
        showToast(
          err?.message || 'Customize service is updating (migration needed). Try again shortly.',
          'error'
        );
      } else if (status === 403 || code === 'PLAN_FEATURE') {
        notifyApiOrPlanError(
          {
            ...err,
            code: code || 'PLAN_FEATURE',
            message: err?.message || 'Upgrade your plan to save these customization settings.',
          },
          'Upgrade your plan to save these customization settings.',
          showToast,
          goToPlans
        );
      } else {
        notifyApiOrPlanError(err, 'Failed to save customization', showToast, goToPlans);
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Dynamic theme groups from catalog
  const themeGroups = useMemo(() => {
    const groups = new Set<string>(['All']);
    (catalog?.themes || []).forEach((t) => {
      if (t.group) groups.add(t.group);
    });
    return Array.from(groups);
  }, [catalog?.themes]);

  const filteredThemes = useMemo(() => {
    if (!catalog?.themes) return [];
    const q = themeSearch.toLowerCase().trim();
    return catalog.themes.filter((t) => {
      const matchesGroup = themeFilter === 'All' || t.group === themeFilter;
      const matchesSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.group.toLowerCase().includes(q);
      return matchesGroup && matchesSearch;
    });
  }, [catalog?.themes, themeFilter, themeSearch]);

  const layoutsList = catalog?.layouts?.length ? catalog.layouts : FALLBACK_LAYOUTS;
  const patternsList = catalog?.patterns?.length ? catalog.patterns : FALLBACK_PATTERNS;
  const buttonsList = catalog?.buttons?.length ? catalog.buttons : FALLBACK_BUTTONS;
  const shapesList = catalog?.shapes?.length ? catalog.shapes : FALLBACK_SHAPES;
  const fontsList = catalog?.fonts?.length ? catalog.fonts : FALLBACK_FONTS;

  const limits = {
    brand_name: catalog?.limits?.brand_name || 40,
    logo_url: catalog?.limits?.logo_url || 500,
    title: catalog?.limits?.title || 40,
    success_msg: catalog?.limits?.success_msg || 80,
    support: catalog?.limits?.support || 60,
    footer: catalog?.limits?.footer || 120,
  };

  const currentAccent = activeBranding.vars['--hp-accent'] || '#ff2d55';
  const currentAccent2 = activeBranding.vars['--hp-accent-2'] || '#be123c';
  const currentOnAccent = activeBranding.vars['--hp-on-accent'] || '#ffffff';

  const getButtonChipStyle = (btnId: string): React.CSSProperties => {
    switch (btnId) {
      case 'solid':
        return {
          background: currentAccent,
          color: currentOnAccent,
          border: '1px solid transparent',
          boxShadow: `0 4px 12px ${currentAccent}40`,
        };
      case 'outline':
        return {
          background: 'transparent',
          color: currentAccent,
          border: `1.5px solid ${currentAccent}`,
          boxShadow: 'none',
        };
      case 'glow':
        return {
          background: `linear-gradient(135deg, ${currentAccent}, ${currentAccent2})`,
          color: currentOnAccent,
          border: '1px solid rgba(255,255,255,0.22)',
          boxShadow: `0 0 18px ${currentAccent}99`,
        };
      default:
        return {
          background: `linear-gradient(135deg, ${currentAccent}, ${currentAccent2})`,
          color: currentOnAccent,
          border: '1px solid transparent',
          boxShadow: `0 6px 14px ${currentAccent}55`,
        };
    }
  };

  const handleOpenFullPreview = () => {
    const q = new URLSearchParams();
    const add = (k: string, v?: string | null) => {
      const val = typeof v === 'string' ? v.trim() : v;
      if (val) q.set(k, val);
    };
    add('theme', draft.theme);
    add('color', draft.color);
    add('shape', draft.shape);
    add('font', draft.font);
    add('layout', draft.layout);
    add('pattern', draft.pattern);
    add('button', draft.button);
    add('brand', draft.brand_name);
    add('logo', draft.logo_url);
    add('footer', draft.footer);
    add('title', draft.title);
    add('success', draft.success_msg);
    add('support', draft.support);
    window.open(`/preview?${q.toString()}`, '_blank', 'noopener');
  };

  const renderLivePreviewShell = (desktopOverride?: boolean) => {
    const isDesktop = desktopOverride ?? previewDevice === 'desktop';
    return (
      <PaymentFlowShell
        isPreview
        isPreviewDesktop={isDesktop}
        theme={activeBranding}
        merchantName={normStr(draft.brand_name) || merchantName}
        logoUrl={normStr(draft.logo_url) || activeBranding.logo_url}
        title={normStr(draft.title) || 'Order #1042'}
        txnId="HP1042SAMPLE"
        amountFormatted="499.00"
        defaultExpirySeconds={299}
        isTestMode={false}
        enableUtrEntry={true}
        upiPayUrl="upi://pay?pa=merchant@upi&pn=Store&am=499.00&cu=INR"
        isLoading={false}
        status={previewSuccess ? 'paid' : 'active'}
        resultInfo={
          previewSuccess
            ? { txnId: 'HP1042SAMPLE', orderId: 'HP1042SAMPLE', utr: '412890345612' }
            : undefined
        }
        onExpire={() => {}}
        onCancelConfirm={async () => {}}
        brandPoweredBy={activeBranding.powered_by || 'Hamro Pay'}
        footerText={normStr(draft.footer) || activeBranding.footer}
        hideBranding={Boolean(draft.hide_branding) && canCustomizeBranding}
      />
    );
  };

  if (isLoading) {
    return (
      <div className="page-content py-8 animate-pulse">
        <div className="h-8 w-56 bg-white/5 rounded-xl mb-3" />
        <div className="h-4 w-80 bg-white/5 rounded-lg mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div className="h-72 bg-white/5 rounded-2xl" />
            <div className="h-52 bg-white/5 rounded-2xl" />
            <div className="h-60 bg-white/5 rounded-2xl" />
          </div>
          <div className="lg:col-span-5">
            <div className="h-[580px] bg-white/5 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="page-content py-12 flex flex-col items-center justify-center text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-white mb-2">Unable to Load Customize</h2>
        <p className="text-sm text-[#b89fa5] max-w-md mb-5">{loadError}</p>
        <button onClick={loadData} className="btn-primary inline-flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const lookBlurred = !canCustomizeThemes && !previewLockedLook;
  const brandingBlurred = !canCustomizeBranding && !previewLockedBranding;

  return (
    <div className="min-h-full pb-28">
      {/* Top Header */}
      <div className="border-b border-[rgba(255,23,68,0.22)] bg-[#0a0204]/96 sticky top-0 z-30 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onOpenSidebar && (
            <button
              onClick={onOpenSidebar}
              className="w-9 h-9 rounded-[10px] bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#b89fa5] hover:text-white hover:bg-white/[0.08] transition cursor-pointer md:hidden shrink-0"
              aria-label="Open menu"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}
          <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#ff1744] to-[#c8102e] flex items-center justify-center text-white shadow-[0_6px_16px_rgba(255,23,68,0.3)] shrink-0">
            <Palette className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-white truncate">
                Customize Page
              </h1>
              {hasChanges && (
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#ffb020]/15 border border-[#ffb020]/35 text-amber-300 shrink-0">
                  Unsaved
                </span>
              )}
            </div>
            <p className="text-xs text-[#b89fa5] truncate">
              Style your customer checkout page with live preview
            </p>
          </div>
        </div>
      </div>

      {/* Main Content: Mobile = Preview on top (collapsible) + Controls below; Desktop = Left Controls, Right Sticky Preview */}
      <div className="page-content pt-5">
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 items-start">
          {/* ========================================================
              LIVE PREVIEW (Top on Mobile, Sticky Right on Desktop)
             ======================================================== */}
          <div className="order-1 lg:order-2 lg:col-span-5 w-full lg:sticky lg:top-20 space-y-3">
            {/* Preview Toolbar */}
            <div className="p-2.5 sm:p-3 rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)] flex flex-wrap items-center justify-between gap-2 shadow-md">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#22c55e] ml-1" />
                <span className="font-display text-xs font-bold text-white pr-1">Live Preview</span>

                {/* Mobile collapse toggle */}
                <button
                  type="button"
                  onClick={() => setIsMobilePreviewCollapsed((v) => !v)}
                  className="lg:hidden inline-flex items-center gap-1 px-2 py-1 rounded-[8px] bg-white/[0.05] border border-white/10 text-[11px] font-semibold text-[#b89fa5] hover:text-white cursor-pointer"
                >
                  <span>{isMobilePreviewCollapsed ? 'Show' : 'Hide'}</span>
                  {isMobilePreviewCollapsed ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Phone / Desktop Switcher */}
                <div className="flex items-center bg-[#0a0204] rounded-[9px] p-0.5 border border-[rgba(255,23,68,0.2)]">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-2 py-1 rounded-[7px] text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                      previewDevice === 'mobile'
                        ? 'bg-[#ff1744]/25 text-white'
                        : 'text-[#83686e] hover:text-white'
                    }`}
                    title="Phone preview"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Phone</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-2 py-1 rounded-[7px] text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                      previewDevice === 'desktop'
                        ? 'bg-[#ff1744]/25 text-white'
                        : 'text-[#83686e] hover:text-white'
                    }`}
                    title="Desktop preview"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Desktop</span>
                  </button>
                </div>

                {/* Payment Success Toggle */}
                <button
                  type="button"
                  onClick={() => setPreviewSuccess((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-[9px] text-[11px] font-semibold inline-flex items-center gap-1.5 border transition cursor-pointer ${
                    previewSuccess
                      ? 'bg-[#22c55e]/20 border-[#22c55e]/50 text-[#86efac]'
                      : 'bg-[#0a0204] border-[rgba(255,23,68,0.2)] text-[#b89fa5] hover:text-white'
                  }`}
                  title="Toggle payment success screen"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Payment success</span>
                </button>

                {/* Fullscreen */}
                <button
                  type="button"
                  onClick={() => setIsFullScreenPreview(true)}
                  className="p-1.5 rounded-[9px] bg-white/[0.04] hover:bg-white/[0.08] text-[#b89fa5] hover:text-white border border-white/10 transition cursor-pointer"
                  title="Full screen preview"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Preview Frame */}
            <div
              className={`${
                isMobilePreviewCollapsed ? 'hidden lg:flex' : 'flex'
              } rounded-[16px] border border-[rgba(255,23,68,0.22)] bg-[#050003] p-2 justify-center shadow-2xl overflow-hidden`}
            >
              <div
                className="w-full transition-all duration-300 flex justify-center rounded-2xl overflow-hidden border border-white/5"
                style={{ maxWidth: previewDevice === 'mobile' ? '360px' : '100%' }}
              >
                {renderLivePreviewShell()}
              </div>
            </div>
          </div>

          {/* ========================================================
              CONTROLS (Below Preview on Mobile, Left on Desktop)
             ======================================================== */}
          <div className="order-2 lg:order-1 lg:col-span-7 w-full space-y-5">
            {/* 1. THEME GALLERY */}
            <div className="panel relative">
              <div className="panel-head mb-4">
                <div className="panel-title-wrap">
                  <div className="panel-icon">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <div className="panel-title-text">
                    <h2>Theme Gallery</h2>
                    <p>Pick a preset palette for your checkout</p>
                  </div>
                </div>
                {!canCustomizeThemes ? (
                  <button
                    type="button"
                    onClick={goToPlans}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 px-3 py-1.5 rounded-full cursor-pointer transition"
                  >
                    <Lock className="w-3 h-3 text-amber-400" />
                    <span>Upgrade ({reqThemePlan})</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-[#ff94a7] bg-[rgba(255,30,75,0.12)] border border-[rgba(255,45,85,0.3)] px-2.5 py-1 rounded-full">
                    {catalog?.themes ? `${catalog.themes.length} themes` : 'Themes'}
                  </span>
                )}
              </div>

              <div className="relative">
                <div className={lookBlurred ? 'blur-[2px] opacity-55 pointer-events-none select-none' : ''}>
                  {/* Group Tabs + Search */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 mb-3.5">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                      {themeGroups.map((grp) => (
                        <button
                          key={grp}
                          type="button"
                          onClick={() => setThemeFilter(grp)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                            themeFilter === grp
                              ? 'bg-[rgba(255,45,85,0.25)] text-white border border-[rgba(255,60,95,0.5)]'
                              : 'bg-white/5 text-[#b89fa5] hover:text-white border border-white/5'
                          }`}
                        >
                          {grp}
                        </button>
                      ))}
                    </div>

                    <div className="relative min-w-[170px]">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#83686e]" />
                      <input
                        type="text"
                        value={themeSearch}
                        onChange={(e) => setThemeSearch(e.target.value)}
                        placeholder="Search themes..."
                        className="w-full pl-8 pr-7 py-1.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-[#83686e] outline-none focus:border-[#ff4d6d]"
                      />
                      {themeSearch && (
                        <button
                          type="button"
                          onClick={() => setThemeSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#83686e] hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mini Swatch Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                    {filteredThemes.map((item: ThemeItem) => {
                      const isSelected = draft.theme === item.id;
                      const p = item.preview;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => updateDraft({ theme: item.id })}
                          className={`text-left relative p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? 'bg-[rgba(255,45,85,0.14)] border-[#ff2d55] ring-2 ring-[rgba(255,45,85,0.45)]'
                              : 'bg-black/30 border-white/10 hover:border-white/25 hover:bg-white/5'
                          }`}
                        >
                          {/* Swatch preview: bg + surface + accent dot */}
                          <div
                            className="w-full h-16 rounded-lg p-2 flex flex-col justify-between relative overflow-hidden"
                            style={{ background: p.bg || p.base }}
                          >
                            <div
                              className="w-full rounded-md p-1.5 flex items-center justify-between border"
                              style={{
                                background: p.surface,
                                borderColor: p.border || 'rgba(255,255,255,0.12)',
                              }}
                            >
                              <div className="space-y-1">
                                <div className="h-1.5 w-8 rounded-full" style={{ background: p.text }} />
                                <div
                                  className="h-1 w-11 rounded-full opacity-55"
                                  style={{ background: p.text }}
                                />
                              </div>
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                                style={{ background: p.accent }}
                              />
                            </div>

                            <div
                              className="h-2.5 w-full rounded-sm opacity-90"
                              style={{ background: p.accent }}
                            />
                          </div>

                          <div className="mt-1.5 flex items-center justify-between gap-1">
                            <div className="min-w-0">
                              <div
                                className={`text-xs font-semibold truncate ${
                                  isSelected ? 'text-[#ff4d6d]' : 'text-white'
                                }`}
                              >
                                {item.name}
                              </div>
                              <div className="text-[10px] text-[#83686e] truncate">{item.group}</div>
                            </div>
                            {isSelected && (
                              <div className="w-4.5 h-4.5 rounded-full bg-[#ff1744] flex items-center justify-center text-white shrink-0">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {lookBlurred && (
                  <div className="absolute inset-0 z-10 rounded-xl bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center">
                    <div className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300 mb-2">
                      <Lock className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-white mb-3">
                      Upgrade to {reqThemePlan} to save custom themes &amp; styles
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={goToPlans}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-black hover:bg-amber-400 transition cursor-pointer"
                      >
                        Upgrade
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewLockedLook(true)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/15 border border-white/15 transition cursor-pointer inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 2. ACCENT COLOUR */}
            <div className="panel">
              <div className="panel-head mb-3">
                <div className="panel-title-wrap">
                  <div className="panel-icon gold">
                    <span className="font-display text-sm font-bold">#</span>
                  </div>
                  <div className="panel-title-text">
                    <h2>Accent Colour</h2>
                    <p>Override highlight and primary button color</p>
                  </div>
                </div>
                {draft.color && (
                  <button
                    type="button"
                    onClick={() => updateDraft({ color: null })}
                    className="text-xs font-semibold text-[#ff94a7] hover:text-white underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className={lookBlurred ? 'blur-[2px] opacity-55 pointer-events-none select-none' : ''}>
                <div className="flex items-center gap-2 flex-wrap mb-3.5">
                  {(
                    catalog?.accent_presets || [
                      '#ff2d55',
                      '#f97316',
                      '#fbbf24',
                      '#10b981',
                      '#06b6d4',
                      '#3b82f6',
                      '#6366f1',
                      '#8b5cf6',
                      '#ec4899',
                    ]
                  ).map((c) => {
                    const isCurrent = draft.color?.toLowerCase() === c.toLowerCase();
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateDraft({ color: c })}
                        className={`w-7.5 h-7.5 rounded-full transition-transform hover:scale-110 flex items-center justify-center cursor-pointer ${
                          isCurrent ? 'ring-2 ring-white ring-offset-2 ring-offset-[#110508]' : ''
                        }`}
                        style={{ background: c }}
                        title={c}
                      >
                        {isCurrent && <Check className="w-3.5 h-3.5 text-white drop-shadow stroke-[3]" />}
                      </button>
                    );
                  })}

                  <label
                    className="w-7.5 h-7.5 rounded-full border-2 border-dashed border-white/30 hover:border-white/60 flex items-center justify-center cursor-pointer relative overflow-hidden bg-white/5 transition"
                    title="Custom color picker"
                  >
                    <input
                      type="color"
                      value={draft.color && /^#[0-9A-Fa-f]{6}$/.test(draft.color) ? draft.color : currentAccent}
                      onChange={(e) => updateDraft({ color: e.target.value })}
                      className="opacity-0 absolute inset-0 cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-white">+</span>
                  </label>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#83686e]">
                      HEX
                    </span>
                    <input
                      type="text"
                      value={draft.color || ''}
                      onChange={(e) => updateDraft({ color: e.target.value })}
                      placeholder="#ff2d55 (theme default)"
                      className={`hp-input w-full pl-11 pr-3 py-2 text-xs font-mono ${
                        fieldErrors.color ? 'border-rose-500' : ''
                      }`}
                    />
                  </div>
                  <div
                    className="w-8.5 h-8.5 rounded-[10px] border border-white/20 shrink-0"
                    style={{ background: currentAccent }}
                  />
                </div>
                {fieldErrors.color && (
                  <p className="text-xs font-semibold text-rose-400 mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{fieldErrors.color}</span>
                  </p>
                )}
              </div>
            </div>

            {/* 3. LAYOUT, PATTERN, BUTTON, SHAPE, FONT */}
            <div className="panel relative space-y-5">
              <div className="panel-head">
                <div className="panel-title-wrap">
                  <div className="panel-icon blue">
                    <LayoutTemplate className="w-4 h-4 text-white" />
                  </div>
                  <div className="panel-title-text">
                    <h2>Layout &amp; Components</h2>
                    <p>Structure, background pattern, buttons, corners and typography</p>
                  </div>
                </div>
                {!canCustomizeThemes && (
                  <button
                    type="button"
                    onClick={goToPlans}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200 bg-amber-500/15 border border-amber-500/35 px-2.5 py-1 rounded-full cursor-pointer"
                  >
                    <Lock className="w-3 h-3 text-amber-400" />
                    <span>Upgrade</span>
                  </button>
                )}
              </div>

              <div className="relative space-y-5">
                <div className={lookBlurred ? 'blur-[2px] opacity-55 pointer-events-none select-none space-y-5' : 'space-y-5'}>
                  {/* Layout: 3 cards with hint */}
                  <div>
                    <label className="block text-xs font-semibold text-[#fff2f4] mb-2">Layout</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {layoutsList.map((lay) => {
                        const isSelected = draft.layout === lay.id;
                        return (
                          <button
                            key={lay.id}
                            type="button"
                            onClick={() => updateDraft({ layout: lay.id })}
                            className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col gap-2 ${
                              isSelected
                                ? 'bg-[rgba(255,45,85,0.14)] border-[#ff2d55] ring-1 ring-[#ff2d55]/50'
                                : 'bg-black/30 border-white/10 hover:border-white/25'
                            }`}
                          >
                            {/* Mini diagram */}
                            <div className="w-full h-10 rounded-lg bg-white/[0.04] border border-white/10 p-1.5 flex gap-1.5">
                              {lay.id === 'split' ? (
                                <>
                                  <div className="w-1/2 h-full rounded bg-white/15" />
                                  <div className="w-1/2 h-full flex flex-col gap-1">
                                    <div className="h-1/2 rounded bg-white/10" />
                                    <div className="h-1/2 rounded bg-white/15" />
                                  </div>
                                </>
                              ) : lay.id === 'minimal' ? (
                                <div className="w-2/3 mx-auto h-full rounded bg-white/15" />
                              ) : (
                                <div className="w-full h-full flex flex-col gap-1">
                                  <div className="h-2 rounded bg-white/15 w-2/3 mx-auto" />
                                  <div className="flex-1 rounded bg-white/10" />
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-white">{lay.name}</div>
                              <div className="text-[10.5px] text-[#83686e] leading-snug mt-0.5">
                                {lay.hint || lay.description || ''}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Background Pattern: 5 chips */}
                  <div>
                    <label className="block text-xs font-semibold text-[#fff2f4] mb-2">
                      Background Pattern
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {patternsList.map((pat) => {
                        const isSelected = draft.pattern === pat.id;
                        return (
                          <button
                            key={pat.id}
                            type="button"
                            onClick={() => updateDraft({ pattern: pat.id })}
                            className={`p-2 rounded-xl border text-center transition cursor-pointer flex flex-col items-center gap-1.5 ${
                              isSelected
                                ? 'bg-[rgba(255,45,85,0.14)] border-[#ff2d55] text-white'
                                : 'bg-black/30 border-white/10 text-[#b89fa5] hover:text-white'
                            }`}
                          >
                            <div
                              className="w-full h-7 rounded-md border border-white/10"
                              style={buildPatternThumbStyle(pat.id, currentAccent)}
                            />
                            <span className="text-[11px] font-semibold">{pat.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Button Style: 4 chips shown rendered */}
                  <div>
                    <label className="block text-xs font-semibold text-[#fff2f4] mb-2">
                      Button Style
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {buttonsList.map((btn) => {
                        const isSelected = draft.button === btn.id;
                        return (
                          <button
                            key={btn.id}
                            type="button"
                            onClick={() => updateDraft({ button: btn.id })}
                            className={`p-2.5 rounded-xl border transition cursor-pointer flex flex-col items-center gap-2 ${
                              isSelected
                                ? 'bg-[rgba(255,45,85,0.12)] border-[#ff2d55]'
                                : 'bg-black/30 border-white/10 hover:border-white/25'
                            }`}
                          >
                            <span
                              className="w-full py-1.5 px-2 rounded-lg text-[11px] font-bold text-center"
                              style={getButtonChipStyle(btn.id)}
                            >
                              {btn.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Shape & Font */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    {/* Shape */}
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-[#fff2f4] mb-2">
                        <Square className="w-3.5 h-3.5 text-[#ff94a7]" />
                        <span>Corner Shape</span>
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {shapesList.map((s) => {
                          const isSelected = draft.shape === s.id;
                          const rad =
                            s.id === 'sharp'
                              ? 'rounded-none'
                              : s.id === 'pill'
                              ? 'rounded-full'
                              : 'rounded-lg';
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => updateDraft({ shape: s.id })}
                              className={`p-2.5 flex flex-col items-center gap-1.5 border rounded-xl transition cursor-pointer ${
                                isSelected
                                  ? 'bg-[#ff1744]/15 border-[#ff1744] text-white'
                                  : 'bg-black/30 border-white/10 text-[#b89fa5] hover:text-white'
                              }`}
                            >
                              <div
                                className={`w-11 h-5 border-2 ${rad} ${
                                  isSelected
                                    ? 'border-[#ff4d6d] bg-[#ff1744]/20'
                                    : 'border-white/30'
                                }`}
                              />
                              <span className="text-[11px] font-semibold">{s.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Font */}
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-[#fff2f4] mb-2">
                        <Type className="w-3.5 h-3.5 text-[#ff94a7]" />
                        <span>Font</span>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {fontsList.map((f) => {
                          const isSelected = draft.font === f.id;
                          const stack =
                            f.stack ||
                            FALLBACK_FONTS.find((ff) => ff.id === f.id)?.stack ||
                            'inherit';
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => updateDraft({ font: f.id })}
                              style={{ fontFamily: stack }}
                              className={`px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                                isSelected
                                  ? 'bg-[rgba(255,45,85,0.15)] border-[#ff2d55] text-white'
                                  : 'bg-black/30 border-white/10 text-[#b89fa5] hover:text-white'
                              }`}
                            >
                              <div className="text-xs font-bold">{f.name}</div>
                              <div className="text-[10px] opacity-65">₹499.00</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {lookBlurred && (
                  <div className="absolute inset-0 z-10 rounded-xl bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center">
                    <div className="w-9 h-9 rounded-full bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300 mb-2">
                      <Lock className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-white mb-2.5">
                      Layout, pattern &amp; button styles require {reqThemePlan}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={goToPlans}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-black hover:bg-amber-400 transition cursor-pointer"
                      >
                        Upgrade
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewLockedLook(true)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/15 border border-white/15 transition cursor-pointer inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 4. MERCHANT BRANDING */}
            <div className="panel relative">
              <div className="panel-head mb-4">
                <div className="panel-title-wrap">
                  <div className="panel-icon green">
                    <ImageIcon className="w-4 h-4 text-white" />
                  </div>
                  <div className="panel-title-text">
                    <h2>Branding &amp; Text</h2>
                    <p>Customize store name, logo, headings and support text</p>
                  </div>
                </div>
                {!canCustomizeBranding && (
                  <button
                    type="button"
                    onClick={goToPlans}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 px-3 py-1.5 rounded-full cursor-pointer transition"
                  >
                    <Lock className="w-3 h-3 text-amber-400" />
                    <span>Upgrade ({reqBrandingPlan})</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <div
                  className={`space-y-4 ${
                    brandingBlurred ? 'blur-[2px] opacity-55 pointer-events-none select-none' : ''
                  }`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Brand Name */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-[#fff2f4]">Brand Name</label>
                        <span className="text-[10px] font-mono text-[#83686e]">
                          {(draft.brand_name || '').length}/{limits.brand_name}
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={limits.brand_name}
                        value={draft.brand_name || ''}
                        onChange={(e) => updateDraft({ brand_name: e.target.value })}
                        placeholder="e.g. Apex Digital"
                        className={`hp-input w-full px-3.5 py-2 text-xs ${
                          fieldErrors.brand_name ? 'border-rose-500' : ''
                        }`}
                      />
                      {fieldErrors.brand_name && (
                        <p className="text-xs text-rose-400 mt-1">{fieldErrors.brand_name}</p>
                      )}
                    </div>

                    {/* Checkout Heading Title */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-[#fff2f4]">Page Title</label>
                        <span className="text-[10px] font-mono text-[#83686e]">
                          {(draft.title || '').length}/{limits.title}
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={limits.title}
                        value={draft.title || ''}
                        onChange={(e) => updateDraft({ title: e.target.value })}
                        placeholder="e.g. Complete Your Order"
                        className={`hp-input w-full px-3.5 py-2 text-xs ${
                          fieldErrors.title ? 'border-rose-500' : ''
                        }`}
                      />
                      {fieldErrors.title && (
                        <p className="text-xs text-rose-400 mt-1">{fieldErrors.title}</p>
                      )}
                    </div>
                  </div>

                  {/* Logo URL */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-[#fff2f4]">Logo URL (HTTPS)</label>
                      <span className="text-[10px] font-mono text-[#83686e]">
                        {(draft.logo_url || '').length}/{limits.logo_url}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="url"
                        maxLength={limits.logo_url}
                        value={draft.logo_url || ''}
                        onChange={(e) => {
                          setLogoTestError(false);
                          updateDraft({ logo_url: e.target.value });
                        }}
                        placeholder="https://example.com/logo.png"
                        className={`hp-input flex-1 px-3.5 py-2 text-xs font-mono ${
                          fieldErrors.logo_url || logoTestError ? 'border-rose-500' : ''
                        }`}
                      />
                      {draft.logo_url && draft.logo_url.trim() && (
                        <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src={draft.logo_url.trim()}
                            alt="Logo preview"
                            className="max-h-full max-w-full object-contain"
                            onError={() => setLogoTestError(true)}
                            onLoad={() => setLogoTestError(false)}
                          />
                        </div>
                      )}
                    </div>
                    {logoTestError && (
                      <p className="text-xs text-amber-400 mt-1">
                        Could not load logo image from this URL.
                      </p>
                    )}
                    {fieldErrors.logo_url && (
                      <p className="text-xs text-rose-400 mt-1">{fieldErrors.logo_url}</p>
                    )}
                  </div>

                  {/* Success Message & Support */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-[#fff2f4]">Success Message</label>
                        <span className="text-[10px] font-mono text-[#83686e]">
                          {(draft.success_msg || '').length}/{limits.success_msg}
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={limits.success_msg}
                        value={draft.success_msg || ''}
                        onChange={(e) => updateDraft({ success_msg: e.target.value })}
                        placeholder="e.g. Thank you! Your order is confirmed."
                        className={`hp-input w-full px-3.5 py-2 text-xs ${
                          fieldErrors.success_msg ? 'border-rose-500' : ''
                        }`}
                      />
                      {fieldErrors.success_msg && (
                        <p className="text-xs text-rose-400 mt-1">{fieldErrors.success_msg}</p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-[#fff2f4]">Support Contact</label>
                        <span className="text-[10px] font-mono text-[#83686e]">
                          {(draft.support || '').length}/{limits.support}
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={limits.support}
                        value={draft.support || ''}
                        onChange={(e) => updateDraft({ support: e.target.value })}
                        placeholder="e.g. support@store.com or +91 98765 43210"
                        className={`hp-input w-full px-3.5 py-2 text-xs ${
                          fieldErrors.support ? 'border-rose-500' : ''
                        }`}
                      />
                      {fieldErrors.support && (
                        <p className="text-xs text-rose-400 mt-1">{fieldErrors.support}</p>
                      )}
                    </div>
                  </div>

                  {/* Footer */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-[#fff2f4]">Footer Note</label>
                      <span className="text-[10px] font-mono text-[#83686e]">
                        {(draft.footer || '').length}/{limits.footer}
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={limits.footer}
                      value={draft.footer || ''}
                      onChange={(e) => updateDraft({ footer: e.target.value })}
                      placeholder="Optional footer text shown at bottom of checkout"
                      className={`hp-input w-full px-3.5 py-2 text-xs ${
                        fieldErrors.footer ? 'border-rose-500' : ''
                      }`}
                    />
                    {fieldErrors.footer && (
                      <p className="text-xs text-rose-400 mt-1">{fieldErrors.footer}</p>
                    )}
                  </div>

                  {/* Remove Hamro Branding Toggle */}
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[#fff2f4]">
                        Remove Hamro branding
                      </div>
                      <p className="text-[11px] text-[#83686e] mt-0.5">
                        Hide &ldquo;Powered by HamroPay&rdquo; from checkout and receipts
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateDraft({ hide_branding: !draft.hide_branding })}
                      className={`w-11 h-6 rounded-full p-0.5 transition-all shrink-0 cursor-pointer ${
                        Boolean(draft.hide_branding) ? 'bg-[#22c55e]' : 'bg-white/15'
                      }`}
                      aria-label="Toggle remove Hamro branding"
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          Boolean(draft.hide_branding) ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {brandingBlurred && (
                  <div className="absolute inset-0 z-10 rounded-xl bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center">
                    <div className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300 mb-2">
                      <Lock className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-white mb-3">
                      Upgrade to {reqBrandingPlan} to customize brand name, logo &amp; texts
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={goToPlans}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-black hover:bg-amber-400 transition cursor-pointer"
                      >
                        Upgrade
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewLockedBranding(true)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/15 border border-white/15 transition cursor-pointer inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          STICKY BOTTOM BAR
         ======================================================== */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#0a0204]/98 border-t border-[rgba(255,23,68,0.22)] px-4 sm:px-8 py-3 shadow-2xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b89fa5] hover:text-white transition cursor-pointer px-2 py-1"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#ff4d6d]" />
            <span>Reset to default</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDiscard}
              disabled={!hasChanges || isSaving}
              className="px-3.5 py-2 rounded-[10px] text-xs font-semibold text-[#b89fa5] hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Discard</span>
            </button>

            <button
              type="button"
              onClick={handleOpenFullPreview}
              className="px-3.5 py-2 rounded-[10px] text-xs font-semibold text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-[#ff94a7]" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={!hasChanges || isSaving}
              className="btn-primary px-5 py-2 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2 shadow-lg"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================
          FULL SCREEN PREVIEW MODAL
         ======================================================== */}
      {isFullScreenPreview && (
        <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col p-4 sm:p-6 overflow-y-auto">
          <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-display text-sm font-bold text-white">Live Preview</span>
              <div className="flex items-center bg-[#0a0204] rounded-[9px] p-0.5 border border-white/15">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`px-2.5 py-1 rounded-[7px] text-xs font-semibold cursor-pointer ${
                    previewDevice === 'mobile' ? 'bg-[#ff1744]/25 text-white' : 'text-[#83686e]'
                  }`}
                >
                  Phone
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`px-2.5 py-1 rounded-[7px] text-xs font-semibold cursor-pointer ${
                    previewDevice === 'desktop' ? 'bg-[#ff1744]/25 text-white' : 'text-[#83686e]'
                  }`}
                >
                  Desktop
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPreviewSuccess((v) => !v)}
                className={`px-2.5 py-1 rounded-[9px] text-xs font-semibold border cursor-pointer ${
                  previewSuccess
                    ? 'bg-[#22c55e]/20 border-[#22c55e]/50 text-[#86efac]'
                    : 'bg-white/5 border-white/15 text-[#b89fa5]'
                }`}
              >
                Payment success
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIsFullScreenPreview(false)}
              className="p-2 rounded-[10px] bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center pb-8">
            <div
              className={`w-full rounded-3xl overflow-hidden border border-white/10 shadow-2xl ${
                previewDevice === 'mobile' ? 'max-w-[400px]' : 'max-w-[920px]'
              }`}
            >
              {renderLivePreviewShell(previewDevice === 'desktop')}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          RESET CONFIRMATION MODAL
         ======================================================== */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-[16px] bg-[#110508] border border-[rgba(255,23,68,0.28)] p-6 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-[12px] bg-[#ffb020]/10 border border-[#ffb020]/30 text-[#ffb020] flex items-center justify-center mx-auto mb-4">
              <RotateCcw className="w-6 h-6" />
            </div>
            <h3 className="font-display text-base font-bold text-white mb-2">
              Reset Checkout Appearance?
            </h3>
            <p className="text-xs text-[#b89fa5] leading-relaxed mb-6">
              This resets your theme, layout, colors, and branding back to the default look.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                disabled={isResetting}
                className="flex-1 py-2.5 rounded-[10px] text-xs font-semibold bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={isResetting}
                className="flex-1 py-2.5 rounded-[10px] text-xs font-semibold bg-gradient-to-r from-[#ff1744] to-[#c8102e] hover:brightness-110 text-white transition cursor-pointer shadow-md"
              >
                {isResetting ? 'Resetting...' : 'Yes, Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
