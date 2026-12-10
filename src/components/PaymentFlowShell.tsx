import React, { Suspense } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { BrandingObject } from '../services/customize.service';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Download,
  Headphones,
  Lock,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Store,
  X,
} from 'lucide-react';
import { TEMPLATE_COMPONENTS } from './pay/templates';
import { buildLinkStagesCss, LinkTemplateStages } from './pay/templates/LinkTemplateStages';
import { formatMmSs, usePayFlow } from './pay/usePayFlow';
import { PayFlowOverlays, PayLoadingSplash } from './pay/PayFlowOverlays';

export interface PaymentFlowErrorInfo {
  title: string;
  message: string;
  canRetry?: boolean;
}

export interface PaymentFlowResultInfo {
  txnId?: string;
  utr?: string | null;
  reason?: string | null;
  orderId?: string | null;
}

export interface PaymentFlowToast {
  show: boolean;
  msg: string;
  type: 'info' | 'success' | 'error';
}

export type TestActionKind = 'success' | 'failed' | 'timeout' | 'cancelled';

export type PreviewStep =
  | 'intro'
  | 'pay'
  | 'verifying'
  | 'success'
  | 'link'
  | 'cancelled'
  | 'failed'
  | 'expired';

export interface TestActionsConfig {
  loading: TestActionKind | null;
  onAction: (action: TestActionKind) => Promise<void> | void;
}

export interface PaymentFlowShellProps {
  merchantName: string;
  logoUrl?: string | null;
  title?: string;
  note?: string;
  txnId: string;
  amountFormatted: string;
  hasUniqueAmount?: boolean;
  uniqueAmountMessage?: string;
  successSubtitle?: string;
  expiresAt?: string;
  serverTimeOffset?: number;
  defaultExpirySeconds?: number;
  brandPoweredBy?: string;
  footerText?: string | null;
  isTestMode?: boolean;
  isEmbeddedQuery?: boolean;
  isPopupEmbedded?: boolean;
  upiPayUrl?: string;
  qrImageSrc?: string;
  autoDetect?: boolean;
  supportEmail?: string;
  supportPhone?: string;

  isLoading: boolean;
  status: 'active' | 'paid' | 'failed' | 'cancelled' | 'expired' | 'error';
  errorInfo?: PaymentFlowErrorInfo | null;
  resultInfo?: PaymentFlowResultInfo | null;
  redirectCountdown?: number | null;
  redirectUrl?: string | null;

  enableUtrEntry?: boolean;
  utr?: string;
  onUtrChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFillTestUtr?: () => void;
  onVerifyUtr?: () => void;
  isVerifyingUtr?: boolean;
  verifyError?: string | null;
  utrErrorModal?: string | null;
  onDismissUtrErrorModal?: () => void;
  utrHintText?: string;
  isShaking?: boolean;

  testActions?: TestActionsConfig;

  theme?: BrandingObject | null;
  checkoutScope?: 'order' | 'link';
  isPreview?: boolean;
  isPreviewDesktop?: boolean;
  previewStep?: PreviewStep;
  hideBranding?: boolean;
  paymentsLeftText?: string | null;
  onContinueRedirect?: () => void;

  onExpire: () => void;
  onDownloadQr?: () => void;
  isDownloadingQr?: boolean;
  onCancelConfirm: () => Promise<void>;
  onRetryLoad?: () => void;
  onPayAgain?: () => void;
  isRetrying?: boolean;
  onDone?: () => void;
  doneLabel?: string;
  toast?: PaymentFlowToast;
}

