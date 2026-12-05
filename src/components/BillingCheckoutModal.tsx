import React, { useState, useEffect, useRef } from 'react';
import { PaymentFlowShell } from './PaymentFlowShell';
import {
  BillingOrder,
  getBillingOrderStatus,
  verifyBillingOrder,
  cancelBillingOrder,
  formatBillingError,
} from '../services/billing.service';
import { ShowToastFn } from '../services/plans.service';
import { copyTextWithFallback } from '../utils/clipboard';

interface BillingCheckoutModalProps {
  order: BillingOrder | null;
  fulfilledExpiresAt?: string | null;
  onClose: () => void;
  onRetry: () => Promise<void> | void;
  onFulfilled: (order: BillingOrder) => void;
  showToast?: ShowToastFn;
}

const FINAL_UNFULFILLED_STATUSES = new Set(['expired', 'cancelled', 'failed']);

export default function BillingCheckoutModal({
  order: initialOrder,
  fulfilledExpiresAt,
  onClose,
  onRetry,
  onFulfilled,
  showToast,
}: BillingCheckoutModalProps) {
  const [order, setOrder] = useState<BillingOrder | null>(initialOrder);
  const [isBooting, setIsBooting] = useState<boolean>(false);
  const [isClientExpired, setIsClientExpired] = useState<boolean>(false);
  const [serverTimeOffset, setServerTimeOffset] = useState<number>(0);

  const [utr, setUtr] = useState<string>('');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [invalidUtrMsg, setInvalidUtrMsg] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isShaking, setIsShaking] = useState<boolean>(false);

  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [copiedUpi, setCopiedUpi] = useState<boolean>(false);
  const [isDownloadingQr, setIsDownloadingQr] = useState<boolean>(false);

  const [localToast, setLocalToast] = useState<{
    show: boolean;
    msg: string;
    type: 'info' | 'success' | 'error';
  }>({ show: false, msg: '', type: 'info' });
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fulfilledTriggeredRef = useRef<boolean>(false);
  const onFulfilledRef = useRef(onFulfilled);
  onFulfilledRef.current = onFulfilled;

  const notify = (msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setLocalToast({ show: true, msg, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setLocalToast((prev) => ({ ...prev, show: false }));
    }, 2600);
    showToast?.(msg, type);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Reset internal state when a new initialOrder is passed in
  useEffect(() => {
    setOrder(initialOrder);
    setUtr('');
    setVerifyError(null);
    setInvalidUtrMsg(null);
    setIsVerifying(false);
    setIsRetrying(false);
    setIsClientExpired(false);
    fulfilledTriggeredRef.current = Boolean(
      initialOrder?.status === 'paid' && initialOrder?.fulfilled
    );

    if (initialOrder?.server_time) {
      const serverMs = Date.parse(initialOrder.server_time);
      setServerTimeOffset(isNaN(serverMs) ? 0 : serverMs - Date.now());
    } else {
      setServerTimeOffset(0);
    }

    if (initialOrder) {
      setIsBooting(true);
      const t = setTimeout(() => setIsBooting(false), 320);
      return () => clearTimeout(t);
    } else {
      setIsBooting(false);
    }
  }, [initialOrder?.order_id, initialOrder?.pay_amount, initialOrder?.expires_at]);

  // Poll GET /api/billing/status/:order_id every 3.5s until final status
  const isFinalFulfilled = order?.status === 'paid' && Boolean(order?.fulfilled);
  const isFinalFailedOrCancelled = Boolean(
    order && FINAL_UNFULFILLED_STATUSES.has(order.status)
  );
  const shouldPoll =
    Boolean(order?.order_id) &&
    !isFinalFulfilled &&
    !isFinalFailedOrCancelled &&
    !isClientExpired;

  useEffect(() => {
    if (!shouldPoll || !order?.order_id) return;
    let active = true;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const targetOrderId = order.order_id;

    const poll = async () => {
      if (!active) return;
      try {
        const latest = await getBillingOrderStatus(targetOrderId);
        if (!active || !latest) return;

        setOrder((prev) => (prev ? { ...prev, ...latest } : latest));

        if (latest.status === 'paid' && latest.fulfilled === true) {
          if (!fulfilledTriggeredRef.current) {
            fulfilledTriggeredRef.current = true;
            onFulfilledRef.current(latest);
          }
          return;
        }

        if (FINAL_UNFULFILLED_STATUSES.has(latest.status)) {
          return;
        }
      } catch {
        // Keep polling transiently unless modal is closed
      }

      if (active) {
        timerId = setTimeout(poll, 3500);
      }
    };

    timerId = setTimeout(poll, 3500);

    return () => {
      active = false;
      if (timerId) clearTimeout(timerId);
    };
  }, [shouldPoll, order?.order_id]);

  if (!order) return null;

  const payAmountStr = Number(order.pay_amount ?? order.base_amount ?? 0).toFixed(2);
  const planMonths = Number(order.months || 1);
  const itemTitle =
    order.kind === 'plan'
      ? `${order.plan_name || 'Plan'} · ${planMonths} month${planMonths === 1 ? '' : 's'}`
      : `Buy ${(order.credits ?? order.base_amount).toLocaleString('en-IN')} Hamro Credits`;

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 550);
  };

  const handleCopyUpi = async (targetUpi: string) => {
    if (!targetUpi) return;
    const ok = await copyTextWithFallback(targetUpi);
    if (ok) {
      setCopiedUpi(true);
      notify('UPI ID copied to clipboard', 'success');
      setTimeout(() => setCopiedUpi(false), 1800);
    } else {
      notify('Could not copy UPI ID', 'error');
    }
  };

  const handleDownloadQr = async () => {
    if (!order.qr_code) return;
    setIsDownloadingQr(true);
    try {
      let href = order.qr_code;
      let revokeAfter = false;
      if (!order.qr_code.startsWith('data:')) {
        const res = await fetch(order.qr_code);
        const blob = await res.blob();
        href = URL.createObjectURL(blob);
        revokeAfter = true;
      }
      const link = document.createElement('a');
      link.href = href;
      link.download = `hamropay-${order.order_id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (revokeAfter) URL.revokeObjectURL(href);
      notify('QR code downloaded', 'success');
    } catch {
      notify('Could not download QR', 'error');
    } finally {
      setIsDownloadingQr(false);
    }
  };

  const handleVerifyUtr = async () => {
    if (isVerifying) return;
    const cleaned = utr.trim();
    if (!cleaned || cleaned.length < 6) {
      triggerShake();
      const msg = 'Please enter a valid UTR number (minimum 6 characters).';
      setVerifyError(msg);
      setInvalidUtrMsg(msg);
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);
    try {
      const updated = await verifyBillingOrder(order.order_id, cleaned);
      const merged: BillingOrder = { ...order, ...updated };
      setOrder(merged);

      if (merged.status === 'paid' && merged.fulfilled === true) {
        if (!fulfilledTriggeredRef.current) {
          fulfilledTriggeredRef.current = true;
          onFulfilledRef.current(merged);
        }
        notify(
          order.kind === 'plan'
            ? `${order.plan_name || 'Plan'} activated!`
            : 'Credits added to wallet!',
          'success'
        );
      } else if (merged.status === 'paid') {
        notify('Payment matched! Activating your order...', 'info');
      }
    } catch (err: any) {
      triggerShake();
      const msg = formatBillingError(
        err,
        'Verification failed. Please verify the UTR and exact amount paid.'
      );
      setVerifyError(msg);
      setInvalidUtrMsg(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCancel = async () => {
    if (isCancelling) return;
    setIsCancelling(true);
    try {
      const res = await cancelBillingOrder(order.order_id);
      setOrder((prev) =>
        prev ? { ...prev, ...(res || {}), status: 'cancelled' } : prev
      );
      notify('Payment order cancelled', 'info');
    } catch (err: any) {
      notify(formatBillingError(err, 'Failed to cancel order'), 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleRetryClick = async () => {
    setIsRetrying(true);
    try {
      await onRetry();
    } finally {
      setIsRetrying(false);
    }
  };

  const effectiveExpired =
    order.status === 'expired' || (isClientExpired && order.status === 'pending');

  const shellStatus: 'active' | 'paid' | 'failed' | 'cancelled' | 'expired' =
    isFinalFulfilled
      ? 'paid'
      : order.status === 'cancelled'
      ? 'cancelled'
      : order.status === 'failed'
      ? 'failed'
      : effectiveExpired
      ? 'expired'
      : 'active';

  const resultReason =
    order.message ||
    (order.status === 'cancelled'
      ? 'Cancelled by user'
      : order.status === 'failed'
      ? 'Payment not confirmed'
      : 'Payment window expired');

  const rawExpiry = order.plan_expires_at || fulfilledExpiresAt || null;
  const formattedExpiry =
    rawExpiry && !isNaN(Date.parse(rawExpiry))
      ? new Date(rawExpiry).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : null;

  const successSubtitle =
    order.kind === 'plan'
      ? formattedExpiry
        ? `Your ${order.plan_name || 'upgraded'} plan (${planMonths} month${planMonths === 1 ? '' : 's'}) is active until ${formattedExpiry}.`
        : `Your ${order.plan_name || 'upgraded'} plan (${planMonths} month${planMonths === 1 ? '' : 's'}) is now active.`
      : `${(order.credits ?? order.base_amount).toLocaleString('en-IN')} Hamro Credits added to your wallet.`;

  return (
    <div className="fixed inset-0 z-[100]">
      <PaymentFlowShell
        merchantName={order.kind === 'plan' ? 'HamroPay Plans' : 'Hamro Credits'}
        title={itemTitle}
        txnId={order.order_id}
        amountFormatted={payAmountStr}
        hasUniqueAmount={true}
        uniqueAmountMessage={
          order.kind === 'plan'
            ? `Pay exact ₹${payAmountStr} — your plan activates automatically`
            : `Pay exact ₹${payAmountStr} — your credits activate automatically`
        }
        statusText={
          order.status === 'paid' && !order.fulfilled
            ? 'Payment matched! Activating your order...'
            : 'Waiting for payment confirmation...'
        }
        successSubtitle={successSubtitle}
        expiresAt={order.expires_at}
        serverTimeOffset={serverTimeOffset}
        defaultExpirySeconds={15 * 60}
        brandPoweredBy="HamroPay"
        upiId={order.upi_id}
        upiPayUrl={order.upi_uri}
        qrImageSrc={order.qr_code}
        isLoading={isBooting}
        status={shellStatus}
        resultInfo={{
          txnId: order.order_id,
          orderId: order.order_id,
          utr: order.utr || utr || undefined,
          reason: resultReason,
        }}
        enableUtrEntry={true}
        utr={utr}
        onUtrChange={(e) => {
          setUtr(e.target.value.replace(/[^A-Za-z0-9]/g, ''));
          if (verifyError) setVerifyError(null);
        }}
        onVerifyUtr={handleVerifyUtr}
        isVerifyingUtr={isVerifying}
        verifyError={verifyError}
        utrErrorModal={invalidUtrMsg}
        onDismissUtrErrorModal={() => setInvalidUtrMsg(null)}
        utrHintText="Paid but not activated? Enter your 12-digit UTR number"
        isShaking={isShaking}
        onExpire={() => setIsClientExpired(true)}
        onDownloadQr={order.qr_code ? handleDownloadQr : undefined}
        isDownloadingQr={isDownloadingQr}
        onCopyUpi={handleCopyUpi}
        isUpiCopied={copiedUpi}
        onCancelConfirm={handleCancel}
        onPayAgain={handleRetryClick}
        isRetrying={isRetrying}
        onDone={onClose}
        doneLabel={isFinalFulfilled ? 'Done' : 'Close'}
        toast={localToast}
      />
    </div>
  );
}
