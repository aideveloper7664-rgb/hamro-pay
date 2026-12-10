import React from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FlaskConical,
  Headphones,
  Lock,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type { PaymentFlowShellProps } from '../PaymentFlowShell';
import type { PayFlowController } from './usePayFlow';

interface PayFlowOverlaysProps {
  shellProps: PaymentFlowShellProps;
  flow: PayFlowController;
  /** When inside ClassicPaymentFlow shell, positioned absolute within .hp-pay-shell; for templates, fixed to viewport (or absolute in preview). */
  contained?: boolean;
}

export const PAY_OVERLAY_CSS = `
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
    font-family: 'Poppins', system-ui, -apple-system, sans-serif;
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
    font-family: 'Poppins', system-ui, -apple-system, sans-serif;
  }
  .hp-pay-modal {
    width: 100%;
    max-width: 400px;
    background: #ffffff;
    border-radius: 18px;
    padding: 24px 22px 20px;
    color: #2a1a1c;
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.55);
    animation: hpPayModalPop 0.3s cubic-bezier(0.2, 1.25, 0.4, 1) both;
  }
  .hp-pay-sheet {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    top: 26%;
    z-index: 35;
    background: #24141a;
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
    font-family: 'Poppins', system-ui, -apple-system, sans-serif;
  }
  .hp-pay-sheet.is-on {
    transform: none;
    pointer-events: auto;
  }
  .hp-pay-sheet.is-full {
    top: 0;
    border-radius: 0;
  }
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
    border-top-color: #ff2d2d;
    border-right-color: #ff2d2d;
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
    background: #e11d48;
    box-shadow: 0 0 0 10px rgba(225, 29, 72, 0.14), 0 10px 30px rgba(225, 29, 72, 0.35);
  }
  .hp-pay-badge.is-timeout {
    background: #f59e0b;
    box-shadow: 0 0 0 10px rgba(245, 158, 11, 0.16), 0 10px 30px rgba(245, 158, 11, 0.35);
  }
  .hp-pay-badge.is-ok {
    background: #22c55e;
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
    background: #ff2d2d;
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
`;

export const PayLoadingSplash: React.FC<{ isLoading?: boolean }> = ({
  isLoading = true,
}) => (
  <div className={`hp-pay-splash ${isLoading ? 'is-on' : ''}`}>
    <style>{PAY_OVERLAY_CSS}</style>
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
);