const ClassicPaymentFlow: React.FC<PaymentFlowShellProps> = (props) => {
  const {
    merchantName,
    logoUrl,
    note,
    txnId,
    hasUniqueAmount = false,
    uniqueAmountMessage,
    brandPoweredBy = 'HamroPay',
    isTestMode = false,
    isEmbeddedQuery = false,
    upiPayUrl,
    qrImageSrc,
    autoDetect,

    isLoading,
    status: _rawStatus,

    enableUtrEntry = false,
    utr = '',
    onUtrChange,
    onFillTestUtr,
    onVerifyUtr,
    isVerifyingUtr = false,
    verifyError,
    utrHintText,
    isShaking = false,

    testActions,

    theme,
    isPreview = false,
    isPreviewDesktop = false,
    paymentsLeftText,

    onDownloadQr,
    isDownloadingQr = false,
    onDone,
  } = props;

  const isLinkScope = props.checkoutScope === 'link';
  const flow = usePayFlow(props, { skipPaidOverlay: isLinkScope });
  const hasStageCover =
    isLinkScope &&
    isPreview &&
    (props.previewStep === 'intro' ||
      props.previewStep === 'success' ||
      props.previewStep === 'link');
  const {
    logoError,
    setLogoError,
    qrImgError,
    setQrImgError,
    setShowCancelModal,
    setShowContactModal,
    showMinimalUtr,
    setShowMinimalUtr,
    secondsLeft,
    effectiveTheme,
    activeLayout,
    isMinimalLayout,
    isSplitLayout,
    isThemed,
    shouldHideBranding,
    resolvedBrandingTitle,
    resolvedHeading,
    resolvedSupportLine,
    resolvedFooterText,
    utrInputRef,
    isSheetOpen,
    isLowTime,
    showPageBlur,
    displayAmountClean,
    effectiveStatus: status,
  } = flow;

  const appShellClass = isEmbeddedQuery
    ? 'hp-pay-shell hp-pay-embedded'
    : 'hp-pay-shell';

  const stageStyle = (
    theme?.vars || isThemed || isPreview
      ? {
          ...(effectiveTheme.vars || {}),
          ...(isPreview ? { minHeight: '100%' } : {}),
        }
      : undefined
  ) as React.CSSProperties | undefined;

  return (
    <div
      className={`hp-pay-stage tpl-default ${isThemed ? 'is-themed' : ''} ${
        isPreview ? 'is-preview' : ''
      } ${isPreviewDesktop ? 'is-preview-desktop' : ''} ${
        isPreview && isSheetOpen ? 'is-preview-sheet' : ''
      } ${hasStageCover ? 'has-stage-cover' : ''} is-layout-${activeLayout}`}
      data-mode={isThemed ? effectiveTheme.mode || 'dark' : undefined}
      style={stageStyle}
    >
      <style>{`
        .hp-pay-stage {
          --hp-crimson: #ff2d2d;
          --hp-crimson-deep: #c8102e;
          --hp-cream: #fff6f4;
          --hp-ink: #2a1a1c;
          --hp-navy: #150d11;
          --hp-sheet: #24141a;
          --hp-card-dark: #2e1820;
          --hp-danger: #e11d48;
          --hp-ok: #22c55e;
          min-height: 100dvh;
          width: 100%;
          background: var(--hp-cream);
          display: flex;
          flex-direction: column;
          font-family: 'Poppins', system-ui, -apple-system, sans-serif;
          -webkit-tap-highlight-color: transparent;
          box-sizing: border-box;
        }
        .hp-pay-shell {
          position: relative;
          width: 100%;
          height: 100dvh;
          overflow: hidden;
          overflow: clip;
          background: var(--hp-cream);
          color: var(--hp-ink);
          display: flex;
          flex-direction: column;
        }
        .hp-pay-page {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          overflow-y: auto;
          overflow-x: hidden;
          background: var(--hp-cream);
          transition: filter 0.3s ease, transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.35s ease;
        }
        .hp-pay-page.is-blur {
          filter: blur(5px);
        }
        .hp-pay-page.is-hidden {
          opacity: 0;
          transform: translateY(16px);
          pointer-events: none;
        }
        .hp-pay-head {
          position: sticky;
          top: 0;
          z-index: 10;
          padding: 13px 16px;
          background: #1a1216;
          border-bottom: 2px solid var(--hp-crimson);
        }
        .hp-pay-logo {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: linear-gradient(135deg, #ff4d4d, #c8102e);
          display: grid;
          place-items: center;
          overflow: hidden;
          flex: none;
          box-shadow: 0 4px 14px rgba(255, 45, 45, 0.35);
        }
        .hp-pay-close {
          margin-left: auto;
          min-width: 40px;
          min-height: 40px;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.12);
          color: #fff;
          display: grid;
          place-items: center;
          border: 0;
          cursor: pointer;
          transition: transform 0.18s ease, background 0.18s ease;
        }
        .hp-pay-close:hover {
          background: rgba(255, 255, 255, 0.2);
        }
        .hp-pay-close:active {
          transform: scale(0.9);
        }
        .hp-pay-hero {
          padding: 20px 16px 18px;
          text-align: center;
          color: #fff;
          background: linear-gradient(180deg, #26141a 0%, #3d1a20 55%, #2a1418 100%);
          position: relative;
          overflow: hidden;
          flex-shrink: 0;
        }
        .hp-pay-hero::before {
          content: "";
          position: absolute;
          inset: -40% -20% auto auto;
          width: 240px;
          height: 240px;
          border-radius: 50%;
          background: radial-gradient(rgba(255, 45, 45, 0.24), transparent 70%);
          pointer-events: none;
        }
        .hp-pay-timer-low {
          color: #ff5c5c !important;
          animation: hpPayPulse 1s infinite;
          text-shadow: 0 0 14px rgba(255, 45, 45, 0.55);
        }
        .hp-pay-body {
          flex: 1;
          padding: 18px 16px 92px;
          background: var(--hp-cream);
        }
        .hp-pay-card {
          background: #ffffff;
          border-radius: 16px;
          border: 1px solid #f6dfe2;
          padding: 16px;
          box-shadow: 0 4px 18px rgba(200, 16, 46, 0.08);
        }
        .hp-pay-qrw {
          position: relative;
          width: 224px;
          max-width: 100%;
          height: 224px;
          margin: 14px auto;
          padding: 14px;
          background: #fff;
          border-radius: 12px;
        }
        .hp-pay-qrw i {
          position: absolute;
          width: 26px;
          height: 26px;
          border: 3px solid var(--hp-crimson);
          pointer-events: none;
        }
        .hp-pay-qrw i:nth-child(1) { left: 0; top: 0; border-right: 0; border-bottom: 0; border-top-left-radius: 8px; }
        .hp-pay-qrw i:nth-child(2) { right: 0; top: 0; border-left: 0; border-bottom: 0; border-top-right-radius: 8px; }
        .hp-pay-qrw i:nth-child(3) { left: 0; bottom: 0; border-right: 0; border-top: 0; border-bottom-left-radius: 8px; }
        .hp-pay-qrw i:nth-child(4) { right: 0; bottom: 0; border-left: 0; border-top: 0; border-bottom-right-radius: 8px; }
        .hp-pay-qrw::after {
          content: "";
          position: absolute;
          left: 14px;
          right: 14px;
          top: 14px;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--hp-crimson), transparent);
          box-shadow: 0 0 12px var(--hp-crimson);
          animation: hpPayScan 2.6s ease-in-out infinite;
          pointer-events: none;
        }
        .hp-pay-inp {
          flex: 1;
          min-width: 0;
          min-height: 44px;
          padding: 10px 13px;
          border: 1.5px solid #ecdfe0;
          border-radius: 11px;
          font: 500 13.5px 'Poppins', sans-serif;
          color: #222;
          background: #fdf8f8;
          outline: 0;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .hp-pay-inp:focus {
          border-color: var(--hp-crimson);
          background: #fff;
          box-shadow: 0 0 0 3px rgba(255, 45, 45, 0.15);
        }
        .hp-pay-inp.is-err {
          animation: hpPayShake 0.4s;
          border-color: var(--hp-danger);
        }
        .hp-pay-verify-btn {
          min-height: 44px;
          padding: 0 18px;
          border-radius: 11px;
          background: linear-gradient(135deg, #ff5252, #c8102e);
          color: #fff;
          font-weight: 600;
          font-size: 13px;
          box-shadow: 0 6px 16px rgba(200, 16, 46, 0.34);
          min-width: 96px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          border: 0;
          cursor: pointer;
          transition: transform 0.16s ease, opacity 0.16s ease;
        }
        .hp-pay-verify-btn:active:not(:disabled) {
          transform: scale(0.96);
        }
        .hp-pay-verify-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .hp-pay-contact-fab {
          position: absolute;
          right: 14px;
          bottom: 16px;
          z-index: 20;
          min-height: 44px;
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 10px 16px;
          border-radius: 99px;
          background: linear-gradient(135deg, #ff5252, #c8102e);
          color: #fff;
          font-weight: 600;
          font-size: 12.5px;
          box-shadow: 0 8px 24px rgba(200, 16, 46, 0.4);
          border: 0;
          cursor: pointer;
          transition: opacity 0.25s ease, transform 0.2s ease;
        }
        .hp-pay-contact-fab:active {
          transform: scale(0.96);
        }
        .hp-pay-contact-fab.is-hidden {
          opacity: 0;
          pointer-events: none;
        }
        .hp-pay-pattern-overlay {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          background-repeat: repeat;
        }
        /* Unified Merchant Branding Theme & Preview Mode Overrides */
        .hp-pay-stage.is-themed {
          --hp-crimson: var(--hp-accent, #ff2d55);
          --hp-crimson-deep: var(--hp-accent-2, #be123c);
          background: var(--hp-bg);
          color: var(--hp-text);
          font-family: var(--hp-font, 'Poppins', system-ui, sans-serif);
        }
        .hp-pay-stage.is-themed .hp-pay-shell,
        .hp-pay-stage.is-themed .hp-pay-page {
          background: transparent;
          color: var(--hp-text);
        }
        .hp-pay-stage.is-themed .hp-pay-head {
          background: var(--hp-surface);
          border-bottom-color: var(--hp-accent);
          color: var(--hp-text);
        }
        .hp-pay-stage.is-themed .hp-pay-head h1 {
          color: var(--hp-text);
        }
        .hp-pay-stage.is-themed .hp-pay-close {
          background: var(--hp-surface-2);
          color: var(--hp-text);
          border: 1px solid var(--hp-border);
        }
        .hp-pay-stage.is-themed .hp-pay-hero {
          background: var(--hp-surface-2);
          color: var(--hp-text);
          border-bottom: 1px solid var(--hp-border);
        }
        .hp-pay-stage.is-themed .hp-pay-hero::before {
          background: radial-gradient(var(--hp-glow, rgba(255, 45, 85, 0.24)), transparent 70%);
        }
        .hp-pay-stage.is-themed .hp-pay-hero * {
          color: inherit;
        }
        .hp-pay-stage.is-themed .hp-pay-hero .hp-pay-muted {
          color: var(--hp-muted);
        }
        .hp-pay-stage.is-themed .hp-pay-body {
          background: transparent;
          color: var(--hp-text);
          position: relative;
          z-index: 1;
        }
        .hp-pay-stage.is-themed .hp-pay-card {
          background: var(--hp-surface);
          border-color: var(--hp-border);
          border-radius: var(--hp-radius, 16px);
          color: var(--hp-text);
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.22);
        }
        .hp-pay-stage.is-themed .hp-pay-card-label {
          color: var(--hp-accent);
        }
        .hp-pay-stage.is-themed .hp-pay-card-sub {
          color: var(--hp-muted);
        }
        .hp-pay-stage.is-themed .hp-pay-inp {
          background: var(--hp-surface-2);
          border-color: var(--hp-border);
          border-radius: var(--hp-radius-btn, 11px);
          color: var(--hp-text);
        }
        .hp-pay-stage.is-themed .hp-pay-inp::placeholder {
          color: var(--hp-muted);
          opacity: 0.72;
        }
        .hp-pay-stage.is-themed .hp-pay-logo {
          background: var(--hp-grad);
          color: var(--hp-on-accent);
          border-radius: var(--hp-radius-btn, 11px);
          box-shadow: 0 6px 18px var(--hp-glow, rgba(255,45,85,0.28));
        }
        .hp-pay-stage.is-themed .hp-pay-verify-btn,
        .hp-pay-stage.is-themed .hp-pay-contact-fab,
        .hp-pay-stage.is-themed .hp-pay-upi-cta,
        .hp-pay-stage.is-themed .hp-pay-primary-btn {
          background: var(--hp-btn-bg, var(--hp-grad));
          color: var(--hp-btn-color, var(--hp-on-accent, #ffffff));
          border: var(--hp-btn-border, none);
          border-radius: var(--hp-radius-btn, 11px);
          box-shadow: var(--hp-btn-shadow, 0 6px 18px var(--hp-glow, rgba(255,45,85,0.28)));
        }
        .hp-pay-stage.is-themed .hp-pay-outline-btn {
          background: var(--hp-surface-2);
          color: var(--hp-accent);
          border-color: var(--hp-accent);
          border-radius: var(--hp-radius-btn, 11px);
        }
        @media (min-width: 768px) {
          .hp-pay-stage:not(.is-preview) .hp-pay-two-col {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        .hp-pay-stage.is-preview-desktop .hp-pay-two-col {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .hp-pay-split-timer-card {
          display: none;
        }
        @media (min-width: 900px) {
          .hp-pay-stage.is-layout-split:not(.is-preview) .hp-pay-hero-timer-wrap {
            display: none;
          }
          .hp-pay-stage.is-layout-split:not(.is-preview) .hp-pay-split-timer-card {
            display: block;
          }
          .hp-pay-stage.is-layout-split:not(.is-preview) .hp-pay-split-grid {
            max-width: 880px;
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
            gap: 20px;
          }
        }
        .hp-pay-stage.is-layout-split.is-preview-desktop .hp-pay-hero-timer-wrap {
          display: none;
        }
        .hp-pay-stage.is-layout-split.is-preview-desktop .hp-pay-split-timer-card {
          display: block;
        }
        .hp-pay-stage.is-layout-split.is-preview-desktop .hp-pay-split-grid {
          max-width: 880px;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 16px;
        }
        .hp-pay-stage.is-preview {
          min-height: 100%;
          flex: 1;
          height: auto;
          display: flex;
          flex-direction: column;
        }
        .hp-pay-stage.is-preview .hp-pay-shell {
          flex: 1;
          height: auto;
          min-height: 100%;
          display: flex;
          flex-direction: column;
        }
        .hp-pay-stage.is-preview .hp-pay-page {
          position: relative;
          inset: auto;
          flex: 1;
          min-height: 100%;
          overflow-y: visible;
        }
        .hp-pay-stage.is-preview .hp-pay-body {
          padding-bottom: 48px;
        }
        .hp-pay-stage.is-preview.is-preview-sheet,
        .hp-pay-stage.tpl-default.has-stage-cover.is-preview {
          height: 100%;
          max-height: 100%;
          overflow: hidden;
        }
        .hp-pay-stage.is-preview.is-preview-sheet .hp-pay-shell,
        .hp-pay-stage.tpl-default.has-stage-cover.is-preview .hp-pay-shell {
          height: 100%;
          overflow: hidden;
        }
        .hp-pay-stage.tpl-default.has-stage-cover.is-preview .hp-pay-page,
        .hp-pay-stage.tpl-default.has-stage-cover.is-preview .hp-pay-contact-fab {
          display: none;
        }
        .hp-pay-stage.tpl-default {
          --bg: #fff6f4;
          --surface: #ffffff;
          --surface2: #fdecee;
          --text: #2a1a1c;
          --muted: #7a6368;
          --accent: #e11d48;
          --accent2: #ff4d4d;
          --ink: #ffffff;
          --line: #f4d8dc;
          --radius: 18px;
          --rsm: 12px;
          --bw: 1px;
          --btn: linear-gradient(135deg, #ff4d4d, #c8102e);
          --btnb: transparent;
          --shadow: 0 14px 36px rgba(200, 16, 46, 0.14);
          --font: 'Poppins', system-ui, -apple-system, sans-serif;
          --fh: 'Poppins', system-ui, -apple-system, sans-serif;
        }
        .hp-pay-stage.tpl-default.is-themed {
          --bg: var(--hp-bg);
          --surface: var(--hp-surface);
          --surface2: var(--hp-surface-2);
          --text: var(--hp-text);
          --muted: var(--hp-muted);
          --accent: var(--hp-accent);
          --accent2: var(--hp-accent-2);
          --ink: var(--hp-on-accent);
          --line: var(--hp-border);
          --radius: var(--hp-radius, 18px);
          --rsm: var(--hp-radius-btn, 12px);
          --bw: 1px;
          --btn: var(--hp-btn-bg, var(--hp-grad));
          --btnb: transparent;
          --shadow: 0 18px 44px rgba(0, 0, 0, 0.28);
          --font: var(--hp-font, 'Poppins', system-ui, sans-serif);
          --fh: var(--hp-font, 'Poppins', system-ui, sans-serif);
        }
        .hp-pay-stage.tpl-default .card {
          background: var(--surface);
          border: var(--bw) solid var(--line);
          border-radius: var(--radius);
          box-shadow: var(--shadow);
        }
        ${isLinkScope ? buildLinkStagesCss('default') : ''}
        /* Splash overlay */
        .hp-pay-splash {
          position: absolute;
          inset: 0;
          z-index: 45;
          background: #150d11;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 20px;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.4s ease;
        }
        .hp-pay-splash.is-on {
          opacity: 1;
          pointer-events: auto;
        }
        .hp-pay-splash::before {
          content: "";
          position: absolute;
          width: 280px;
          height: 280px;
          top: 50%;
          left: 50%;
          margin: -180px 0 0 -140px;
          border-radius: 50%;
          background: radial-gradient(rgba(255, 45, 45, 0.14), transparent 68%);
          animation: hpPayBreathe 2.4s ease-in-out infinite;
        }
        .hp-pay-spin {
          position: relative;
          width: 62px;
          height: 62px;
          animation: hpPayRot 1.4s linear infinite;
          filter: drop-shadow(0 0 7px rgba(255, 45, 45, 0.4));
        }
        .hp-pay-spin .trk {
          fill: none;
          stroke: #2a1620;
          stroke-width: 3;
        }
        .hp-pay-spin .arc {
          fill: none;
          stroke: #ff3b3b;
          stroke-width: 3;
          stroke-linecap: round;
          stroke-dasharray: 30 160;
          transform-origin: 50% 50%;
          animation: hpPayDash 1.4s ease-in-out infinite;
        }
        .hp-pay-dot {
          text-decoration: none;
          display: inline-block;
          animation: hpPayDotFade 1.2s infinite;
        }
        .hp-pay-dot:nth-child(2) { animation-delay: 0.2s; }
        .hp-pay-dot:nth-child(3) { animation-delay: 0.4s; }

        /* Modals */
        .hp-pay-mask {
          position: absolute;
          inset: 0;
          z-index: 50;
          background: rgba(26, 10, 14, 0.8);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          animation: hpPayMaskIn 0.2s ease both;
        }
        .hp-pay-modal {
          width: 100%;
          max-width: 400px;
          background: #ffffff;
          border-radius: 18px;
          padding: 24px 22px 20px;
          color: var(--hp-ink);
          box-shadow: 0 30px 80px rgba(0, 0, 0, 0.55);
          animation: hpPayModalPop 0.3s cubic-bezier(0.2, 1.25, 0.4, 1) both;
        }

        /* Bottom Sheet */
        .hp-pay-sheet {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          top: 26%;
          z-index: 35;
          background: var(--hp-sheet);
          border-radius: 26px 26px 0 0;
          box-shadow: 0 -20px 60px rgba(0, 0, 0, 0.7);
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 12px 22px 24px;
          color: #fff;
          transform: translateY(105%);
          transition: transform 0.5s cubic-bezier(0.2, 0.9, 0.2, 1), top 0.4s ease, border-radius 0.4s ease;
          pointer-events: none;
          overflow-y: auto;
        }
        .hp-pay-sheet.is-on {
          transform: none;
          pointer-events: auto;
        }
        .hp-pay-sheet.is-full {
          top: 0;
          border-radius: 0;
        }

        /* Cancelling Orb */
        .hp-pay-orb {
          position: relative;
          width: 100px;
          height: 100px;
          margin-bottom: 20px;
        }
        .hp-pay-orb::before,
        .hp-pay-orb::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 50%;
        }
        .hp-pay-orb::before {
          border: 4px solid rgba(255, 45, 45, 0.16);
        }
        .hp-pay-orb::after {
          border: 4px solid transparent;
          border-top-color: var(--hp-crimson);
          border-right-color: var(--hp-crimson);
          animation: hpPayRot 1.1s linear infinite;
          filter: drop-shadow(0 0 8px rgba(255, 45, 45, 0.65));
        }
        .hp-pay-orb-inner {
          position: absolute;
          inset: 18px;
          border-radius: 50%;
          border: 3px solid transparent;
          border-bottom-color: #ff8080;
          border-left-color: #ff8080;
          animation: hpPayRot 0.8s linear infinite reverse;
        }
        .hp-pay-orb-glow {
          position: absolute;
          inset: -14px;
          border-radius: 50%;
          background: radial-gradient(rgba(255, 45, 45, 0.25), transparent 68%);
          animation: hpPayPulse 1.6s infinite;
        }

        /* Result Badge Draw */
        .hp-pay-badge {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          margin: 6px 0 18px;
          animation: hpPayPop 0.55s cubic-bezier(0.2, 1.55, 0.4, 1) both;
        }
        .hp-pay-badge.is-fail {
          background: var(--hp-danger);
          box-shadow: 0 0 0 10px rgba(225, 29, 72, 0.14), 0 10px 30px rgba(225, 29, 72, 0.35);
        }
        .hp-pay-badge.is-ok {
          background: var(--hp-ok);
          box-shadow: 0 0 0 10px rgba(34, 197, 94, 0.14), 0 10px 30px rgba(34, 197, 94, 0.35);
        }
        .hp-pay-badge svg {
          width: 30px;
          height: 30px;
          stroke: #fff;
          stroke-width: 3.4;
          fill: none;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        .hp-pay-badge path {
          stroke-dasharray: 44;
          stroke-dashoffset: 44;
          animation: hpPayDraw 0.5s 0.3s ease forwards;
        }
        .hp-pay-badge.is-fail path:nth-child(2) {
          animation-delay: 0.5s;
        }
        .hp-pay-det-row {
          opacity: 0;
          transform: translateY(8px);
          animation: hpPayRise 0.45s forwards;
        }
        .hp-pay-det-row:nth-child(1) { animation-delay: 0.35s; }
        .hp-pay-det-row:nth-child(2) { animation-delay: 0.5s; }
        .hp-pay-det-row:nth-child(3) { animation-delay: 0.65s; }
        .hp-pay-det-row:nth-child(4) { animation-delay: 0.8s; }

        .hp-pay-confetti {
          position: absolute;
          width: 8px;
          height: 12px;
          top: 26%;
          border-radius: 2px;
          pointer-events: none;
          animation: hpPayConfetti 1.65s ease-out forwards;
          z-index: 40;
        }
        .hp-pay-bounce-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--hp-crimson);
          animation: hpPayBounce 1s infinite;
        }
        .hp-pay-bounce-dot:nth-child(2) { animation-delay: 0.15s; }
        .hp-pay-bounce-dot:nth-child(3) { animation-delay: 0.3s; }

        @keyframes hpPayRot { to { transform: rotate(360deg); } }
        @keyframes hpPayDash {
          0% { stroke-dasharray: 22 170; stroke-dashoffset: 0; }
          50% { stroke-dasharray: 90 170; stroke-dashoffset: -24; }
          100% { stroke-dasharray: 22 170; stroke-dashoffset: -188; }
        }
        @keyframes hpPayBreathe { 50% { opacity: 0.45; transform: scale(1.12); } }
        @keyframes hpPayDotFade { 0%, 100% { opacity: 0.25; } 40% { opacity: 1; } }
        @keyframes hpPayPulse { 50% { opacity: 0.48; } }
        @keyframes hpPayScan { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(194px); } }
        @keyframes hpPayShake {
          20%, 60% { transform: translateX(-6px); }
          40%, 80% { transform: translateX(6px); }
        }
        @keyframes hpPayPop { 0% { transform: scale(0); } 100% { transform: scale(1); } }
        @keyframes hpPayDraw { to { stroke-dashoffset: 0; } }
        @keyframes hpPayRise { to { opacity: 1; transform: none; } }
        @keyframes hpPayBounce { 50% { transform: translateY(-5px); opacity: 0.4; } }
        @keyframes hpPayMaskIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes hpPayModalPop {
          from { opacity: 0; transform: scale(0.88) translateY(16px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes hpPayConfetti {
          0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate(var(--dx), 420px) rotate(var(--r)); opacity: 0; }
        }
      `}</style>

      <div className={appShellClass}>
        <PayFlowOverlays shellProps={props} flow={flow} contained />
        {isLinkScope && (
          <LinkTemplateStages templateId="default" shellProps={props} flow={flow} />
        )}

        {/* 2. Scrollable Active Checkout Page */}
        <div className={`hp-pay-page ${showPageBlur ? 'is-blur' : ''} ${isLoading ? 'is-hidden' : ''}`}>
          <div
            aria-hidden="true"
            className="hp-pay-pattern-overlay"
            style={{
              backgroundImage: 'var(--hp-pattern, none)',
              backgroundSize: 'var(--hp-pattern-size, auto)',
            }}
          />

          {/* Sticky Merchant Header */}
          <header className="hp-pay-head">
            <div className="w-full max-w-[880px] mx-auto flex items-center gap-3">
              <div className="hp-pay-logo">
                {logoUrl && !logoError ? (
                  <img
                    src={logoUrl}
                    alt={merchantName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <Store className="w-5 h-5 text-white stroke-[2]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="m-0 text-[15px] font-semibold text-white leading-tight truncate">
                  {merchantName}
                </h1>
                {!isMinimalLayout && (
                  <div className={`flex items-center gap-1.5 text-[11px] mt-0.5 font-medium ${isThemed ? 'hp-pay-muted' : 'text-[#ffb3b3]'}`}>
                    <span
                      className="w-3.5 h-3.5 rounded-full inline-flex items-center justify-center shrink-0"
                      style={isThemed ? { background: 'var(--hp-accent)', color: 'var(--hp-on-accent)' } : { background: '#ff2d2d', color: '#ffffff' }}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    <span>Verified Merchant</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                className="hp-pay-close"
                aria-label="Cancel payment"
                onClick={() => {
                  if (isPreview) return;
                  if (status === 'active') {
                    setShowCancelModal(true);
                  } else if (onDone) {
                    onDone();
                  }
                }}
              >
                <X className="w-4 h-4 stroke-[2.4]" />
              </button>
            </div>
          </header>

          {/* Amount Hero */}
          <section className="hp-pay-hero z-[1]">
            <div className="relative w-full max-w-[680px] mx-auto">
              {!isMinimalLayout && (
                <div className={`text-[11px] uppercase tracking-[0.2em] font-medium ${isThemed ? 'hp-pay-muted' : 'text-[#c4aeb2]'}`}>
                  TOTAL AMOUNT DUE
                </div>
              )}

              {!isMinimalLayout && (
                <div className="mt-2 text-[14.5px] font-medium flex items-center justify-center gap-1.5">
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: isThemed ? 'var(--hp-accent)' : '#ff2d2d' }} />
                  <span>Pay to</span>
                  <span className="truncate max-w-[260px] font-semibold">{merchantName}</span>
                </div>
              )}

              {resolvedHeading && (!isMinimalLayout || Boolean(resolvedBrandingTitle)) && (
                <h2 className={`text-[14px] font-semibold mt-1.5 mb-0 truncate max-w-[360px] mx-auto ${isThemed ? '' : 'text-white'}`}>
                  {resolvedHeading}
                </h2>
              )}

              {!isMinimalLayout && (
                <div
                  className="mt-2.5 mb-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/10 text-[11px] font-mono tracking-wide"
                  style={
                    isThemed
                      ? {
                          background: 'var(--hp-surface)',
                          border: '1px solid var(--hp-border)',
                        }
                      : undefined
                  }
                >
                  <span>#</span>
                  <span className="truncate max-w-[280px]">{txnId}</span>
                </div>
              )}

              {!isMinimalLayout && paymentsLeftText && (
                <div className="mt-1.5">
                  <span
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10.5px] font-semibold"
                    style={
                      isThemed
                        ? {
                            background: 'var(--hp-surface)',
                            borderColor: 'var(--hp-border)',
                          }
                        : undefined
                    }
                  >
                    {paymentsLeftText}
                  </span>
                </div>
              )}

              <div className="mt-1 text-[50px] sm:text-[52px] font-bold tracking-tight leading-[1.12] tabular-nums">
                <span className="text-[25px] font-semibold mr-0.5 opacity-90">₹</span>
                {displayAmountClean}
              </div>

              {!isMinimalLayout && hasUniqueAmount && !isTestMode && (
                <div
                  className="mt-2 mx-auto max-w-[340px] px-3 py-1.5 rounded-lg bg-[#ff2d2d]/20 border border-[#ff2d2d]/40 text-[11px] font-medium text-[#ffd6d6]"
                  style={
                    isThemed
                      ? {
                          background: 'var(--hp-accent-soft)',
                          borderColor: 'var(--hp-accent)',
                          color: 'var(--hp-text)',
                        }
                      : undefined
                  }
                >
                  {uniqueAmountMessage || `Pay exact ₹${displayAmountClean} for instant auto-verification`}
                </div>
              )}

              {!isMinimalLayout && note && (
                <p className={`mt-1.5 text-[11.5px] max-w-[360px] mx-auto leading-snug ${isThemed ? 'hp-pay-muted' : 'text-[#cbb6bb]'}`}>
                  {note}
                </p>
              )}

              <div className="hp-pay-hero-timer-wrap">
                <div className={`mt-3.5 text-[10.5px] uppercase tracking-[0.14em] ${isThemed ? 'hp-pay-muted' : 'text-[#c4aeb2]'}`}>
                  EXPIRES IN
                </div>
                <div className="mt-0.5 flex items-center justify-center gap-2">
                  {status === 'active' && (
                    <span
                      aria-hidden="true"
                      className="inline-block w-2 h-2 rounded-full animate-pulse shrink-0"
                      style={{
                        backgroundColor: isLowTime
                          ? '#ff5c5c'
                          : isThemed
                          ? 'var(--hp-accent, #22c55e)'
                          : '#22c55e',
                      }}
                    />
                  )}
                  <span
                    className={`text-[22px] font-bold tracking-[0.14em] tabular-nums ${
                      isLowTime ? 'hp-pay-timer-low' : ''
                    }`}
                  >
                    {formatMmSs(secondsLeft)}
                  </span>
                </div>
              </div>

              {isTestMode && (
                <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Test Mode — No real money charged</span>
                </div>
              )}
            </div>
          </section>

          {/* Main Scrollable Cards */}
          <main className="hp-pay-body">
            <div
              className={`hp-pay-grid w-full mx-auto grid grid-cols-1 gap-4 items-start ${
                isMinimalLayout
                  ? 'max-w-[440px]'
                  : isSplitLayout
                  ? 'max-w-[460px] hp-pay-split-grid'
                  : enableUtrEntry
                  ? 'max-w-[820px] hp-pay-two-col'
                  : 'max-w-[460px]'
              }`}
            >
            {/* QR & UPI Card */}
            {(() => {
              const effectiveQrUpiUrl =
                upiPayUrl ||
                (isTestMode
                  ? `upi://pay?pa=test@hamropay&pn=${encodeURIComponent(merchantName)}&am=${displayAmountClean}&cu=INR&tn=${encodeURIComponent(txnId)}`
                  : '');
              return (
                <div className="hp-pay-card">
                  {!isMinimalLayout && (
                    <>
                      <div className="flex items-center justify-center gap-1.5 text-[#c8102e] text-[11px] font-bold tracking-[0.1em] uppercase hp-pay-card-label">
                        <QrCode className="w-3.5 h-3.5" />
                        <span>SCAN QR CODE</span>
                      </div>
                      <p className="text-center text-[#8a8f98] text-[12px] mt-1.5 mb-3 hp-pay-card-sub">
                        Use any UPI app on your phone
                      </p>

                      {/* Supported UPI Apps (Real deep links when UPI URI is available) */}
                      <div className="flex justify-center gap-2.5 flex-wrap">
                        {upiPayUrl && !isPreview ? (
                          <>
                            <a
                              href={upiPayUrl}
                              className="h-[34px] min-w-[46px] px-2.5 border border-[#f6d9dc] rounded-[9px] bg-white flex items-center justify-center text-[12px] font-bold text-[#4285f4] hover:border-[#ff2d2d] transition no-underline"
                            >
                              GPay
                            </a>
                            <a
                              href={upiPayUrl}
                              className="h-[34px] min-w-[50px] px-2.5 border border-[#f6d9dc] rounded-[9px] bg-white flex items-center justify-center text-[11px] font-bold text-[#012b72] hover:border-[#ff2d2d] transition no-underline"
                            >
                              Pay<span className="text-[#00b9f1]">tm</span>
                            </a>
                            <a
                              href={upiPayUrl}
                              className="h-[34px] min-w-[46px] px-2.5 border border-[#f6d9dc] rounded-[9px] bg-white flex items-center justify-center text-[11px] font-bold text-[#6a2c91] hover:border-[#ff2d2d] transition no-underline"
                            >
                              BHIM
                            </a>
                            <a
                              href={upiPayUrl}
                              className="h-[34px] min-w-[54px] px-2.5 border border-[#f6d9dc] rounded-[9px] bg-white flex items-center justify-center text-[10.5px] font-bold text-[#c8102e] hover:border-[#ff2d2d] transition no-underline"
                            >
                              &amp; More
                            </a>
                          </>
                        ) : (
                          <>
                            <span className="h-[34px] min-w-[46px] px-2.5 border border-[#f6d9dc] rounded-[9px] bg-white flex items-center justify-center text-[12px] font-bold text-[#4285f4]">
                              GPay
                            </span>
                            <span className="h-[34px] min-w-[50px] px-2.5 border border-[#f6d9dc] rounded-[9px] bg-white flex items-center justify-center text-[11px] font-bold text-[#012b72]">
                              Pay<span className="text-[#00b9f1]">tm</span>
                            </span>
                            <span className="h-[34px] min-w-[46px] px-2.5 border border-[#f6d9dc] rounded-[9px] bg-white flex items-center justify-center text-[11px] font-bold text-[#6a2c91]">
                              BHIM
                            </span>
                            <span className="h-[34px] min-w-[54px] px-2.5 border border-[#f6d9dc] rounded-[9px] bg-white flex items-center justify-center text-[10.5px] font-bold text-[#c8102e]">
                              &amp; More
                            </span>
                          </>
                        )}
                      </div>
                    </>
                  )}

                  {/* QR Code with Viewfinder Brackets & Laser Scan Line */}
                  <div className="hp-pay-qrw">
                    <i />
                    <i />
                    <i />
                    <i />
                    <div className="w-full h-full flex items-center justify-center bg-white rounded">
                      {qrImageSrc && !qrImgError ? (
                        <img
                          src={qrImageSrc}
                          alt="UPI Payment QR Code"
                          crossOrigin="anonymous"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                          onError={() => setQrImgError(true)}
                        />
                      ) : effectiveQrUpiUrl ? (
                        <QRCodeSVG
                          value={effectiveQrUpiUrl}
                          size={192}
                          bgColor="#ffffff"
                          fgColor="#111111"
                          level="M"
                        />
                      ) : (
                        <div className="text-xs text-[#8a8f98] text-center px-3">
                          QR unavailable
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions: Download QR + Open UPI App */}
                  <div className="space-y-2">
                    {onDownloadQr && !isPreview && (qrImageSrc || upiPayUrl) && (
                      <button
                        type="button"
                        onClick={onDownloadQr}
                        disabled={isDownloadingQr}
                        className="hp-pay-outline-btn w-full min-h-[42px] py-2.5 px-4 border-[1.5px] border-[#ff2d2d] bg-white hover:bg-[#fff5f5] text-[#c8102e] rounded-[10px] font-semibold text-[13px] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                      >
                        <Download className="w-4 h-4" />
                        <span>{isDownloadingQr ? 'Downloading QR...' : 'Download QR'}</span>
                      </button>
                    )}

                    {upiPayUrl && (
                      <a
                        href={isPreview ? '#preview-upi' : upiPayUrl}
                        onClick={isPreview ? (e) => e.preventDefault() : undefined}
                        className="hp-pay-upi-cta w-full min-h-[42px] py-2.5 px-4 rounded-[10px] bg-gradient-to-br from-[#ff4d4d] to-[#c8102e] text-white font-semibold text-[13px] flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(200,16,46,0.28)] no-underline hover:brightness-105 transition"
                      >
                        <Smartphone className="w-4 h-4" />
                        <span>Pay via UPI App</span>
                      </a>
                    )}
                  </div>

                  {isMinimalLayout && enableUtrEntry && autoDetect !== false && !showMinimalUtr && (
                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        onClick={() => setShowMinimalUtr(true)}
                        className={`text-[11px] font-semibold underline cursor-pointer bg-transparent border-0 ${
                          isThemed ? 'hp-pay-card-sub' : 'text-[#8a8f98]'
                        }`}
                      >
                        Already paid? Enter UTR
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Right Column Wrapper (Timer card for Split Desktop + UTR Verification Card) */}
            {(isSplitLayout || (enableUtrEntry && (!isMinimalLayout || autoDetect === false || showMinimalUtr))) && (
              <div className="space-y-4">
                {isSplitLayout && (
                  <div className="hp-pay-card hp-pay-split-timer-card">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {status === 'active' && (
                          <span
                            aria-hidden="true"
                            className="inline-block w-2 h-2 rounded-full animate-pulse shrink-0"
                            style={{
                              backgroundColor: isLowTime
                                ? '#ff5c5c'
                                : isThemed
                                ? 'var(--hp-accent, #22c55e)'
                                : '#22c55e',
                            }}
                          />
                        )}
                        <span className={`text-[11px] uppercase tracking-[0.12em] font-bold ${isThemed ? 'hp-pay-card-sub' : 'text-[#7a828e]'}`}>
                          EXPIRES IN
                        </span>
                      </div>
                      <span
                        className={`text-[20px] font-bold tracking-[0.12em] tabular-nums ${
                          isLowTime ? 'hp-pay-timer-low' : isThemed ? '' : 'text-[#2a1a1c]'
                        }`}
                      >
                        {formatMmSs(secondsLeft)}
                      </span>
                    </div>
                  </div>
                )}

                {enableUtrEntry && (!isMinimalLayout || autoDetect === false || showMinimalUtr) && (
                  <div className="hp-pay-card">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[#c8102e] text-[11px] font-bold tracking-[0.09em] uppercase hp-pay-card-label">
                        <Receipt className="w-3.5 h-3.5" />
                        <span>{isTestMode ? 'TEST UTR SIMULATOR' : 'ALREADY PAID? ENTER UTR'}</span>
                      </div>
                      {isTestMode && onFillTestUtr && !isPreview && (
                        <button
                          type="button"
                          onClick={onFillTestUtr}
                          className="text-[11px] font-semibold text-[#c8102e] bg-[#fff0f1] hover:bg-[#ffe3e6] px-2.5 py-1 rounded-md border border-[#f5cfd3] cursor-pointer transition"
                        >
                          Fill Test UTR
                        </button>
                      )}
                    </div>

                    <div className="flex gap-2.5 mt-3">
                      <input
                        ref={utrInputRef}
                        type="text"
                        inputMode={isTestMode ? 'numeric' : 'text'}
                        value={utr}
                        onChange={isPreview ? undefined : onUtrChange}
                        readOnly={isPreview}
                        onKeyDown={(e) => {
                          if (!isPreview && e.key === 'Enter' && onVerifyUtr) {
                            onVerifyUtr();
                          }
                        }}
                        placeholder={isTestMode ? '000000000000' : 'UTR / Reference number'}
                        maxLength={30}
                        autoComplete="off"
                        disabled={!isPreview && (isVerifyingUtr || status !== 'active')}
                        className={`hp-pay-inp ${isShaking || verifyError ? 'is-err' : ''}`}
                      />
                      <button
                        type="button"
                        onClick={isPreview ? undefined : onVerifyUtr}
                        disabled={!isPreview && (isVerifyingUtr || status !== 'active')}
                        className="hp-pay-verify-btn shrink-0"
                      >
                        {isVerifyingUtr ? (
                          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <Check className="w-4 h-4 stroke-[2.5]" />
                            <span>Verify</span>
                          </>
                        )}
                      </button>
                    </div>

                    {verifyError && (
                      <p className="mt-2 text-[11.5px] font-medium text-[#e11d48]">
                        {verifyError}
                      </p>
                    )}

                    {!isMinimalLayout && (
                      <div className="mt-2.5 text-[11px] text-[#8f8a8c] flex items-center gap-1.5 hp-pay-card-sub">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#ff2d2d] shrink-0" />
                        <span>{utrHintText || 'Find UTR in your bank app transaction history'}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            </div>

            {/* Trust Strip, Support Line & Brand Footer */}
            <div className="w-full max-w-[820px] mx-auto mt-4">
              {!isMinimalLayout && (
                <div className={`flex justify-center items-center gap-4 text-[10.5px] my-2 flex-wrap ${isThemed ? 'hp-pay-card-sub' : 'text-[#7a828e]'}`}>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" style={{ color: isThemed ? 'var(--hp-accent)' : '#c8102e' }} />
                    <span>SSL Secured</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" style={{ color: isThemed ? 'var(--hp-accent)' : '#c8102e' }} />
                    <span>256-bit Encrypted</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" style={{ color: isThemed ? 'var(--hp-accent)' : '#c8102e' }} />
                    <span>UPI Verified</span>
                  </span>
                </div>
              )}

              {resolvedSupportLine && (
                <p className={`text-center text-[11px] mt-1 px-2 break-words ${isThemed ? 'hp-pay-card-sub' : 'text-[#7a828e]'}`}>
                  {resolvedSupportLine}
                </p>
              )}

              {resolvedFooterText && (
                <p className={`text-center text-[11px] mt-1 px-2 break-words ${isThemed ? 'hp-pay-card-sub' : 'text-[#7a828e]'}`}>
                  {resolvedFooterText}
                </p>
              )}

              {!shouldHideBranding && (
                <div className={`text-center text-[10.5px] mt-1 ${isThemed ? 'hp-pay-card-sub' : 'text-[#8a8f98]'}`}>
                  Powered by <span className={`font-semibold ${isThemed ? '' : 'text-[#5a4a4e]'}`}>{brandPoweredBy}</span>
                </div>
              )}
            </div>
          </main>
        </div>

        {/* Floating Contact Us Button (hidden when Test Action FAB occupies bottom-right) */}
        {!isLoading && status === 'active' && !isMinimalLayout && !(isTestMode && testActions && !isPreview) && (
          <button
            type="button"
            onClick={() => {
              if (!isPreview) setShowContactModal(true);
            }}
            className={`hp-pay-contact-fab ${isSheetOpen ? 'is-hidden' : ''}`}
          >
            <Headphones className="w-4 h-4" />
            <span>Contact Us</span>
          </button>
        )}

      </div>
    </div>
  );
};

export const PaymentFlowShell: React.FC<PaymentFlowShellProps> = (props) => {
  const templateId = props.theme?.template;
  if (templateId && templateId !== 'default') {
    const TemplateComp = TEMPLATE_COMPONENTS[templateId];
    if (TemplateComp) {
      return (
        <Suspense
          fallback={
            <div
              style={{
                position: props.isPreview ? 'relative' : 'fixed',
                inset: props.isPreview ? undefined : 0,
                minHeight: props.isPreview ? 560 : '100dvh',
                width: '100%',
                background: '#150d11',
              }}
            >
              <PayLoadingSplash isLoading />
            </div>
          }
        >
          <TemplateComp {...props} />
        </Suspense>
      );
    }
  }
  return <ClassicPaymentFlow {...props} />;
};

export default PaymentFlowShell;
