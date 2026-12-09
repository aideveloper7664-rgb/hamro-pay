import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PaymentFlowShell, TestActionKind } from '../../components/PaymentFlowShell';
import { BrandingObject, DEFAULT_BRANDING } from '../../services/customize.service';

// Adds hp_result=success|failed to the merchant redirect_url (hp_order is already added by the backend).
// hp_result can be faked by anyone, so merchants must confirm with order-status on their server.
const withResult = (url: string, status: string): string => {
  try {
    const u = new URL(url);
    u.searchParams.set('hp_result', status === 'paid' ? 'success' : 'failed');
    return u.toString();
  } catch {
    return url;
  }
};

const API_URL = 'https://hamropay-backends-54xp.onrender.com';

interface DeveloperOrderPayProps {
  orderId: string;
  onBackToDashboard?: () => void;
  initialBranding?: BrandingObject;
}

interface DeveloperOrderData {
  order_id: string;
  title?: string;
  amount: number;
  pay_amount: number;
  status: 'pending' | 'paid' | 'expired' | 'cancelled' | 'failed' | 'disabled' | string;
  merchant_name?: string;
  is_test?: boolean;
  embedded?: boolean;
  expires_at?: string;
  server_time?: string;
  redirect_url?: string | null;
  upi_id?: string;
  upi_uri?: string;
  qr_code?: string;
  message?: string;
  utr?: string | null;
  branding?: BrandingObject;
}

