import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, Monitor, Smartphone } from 'lucide-react';
import { PaymentFlowShell, PreviewStep } from '../../components/PaymentFlowShell';
import { isValidTemplateId, LINK_TEMPLATE_IDS, ORDER_TEMPLATE_IDS } from '../../components/pay/templates';
import {
  BrandingObject,
  CustomizeScope,
  CustomizeSettings,
  CustomizeThemesCatalog,
  DEFAULT_BRANDING,
  getCustomizeThemes,
  getFallbackTemplatesForScope,
  previewCustomizeConfig,
} from '../../services/customize.service';

const ORDER_STEPS: PreviewStep[] = [
  'pay',
  'verifying',
  'success',
  'cancelled',
  'failed',
  'expired',
];

const LINK_STEPS: PreviewStep[] = [
  'intro',
  'pay',
  'verifying',
  'success',
  'link',
  'cancelled',
  'failed',
  'expired',
];

const STEP_LABELS: Record<PreviewStep, string> = {
  intro: 'Intro',
  pay: 'Pay',
  verifying: 'Verifying',
  success: 'Success',
  link: 'Link',
  cancelled: 'Cancelled',
  failed: 'Failed',
  expired: 'Expired',
};

const FONT_STACKS: Record<string, string> = {
  modern: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  classic: "Georgia, 'Playfair Display', 'Times New Roman', serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  rounded: "'Poppins', 'Nunito', system-ui, sans-serif",
};

const SHAPE_TOKENS: Record<string, { radius: string; sm: string; btn: string }> = {
  sharp: { radius: '6px', sm: '4px', btn: '4px' },
  round: { radius: '20px', sm: '12px', btn: '12px' },
  pill: { radius: '28px', sm: '16px', btn: '999px' },
};

const hexToRgb = (hex: string): [number, number, number] | null => {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
};

const contrastColor = (hex: string): string => {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#ffffff';
  const yiq = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000;
  return yiq >= 150 ? '#111827' : '#ffffff';
};

const noop = () => {};
const noopAsync = async () => {};

