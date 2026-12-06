import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { BrandingObject, DEFAULT_BRANDING } from '../services/customize.service';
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

  testActions?: {
    loading: 'success' | 'failed' | 'cancelled' | null;
    onAction: (action: 'success' | 'failed' | 'cancelled') => void;
  };

  theme?: BrandingObject | null;
  isPreview?: boolean;
  isPreviewDesktop?: boolean;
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

interface ConfettiPiece {
  id: number;
  left: string;
  color: string;
  dx: string;
  rot: string;
  delay: string;
}

const CONFETTI_COLORS = ['#ff2d2d', '#c8102e', '#ff8080', '#ffd166', '#22c55e'];

const formatMmSs = (totalSec: number) => {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
};

export const PaymentFlowShell: React.FC<PaymentFlowShellProps> = ({
  merchantName,
  logoUrl,
  title,
  note,
  txnId,
  amountFormatted,
  hasUniqueAmount = false,
  uniqueAmountMessage,
  successSubtitle,
  expiresAt,
  serverTimeOffset = 0,
  defaultExpirySeconds = 480,
  brandPoweredBy = 'HamroPay',
  footerText,
  isTestMode = false,
  isEmbeddedQuery = false,
  upiPayUrl,
  qrImageSrc,
  autoDetect,
  supportEmail,
  supportPhone,

  isLoading,
  status,
  errorInfo,
  resultInfo,
  redirectCountdown,
  redirectUrl,

  enableUtrEntry = false,
  utr = '',
  onUtrChange,
  onFillTestUtr,
  onVerifyUtr,
  isVerifyingUtr = false,
  verifyError,
  utrErrorModal,
  onDismissUtrErrorModal,
  utrHintText,
  isShaking = false,

  testActions,

  theme,
  isPreview = false,
  isPreviewDesktop = false,
  hideBranding,
  paymentsLeftText,
  onContinueRedirect,

  onExpire,
  onDownloadQr,
  isDownloadingQr = false,
  onCancelConfirm,
  onRetryLoad,
  onPayAgain,
  isRetrying = false,
  onDone,
  doneLabel,
  toast,
}) => {
  const [logoError, setLogoError] = useState(false);
  const [qrImgError, setQrImgError] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showMinimalUtr, setShowMinimalUtr] = useState(false);
  const [cancelStep, setCancelStep] = useState<0 | 1 | 2 | 3>(0); // 0=idle, 1..3=cancelling steps
  const [isCancelFlowActive, setIsCancelFlowActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(defaultExpirySeconds);
  const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
  const [receiptDownloaded, setReceiptDownloaded] = useState(false);

  const effectiveTheme = theme || DEFAULT_BRANDING;
  const activeLayout = (effectiveTheme.layout || 'classic') as 'classic' | 'split' | 'minimal';
  const isMinimalLayout = activeLayout === 'minimal';
  const isSplitLayout = activeLayout === 'split';
  const isThemed = Boolean(
    theme &&
      (isPreview ||
        (theme.theme_id && theme.theme_id !== 'default') ||
        Boolean(theme.custom_color) ||
        (theme.shape && theme.shape !== 'round') ||
        (theme.font && theme.font !== 'modern') ||
        (theme.layout && theme.layout !== 'classic') ||
        (theme.pattern && theme.pattern !== 'none') ||
        (theme.button && theme.button !== 'gradient'))
  );
  const shouldHideBranding = Boolean(hideBranding ?? effectiveTheme.hide_branding);
  const resolvedBrandingTitle = effectiveTheme.title?.trim() || null;
  const resolvedHeading = resolvedBrandingTitle || (title && title !== merchantName ? title : null);
  const resolvedSuccessMsg = effectiveTheme.success_msg?.trim() || null;
  const resolvedSupportLine = effectiveTheme.support?.trim()
    ? /^need\s+help\??/i.test(effectiveTheme.support.trim())
      ? effectiveTheme.support.trim()
      : `Need help? ${effectiveTheme.support.trim()}`
    : null;
  const resolvedFooterText = (footerText ?? effectiveTheme.footer)?.trim() || null;

  const utrInputRef = useRef<HTMLInputElement | null>(null);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    setLogoError(false);
  }, [logoUrl]);

  useEffect(() => {
    setQrImgError(false);
  }, [qrImageSrc]);

  // Countdown clock (frozen in preview mode)
  useEffect(() => {
    if (isPreview) {
      setSecondsLeft(defaultExpirySeconds);
      return;
    }
    if (isLoading || status !== 'active') {
      if (status === 'expired') setSecondsLeft(0);
      return;
    }

    const computeRemaining = () => {
      if (expiresAt) {
        const expMs = Date.parse(expiresAt);
        if (!isNaN(expMs)) {
          return Math.max(0, Math.floor((expMs - (Date.now() + serverTimeOffset)) / 1000));
        }
      }
      return null;
    };

    const initial = computeRemaining();
    if (initial !== null) {
      setSecondsLeft(initial);
      if (initial <= 0) {
        onExpireRef.current();
        return;
      }
    } else {
      setSecondsLeft(defaultExpirySeconds);
    }

    const timer = setInterval(() => {
      if (expiresAt) {
        const rem = computeRemaining();
        if (rem !== null) {
          setSecondsLeft(rem);
          if (rem <= 0) {
            clearInterval(timer);
            onExpireRef.current();
          }
          return;
        }
      }
      setSecondsLeft((prev) => {
        const next = Math.max(0, prev - 1);
        if (next <= 0) {
          clearInterval(timer);
          onExpireRef.current();
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [expiresAt, serverTimeOffset, defaultExpirySeconds, isLoading, status, isPreview]);

  // Confetti pieces generated cleanly when paid
  const confettiPieces = useMemo<ConfettiPiece[]>(() => {
    if (status !== 'paid') return [];
    return Array.from({ length: 36 }).map((_, i) => ({
      id: i,
      left: `${30 + ((i * 19) % 40)}%`,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      dx: `${((i % 2 === 0 ? 1 : -1) * (35 + ((i * 23) % 130)))}px`,
      rot: `${((i % 2 === 0 ? 1 : -1) * (180 + ((i * 41) % 320)))}deg`,
      delay: `${(i % 7) * 0.04}s`,
    }));
  }, [status]);

  // Trigger animated 3-step cancel sheet then real API cancel
  const handleConfirmCancelFlow = async () => {
    setShowCancelModal(false);
    setIsCancelFlowActive(true);
    setCancelStep(1);

    const apiPromise = onCancelConfirm().catch(() => {});

    await new Promise((r) => setTimeout(r, 520));
    setCancelStep(2);
    await new Promise((r) => setTimeout(r, 520));
    setCancelStep(3);
    await Promise.all([apiPromise, new Promise((r) => setTimeout(r, 420))]);

    setIsCancelFlowActive(false);
    setCancelStep(0);
  };

  const isSheetOpen =
    isCancelFlowActive ||
    status === 'paid' ||
    status === 'failed' ||
    status === 'cancelled' ||
    status === 'expired' ||
    status === 'error';

  const isFullSheet =
    !isCancelFlowActive &&
    (status === 'paid' ||
      status === 'failed' ||
      status === 'cancelled' ||
      status === 'expired' ||
      status === 'error');

  const isLowTime = secondsLeft <= 60 && secondsLeft > 0 && status === 'active';
  const showPageBlur = isSheetOpen || showCancelModal || Boolean(utrErrorModal) || showContactModal;

  const displayAmountClean = (() => {
    const num = Number(amountFormatted);
    if (!isNaN(num) && Number.isInteger(num)) {
      return num.toFixed(2);
    }
    return amountFormatted;
  })();

  const cancelProgressWidth =
    cancelStep === 1 ? '33%' : cancelStep === 2 ? '68%' : cancelStep === 3 ? '100%' : '0%';

  const resolvedDoneLabel =
    doneLabel || (redirectUrl ? 'Continue' : 'OK');

  const resolvedReason =
    resultInfo?.reason ||
    (status === 'cancelled'
      ? 'Cancelled by user'
      : status === 'expired'
      ? 'Payment session expired'
      : errorInfo?.message || 'Payment could not be completed');

  const handleDownloadReceipt = async () => {
    if (isDownloadingReceipt) return;
    setIsDownloadingReceipt(true);
    try {
      const width = 840;
      const height = 980;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const drawRoundRect = (
        x: number,
        y: number,
        w: number,
        h: number,
        r: number
      ) => {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
      };

      const fitText = (text: string, maxWidth: number) => {
        if (ctx.measureText(text).width <= maxWidth) return text;
        let trimmed = text;
        while (trimmed.length > 3 && ctx.measureText(trimmed + '...').width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        return trimmed + '...';
      };

      const isPaid = status === 'paid';
      const accentColor = isPaid ? '#22c55e' : '#e11d48';
      const valueColor = isPaid ? '#6ee7a0' : '#ff6b6b';
      const statusLabel = isPaid
        ? 'Confirmed'
        : status === 'cancelled'
        ? 'Cancelled'
        : status === 'expired'
        ? 'Expired'
        : 'Failed';
      const headingText = isPaid
        ? 'Payment Successful'
        : status === 'cancelled'
        ? 'Payment Cancelled'
        : status === 'expired'
        ? 'Payment Expired'
        : errorInfo?.title || 'Payment Failed';

      // Outer backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#160b10');
      bgGrad.addColorStop(1, '#221218');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Card container
      const cx = 42;
      const cy = 40;
      const cw = 756;
      const ch = 900;
      drawRoundRect(cx, cy, cw, ch, 28);
      ctx.fillStyle = '#24141a';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.stroke();

      // Header band clipped to card top
      ctx.save();
      drawRoundRect(cx, cy, cw, ch, 28);
      ctx.clip();
      ctx.fillStyle = '#1a1216';
      ctx.fillRect(cx, cy, cw, 96);
      ctx.fillStyle = '#ff2d2d';
      ctx.fillRect(cx, cy + 93, cw, 3);
      ctx.restore();

      // Merchant monogram badge
      const badgeGrad = ctx.createLinearGradient(cx + 32, cy + 24, cx + 80, cy + 72);
      badgeGrad.addColorStop(0, '#ff4d4d');
      badgeGrad.addColorStop(1, '#c8102e');
      drawRoundRect(cx + 32, cy + 24, 48, 48, 12);
      ctx.fillStyle = badgeGrad;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 22px Poppins, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((merchantName || 'H').charAt(0).toUpperCase(), cx + 56, cy + 49);

      // Merchant title & verified text
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 20px Poppins, system-ui, sans-serif';
      ctx.fillText(fitText(merchantName || 'Merchant', 360), cx + 96, cy + 44);
      ctx.fillStyle = '#ffb3b3';
      ctx.font = '500 13px Poppins, system-ui, sans-serif';
      ctx.fillText('Verified Merchant', cx + 96, cy + 67);

      // PAYMENT RECEIPT pill
      drawRoundRect(cx + cw - 190, cy + 31, 158, 34, 10);
      ctx.fillStyle = 'rgba(255, 45, 45, 0.16)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 45, 45, 0.35)';
      ctx.stroke();
      ctx.fillStyle = '#ffb3b3';
      ctx.font = '700 12px Poppins, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAYMENT RECEIPT', cx + cw - 111, cy + 49);

      // Status icon circle
      const iconX = width / 2;
      const iconY = 202;
      ctx.beginPath();
      ctx.arc(iconX, iconY, 54, 0, Math.PI * 2);
      ctx.fillStyle = isPaid ? 'rgba(34, 197, 94, 0.16)' : 'rgba(225, 29, 72, 0.16)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(iconX, iconY, 38, 0, Math.PI * 2);
      ctx.fillStyle = accentColor;
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (isPaid) {
        ctx.moveTo(iconX - 15, iconY + 1);
        ctx.lineTo(iconX - 4, iconY + 12);
        ctx.lineTo(iconX + 16, iconY - 10);
      } else {
        ctx.moveTo(iconX - 12, iconY - 12);
        ctx.lineTo(iconX + 12, iconY + 12);
        ctx.moveTo(iconX + 12, iconY - 12);
        ctx.lineTo(iconX - 12, iconY + 12);
      }
      ctx.stroke();

      // Heading & timestamp
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 28px Poppins, system-ui, sans-serif';
      ctx.fillText(headingText, width / 2, 290);

      const nowStr = new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      ctx.fillStyle = '#cbb6bb';
      ctx.font = '400 15px Poppins, system-ui, sans-serif';
      ctx.fillText(isTestMode ? `${nowStr}  •  Test Mode` : nowStr, width / 2, 320);

      // Amount
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 54px Poppins, system-ui, sans-serif';
      ctx.fillText(`₹${displayAmountClean}`, width / 2, 392);

      // Perforated divider + side cutouts
      const divY = 434;
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 28, divY);
      ctx.lineTo(cx + cw - 28, divY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#1b0e14';
      ctx.beginPath();
      ctx.arc(cx, divY, 16, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + cw, divY, 16, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.fill();

      // Details card
      const bx = 78;
      const by = 468;
      const bw = 684;
      const bh = 320;
      drawRoundRect(bx, by, bw, bh, 20);
      ctx.fillStyle = '#2e1820';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.stroke();

      const resolvedTxnId = resultInfo?.orderId || resultInfo?.txnId || txnId || '—';
      const rows: Array<{ label: string; value: string; highlight?: boolean; mono?: boolean }> = [
        { label: 'TXN ID', value: resolvedTxnId, highlight: true, mono: true },
        { label: 'Status', value: statusLabel, highlight: true },
        isPaid
          ? { label: 'UTR / Ref', value: resultInfo?.utr || utr || 'Verified', highlight: true, mono: true }
          : { label: 'Reason', value: resolvedReason, highlight: true },
        { label: 'Merchant', value: merchantName || '—', highlight: true },
        { label: 'Amount', value: `₹${displayAmountClean}`, highlight: true },
      ];

      const rowH = bh / rows.length;
      rows.forEach((row, idx) => {
        const ry = by + idx * rowH;
        if (idx > 0) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bx + 24, ry);
          ctx.lineTo(bx + bw - 24, ry);
          ctx.stroke();
        }
        const textY = ry + rowH / 2 + 6;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#9b8490';
        ctx.font = '500 16px Poppins, system-ui, sans-serif';
        ctx.fillText(row.label, bx + 26, textY);

        ctx.textAlign = 'right';
        ctx.fillStyle = row.highlight ? valueColor : '#ffffff';
        ctx.font = row.mono
          ? '600 15.5px ui-monospace, SFMono-Regular, Menlo, monospace'
          : '600 16px Poppins, system-ui, sans-serif';
        ctx.fillText(fitText(row.value, bw - 210), bx + bw - 26, textY);
      });

      // Footer
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9b8490';
      ctx.font = '500 13px Poppins, system-ui, sans-serif';
      ctx.fillText('SSL Secured   •   256-bit Encrypted   •   UPI Verified', width / 2, 845);

      if (!shouldHideBranding) {
        ctx.fillStyle = '#cbb6bb';
        ctx.font = '600 14.5px Poppins, system-ui, sans-serif';
        ctx.fillText(`Powered by ${brandPoweredBy}`, width / 2, 882);
      }

      const safeFileId = String(resolvedTxnId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'payment';
      const fileName = `receipt-${safeFileId}.png`;

      const triggerDownload = (url: string, revokeAfter: boolean) => {
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        if (revokeAfter) {
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
      };

      await new Promise<void>((resolve) => {
        if (canvas.toBlob) {
          canvas.toBlob((blob) => {
            if (blob) {
              triggerDownload(URL.createObjectURL(blob), true);
            } else {
              triggerDownload(canvas.toDataURL('image/png'), false);
            }
            resolve();
          }, 'image/png');
        } else {
          triggerDownload(canvas.toDataURL('image/png'), false);
          resolve();
        }
      });

      setReceiptDownloaded(true);
      setTimeout(() => setReceiptDownloaded(false), 2200);
    } finally {
      setIsDownloadingReceipt(false);
    }
  };

  const appShellClass = isEmbeddedQuery
    ? 'hp-pay-shell hp-pay-embedded'
    : 'hp-pay-shell';

  const stageStyle = (
    theme?.vars || isThemed || isPreview
      ? {
          ...(effectiveTheme.vars || {}),
          ...(isPreview ? { minHeight: '560px', height: 'auto' } : {}),
        }
      : undefined
  ) as React.CSSProperties | undefined;

  return (
    <div
      className={`hp-pay-stage ${isThemed ? 'is-themed' : ''} ${isPreview ? 'is-preview' : ''} ${
        isPreviewDesktop ? 'is-preview-desktop' : ''
      } is-layout-${activeLayout}`}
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
          background: var(--hp-bg);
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
        .hp-pay-split-timer-card {
          display: none;
        }
        @media (min-width: 900px) {
          .hp-pay-stage.is-layout-split .hp-pay-hero-timer-wrap {
            display: none;
          }
          .hp-pay-stage.is-layout-split .hp-pay-split-timer-card {
            display: block;
          }
          .hp-pay-stage.is-layout-split .hp-pay-split-grid {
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
          min-height: 560px;
          height: auto;
        }
        .hp-pay-stage.is-preview .hp-pay-shell {
          height: auto;
          min-height: 560px;
        }
        .hp-pay-stage.is-preview .hp-pay-page {
          position: relative;
          inset: auto;
          overflow-y: visible;
        }
        .hp-pay-stage.is-preview .hp-pay-body {
          padding-bottom: 68px;
        }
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
        {/* Confetti burst when paid */}
        {status === 'paid' &&
          confettiPieces.map((c) => (
            <div
              key={c.id}
              className="hp-pay-confetti"
              style={
                {
                  left: c.left,
                  background: c.color,
                  animationDelay: c.delay,
                  '--dx': c.dx,
                  '--r': c.rot,
                } as React.CSSProperties
              }
            />
          ))}

        {/* 1. Verifying / Initial Splash Loader */}
        <div className={`hp-pay-splash ${isLoading ? 'is-on' : ''}`}>
          <div className="hp-pay-spin">
            <svg viewBox="0 0 62 62" className="w-full h-full overflow-visible block">
              <circle className="trk" cx="31" cy="31" r="29.5" pathLength="188" />
              <circle className="arc" cx="31" cy="31" r="29.5" pathLength="188" />
            </svg>
          </div>
          <p className="relative m-0 text-[#ff3b3b] font-medium text-[15.5px] tracking-wide">
            Loading checkout<s className="hp-pay-dot">.</s>
            <s className="hp-pay-dot">.</s>
            <s className="hp-pay-dot">.</s>
          </p>
        </div>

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
                <div className="mt-2.5 mb-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/10 text-[11px] font-mono tracking-wide">
                  <span>#</span>
                  <span className="truncate max-w-[280px]">{txnId}</span>
                </div>
              )}

              {!isMinimalLayout && paymentsLeftText && (
                <div className="mt-1.5">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10.5px] font-semibold">
                    {paymentsLeftText}
                  </span>
                </div>
              )}

              <div className="mt-1 text-[50px] sm:text-[52px] font-bold tracking-tight leading-[1.12] tabular-nums">
                <span className="text-[25px] font-semibold mr-0.5 opacity-90">₹</span>
                {displayAmountClean}
              </div>

              {!isMinimalLayout && hasUniqueAmount && !isTestMode && (
                <div className="mt-2 mx-auto max-w-[340px] px-3 py-1.5 rounded-lg bg-[#ff2d2d]/20 border border-[#ff2d2d]/40 text-[11px] font-medium text-[#ffd6d6]">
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
                  : ((isTestMode && testActions) || !isTestMode) && enableUtrEntry
                  ? 'max-w-[820px] md:grid-cols-2'
                  : 'max-w-[460px]'
              }`}
            >
            {/* Test Mode Simulator Controls (Developer API Orders) */}
            {isTestMode && testActions ? (
              <div className="hp-pay-card">
                <div className="flex items-center justify-center gap-1.5 text-[#c8102e] text-[11px] font-bold tracking-[0.1em] uppercase">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>TEST SIMULATOR ACTIONS</span>
                </div>
                <p className="text-center text-[#7a828e] text-[12px] mt-1.5 mb-4">
                  Simulate an instant payment outcome for this test order
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={testActions.loading !== null}
                    onClick={() => testActions.onAction('success')}
                    className="min-h-[44px] px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    {testActions.loading === 'success' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Success</span>
                  </button>
                  <button
                    type="button"
                    disabled={testActions.loading !== null}
                    onClick={() => testActions.onAction('failed')}
                    className="min-h-[44px] px-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    {testActions.loading === 'failed' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <X className="w-3.5 h-3.5" />
                    )}
                    <span>Failed</span>
                  </button>
                  <button
                    type="button"
                    disabled={testActions.loading !== null}
                    onClick={() => testActions.onAction('cancelled')}
                    className="min-h-[44px] px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    {testActions.loading === 'cancelled' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <X className="w-3.5 h-3.5" />
                    )}
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            ) : (
              !isTestMode && (
                /* Live QR & UPI Card */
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
                      ) : upiPayUrl ? (
                        <QRCodeSVG
                          value={upiPayUrl}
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
                        className="w-full min-h-[42px] py-2.5 px-4 border-[1.5px] border-[#ff2d2d] bg-white hover:bg-[#fff5f5] text-[#c8102e] rounded-[10px] font-semibold text-[13px] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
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
              )
            )}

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

        {/* Floating Contact Us Button */}
        {!isLoading && status === 'active' && !isMinimalLayout && (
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

        {/* Modal: Invalid UTR */}
        {utrErrorModal && (
          <div
            className="hp-pay-mask"
            onClick={() => {
              onDismissUtrErrorModal?.();
              setTimeout(() => utrInputRef.current?.focus(), 60);
            }}
          >
            <div className="hp-pay-modal text-center" onClick={(e) => e.stopPropagation()}>
              <div className="w-12 h-12 rounded-full border-2 border-[#e11d48] text-[#e11d48] mx-auto mb-3.5 flex items-center justify-center">
                <X className="w-5 h-5 stroke-[2.5]" />
              </div>
              <h3 className="m-0 mb-2 text-[20px] font-bold text-[#2a1a1c]">Invalid UTR</h3>
              <p className="m-0 mb-5 text-[14px] text-[#7a828e] leading-relaxed">
                {utrErrorModal}
              </p>
              <button
                type="button"
                onClick={() => {
                  onDismissUtrErrorModal?.();
                  setTimeout(() => utrInputRef.current?.focus(), 60);
                }}
                className="w-full min-h-[44px] py-3 rounded-[10px] bg-[#c8102e] text-white font-semibold text-[14px] shadow-[0_6px_16px_rgba(200,16,46,0.34)] border-0 cursor-pointer active:scale-[0.98] transition"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Modal: Cancel Payment Confirmation */}
        {showCancelModal && (
          <div className="hp-pay-mask" onClick={() => setShowCancelModal(false)}>
            <div className="hp-pay-modal text-left" onClick={(e) => e.stopPropagation()}>
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#ff5252] to-[#c8102e] text-white mx-auto mb-3.5 flex items-center justify-center shadow-[0_6px_18px_rgba(200,16,46,0.35)]">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="m-0 mb-2 text-[20px] font-bold text-[#2a1a1c] text-center">
                Cancel Payment?
              </h3>
              <p className="m-0 mb-5 text-[14px] text-[#7a828e] leading-relaxed">
                Are you sure you want to cancel this payment? If you already paid, keep your UTR and contact the merchant.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="flex-1 min-h-[44px] py-3 rounded-[10px] bg-[#f3f4f6] text-[#444] border border-[#e5e7eb] font-semibold text-[14px] cursor-pointer active:scale-[0.98] transition"
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancelFlow}
                  className="flex-1 min-h-[44px] py-3 rounded-[10px] bg-[#c8102e] text-white font-semibold text-[14px] shadow-[0_6px_16px_rgba(200,16,46,0.35)] border-0 cursor-pointer active:scale-[0.98] transition"
                >
                  Yes, Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Contact Merchant / Support */}
        {showContactModal && (
          <div className="hp-pay-mask" onClick={() => setShowContactModal(false)}>
            <div className="hp-pay-modal text-left" onClick={(e) => e.stopPropagation()}>
              <div className="w-12 h-12 rounded-full bg-[#fff0f1] border border-[#f5cfd3] text-[#c8102e] mx-auto mb-3 flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <h3 className="m-0 mb-1 text-[18px] font-bold text-[#2a1a1c] text-center">
                Payment Support
              </h3>
              <p className="m-0 mb-4 text-[12.5px] text-[#7a828e] text-center">
                Share your transaction reference if money was debited.
              </p>
              <div className="rounded-xl bg-[#fdf7f8] border border-[#f2dce0] p-3.5 space-y-2.5 text-[12.5px] mb-4">
                <div className="flex justify-between gap-2">
                  <span className="text-[#8a8f98]">Merchant</span>
                  <span className="font-semibold text-[#2a1a1c] truncate max-w-[190px]">{merchantName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8a8f98]">Reference ID</span>
                  <span className="font-mono font-semibold text-[#2a1a1c] truncate max-w-[190px]">{txnId}</span>
                </div>
                {supportEmail && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#8a8f98]">Email</span>
                    <a href={`mailto:${supportEmail}`} className="font-semibold text-[#c8102e] truncate max-w-[190px]">
                      {supportEmail}
                    </a>
                  </div>
                )}
                {supportPhone && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#8a8f98]">Phone</span>
                    <a href={`tel:${supportPhone}`} className="font-semibold text-[#c8102e] truncate max-w-[190px]">
                      {supportPhone}
                    </a>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowContactModal(false)}
                className="w-full min-h-[44px] py-3 rounded-[10px] bg-[#c8102e] text-white font-semibold text-[14px] border-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Animated Slide-up Bottom Sheet (Cancelling / Failed / Expired / Error / Paid) */}
        <div className={`hp-pay-sheet ${isSheetOpen ? 'is-on' : ''} ${isFullSheet ? 'is-full' : ''}`}>
          <div className="w-11 h-1 rounded-full bg-white/25 mb-auto shrink-0" />

          {/* Pane A: Cancelling Progress */}
          {isCancelFlowActive && (
            <div className="my-auto w-full max-w-[440px] mx-auto flex flex-col items-center text-center">
              <div className="hp-pay-orb">
                <div className="hp-pay-orb-glow" />
                <div className="hp-pay-orb-inner" />
              </div>
              <h2 className="text-[21px] font-bold text-[#ff2d2d] m-0">Cancelling Payment</h2>
              <p className="mt-2.5 text-[13.5px] text-[#9b8490] m-0">
                Processing your cancellation request
              </p>

              <div className="flex justify-between w-full mt-8 px-2">
                {[
                  { id: 1, label: 'Encrypting', Icon: Lock },
                  { id: 2, label: 'Verifying', Icon: ShieldCheck },
                  { id: 3, label: 'Confirming', Icon: Check },
                ].map(({ id, label, Icon }) => {
                  const active = cancelStep === id;
                  const done = cancelStep > id;
                  return (
                    <div
                      key={id}
                      className={`flex-1 flex flex-col items-center gap-1.5 text-[11px] transition-colors duration-300 ${
                        active ? 'text-[#ff2d2d]' : done ? 'text-[#d99a9a]' : 'text-[#7d6b74]'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                          active
                            ? 'bg-[#ff2d2d]/25 text-[#ff5c5c] shadow-[0_0_14px_rgba(255,45,45,0.4)]'
                            : done
                            ? 'bg-[#ff2d2d]/15 text-[#f2a7a7]'
                            : 'bg-white/10 text-[#7d6b74]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="w-[calc(100%-16px)] h-1 rounded-full bg-white/10 mt-3.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#c8102e] to-[#ff6b6b] transition-all duration-500 ease-out"
                  style={{ width: cancelProgressWidth }}
                />
              </div>

              <div className="flex items-center gap-1.5 mt-5 text-[12px] text-[#8b7480]">
                <span className="hp-pay-bounce-dot" />
                <span className="hp-pay-bounce-dot" />
                <span className="hp-pay-bounce-dot" />
                <span className="ml-1">Finalizing cancellation...</span>
              </div>
            </div>
          )}

          {/* Pane B: Failed / Cancelled / Expired / Error */}
          {!isCancelFlowActive &&
            (status === 'failed' || status === 'cancelled' || status === 'expired' || status === 'error') && (
              <div className="my-auto w-full max-w-[440px] mx-auto flex flex-col items-center text-center py-4">
                <div className="hp-pay-badge is-fail">
                  <svg viewBox="0 0 24 24">
                    <path d="M6 6l12 12" />
                    <path d="M18 6L6 18" />
                  </svg>
                </div>

                <h2 className="text-[21px] font-bold text-white m-0">
                  {status === 'cancelled'
                    ? 'Payment Cancelled'
                    : status === 'expired'
                    ? 'Payment Expired'
                    : errorInfo?.title || 'Payment Failed'}
                </h2>

                <div className="w-full mt-7 rounded-2xl bg-[#2e1820] border border-white/10 px-4 py-1.5 text-left">
                  <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] border-b border-white/10 gap-3">
                    <span>TXN ID</span>
                    <b className="text-[#ff6b6b] font-semibold font-mono text-[12.5px] truncate max-w-[200px]">
                      {resultInfo?.orderId || resultInfo?.txnId || txnId || '—'}
                    </b>
                  </div>
                  <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] border-b border-white/10 gap-3">
                    <span>Reason</span>
                    <b className="text-[#ff6b6b] font-semibold text-[12.5px] text-right max-w-[210px]">
                      {resolvedReason}
                    </b>
                  </div>
                  {resultInfo?.utr && (
                    <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] border-b border-white/10 gap-3">
                      <span>UTR</span>
                      <b className="text-[#ff6b6b] font-semibold font-mono text-[12.5px] truncate max-w-[200px]">
                        {resultInfo.utr}
                      </b>
                    </div>
                  )}
                  <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] gap-3">
                    <span>Amount</span>
                    <b className="text-[#ff6b6b] font-semibold text-[13.5px] tabular-nums">
                      ₹{displayAmountClean}
                    </b>
                  </div>
                </div>

                <div className="w-full mt-4 space-y-2.5">
                  {onPayAgain && status !== 'error' && (
                    <button
                      type="button"
                      disabled={isRetrying}
                      onClick={onPayAgain}
                      className="hp-pay-primary-btn w-full min-h-[48px] py-3.5 rounded-xl bg-gradient-to-br from-[#ff5252] to-[#c8102e] text-white font-bold text-[15px] shadow-[0_8px_22px_rgba(200,16,46,0.35)] border-0 cursor-pointer active:scale-[0.98] transition disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      {isRetrying && <RefreshCw className="w-4 h-4 animate-spin" />}
                      <span>{isRetrying ? 'Creating Order...' : 'Try Again'}</span>
                    </button>
                  )}
                  {status === 'error' && errorInfo?.canRetry && onRetryLoad && (
                    <button
                      type="button"
                      onClick={onRetryLoad}
                      className="hp-pay-primary-btn w-full min-h-[48px] py-3.5 rounded-xl bg-gradient-to-br from-[#ff5252] to-[#c8102e] text-white font-bold text-[15px] shadow-[0_8px_22px_rgba(200,16,46,0.35)] border-0 cursor-pointer active:scale-[0.98] transition"
                    >
                      Retry Payment
                    </button>
                  )}
                  {(status !== 'error' || Boolean(resultInfo?.orderId || resultInfo?.txnId || txnId)) && (
                    <div style={{ opacity: 0, animation: 'hpPayRise 0.45s 0.78s forwards' }}>
                      <button
                        type="button"
                        disabled={isDownloadingReceipt}
                        onClick={handleDownloadReceipt}
                        className="w-full min-h-[46px] py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 font-semibold text-[14px] cursor-pointer active:scale-[0.98] transition disabled:opacity-60 flex items-center justify-center gap-2"
                      >
                        {receiptDownloaded ? (
                          <>
                            <Check className="w-4 h-4 text-[#6ee7a0]" />
                            <span className="text-[#6ee7a0]">Receipt Downloaded</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4" />
                            <span>{isDownloadingReceipt ? 'Generating PNG...' : 'Download Receipt'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                  {!isEmbeddedQuery && onDone && (
                    <button
                      type="button"
                      onClick={onDone}
                      className={`w-full min-h-[48px] py-3.5 rounded-xl font-bold text-[14px] cursor-pointer active:scale-[0.98] transition ${
                        (onPayAgain && status !== 'error') || (status === 'error' && errorInfo?.canRetry)
                          ? 'bg-white/10 text-white border border-white/15 hover:bg-white/15'
                          : 'bg-gradient-to-br from-[#ff5252] to-[#c8102e] text-white border-0 shadow-[0_8px_22px_rgba(200,16,46,0.35)]'
                      }`}
                    >
                      {doneLabel || 'Return Home'}
                    </button>
                  )}
                </div>
              </div>
            )}

          {/* Pane C: Payment Successful */}
          {!isCancelFlowActive && status === 'paid' && (
            <div className="my-auto w-full max-w-[440px] mx-auto flex flex-col items-center text-center py-4">
              <div className="hp-pay-badge is-ok">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </div>

              <h2 className="text-[21px] font-bold text-white m-0">Payment Successful</h2>
              {resolvedSuccessMsg && (
                <p className="mt-1.5 text-[13.5px] font-medium text-[#e2f7eb] m-0 max-w-[340px] leading-snug break-words">
                  {resolvedSuccessMsg}
                </p>
              )}
              {successSubtitle && (
                <p className="mt-1.5 text-[13px] text-[#cbb6bb] m-0">
                  {successSubtitle}
                </p>
              )}
              {isTestMode && (
                <div className="mt-2 px-3 py-1 rounded-md bg-amber-500/20 border border-amber-400/35 text-amber-200 text-[11px] font-semibold">
                  Test Simulator Payment (No real money moved)
                </div>
              )}

              <div className="w-full mt-7 rounded-2xl bg-[#2e1820] border border-white/10 px-4 py-1.5 text-left">
                <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] border-b border-white/10 gap-3">
                  <span>TXN ID</span>
                  <b className="text-[#6ee7a0] font-semibold font-mono text-[12.5px] truncate max-w-[200px]">
                    {resultInfo?.orderId || resultInfo?.txnId || txnId || '—'}
                  </b>
                </div>
                <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] border-b border-white/10 gap-3">
                  <span>UTR</span>
                  <b className="text-[#6ee7a0] font-semibold font-mono text-[12.5px] truncate max-w-[200px]">
                    {resultInfo?.utr || utr || 'Verified'}
                  </b>
                </div>
                <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] border-b border-white/10 gap-3">
                  <span>Merchant</span>
                  <b className="text-[#6ee7a0] font-semibold text-[13px] truncate max-w-[200px]">
                    {merchantName}
                  </b>
                </div>
                <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] gap-3">
                  <span>Amount</span>
                  <b className="text-[#6ee7a0] font-semibold text-[14px] tabular-nums">
                    ₹{displayAmountClean}
                  </b>
                </div>
              </div>

              <div className="w-full mt-4" style={{ opacity: 0, animation: 'hpPayRise 0.45s 0.78s forwards' }}>
                <button
                  type="button"
                  disabled={isDownloadingReceipt}
                  onClick={handleDownloadReceipt}
                  className="w-full min-h-[46px] py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 font-semibold text-[14px] cursor-pointer active:scale-[0.98] transition disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {receiptDownloaded ? (
                    <>
                      <Check className="w-4 h-4 text-[#6ee7a0]" />
                      <span className="text-[#6ee7a0]">Receipt Downloaded</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>{isDownloadingReceipt ? 'Generating PNG...' : 'Download Receipt'}</span>
                    </>
                  )}
                </button>
              </div>

              {!isEmbeddedQuery && redirectCountdown !== null && redirectCountdown !== undefined && redirectCountdown > 0 && (
                <div className="w-full mt-3 p-3.5 rounded-xl bg-[#2e1820] text-white text-[13.5px] font-medium">
                  Redirecting in <b className="text-[#ff6b6b] font-bold tabular-nums">{redirectCountdown}</b> seconds...
                </div>
              )}

              {isEmbeddedQuery ? (
                <div className="w-full mt-3 p-3.5 rounded-xl bg-[#2e1820] text-[#cbd5e1] text-[13px] font-medium">
                  Payment confirmed. Returning to merchant page...
                </div>
              ) : (
                (redirectUrl ? (onContinueRedirect || onDone) : onDone) && (
                  <button
                    type="button"
                    onClick={redirectUrl ? (onContinueRedirect || onDone) : onDone}
                    className="hp-pay-primary-btn w-full min-h-[48px] mt-3 py-3.5 rounded-xl bg-gradient-to-br from-[#ff5252] to-[#c8102e] text-white font-bold text-[15px] shadow-[0_8px_22px_rgba(200,16,46,0.35)] border-0 cursor-pointer active:scale-[0.98] transition"
                  >
                    {redirectUrl ? 'Continue' : resolvedDoneLabel}
                  </button>
                )
              )}
            </div>
          )}

          <div className="mb-auto" />
        </div>

        {/* Toast Banner */}
        {toast?.show && (
          <div
            className={`absolute top-[74px] left-1/2 -translate-x-1/2 z-[55] px-4 py-2 rounded-xl shadow-xl text-[12px] font-semibold flex items-center gap-2 whitespace-nowrap max-w-[90%] truncate ${
              toast.type === 'error'
                ? 'bg-[#2b1018] text-[#ffb4c2] border border-[#ff2d2d]/40'
                : toast.type === 'success'
                ? 'bg-[#0f291e] text-[#6ee7a0] border border-[#22c55e]/40'
                : 'bg-[#1a1216] text-white border border-white/15'
            }`}
          >
            {toast.type === 'error' ? (
              <X className="w-3.5 h-3.5 text-[#ff4d4d] shrink-0" />
            ) : (
              <Check className="w-3.5 h-3.5 text-[#22c55e] shrink-0" />
            )}
            <span className="truncate">{toast.msg}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentFlowShell;