export const DeveloperOrderPay: React.FC<DeveloperOrderPayProps> = ({
  orderId,
  onBackToDashboard,
  initialBranding
}) => {
  const [data, setData] = useState<DeveloperOrderData | null>(null);
  const [branding, setBranding] = useState<BrandingObject>(initialBranding || DEFAULT_BRANDING);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorKind, setErrorKind] = useState<'404' | '409' | 'network' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Status tracking
  const [status, setStatus] = useState<string>('pending');
  const [utr, setUtr] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // "Already paid? Enter UTR" (manual fallback; the backend only accepts it when the real payment is found)
  const [utrInput, setUtrInput] = useState('');
  const [isVerifyingUtr, setIsVerifyingUtr] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [utrErrorModal, setUtrErrorModal] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [serverTimeOffset, setServerTimeOffset] = useState<number>(0);

  // UI actions
  const [testActionLoading, setTestActionLoading] = useState<TestActionKind | null>(null);
  const [hasSimulatedTest, setHasSimulatedTest] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // Redirect & Popup state
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const [showCloseNotice, setShowCloseNotice] = useState<boolean>(false);

  // Toast
  const [toastMsg, setToastMsg] = useState<string>('');
  const [toastShow, setToastShow] = useState<boolean>(false);
  const [toastType, setToastType] = useState<'info' | 'success' | 'error'>('info');
  const toastTimerRef = useRef<any>(null);

  const showToast = (msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setToastMsg(msg);
    setToastType(type);
    setToastShow(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastShow(false);
    }, 2800);
  };

  // Sync background and theme-color meta tag with active branding
  useEffect(() => {
    const originalBg = document.body.style.background;
    const bgBase = branding.vars?.['--hp-bg-base'];
    if (bgBase) {
      document.body.style.background = bgBase;
    }

    let metaTag = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    let createdMeta = false;
    let originalThemeColor = '';

    if (!metaTag) {
      metaTag = document.createElement('meta');
      metaTag.name = 'theme-color';
      document.head.appendChild(metaTag);
      createdMeta = true;
    } else {
      originalThemeColor = metaTag.content;
    }

    if (bgBase && metaTag) {
      metaTag.content = bgBase;
    }

    return () => {
      document.body.style.background = originalBg;
      if (createdMeta && metaTag?.parentNode) {
        metaTag.parentNode.removeChild(metaTag);
      } else if (metaTag) {
        metaTag.content = originalThemeColor;
      }
    };
  }, [branding]);

  // Embedded detection (?embedded=1 / ?embedded=true = iframe overlay mode)
  const isEmbeddedQuery =
    typeof window !== 'undefined' &&
    (() => {
      const val = new URLSearchParams(window.location.search).get('embedded');
      return val === '1' || val === 'true';
    })();
  const isPopupEmbedded = !isEmbeddedQuery && Boolean(data?.embedded);

  const isTerminal = ['paid', 'expired', 'cancelled', 'failed', 'disabled'].includes(status);
  const isTerminalRef = useRef(isTerminal);
  isTerminalRef.current = isTerminal;

  // Initial order fetch
  const fetchOrder = useCallback(async () => {
    if (!orderId) {
      setIsLoading(false);
      setErrorKind('404');
      setErrorMessage('This payment link is invalid');
      return;
    }

    setIsLoading(true);
    setErrorKind(null);
    setErrorMessage(null);

    try {
      const res = await fetch(`${API_URL}/api/developer/public-order/${encodeURIComponent(orderId)}`, {
        headers: { 'Accept': 'application/json' }
      });

      if (res.status === 404) {
        setErrorKind('404');
        setErrorMessage('This payment link is invalid');
        setIsLoading(false);
        return;
      }

      if (res.status === 409) {
        setErrorKind('409');
        setErrorMessage('This merchant cannot accept payments right now');
        setIsLoading(false);
        return;
      }

      if (!res.ok) {
        throw new Error(`Failed to load order (HTTP ${res.status})`);
      }

      const json = await res.json();
      const orderData: DeveloperOrderData = json?.data || json;

      if (!orderData || !orderData.order_id) {
        setErrorKind('404');
        setErrorMessage('This payment link is invalid');
        setIsLoading(false);
        return;
      }

      // Check branding
      const loadedBranding: BrandingObject | undefined = json?.data?.branding || json?.branding || orderData?.branding;
      if (loadedBranding) {
        setBranding({
          ...DEFAULT_BRANDING,
          ...loadedBranding,
          vars: {
            ...DEFAULT_BRANDING.vars,
            ...(loadedBranding.vars || {}),
          },
        });
      }

      setData(orderData);
      const initialStatus = (orderData.status || 'pending').toLowerCase();
      setStatus(initialStatus);
      if (orderData.utr) setUtr(orderData.utr);
      if (orderData.message) setStatusMessage(orderData.message);

      if (orderData.server_time) {
        const offset = Date.parse(orderData.server_time) - Date.now();
        setServerTimeOffset(isNaN(offset) ? 0 : offset);
      }
    } catch (err: any) {
      setErrorKind('network');
      setErrorMessage(err.message || 'Network error loading order');
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  // Polling for status updates
  useEffect(() => {
    if (!orderId || isTerminalRef.current) return;

    let active = true;
    let pollTimer: any = null;

    const pollStatus = async () => {
      if (!active || isTerminalRef.current) return;

      try {
        const res = await fetch(`${API_URL}/api/developer/public-order-status/${encodeURIComponent(orderId)}`, {
          headers: { 'Accept': 'application/json' }
        });

        if (!active || isTerminalRef.current) return;

        if (res.ok) {
          const json = await res.json();
          const statusData = json?.data || json;

          if (statusData && statusData.status) {
            const nextStatus = statusData.status.toLowerCase();
            setStatus(nextStatus);
            if (statusData.utr) setUtr(statusData.utr);
            if (statusData.message) setStatusMessage(statusData.message);

            if (['paid', 'expired', 'cancelled', 'failed', 'disabled'].includes(nextStatus)) {
              isTerminalRef.current = true;
              return;
            }
          }
        }
      } catch {
        // Silently retry next interval
      }

      if (active && !isTerminalRef.current) {
        pollTimer = setTimeout(pollStatus, 2000);
      }
    };

    pollTimer = setTimeout(pollStatus, 2000);

    return () => {
      active = false;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [orderId]);

  // Handle auto-redirect / close when paid or after a test outcome
  const isRedirectableOutcome =
    status === 'paid' ||
    (Boolean(data?.is_test) && (status === 'failed' || status === 'expired' || status === 'cancelled'));

  useEffect(() => {
    if (!isRedirectableOutcome) {
      setRedirectCountdown(null);
      return;
    }

    if (isEmbeddedQuery) {
      setRedirectCountdown(null);
      setShowCloseNotice(false);
      return;
    }

    const redirectUrl = data?.redirect_url;
    if (redirectUrl) {
      setRedirectCountdown(5);
      const interval = setInterval(() => {
        setRedirectCountdown(prev => {
          if (prev === null || prev <= 1) {
            clearInterval(interval);
            try {
              if (window.opener && isPopupEmbedded) {
                window.close();
              } else {
                window.location.href = withResult(redirectUrl, status);
              }
            } catch {
              window.location.href = withResult(redirectUrl, status);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    } else if (isPopupEmbedded && status === 'paid') {
      setShowCloseNotice(true);
    }
  }, [isRedirectableOutcome, status, data?.redirect_url, isEmbeddedQuery, isPopupEmbedded]);

  // Test action simulator
  const handleTestAction = async (action: TestActionKind) => {
    if (testActionLoading !== null) return;
    setTestActionLoading(action);

    const applyLocalOutcome = (
      targetAction: TestActionKind,
      backendStatus?: string,
      backendMsg?: string | null,
      backendUtr?: string | null
    ) => {
      isTerminalRef.current = true;
      setHasSimulatedTest(true);
      if (targetAction === 'timeout') {
        setStatus('expired');
        setStatusMessage(backendMsg || 'Payment Timeout');
      } else if (targetAction === 'failed') {
        setStatus(backendStatus || 'failed');
        setStatusMessage(backendMsg || 'Bank Declined');
      } else if (targetAction === 'cancelled') {
        setStatus(backendStatus || 'cancelled');
        setStatusMessage(backendMsg || 'Cancelled by user');
      } else {
        setStatus(backendStatus || 'paid');
        setStatusMessage(backendMsg || null);
        setUtr(backendUtr || 'SANDBOX-UTR');
      }
    };

    try {
      const candidateActions: string[] =
        action === 'timeout' ? ['timeout', 'expired', 'cancelled'] : [action];

      let res: Response | null = null;
      for (const candidate of candidateActions) {
        res = await fetch(`${API_URL}/api/developer/test-action/${encodeURIComponent(orderId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: candidate }),
        });
        if (res.ok || res.status !== 400) break;
      }

      if (!res || !res.ok) {
        if (hasSimulatedTest) {
          applyLocalOutcome(action);
          return;
        }
        let msg = 'Simulator action rejected';
        if (res) {
          try {
            const errJson = await res.json();
            if (errJson?.message) msg = errJson.message;
          } catch {}
        }
        showToast(msg, 'error');
        return;
      }

      const json = await res.json();
      const updatedData = json?.data || json;
      const newStatus = String(
        updatedData?.status || (action === 'success' ? 'paid' : action === 'timeout' ? 'expired' : action)
      ).toLowerCase();

      applyLocalOutcome(
        action,
        action === 'timeout' ? 'expired' : newStatus,
        action === 'timeout'
          ? 'Payment Timeout'
          : action === 'failed'
          ? updatedData?.message || 'Bank Declined'
          : updatedData?.message || null,
        updatedData?.utr || (action === 'success' ? 'SANDBOX-UTR' : null)
      );
    } catch {
      if (hasSimulatedTest) {
        applyLocalOutcome(action);
      } else {
        showToast('Network error in test simulator', 'error');
      }
    } finally {
      setTestActionLoading(null);
    }
  };

  // Cancel order
  const handleCancelOrder = async () => {
    try {
      const res = await fetch(`${API_URL}/api/developer/public-cancel/${encodeURIComponent(orderId)}`, {
        method: 'POST'
      });
      if (res.ok) {
        setStatus('cancelled');
        isTerminalRef.current = true;
        showToast('Order cancelled', 'info');
      } else {
        showToast('Could not cancel order', 'error');
      }
    } catch {
      showToast('Network error cancelling order', 'error');
    }
  };

  // Download QR code
  const handleDownloadQr = () => {
    if (!data?.qr_code) return;
    setIsDownloading(true);
    try {
      const link = document.createElement('a');
      link.href = data.qr_code;
      link.download = `hamropay-${orderId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('QR code downloaded', 'success');
    } catch {
      showToast('Could not download QR', 'error');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleManualRedirect = () => {
    if (data?.redirect_url) {
      window.location.href = withResult(data.redirect_url, status);
    }
  };

  const handleCloseWindow = () => {
    try {
      window.close();
    } catch {}
  };

  // Brand and display information
  const brandName = branding.brand_name || data?.merchant_name || 'Merchant';
  const payAmountNum = Number(data?.pay_amount ?? data?.amount ?? 0);
  const baseAmountNum = Number(data?.amount ?? 0);
  const isAmountDifferent = payAmountNum > 0 && baseAmountNum > 0 && Math.abs(payAmountNum - baseAmountNum) > 0.001;
  const isTestMode = Boolean(data?.is_test);

  const upiIntentUrl = (() => {
    const orderNote = data?.title || orderId;
    if (data?.upi_uri) {
      const hasTn = /[?&]tn=/i.test(data.upi_uri);
      if (hasTn || !orderNote) return data.upi_uri;
      const sep = data.upi_uri.includes('?') ? '&' : '?';
      return `${data.upi_uri}${sep}tn=${encodeURIComponent(orderNote)}`;
    }
    if (data?.upi_id) {
      return `upi://pay?pa=${encodeURIComponent(data.upi_id)}&pn=${encodeURIComponent(brandName)}&am=${payAmountNum.toFixed(2)}&cu=INR&tn=${encodeURIComponent(orderNote)}`;
    }
    return '';
  })();

  const shellStatus: 'active' | 'paid' | 'failed' | 'cancelled' | 'expired' | 'error' =
    errorKind !== null
      ? 'error'
      : status === 'paid'
      ? 'paid'
      : status === 'cancelled'
      ? 'cancelled'
      : status === 'expired'
      ? 'expired'
      : status === 'failed' || status === 'disabled'
      ? 'failed'
      : 'active';

  const errorInfo =
    errorKind !== null
      ? {
          title:
            errorKind === '404'
              ? 'Payment Order Not Found'
              : errorKind === '409'
              ? 'Merchant Cannot Accept Payments'
              : 'Connection Error',
          message:
            errorMessage ||
            'Unable to load payment order. Please verify the URL or contact the merchant.',
          canRetry: errorKind === 'network',
        }
      : status === 'disabled'
      ? {
          title: 'Checkout Disabled',
          message: statusMessage || 'This payment link has been disabled by the merchant.',
        }
      : null;

  const handleUtrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUtrInput(e.target.value.replace(/[^A-Za-z0-9]/g, ''));
    if (verifyError) setVerifyError(null);
  };

  const rejectUtr = (msg: string) => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 600);
    setVerifyError(msg);
    setUtrErrorModal(msg);
  };

  const handleVerifyUtr = async () => {
    if (isVerifyingUtr || status !== 'pending') return;
    const value = utrInput.trim();
    if (!value) return rejectUtr('Please enter your UTR number.');
    if (value.length < 6 || value.length > 30) return rejectUtr('Please enter a valid UTR number (6 to 30 characters).');

    setIsVerifyingUtr(true);
    setVerifyError(null);
    try {
      const res = await fetch(`${API_URL}/api/developer/public-verify/${encodeURIComponent(orderId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utr: value }),
      });
      let json: any = {};
      try { json = await res.json(); } catch { json = {}; }
      if (res.ok && json?.success !== false) {
        isTerminalRef.current = true;
        setUtr(json?.data?.utr || value);
        setStatus('paid');
        return;
      }
      const code = String(json?.code || '');
      if (code === 'ORDER_EXPIRED') { isTerminalRef.current = true; setStatus('expired'); return; }
      if (code === 'ORDER_CANCELLED') { isTerminalRef.current = true; setStatus('cancelled'); return; }
      rejectUtr(json?.message || 'Verification failed. Please check your UTR.');
    } catch {
      rejectUtr('Network error during verification. Please try again.');
    } finally {
      setIsVerifyingUtr(false);
    }
  };

  const doneAction = (() => {
    if (status === 'paid' || isRedirectableOutcome) {
      if (data?.redirect_url) return handleManualRedirect;
      if (showCloseNotice) return handleCloseWindow;
      return onBackToDashboard || (() => { window.location.href = '/'; });
    }
    return onBackToDashboard;
  })();

  const doneLabel = (() => {
    if (data?.redirect_url && isRedirectableOutcome) {
      return isTestMode ? 'OK' : 'Return to Merchant';
    }
    if (status === 'paid') {
      if (showCloseNotice) return 'Close Window';
      return 'Done';
    }
    return 'Return Home';
  })();

  const defaultReason =
    status === 'expired'
      ? 'The time limit for this payment has expired.'
      : status === 'cancelled'
      ? 'Cancelled by user'
      : status === 'failed'
      ? 'We could not confirm your payment.'
      : status === 'disabled'
      ? 'This payment link has been disabled by the merchant.'
      : undefined;

  return (
    <PaymentFlowShell
      merchantName={brandName}
      logoUrl={branding.logo_url}
      title={data?.title || 'API Order Checkout'}
      txnId={orderId}
      amountFormatted={payAmountNum.toFixed(2)}
      hasUniqueAmount={isAmountDifferent}
      expiresAt={data?.expires_at}
      serverTimeOffset={serverTimeOffset}
      defaultExpirySeconds={600}
      brandPoweredBy={branding.powered_by || 'HamroPay'}
      footerText={branding.footer}
      theme={branding}
      hideBranding={Boolean(branding.hide_branding)}
      isTestMode={isTestMode}
      isEmbeddedQuery={isEmbeddedQuery}
      isPopupEmbedded={isPopupEmbedded}
      upiPayUrl={upiIntentUrl}
      qrImageSrc={data?.qr_code}
      isLoading={isLoading}
      status={shellStatus}
      errorInfo={errorInfo}
      resultInfo={{
        txnId: orderId,
        orderId,
        utr,
        reason: statusMessage || defaultReason,
      }}
      enableUtrEntry={!isTestMode}
      utr={utrInput}
      onUtrChange={handleUtrChange}
      onVerifyUtr={handleVerifyUtr}
      isVerifyingUtr={isVerifyingUtr}
      verifyError={verifyError}
      utrErrorModal={utrErrorModal}
      onDismissUtrErrorModal={() => setUtrErrorModal(null)}
      utrHintText="Find the UTR in your UPI app. It is accepted only after the payment is received."
      isShaking={isShaking}
      redirectCountdown={redirectCountdown}
      redirectUrl={data?.redirect_url}
      onContinueRedirect={data?.redirect_url ? handleManualRedirect : undefined}
      testActions={
        isTestMode
          ? {
              loading: testActionLoading,
              onAction: handleTestAction,
            }
          : undefined
      }
      onExpire={() => setStatus('expired')}
      onDownloadQr={data?.qr_code ? handleDownloadQr : undefined}
      isDownloadingQr={isDownloading}
      onCancelConfirm={handleCancelOrder}
      onRetryLoad={fetchOrder}
      onDone={doneAction}
      doneLabel={doneLabel}
      toast={{ show: toastShow, msg: toastMsg, type: toastType }}
    />
  );
};