export const CheckoutPreviewPage: React.FC = () => {
  const params = useMemo(() => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const rawTemplate = params.get('template')?.trim() || 'default';
  const initialScope: CustomizeScope = useMemo(() => {
    const qScope = params.get('scope');
    if (qScope === 'order' || qScope === 'link') return qScope;
    if (LINK_TEMPLATE_IDS.has(rawTemplate)) return 'link';
    if (ORDER_TEMPLATE_IDS.has(rawTemplate)) return 'order';
    return 'order';
  }, [params, rawTemplate]);

  const scope = initialScope;
  const templateId = useMemo(
    () => (isValidTemplateId(rawTemplate, scope) ? rawTemplate : 'default'),
    [rawTemplate, scope],
  );

  const steps = scope === 'link' ? LINK_STEPS : ORDER_STEPS;
  const [stepIdx, setStepIdx] = useState(0);
  const [successRunKey, setSuccessRunKey] = useState(1);
  const [device, setDevice] = useState<'mobile' | 'desktop'>(() =>
    params.get('device') === 'desktop' ? 'desktop' : 'mobile',
  );
  const [catalog, setCatalog] = useState<CustomizeThemesCatalog | null>(null);
  const [serverBranding, setServerBranding] = useState<BrandingObject | null>(null);
  const [orderRedirectCountdown, setOrderRedirectCountdown] = useState<number>(5);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const innerMeasureRef = useRef<HTMLDivElement | null>(null);
  const [frameSize, setFrameSize] = useState<{ width: number; height: number }>({
    width: 390,
    height: 660,
  });
  const [innerHeight, setInnerHeight] = useState<number>(660);

  const currentStep = steps[stepIdx] || steps[0];
  const isLockedViewport = currentStep !== 'pay';
  const baseWidth = device === 'desktop' ? 920 : 390;
  const stageScale = frameSize.width > 0 ? Math.min(1, frameSize.width / baseWidth) : 1;

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const measure = () => {
      const w = vp.clientWidth;
      const h = vp.clientHeight;
      if (w > 0 && h > 0) {
        setFrameSize({ width: w, height: h });
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    return () => ro.disconnect();
  }, [device]);

  useEffect(() => {
    const inner = innerMeasureRef.current;
    if (!inner || isLockedViewport) return;
    const measure = () => {
      const h = inner.scrollHeight;
      if (h > 0) setInnerHeight(h);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [device, isLockedViewport, scope, currentStep, templateId]);

  useEffect(() => {
    let active = true;
    getCustomizeThemes(scope)
      .then((c) => {
        if (active) setCatalog(c);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [scope]);

  // Replay animation whenever landing on 'success' step
  useEffect(() => {
    if (currentStep === 'success') {
      setSuccessRunKey((k) => k + 1);
      setOrderRedirectCountdown(5);
    }
  }, [currentStep]);

  // Simulate safe visual-only redirect countdown on Order Success
  useEffect(() => {
    if (scope !== 'order' || currentStep !== 'success') return;
    const iv = setInterval(() => {
      setOrderRedirectCountdown((prev) => (prev <= 1 ? 1 : prev - 1));
    }, 1000);
    return () => clearInterval(iv);
  }, [scope, currentStep]);

  const goBack = useCallback(() => {
    setStepIdx((prev) => Math.max(0, prev - 1));
  }, []);

  const goForward = useCallback(() => {
    setStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
  }, [steps.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goBack();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goForward();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goBack, goForward]);

  const merchantName = params.get('brand')?.trim() || 'Demo Merchant';
  const logoParam = params.get('logo')?.trim();
  const logoUrl = logoParam && /^https:\/\/\S+$/i.test(logoParam) ? logoParam : null;
  const titleParam = params.get('title')?.trim() || null;
  const footerParam = params.get('footer')?.trim() || null;
  const successParam = params.get('success')?.trim() || null;
  const supportParam = params.get('support')?.trim() || null;

  const themeId = params.get('theme')?.trim() || 'default';
  const rawColor = params.get('color')?.trim() || '';
  const validCustomHex = rawColor && /^#[0-9a-f]{6}$/i.test(rawColor) ? rawColor : null;
  const shapeId = params.get('shape')?.trim() || 'round';
  const fontId = params.get('font')?.trim() || 'modern';
  const layoutId = params.get('layout')?.trim() || 'classic';
  const patternId = params.get('pattern')?.trim() || 'none';
  const buttonId = params.get('button')?.trim() || 'gradient';

  const draftFromParams = useMemo<CustomizeSettings>(
    () => ({
      template: templateId,
      theme: themeId,
      color: validCustomHex,
      brand_name: params.get('brand')?.trim() || null,
      logo_url: logoUrl,
      footer: footerParam,
      shape: shapeId,
      font: fontId,
      layout: layoutId,
      pattern: patternId,
      button: buttonId,
      title: titleParam,
      success_msg: successParam,
      support: supportParam,
    }),
    [
      templateId,
      themeId,
      validCustomHex,
      params,
      logoUrl,
      footerParam,
      shapeId,
      fontId,
      layoutId,
      patternId,
      buttonId,
      titleParam,
      successParam,
      supportParam,
    ],
  );

  useEffect(() => {
    let active = true;
    previewCustomizeConfig(draftFromParams, scope)
      .then((b) => {
        if (active && b) setServerBranding(b);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [draftFromParams, scope]);

  const branding = useMemo<BrandingObject>(() => {

    const matchedTheme = catalog?.themes?.find((t) => t.id === themeId);
    const matchedFont = catalog?.fonts?.find((f) => f.id === fontId);
    const tplList = catalog?.templates?.length
      ? catalog.templates
      : getFallbackTemplatesForScope(scope);
    const matchedTpl = tplList.find((t) => t.id === templateId);

    const preview = matchedTheme?.preview;
    const accent = validCustomHex || preview?.accent || DEFAULT_BRANDING.vars['--hp-accent'];
    const accent2 = validCustomHex || preview?.accent2 || DEFAULT_BRANDING.vars['--hp-accent-2'];
    const onAccent = validCustomHex
      ? contrastColor(validCustomHex)
      : preview?.on_accent || DEFAULT_BRANDING.vars['--hp-on-accent'];
    const mode = matchedTheme?.mode || 'dark';
    const shape = SHAPE_TOKENS[shapeId] || SHAPE_TOKENS.round;
    const fontStack = matchedFont?.stack || FONT_STACKS[fontId] || FONT_STACKS.modern;
    const grad = `linear-gradient(135deg, ${accent}, ${accent2})`;
    const rgb = hexToRgb(accent);
    const glow = rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.35)` : DEFAULT_BRANDING.vars['--hp-glow'];
    const accentSoft = rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.14)` : DEFAULT_BRANDING.vars['--hp-accent-soft'];

    const isLight = mode === 'light';
    const surface = preview?.surface || (isLight ? '#ffffff' : DEFAULT_BRANDING.vars['--hp-surface']);
    const text = preview?.text || (isLight ? '#0f172a' : DEFAULT_BRANDING.vars['--hp-text']);

    const buttonVars: Record<string, string> =
      buttonId === 'solid'
        ? {
            '--hp-btn-bg': accent,
            '--hp-btn-color': onAccent,
            '--hp-btn-border': 'none',
            '--hp-btn-shadow': `0 6px 18px ${glow}`,
          }
        : buttonId === 'outline'
        ? {
            '--hp-btn-bg': 'transparent',
            '--hp-btn-color': accent,
            '--hp-btn-border': `2px solid ${accent}`,
            '--hp-btn-shadow': 'none',
          }
        : buttonId === 'glow'
        ? {
            '--hp-btn-bg': grad,
            '--hp-btn-color': onAccent,
            '--hp-btn-border': 'none',
            '--hp-btn-shadow': `0 0 26px ${glow}`,
          }
        : {
            '--hp-btn-bg': grad,
            '--hp-btn-color': onAccent,
            '--hp-btn-border': 'none',
            '--hp-btn-shadow': `0 6px 18px ${glow}`,
          };

    const localVars = {
      ...DEFAULT_BRANDING.vars,
      '--hp-bg': preview?.bg || DEFAULT_BRANDING.vars['--hp-bg'],
      '--hp-bg-base': preview?.base || DEFAULT_BRANDING.vars['--hp-bg-base'],
      '--hp-surface': surface,
      '--hp-surface-2': isLight ? '#f1f5f9' : '#1e0f15',
      '--hp-border': isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.12)',
      '--hp-text': text,
      '--hp-muted': isLight ? '#64748b' : '#c9a3ae',
      '--hp-accent': accent,
      '--hp-accent-2': accent2,
      '--hp-on-accent': onAccent,
      '--hp-grad': grad,
      '--hp-glow': glow,
      '--hp-accent-soft': accentSoft,
      '--hp-radius': shape.radius,
      '--hp-radius-sm': shape.sm,
      '--hp-radius-btn': shape.btn,
      '--hp-font': fontStack,
      ...buttonVars,
    };

    const matchesRequestedTheme =
      Boolean(serverBranding) &&
      (themeId === 'default' || !serverBranding?.theme_id || serverBranding.theme_id === themeId);
    const activeServer = matchesRequestedTheme ? serverBranding : null;

    return {
      ...DEFAULT_BRANDING,
      ...(activeServer || {}),
      template: templateId,
      template_name: activeServer?.template_name || matchedTpl?.name || templateId,
      template_layout: activeServer?.template_layout || matchedTpl?.layout || 'Classic',
      template_style: activeServer?.template_style || matchedTpl?.style || 'Custom Theme',
      theme_id: themeId,
      theme_name: activeServer?.theme_name || matchedTheme?.name || 'Crimson Night',
      mode: activeServer?.mode || mode,
      custom_color: validCustomHex,
      brand_name: merchantName,
      logo_url: logoUrl,
      footer: footerParam,
      shape: shapeId,
      font: fontId,
      layout: layoutId,
      pattern: patternId,
      button: buttonId,
      title: titleParam,
      success_msg: successParam,
      support: supportParam,
      powered_by: activeServer?.powered_by || DEFAULT_BRANDING.powered_by,
      hide_branding: Boolean(activeServer?.hide_branding),
      vars: {
        ...localVars,
        ...(activeServer?.vars || {}),
      },
    };
  }, [
    catalog,
    serverBranding,
    scope,
    templateId,
    themeId,
    validCustomHex,
    shapeId,
    fontId,
    layoutId,
    patternId,
    buttonId,
    merchantName,
    logoUrl,
    footerParam,
    titleParam,
    successParam,
    supportParam,
  ]);

  const activeTemplateName = branding.template_name || (templateId === 'default' ? 'Hamro Classic' : templateId);

  const handleCloseToCustomize = () => {
    if (window.opener && !window.opener.closed) {
      window.close();
      return;
    }
    try {
      localStorage.setItem('hp_customize_scope', scope);
      localStorage.setItem('hamro_current_view', 'customize-templates');
    } catch {}
    window.location.href = `/?tab=${scope}`;
  };

  const sampleTxnId = scope === 'order' ? 'HP-8F2K91QX' : 'lnk_8f2k91qx';
  const sampleReason =
    currentStep === 'failed'
      ? 'Bank declined the payment request'
      : currentStep === 'cancelled'
      ? 'Cancelled by customer'
      : currentStep === 'expired'
      ? 'Payment session expired'
      : null;

  return (
    <div className="min-h-screen w-full bg-[#090507] text-white flex flex-col">
      {/* Top Preview Bar */}
      <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#12080c]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCloseToCustomize}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-semibold text-white shrink-0 transition"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Customize</span>
          </button>

          <div className="min-w-0 text-center px-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#ff5c7c] truncate">
              {scope === 'order' ? 'Order Checkout Preview' : 'Payment Link Preview'}
            </div>
            <div className="text-xs text-[#b89fa5] truncate">{activeTemplateName}</div>
          </div>

          <div className="inline-flex p-0.5 rounded-xl bg-white/5 border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              aria-label="Mobile view"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                device === 'mobile' ? 'bg-white/15 text-white' : 'text-[#b89fa5] hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Phone</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              aria-label="Desktop view"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                device === 'desktop' ? 'bg-white/15 text-white' : 'text-[#b89fa5] hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Stage */}
      <main className="flex-1 w-full flex items-start sm:items-center justify-center px-2.5 sm:px-6 pt-3 sm:pt-4 pb-24">
        <div
          ref={viewportRef}
          className={`relative w-full h-[min(690px,calc(100dvh-146px))] min-h-[540px] transition-all duration-200 ${
            device === 'mobile'
              ? 'max-w-[390px] rounded-[26px] border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
              : 'max-w-[920px] rounded-2xl border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
          } ${isLockedViewport ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'} bg-[#150d11]`}
        >
          <div
            style={{
              width: Math.round(baseWidth * stageScale),
              height: isLockedViewport
                ? frameSize.height
                : Math.max(frameSize.height, Math.round(innerHeight * stageScale)),
              overflow: 'hidden',
              margin: '0 auto',
            }}
          >
            <div
              ref={innerMeasureRef}
              className="flex flex-col"
              style={{
                width: baseWidth,
                ...(isLockedViewport
                  ? { height: Math.ceil(frameSize.height / Math.max(stageScale, 0.25)) }
                  : { minHeight: Math.ceil(frameSize.height / Math.max(stageScale, 0.25)) }),
                transform: stageScale < 0.999 ? `scale(${stageScale})` : undefined,
                transformOrigin: 'top left',
              }}
            >
              <PaymentFlowShell
                key={currentStep === 'success' ? `step-success-${successRunKey}` : `step-${scope}`}
                merchantName={merchantName}
                logoUrl={logoUrl}
                title={
                  titleParam ||
                  (scope === 'order' ? 'API Order Checkout' : 'Design Service Payment')
                }
                note={
                  scope === 'order'
                    ? 'Order #8F2K91QX · Instant UPI checkout'
                    : 'Payment for Design Service'
                }
                txnId={sampleTxnId}
                amountFormatted="499.00"
                paymentsLeftText={scope === 'link' ? '12 payments left' : null}
                upiPayUrl={`upi://pay?pa=demo@hamropay&pn=${encodeURIComponent(
                  merchantName,
                )}&am=499.00&cu=INR&tn=${encodeURIComponent(sampleTxnId)}`}
                defaultExpirySeconds={480}
                utrHintText={
                  scope === 'order'
                    ? 'Enter the 12-digit UTR from your UPI app'
                    : 'Find UTR in your bank app · Demo UTR 412890337104'
                }
                enableUtrEntry
                utr={
                  currentStep === 'verifying' || currentStep === 'success' || currentStep === 'link'
                    ? '412890337104'
                    : ''
                }
                theme={branding}
                checkoutScope={scope}
                status="active"
                isLoading={false}
                isPreview
                isPreviewDesktop={device === 'desktop'}
                previewStep={currentStep}
                redirectUrl={
                  scope === 'order'
                    ? 'https://example.com/order-complete'
                    : 'https://example.com/your-link'
                }
                redirectCountdown={
                  scope === 'order' && currentStep === 'success' ? orderRedirectCountdown : null
                }
                resultInfo={{
                  orderId: scope === 'order' ? 'HP-8F2K91QX' : 'ORD_94K2L8QX',
                  txnId: sampleTxnId,
                  utr: '412890337104',
                  reason: sampleReason,
                }}
                footerText={footerParam}
                brandPoweredBy={branding.powered_by || 'HamroPay'}
                hideBranding={Boolean(branding.hide_branding)}
                onExpire={noop}
                onCancelConfirm={noopAsync}
                onPayAgain={noop}
                onDone={noop}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Stepper Bar */}
      <footer className="fixed bottom-0 inset-x-0 z-50 border-t border-white/10 bg-[#12080c]/95 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goBack}
            disabled={stepIdx === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/15 text-white disabled:opacity-35 disabled:cursor-not-allowed transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex flex-col items-center gap-1.5 min-w-0">
            <div className="text-[11px] sm:text-xs font-bold text-white tracking-wide whitespace-nowrap">
              {stepIdx + 1} / {steps.length} ·{' '}
              <span className="text-[#ff5c7c]">{STEP_LABELS[currentStep]}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {steps.map((s, idx) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  aria-label={`Jump to ${STEP_LABELS[s]}`}
                  title={STEP_LABELS[s]}
                  className={`h-2 rounded-full transition-all ${
                    idx === stepIdx
                      ? 'w-5 bg-[#ff2d55]'
                      : 'w-2 bg-white/25 hover:bg-white/45'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={goForward}
            disabled={stepIdx === steps.length - 1}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#ff2d55] hover:bg-[#ff4769] text-white disabled:opacity-35 disabled:cursor-not-allowed transition shrink-0 shadow-[0_6px_18px_rgba(255,45,85,0.35)]"
          >
            <span>Forward</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
};

export default CheckoutPreviewPage;