export const PayFlowOverlays: React.FC<PayFlowOverlaysProps> = ({
  shellProps,
  flow,
  contained = false,
}) => {
  const {
    merchantName,
    txnId,
    successSubtitle,
    isTestMode = false,
    isEmbeddedQuery = false,
    supportEmail,
    supportPhone,
    isLoading,
    status: rawStatus,
    errorInfo,
    resultInfo,
    redirectCountdown,
    redirectUrl,
    utr = '',
    utrErrorModal,
    onDismissUtrErrorModal,
    onContinueRedirect,
    onRetryLoad,
    onPayAgain,
    isRetrying = false,
    onDone,
    doneLabel,
    toast,
    isPreview = false,
  } = shellProps;

  const {
    confettiPieces,
    showCancelModal,
    setShowCancelModal,
    showContactModal,
    setShowContactModal,
    isCancelFlowActive,
    cancelStep,
    testMenuOpen,
    setTestMenuOpen,
    activeTestProcess,
    testProcessStep,
    testProcessProgressWidth,
    isTimeoutOutcome,
    isDownloadingReceipt,
    receiptDownloaded,
    resolvedSuccessMsg,
    utrInputRef,
    handleConfirmCancelFlow,
    handleTriggerTestAction,
    isSheetOpen,
    isFullSheet,
    displayAmountClean,
    cancelProgressWidth,
    resolvedDoneLabel,
    resolvedReason,
    handleDownloadReceipt,
    effectiveStatus,
    isVerifyingStep,
    skipPaidOverlay,
  } = flow;

  const status = effectiveStatus || rawStatus;
  const showTestFab = Boolean(isTestMode && shellProps.testActions && !isPreview);

  const hasAnyOverlay =
    isLoading ||
    (status === 'paid' && !skipPaidOverlay) ||
    isSheetOpen ||
    Boolean(utrErrorModal) ||
    showCancelModal ||
    showContactModal ||
    Boolean(toast?.show) ||
    showTestFab;

  if (!contained && !hasAnyOverlay) {
    return null;
  }

  const isProcessingPane = isCancelFlowActive || activeTestProcess !== null || isVerifyingStep;
  const activeProcStep =
    activeTestProcess !== null ? testProcessStep : isVerifyingStep ? 2 : cancelStep;
  const activeProcWidth =
    activeTestProcess !== null ? testProcessProgressWidth : isVerifyingStep ? '68%' : cancelProgressWidth;

  const procCopy = isVerifyingStep
    ? {
        title: 'Verifying Payment',
        subtitle: 'Checking with your bank...',
        footer: 'Confirming transaction...',
      }
    : activeTestProcess === 'success'
    ? {
        title: 'Securing Payment',
        subtitle: 'Processing test transaction',
        footer: 'Finalizing payment...',
      }
    : activeTestProcess === 'failed'
    ? {
        title: 'Verifying Payment',
        subtitle: 'Running failure test',
        footer: 'Finalizing payment...',
      }
    : activeTestProcess === 'timeout'
    ? {
        title: 'Processing Payment',
        subtitle: 'Testing timeout scenario',
        footer: 'Finalizing payment...',
      }
    : {
        title: 'Cancelling Payment',
        subtitle: 'Processing your cancellation request',
        footer: 'Finalizing cancellation...',
      };

  const content = (
    <>
      {/* Confetti burst when paid */}
      {status === 'paid' &&
        !skipPaidOverlay &&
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
                pointerEvents: 'none',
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

      {/* Modal: Invalid UTR */}
      {utrErrorModal && (
        <div
          className="hp-pay-mask"
          style={{ pointerEvents: 'auto' }}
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
        <div
          className="hp-pay-mask"
          style={{ pointerEvents: 'auto' }}
          onClick={() => setShowCancelModal(false)}
        >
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
        <div
          className="hp-pay-mask"
          style={{ pointerEvents: 'auto' }}
          onClick={() => setShowContactModal(false)}
        >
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

        {/* Pane A: Cancelling / Test Processing Progress */}
        {isProcessingPane && (
          <div className="my-auto w-full max-w-[440px] mx-auto flex flex-col items-center text-center">
            <div className="hp-pay-orb">
              <div className="hp-pay-orb-glow" />
              <div className="hp-pay-orb-inner" />
            </div>
            <h2 className="text-[21px] font-bold text-[#ff4d6d] m-0">{procCopy.title}</h2>
            <p className="mt-2.5 text-[13.5px] text-[#9b8490] m-0">
              {procCopy.subtitle}
            </p>

            <div className="flex justify-between w-full mt-8 px-2">
              {[
                { id: 1, label: 'Encrypting', Icon: Lock },
                { id: 2, label: 'Verifying', Icon: ShieldCheck },
                { id: 3, label: 'Confirming', Icon: Check },
              ].map(({ id, label, Icon }) => {
                const active = activeProcStep === id;
                const done = activeProcStep > id;
                return (
                  <div
                    key={id}
                    className={`flex-1 flex flex-col items-center gap-1.5 text-[11px] transition-colors duration-300 ${
                      active ? 'text-[#ff4d6d]' : done ? 'text-[#d99a9a]' : 'text-[#7d6b74]'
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
                style={{ width: activeProcWidth }}
              />
            </div>

            <div className="flex items-center gap-1.5 mt-5 text-[12px] text-[#8b7480]">
              <span className="hp-pay-bounce-dot" />
              <span className="hp-pay-bounce-dot" />
              <span className="hp-pay-bounce-dot" />
              <span className="ml-1">{procCopy.footer}</span>
            </div>
          </div>
        )}

        {/* Pane B: Failed / Cancelled / Expired / Timeout / Error */}
        {!isProcessingPane &&
          (status === 'failed' || status === 'cancelled' || status === 'expired' || status === 'error') && (
            <div className="my-auto w-full max-w-[440px] mx-auto flex flex-col items-center text-center py-4">
              {isTimeoutOutcome ? (
                <div className="hp-pay-badge is-timeout">
                  <svg viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </div>
              ) : (
                <div className="hp-pay-badge is-fail">
                  <svg viewBox="0 0 24 24">
                    <path d="M6 6l12 12" />
                    <path d="M18 6L6 18" />
                  </svg>
                </div>
              )}

              <h2 className="text-[21px] font-bold text-white m-0">
                {isTimeoutOutcome
                  ? 'Payment Timeout'
                  : status === 'cancelled'
                  ? 'Payment Cancelled'
                  : status === 'expired'
                  ? 'Payment Expired'
                  : errorInfo?.title || 'Payment Failed'}
              </h2>

              <div className="w-full mt-7 rounded-2xl bg-[#2e1820] border border-white/10 px-4 py-1.5 text-left">
                <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] border-b border-white/10 gap-3">
                  <span>TXN ID</span>
                  <b className={`font-semibold font-mono text-[12.5px] truncate max-w-[200px] ${isTimeoutOutcome ? 'text-[#fbbf24]' : 'text-[#ff6b6b]'}`}>
                    {resultInfo?.orderId || resultInfo?.txnId || txnId || '—'}
                  </b>
                </div>
                <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] border-b border-white/10 gap-3">
                  <span>Reason</span>
                  <b className={`font-semibold text-[12.5px] text-right max-w-[210px] ${isTimeoutOutcome ? 'text-[#fbbf24]' : 'text-[#ff6b6b]'}`}>
                    {resolvedReason}
                  </b>
                </div>
                {resultInfo?.utr && (
                  <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] border-b border-white/10 gap-3">
                    <span>UTR</span>
                    <b className={`font-semibold font-mono text-[12.5px] truncate max-w-[200px] ${isTimeoutOutcome ? 'text-[#fbbf24]' : 'text-[#ff6b6b]'}`}>
                      {resultInfo.utr}
                    </b>
                  </div>
                )}
                <div className="hp-pay-det-row flex justify-between items-center py-3 text-[13px] text-[#9b8490] gap-3">
                  <span>Amount</span>
                  <b className={`font-semibold text-[13.5px] tabular-nums ${isTimeoutOutcome ? 'text-[#fbbf24]' : 'text-[#ff6b6b]'}`}>
                    ₹{displayAmountClean}
                  </b>
                </div>
              </div>

              {!isEmbeddedQuery && redirectCountdown !== null && redirectCountdown !== undefined && redirectCountdown > 0 && (
                <div className="w-full mt-4 p-3.5 rounded-xl bg-[#2e1820] text-white text-[13.5px] font-medium">
                  Redirecting in <b className="text-[#ff6b6b] font-bold tabular-nums">{redirectCountdown}</b> seconds...
                </div>
              )}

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
        {!isProcessingPane && !skipPaidOverlay && status === 'paid' && (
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
                <span>UTR Number</span>
                <b className="text-[#6ee7a0] font-semibold font-mono text-[12.5px] truncate max-w-[200px]">
                  {resultInfo?.utr || utr || (isTestMode ? 'SANDBOX-UTR' : 'Verified')}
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
          style={{ pointerEvents: 'auto' }}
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
      {/* Floating Test Action Button + Popover Menu (Video-style Simulator) */}
      {showTestFab && (
        <>
          {testMenuOpen && (
            <div
              className="fixed inset-0 z-[72]"
              style={{ pointerEvents: 'auto' }}
              onClick={() => setTestMenuOpen(false)}
            />
          )}
          <div
            className="fixed bottom-5 right-5 z-[75] flex flex-col items-end"
            style={{ pointerEvents: 'auto' }}
          >
            {testMenuOpen && (
              <div
                className="mb-3 w-[248px] rounded-2xl bg-white p-3.5 shadow-[0_20px_55px_rgba(0,0,0,0.45)] border border-slate-200/90"
                style={{ animation: 'hpPayModalPop 0.22s cubic-bezier(0.2, 1.25, 0.4, 1) both' }}
              >
                <div className="text-[13.5px] font-bold text-slate-900 text-center mb-2.5">
                  Test Payment Mode
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={activeTestProcess !== null}
                    onClick={() => handleTriggerTestAction('success')}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/90 text-emerald-700 font-semibold text-[13px] transition cursor-pointer border border-emerald-200/70 disabled:opacity-50 text-left"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Success Payment</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeTestProcess !== null}
                    onClick={() => handleTriggerTestAction('failed')}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100/90 text-rose-700 font-semibold text-[13px] transition cursor-pointer border border-rose-200/70 disabled:opacity-50 text-left"
                  >
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Failed Payment</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeTestProcess !== null}
                    onClick={() => handleTriggerTestAction('timeout')}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100/90 text-amber-700 font-semibold text-[13px] transition cursor-pointer border border-amber-200/70 disabled:opacity-50 text-left"
                  >
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Timeout Payment</span>
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={activeTestProcess !== null}
              onClick={() => setTestMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-white font-bold text-[13.5px] shadow-[0_10px_28px_rgba(0,0,0,0.38)] border border-white/20 cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
              style={{
                background:
                  'linear-gradient(135deg, var(--hp-accent, #c8102e), var(--hp-accent-2, #ff2d55))',
              }}
            >
              <FlaskConical className="w-4 h-4 shrink-0" />
              <span>Test Action</span>
            </button>
          </div>
        </>
      )}
    </>
  );

  if (contained) {
    return <>{content}</>;
  }

  return (
    <div
      style={{
        position: isPreview ? 'absolute' : 'fixed',
        inset: 0,
        zIndex: 60,
        pointerEvents: 'none',
      }}
    >
      <style>{PAY_OVERLAY_CSS}</style>
      {content}
    </div>
  );
};
