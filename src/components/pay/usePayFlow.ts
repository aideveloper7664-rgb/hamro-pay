import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_BRANDING } from '../../services/customize.service';
import type { PaymentFlowShellProps, TestActionKind } from '../PaymentFlowShell';

export interface ConfettiPiece {
  id: number;
  left: string;
  color: string;
  dx: string;
  rot: string;
  delay: string;
}

const CONFETTI_COLORS = ['#ff2d2d', '#c8102e', '#ff8080', '#ffd166', '#22c55e'];

export const formatMmSs = (totalSec: number): string => {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
};

export function splitAmountParts(amountFormatted: string): {
  clean: string;
  whole: string;
  dec: string;
} {
  const raw = String(amountFormatted ?? '0').trim();
  const num = Number(raw);
  const clean =
    !isNaN(num) && Number.isInteger(num) ? num.toFixed(2) : raw;
  const dotIdx = clean.indexOf('.');
  if (dotIdx === -1) {
    return { clean, whole: clean, dec: '' };
  }
  return {
    clean,
    whole: clean.slice(0, dotIdx),
    dec: clean.slice(dotIdx),
  };
}

export function usePayFlow(
  props: PaymentFlowShellProps,
  options?: { skipPaidOverlay?: boolean },
) {
  const skipPaidOverlay = Boolean(options?.skipPaidOverlay);
  const {
    merchantName,
    logoUrl,
    title,
    txnId,
    amountFormatted,
    expiresAt,
    serverTimeOffset = 0,
    defaultExpirySeconds = 480,
    brandPoweredBy = 'HamroPay',
    footerText,
    isTestMode = false,
    qrImageSrc,
    isLoading,
    status,
    previewStep,
    errorInfo,
    resultInfo,
    redirectUrl,
    utr = '',
    theme,
    isPreview = false,
    hideBranding,
    onExpire,
    onCancelConfirm,
    onDone,
    doneLabel,
  } = props;

  const isVerifyingStep = previewStep === 'verifying';
  const effectiveStatus: PaymentFlowShellProps['status'] =
    previewStep === 'cancelled'
      ? 'cancelled'
      : previewStep === 'failed'
      ? 'failed'
      : previewStep === 'expired'
      ? 'expired'
      : previewStep === 'success' || previewStep === 'link'
      ? 'paid'
      : previewStep === 'intro' || previewStep === 'pay' || previewStep === 'verifying'
      ? 'active'
      : status;

  const [logoError, setLogoError] = useState(false);
  const [qrImgError, setQrImgError] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showMinimalUtr, setShowMinimalUtr] = useState(false);
  const [cancelStep, setCancelStep] = useState<0 | 1 | 2 | 3>(0);
  const [isCancelFlowActive, setIsCancelFlowActive] = useState(false);
  const [testMenuOpen, setTestMenuOpen] = useState(false);
  const [activeTestProcess, setActiveTestProcess] = useState<TestActionKind | null>(null);
  const [testProcessStep, setTestProcessStep] = useState<0 | 1 | 2 | 3>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(defaultExpirySeconds);
  const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
  const [receiptDownloaded, setReceiptDownloaded] = useState(false);

  const effectiveTheme = theme || DEFAULT_BRANDING;
  const activeLayout = (effectiveTheme.layout || 'classic') as
    | 'classic'
    | 'split'
    | 'minimal';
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

  const shouldHideBranding = Boolean(
    hideBranding ?? effectiveTheme.hide_branding
  );
  const resolvedBrandingTitle = effectiveTheme.title?.trim() || null;
  const resolvedHeading =
    resolvedBrandingTitle ||
    (title && title !== merchantName ? title : null);
  const resolvedSuccessMsg = effectiveTheme.success_msg?.trim() || null;
  const resolvedSupportLine = effectiveTheme.support?.trim()
    ? /^need\s+help\??/i.test(effectiveTheme.support.trim())
      ? effectiveTheme.support.trim()
      : `Need help? ${effectiveTheme.support.trim()}`
    : null;
  const resolvedFooterText =
    (footerText ?? effectiveTheme.footer)?.trim() || null;

  const utrInputRef = useRef<HTMLInputElement | null>(null);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    setLogoError(false);
  }, [logoUrl]);

  useEffect(() => {
    setQrImgError(false);
  }, [qrImageSrc]);

  useEffect(() => {
    if (isPreview) {
      setSecondsLeft(defaultExpirySeconds);
      return;
    }
    if (isLoading || effectiveStatus !== 'active') {
      if (effectiveStatus === 'expired') setSecondsLeft(0);
      return;
    }

    const computeRemaining = () => {
      if (expiresAt) {
        const expMs = Date.parse(expiresAt);
        if (!isNaN(expMs)) {
          return Math.max(
            0,
            Math.floor((expMs - (Date.now() + serverTimeOffset)) / 1000)
          );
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
  }, [
    expiresAt,
    serverTimeOffset,
    defaultExpirySeconds,
    isLoading,
    effectiveStatus,
    isPreview,
  ]);

  const confettiPieces = useMemo<ConfettiPiece[]>(() => {
    if (effectiveStatus !== 'paid') return [];
    return Array.from({ length: 36 }).map((_, i) => ({
      id: i,
      left: `${30 + ((i * 19) % 40)}%`,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      dx: `${(i % 2 === 0 ? 1 : -1) * (35 + ((i * 23) % 130))}px`,
      rot: `${(i % 2 === 0 ? 1 : -1) * (180 + ((i * 41) % 320))}deg`,
      delay: `${(i % 7) * 0.04}s`,
    }));
  }, [effectiveStatus]);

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

  const handleTriggerTestAction = async (action: TestActionKind) => {
    if (isPreview || !props.testActions || activeTestProcess !== null) return;
    setTestMenuOpen(false);
    setActiveTestProcess(action);
    setTestProcessStep(1);

    const apiPromise = Promise.resolve(props.testActions.onAction(action)).catch(() => {});

    await new Promise((r) => setTimeout(r, 480));
    setTestProcessStep(2);
    await new Promise((r) => setTimeout(r, 480));
    setTestProcessStep(3);
    await Promise.all([apiPromise, new Promise((r) => setTimeout(r, 420))]);

    setActiveTestProcess(null);
    setTestProcessStep(0);
  };

  const handleRequestClose = () => {
    if (isPreview) return;
    if (effectiveStatus === 'active') {
      setShowCancelModal(true);
    } else if (onDone) {
      onDone();
    }
  };

  const showPaidSheet = effectiveStatus === 'paid' && !skipPaidOverlay;

  const isSheetOpen =
    isCancelFlowActive ||
    activeTestProcess !== null ||
    isVerifyingStep ||
    showPaidSheet ||
    effectiveStatus === 'failed' ||
    effectiveStatus === 'cancelled' ||
    effectiveStatus === 'expired' ||
    effectiveStatus === 'error';

  const isFullSheet =
    !isCancelFlowActive &&
    activeTestProcess === null &&
    !isVerifyingStep &&
    (showPaidSheet ||
      effectiveStatus === 'failed' ||
      effectiveStatus === 'cancelled' ||
      effectiveStatus === 'expired' ||
      effectiveStatus === 'error');

  const isLowTime =
    secondsLeft <= 60 && secondsLeft > 0 && effectiveStatus === 'active';
  const showPageBlur =
    isSheetOpen ||
    showCancelModal ||
    Boolean(props.utrErrorModal) ||
    showContactModal;

  const amountParts = splitAmountParts(amountFormatted);
  const displayAmountClean = amountParts.clean;

  const totalSeconds = Math.max(1, defaultExpirySeconds || 480);
  const clampedSeconds = Math.min(totalSeconds, Math.max(0, secondsLeft));
  const progressFraction = clampedSeconds / totalSeconds;
  const formattedTime = formatMmSs(secondsLeft);
  const [timerMinutes, timerSeconds] = formattedTime.split(':');

  const cancelProgressWidth =
    cancelStep === 1
      ? '33%'
      : cancelStep === 2
      ? '68%'
      : cancelStep === 3
      ? '100%'
      : '0%';

  const testProcessProgressWidth =
    testProcessStep === 1
      ? '33%'
      : testProcessStep === 2
      ? '68%'
      : testProcessStep === 3
      ? '100%'
      : '0%';

  const resolvedDoneLabel = doneLabel || (redirectUrl ? 'Continue' : 'OK');

  const resolvedReason =
    resultInfo?.reason ||
    (effectiveStatus === 'cancelled'
      ? 'Cancelled by user'
      : effectiveStatus === 'expired'
      ? 'Payment session expired'
      : errorInfo?.message || 'Payment could not be completed');

  const isTimeoutOutcome =
    effectiveStatus === 'expired' &&
    /timeout/i.test(`${resultInfo?.reason || ''} ${errorInfo?.title || ''}`);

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
        while (
          trimmed.length > 3 &&
          ctx.measureText(trimmed + '...').width > maxWidth
        ) {
          trimmed = trimmed.slice(0, -1);
        }
        return trimmed + '...';
      };

      const isPaid = effectiveStatus === 'paid';
      const accentColor = isPaid ? '#22c55e' : '#e11d48';
      const valueColor = isPaid ? '#6ee7a0' : '#ff6b6b';
      const statusLabel = isPaid
        ? 'Confirmed'
        : effectiveStatus === 'cancelled'
        ? 'Cancelled'
        : effectiveStatus === 'expired'
        ? 'Expired'
        : 'Failed';
      const headingText = isPaid
        ? 'Payment Successful'
        : effectiveStatus === 'cancelled'
        ? 'Payment Cancelled'
        : effectiveStatus === 'expired'
        ? 'Payment Expired'
        : errorInfo?.title || 'Payment Failed';

      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#160b10');
      bgGrad.addColorStop(1, '#221218');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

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

      ctx.save();
      drawRoundRect(cx, cy, cw, ch, 28);
      ctx.clip();
      ctx.fillStyle = '#1a1216';
      ctx.fillRect(cx, cy, cw, 96);
      ctx.fillStyle = '#ff2d2d';
      ctx.fillRect(cx, cy + 93, cw, 3);
      ctx.restore();

      const badgeGrad = ctx.createLinearGradient(
        cx + 32,
        cy + 24,
        cx + 80,
        cy + 72
      );
      badgeGrad.addColorStop(0, '#ff4d4d');
      badgeGrad.addColorStop(1, '#c8102e');
      drawRoundRect(cx + 32, cy + 24, 48, 48, 12);
      ctx.fillStyle = badgeGrad;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 22px Poppins, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        (merchantName || 'H').charAt(0).toUpperCase(),
        cx + 56,
        cy + 49
      );

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 20px Poppins, system-ui, sans-serif';
      ctx.fillText(fitText(merchantName || 'Merchant', 360), cx + 96, cy + 44);
      ctx.fillStyle = '#ffb3b3';
      ctx.font = '500 13px Poppins, system-ui, sans-serif';
      ctx.fillText('Verified Merchant', cx + 96, cy + 67);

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

      const iconX = width / 2;
      const iconY = 202;
      ctx.beginPath();
      ctx.arc(iconX, iconY, 54, 0, Math.PI * 2);
      ctx.fillStyle = isPaid
        ? 'rgba(34, 197, 94, 0.16)'
        : 'rgba(225, 29, 72, 0.16)';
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
      ctx.fillText(
        isTestMode ? `${nowStr}  •  Test Mode` : nowStr,
        width / 2,
        320
      );

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 54px Poppins, system-ui, sans-serif';
      ctx.fillText(`₹${displayAmountClean}`, width / 2, 392);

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

      const resolvedTxnId =
        resultInfo?.orderId || resultInfo?.txnId || txnId || '—';
      const rows: Array<{
        label: string;
        value: string;
        highlight?: boolean;
        mono?: boolean;
      }> = [
        { label: 'TXN ID', value: resolvedTxnId, highlight: true, mono: true },
        { label: 'Status', value: statusLabel, highlight: true },
        isPaid
          ? {
              label: 'UTR / Ref',
              value: resultInfo?.utr || utr || 'Verified',
              highlight: true,
              mono: true,
            }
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

      ctx.textAlign = 'center';
      ctx.fillStyle = '#9b8490';
      ctx.font = '500 13px Poppins, system-ui, sans-serif';
      ctx.fillText(
        'SSL Secured   •   256-bit Encrypted   •   UPI Verified',
        width / 2,
        845
      );

      if (!shouldHideBranding) {
        ctx.fillStyle = '#cbb6bb';
        ctx.font = '600 14.5px Poppins, system-ui, sans-serif';
        ctx.fillText(`Powered by ${brandPoweredBy}`, width / 2, 882);
      }

      const safeFileId =
        String(resolvedTxnId)
          .replace(/[^a-zA-Z0-9_-]/g, '')
          .slice(0, 32) || 'payment';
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

  return {
    logoError,
    setLogoError,
    qrImgError,
    setQrImgError,
    showCancelModal,
    setShowCancelModal,
    showContactModal,
    setShowContactModal,
    showMinimalUtr,
    setShowMinimalUtr,
    cancelStep,
    isCancelFlowActive,
    testMenuOpen,
    setTestMenuOpen,
    activeTestProcess,
    testProcessStep,
    testProcessProgressWidth,
    isTimeoutOutcome,
    secondsLeft,
    totalSeconds,
    progressFraction,
    formattedTime,
    timerMinutes,
    timerSeconds,
    isDownloadingReceipt,
    receiptDownloaded,
    effectiveTheme,
    activeLayout,
    isMinimalLayout,
    isSplitLayout,
    isThemed,
    shouldHideBranding,
    resolvedBrandingTitle,
    resolvedHeading,
    resolvedSuccessMsg,
    resolvedSupportLine,
    resolvedFooterText,
    utrInputRef,
    confettiPieces,
    handleConfirmCancelFlow,
    handleTriggerTestAction,
    handleRequestClose,
    isSheetOpen,
    isFullSheet,
    isLowTime,
    showPageBlur,
    amountParts,
    displayAmountClean,
    cancelProgressWidth,
    resolvedDoneLabel,
    resolvedReason,
    handleDownloadReceipt,
    effectiveStatus,
    isVerifyingStep,
    skipPaidOverlay,
  };
}

export type PayFlowController = ReturnType<typeof usePayFlow>;
