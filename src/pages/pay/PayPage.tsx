import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DeveloperOrderPay } from './DeveloperOrderPay';
import { PaymentFlowShell, TestActionKind } from '../../components/PaymentFlowShell';
import { LINK_TEMPLATE_IDS } from '../../components/pay/templates';
import { BrandingObject, DEFAULT_BRANDING } from '../../services/customize.service';

const API_URL = 'https://hamropay-backends-54xp.onrender.com';
const TOTAL_SECONDS = 8 * 60;

export const isPaymentLinkId = (idStr: string): boolean => {
  if (!idStr) return false;
  return idStr.startsWith('lnk_') || idStr.startsWith('link_') || idStr.startsWith('pl_');
};

export const isOrderId = (idStr: string): boolean => {
  if (!idStr) return false;
  return idStr.startsWith('ORD_') || idStr.startsWith('ord_');
};

export const isApiOrderId = (idStr: string): boolean => {
  if (!idStr) return false;
  return /^HP[0-9A-Z]+$/.test(idStr);
};

interface PayPageProps {
  onBackToDashboard?: () => void;
}

type ErrorKind = '404' | '409' | '429' | 'link_expired' | 'link_used_up' | 'network' | 'no_upi' | 'order_unsupported' | 'inactive' | 'generic';

const getSafeRedirectUrl = (raw?: string | null): string | null => {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
};

const getInitialPayId = (): string => {
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname;
    let extractedId = '';
    if (pathname.includes('/pay/')) {
      extractedId = pathname.split('/pay/')[1]?.split('?')[0]?.split('/')[0] || '';
    } else {
      const parts = pathname.split('/').filter(Boolean);
      const lastPart = parts[parts.length - 1];
      if (lastPart && lastPart !== 'pay') {
        extractedId = lastPart;
      }
    }
    if (!extractedId) {
      const searchParams = new URLSearchParams(window.location.search);
      extractedId = searchParams.get('id') || searchParams.get('link_id') || searchParams.get('order_id') || '';
    }
    return extractedId.trim();
  }
  return '';
};

const PayPage: React.FC<PayPageProps> = ({ onBackToDashboard }) => {
  const [id, setId] = useState<string>(getInitialPayId);
  const [branding, setBranding] = useState<BrandingObject>(DEFAULT_BRANDING);

  const isEmbeddedQuery =
    typeof window !== 'undefined' &&
    (() => {
      const val = new URLSearchParams(window.location.search).get('embedded');
      return val === '1' || val === 'true';
    })();

  const [data, setData] = useState<{
    link_id?: string;
    title?: string;
    amount?: number;
    note?: string;
    merchant_name?: string;
    upi_id?: string;
    cashier_type?: string;
    status?: string;
    active?: boolean;
    is_test?: boolean;
    [key: string]: any;
  } | null>(null);

  const [activeUpi, setActiveUpi] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Session & Polling State
  const [sessionId, setSessionId] = useState<string>('');
  const [payAmount, setPayAmount] = useState<number>(0);
  const [baseAmount, setBaseAmount] = useState<number>(0);
  const [sessionQrCode, setSessionQrCode] = useState<string>('');
  const [sessionUpiUri, setSessionUpiUri] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [serverTimeOffset, setServerTimeOffset] = useState<number>(0);

  const [autoDetect, setAutoDetect] = useState<boolean | undefined>(undefined);
  const [failedState, setFailedState] = useState<{ utr?: string | null; message?: string | null } | null>(null);

  // Terminal status calculation
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const [isCancelled, setIsCancelled] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const [testActionLoading, setTestActionLoading] = useState<TestActionKind | null>(null);

  const isTerminal = isSuccess || isExpired || isCancelled || errorKind !== null || Boolean(failedState);

  const isTerminalRef = useRef(isTerminal);
  isTerminalRef.current = isTerminal;

  const sessionIdRef = useRef(sessionId);
  sessionIdRef.current = sessionId;

  const idRef = useRef(id);
  idRef.current = id;

  const payAmountRef = useRef(payAmount);
  payAmountRef.current = payAmount;

  const sessionCreatingRef = useRef<boolean>(false);
  const pollTimerRef = useRef<any>(null);
  const inFlightRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // UTR & Verification State
  const [utr, setUtr] = useState<string>('');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [utrErrorModal, setUtrErrorModal] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [orderResult, setOrderResult] = useState<any>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);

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

  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  const handleGoHome = () => {
    if (isEmbeddedQuery) return;
    if (onBackToDashboard) {
      onBackToDashboard();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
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

  // Extract ID on mount
  useEffect(() => {
    const extractedId = getInitialPayId();
    setId(extractedId);
  }, []);

  // Fetch Public Payment Link and Initiate Checkout Session
  const loadPaymentData = useCallback(async () => {
    if (!id || isApiOrderId(id)) {
      if (!id) {
        setIsLoading(false);
        setErrorKind('404');
        setErrorMessage('This payment link is invalid or has been removed');
      }
      return;
    }

    if (isOrderId(id)) {
      setIsLoading(false);
      setErrorKind('order_unsupported');
      setErrorMessage('Please use a payment link');
      return;
    }

    if (sessionCreatingRef.current) {
      return;
    }
    sessionCreatingRef.current = true;

    setIsLoading(true);
    setErrorKind(null);
    setErrorMessage(null);
    setVerifyError(null);
    setFailedState(null);
    setSessionUpiUri('');

    try {
      const res = await fetch(`${API_URL}/api/payment-link/${encodeURIComponent(id)}`);
      const resData = await res.json().catch(() => null);
      const resCode = String(resData?.code || '').toUpperCase();

      if (resCode === 'LINK_USED_UP') {
        setErrorKind('link_used_up');
        setErrorMessage(resData?.message || 'This link has reached its limit');
        setIsLoading(false);
        return;
      }

      if (resCode === 'LINK_EXPIRED' || res.status === 410) {
        setErrorKind('link_expired');
        setErrorMessage(resData?.message || 'This payment link has expired and can no longer accept payments.');
        setIsLoading(false);
        return;
      }

      if (resCode === 'LINK_DISABLED' || res.status === 403) {
        setErrorKind('inactive');
        setErrorMessage('This payment link is currently disabled by the merchant. Please contact the merchant.');
        setIsLoading(false);
        return;
      }

      if (res.status === 404) {
        setErrorKind('404');
        setErrorMessage('This payment link is invalid or has been removed');
        setIsLoading(false);
        return;
      }

      if (res.status === 409) {
        setErrorKind('409');
        setErrorMessage(resData?.message || 'This merchant cannot accept payments right now');
        setIsLoading(false);
        return;
      }

      if (!res.ok) {
        setErrorKind('generic');
        setErrorMessage(resData?.message || `Payment error (${res.status})`);
        setIsLoading(false);
        return;
      }

      const paymentData = resData?.data || resData;

      // Extract and apply branding
      const loadedBranding: BrandingObject | undefined = resData?.data?.branding || resData?.branding || paymentData?.branding;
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

      if (!paymentData || paymentData.amount === undefined || paymentData.amount === null) {
        setErrorKind('404');
        setErrorMessage('This payment link is invalid or has been removed');
        setIsLoading(false);
        return;
      }

      if (paymentData.status === 'used_up') {
        setErrorKind('link_used_up');
        setErrorMessage('This link has reached its limit');
        setData(paymentData);
        setIsLoading(false);
        return;
      }

      if (paymentData.status === 'expired') {
        setErrorKind('link_expired');
        setErrorMessage('This payment link has expired and can no longer accept payments.');
        setData(paymentData);
        setIsLoading(false);
        return;
      }

      if (paymentData.status === 'inactive' || paymentData.active === false || paymentData.status === 'deactivated') {
        setErrorKind('inactive');
        setErrorMessage('This payment link is currently disabled by the merchant. Please contact the merchant.');
        setData(paymentData);
        setIsLoading(false);
        return;
      }

      const upi = paymentData.upi_id || paymentData.upiId || paymentData.cashier_upi || '';
      if (!upi && !paymentData.is_test) {
        setErrorKind('no_upi');
        setErrorMessage('Payment unavailable');
        setData(paymentData);
        setIsLoading(false);
        return;
      }

      setData(paymentData);
      setActiveUpi(upi);
      if (paymentData.upi_uri) setSessionUpiUri(paymentData.upi_uri);
      setPayAmount(Number(paymentData.amount || 0));
      setBaseAmount(Number(paymentData.amount || 0));

      // Initiate checkout session for live links
      if (!paymentData.is_test) {
        let existingSid = '';
        try {
          existingSid = sessionStorage.getItem(`hamropay_session_${id}`) || '';
        } catch {}

        try {
          const sRes = await fetch(`${API_URL}/api/payment-link/${encodeURIComponent(id)}/session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(existingSid ? { session_id: existingSid } : {})
          });

          const sJson = await sRes.json().catch(() => null);
          const sCode = String(sJson?.code || '').toUpperCase();

          if (sCode === 'LINK_USED_UP') {
            setErrorKind('link_used_up');
            setErrorMessage(sJson?.message || 'This link has reached its limit');
            setIsLoading(false);
            return;
          }
          if (sCode === 'LINK_EXPIRED' || sRes.status === 410) {
            setErrorKind('link_expired');
            setErrorMessage(sJson?.message || 'This payment link has expired and can no longer accept payments.');
            setIsLoading(false);
            return;
          }
          if (sCode === 'LINK_DISABLED' || sRes.status === 403) {
            setErrorKind('inactive');
            setErrorMessage('This payment link is currently disabled by the merchant. Please contact the merchant.');
            setIsLoading(false);
            return;
          }
          if (sRes.status === 404) {
            setErrorKind('404');
            setErrorMessage('This payment link is invalid or has been removed');
            setIsLoading(false);
            return;
          }
          if (sRes.status === 409) {
            setErrorKind('409');
            setErrorMessage(sJson?.message || 'This merchant cannot accept payments right now');
            setIsLoading(false);
            return;
          }
          if (sRes.status === 429) {
            setErrorKind('429');
            setErrorMessage(sJson?.message || 'Too many people are paying right now. Please try again in a minute.');
            setIsLoading(false);
            return;
          }

          if (!sRes.ok || !sJson) {
            setErrorKind('generic');
            setErrorMessage(sJson?.message || 'Unable to start checkout session');
            setIsLoading(false);
            return;
          }
          if (sJson.test_mode) {
            paymentData.is_test = true;
            setData({ ...paymentData, is_test: true });
          } else if (sJson.data && sJson.data.session_id) {
            const sData = sJson.data;
            try {
              sessionStorage.setItem(`hamropay_session_${id}`, sData.session_id);
            } catch {}

            setSessionId(sData.session_id);
            setPayAmount(Number(sData.pay_amount || sData.base_amount || paymentData.amount || 0));
            setBaseAmount(Number(sData.base_amount || paymentData.amount || 0));
            if (sData.upi_id) setActiveUpi(sData.upi_id);
            if (sData.qr_code) setSessionQrCode(sData.qr_code);
            if (sData.upi_uri) setSessionUpiUri(sData.upi_uri);

            const serverTimeMs = sData.server_time ? Date.parse(sData.server_time) : Date.now();
            const offset = isNaN(serverTimeMs) ? 0 : serverTimeMs - Date.now();
            setServerTimeOffset(offset);
            setExpiresAt(sData.expires_at || '');

            const expMs = sData.expires_at ? Date.parse(sData.expires_at) : 0;
            const remSec = expMs ? Math.max(0, Math.floor((expMs - (Date.now() + offset)) / 1000)) : TOTAL_SECONDS;

            if (remSec <= 0 || sData.status === 'expired') {
              setIsExpired(true);
            } else if (sData.status === 'paid') {
              try { sessionStorage.removeItem(`hamropay_session_${id}`); } catch {}
              setOrderResult({
                order_id: sData.order_id,
                utr: sData.utr,
                amount: sData.pay_amount || sData.base_amount
              });
              if (sData.utr) setUtr(sData.utr);
              setIsSuccess(true);
            } else if (sData.status === 'cancelled') {
              try { sessionStorage.removeItem(`hamropay_session_${id}`); } catch {}
              setIsCancelled(true);
            } else if (sData.status === 'disabled') {
              setErrorKind('inactive');
            } else if (sData.status === 'failed') {
              setFailedState({ utr: sData.utr, message: sData.message });
            }
          }
        } catch {
          setErrorKind('network');
          setErrorMessage('Could not connect to payment session. Please retry.');
          setIsLoading(false);
          return;
        }
      }

      setErrorKind(null);
      setErrorMessage(null);
      setIsLoading(false);
    } catch {
      setErrorKind('network');
      setErrorMessage('Could not load payment, please retry');
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id && !isApiOrderId(id)) {
      loadPaymentData();
    }
  }, [id, loadPaymentData]);

  // Polling loop for Live session status
  useEffect(() => {
    if (!sessionId || isTerminal) {
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      inFlightRef.current = false;
      return;
    }

    let active = true;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const pollStatus = async () => {
      if (!active || controller.signal.aborted || isTerminalRef.current) {
        return;
      }

      if (inFlightRef.current) {
        return;
      }
      inFlightRef.current = true;

      const currentSid = sessionIdRef.current;
      if (!currentSid) {
        inFlightRef.current = false;
        return;
      }

      const reqCtrl = new AbortController();
      const timeoutId = setTimeout(() => {
        reqCtrl.abort();
      }, 30000);

      const onGlobalAbort = () => {
        reqCtrl.abort();
      };
      controller.signal.addEventListener('abort', onGlobalAbort);

      try {
        const res = await fetch(`${API_URL}/api/payment-link/session/${encodeURIComponent(currentSid)}/status`, {
          signal: reqCtrl.signal
        });

        if (!active || controller.signal.aborted || isTerminalRef.current) {
          return;
        }

        if (res.status === 410) {
          const errJson = await res.json().catch(() => null);
          try { sessionStorage.removeItem(`hamropay_session_${idRef.current}`); } catch {}
          if (String(errJson?.code || '').toUpperCase() === 'LINK_USED_UP') {
            setErrorKind('link_used_up');
            setErrorMessage(errJson?.message || 'This link has reached its limit');
          } else {
            setErrorKind('link_expired');
            setErrorMessage(errJson?.message || 'This payment link has expired and can no longer accept payments.');
          }
          return;
        }

        if (res.ok) {
          const statusJson = await res.json();
          const stData = statusJson?.data;
          const stCode = String(statusJson?.code || stData?.code || '').toUpperCase();

          if (stCode === 'LINK_USED_UP' || stData?.status === 'used_up') {
            try { sessionStorage.removeItem(`hamropay_session_${idRef.current}`); } catch {}
            setErrorKind('link_used_up');
            setErrorMessage(statusJson?.message || 'This link has reached its limit');
            return;
          }

          if (stCode === 'LINK_EXPIRED') {
            try { sessionStorage.removeItem(`hamropay_session_${idRef.current}`); } catch {}
            setErrorKind('link_expired');
            setErrorMessage(statusJson?.message || 'This payment link has expired and can no longer accept payments.');
            return;
          }

          if (stData) {
            if (stData.auto_detect !== undefined) {
              setAutoDetect(stData.auto_detect);
            }

            const currentStatus = stData.status;

            if (currentStatus === 'paid') {
              try { sessionStorage.removeItem(`hamropay_session_${idRef.current}`); } catch {}
              setOrderResult({
                order_id: stData.order_id,
                utr: stData.utr,
                amount: stData.pay_amount || payAmountRef.current
              });
              if (stData.utr) setUtr(stData.utr);
              setIsSuccess(true);
              showToastRef.current('Payment verified successfully!', 'success');
              return;
            }

            if (currentStatus === 'cancelled') {
              try { sessionStorage.removeItem(`hamropay_session_${idRef.current}`); } catch {}
              setIsCancelled(true);
              return;
            }

            if (currentStatus === 'expired') {
              try { sessionStorage.removeItem(`hamropay_session_${idRef.current}`); } catch {}
              setIsExpired(true);
              return;
            }

            if (currentStatus === 'disabled') {
              setErrorKind('inactive');
              setErrorMessage('This payment link has been disabled by the merchant.');
              return;
            }

            if (currentStatus === 'failed') {
              setFailedState({ utr: stData.utr, message: stData.message });
              return;
            }
          }
        }
      } catch {
        // Silently retry on next poll interval
      } finally {
        clearTimeout(timeoutId);
        controller.signal.removeEventListener('abort', onGlobalAbort);
        inFlightRef.current = false;
        if (active && !controller.signal.aborted && !isTerminalRef.current) {
          pollTimerRef.current = setTimeout(pollStatus, 3000);
        }
      }
    };

    pollTimerRef.current = setTimeout(pollStatus, 2000);

    return () => {
      active = false;
      controller.abort();
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      inFlightRef.current = false;
    };
  }, [sessionId, isTerminal]);

  const safeRedirectUrl = getSafeRedirectUrl(data?.redirect_url || data?.redirectUrl);
  const usesCustomLinkOutro =
    !branding.template ||
    branding.template === 'default' ||
    LINK_TEMPLATE_IDS.has(branding.template);
  const shouldAutoRedirect =
    (isSuccess && !usesCustomLinkOutro) ||
    (Boolean(data?.is_test) && (isExpired || isCancelled || Boolean(failedState)));

  useEffect(() => {
    if (!shouldAutoRedirect || !safeRedirectUrl || isEmbeddedQuery) {
      setRedirectCountdown(null);
      return;
    }
    setRedirectCountdown(5);
    const interval = setInterval(() => {
      setRedirectCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          window.location.href = safeRedirectUrl;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [shouldAutoRedirect, safeRedirectUrl, isEmbeddedQuery]);

  const handleTestAction = async (action: TestActionKind) => {
    if (!data?.is_test || testActionLoading !== null) return;
    setTestActionLoading(action);
    try {
      setIsSuccess(false);
      setIsExpired(false);
      setIsCancelled(false);
      setFailedState(null);
      setVerifyError(null);
      setErrorMessage(null);

      if (action === 'success') {
        try {
          const res = await fetch(`${API_URL}/api/payment-link/${encodeURIComponent(id)}/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(sessionId ? { utr: '000000000000', session_id: sessionId } : { utr: '000000000000' }),
          });
          const resData = await res.json().catch(() => ({}));
          if (res.ok && resData?.success !== false) {
            try { sessionStorage.removeItem(`hamropay_session_${id}`); } catch {}
            const payload = resData?.data || resData || {};
            setOrderResult(payload);
            setUtr(payload.utr || 'SANDBOX-UTR');
          } else {
            setOrderResult({ order_id: sessionId || id, utr: 'SANDBOX-UTR', amount: payAmount || data?.amount });
            setUtr('SANDBOX-UTR');
          }
        } catch {
          setOrderResult({ order_id: sessionId || id, utr: 'SANDBOX-UTR', amount: payAmount || data?.amount });
          setUtr('SANDBOX-UTR');
        }
        setIsSuccess(true);
      } else if (action === 'failed') {
        setFailedState({ message: 'Bank Declined' });
      } else if (action === 'timeout') {
        setErrorMessage('Payment Timeout');
        setIsExpired(true);
      } else {
        setIsCancelled(true);
      }
    } finally {
      setTestActionLoading(null);
    }
  };

  // Cancel Payment Flow
  const handleCancelPayment = async () => {
    if (sessionId) {
      try {
        await fetch(`${API_URL}/api/payment-link/session/${encodeURIComponent(sessionId)}/cancel`, {
          method: 'POST'
        });
      } catch {}
    }
    try { sessionStorage.removeItem(`hamropay_session_${id}`); } catch {}
    setSessionUpiUri('');
    setIsCancelled(true);
  };

  const startNewCheckout = () => {
    try { sessionStorage.removeItem(`hamropay_session_${id}`); } catch {}
    sessionCreatingRef.current = false;
    setIsExpired(false);
    setIsCancelled(false);
    setFailedState(null);
    setOrderResult(null);
    setSessionUpiUri('');
    setUtr('');
    setVerifyError(null);
    loadPaymentData();
  };

  const handleDownloadQr = async () => {
    const src = sessionQrCode || (data ? `${API_URL}/api/payment-link/${encodeURIComponent(id)}/qr` : '');
    if (!src) return;

    setIsDownloading(true);
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `hamropay-qr-${id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      showToast('QR code downloaded', 'success');
    } catch {
      showToast('Could not download QR', 'error');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleUtrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^A-Za-z0-9]/g, '');
    setUtr(val);
    if (verifyError) setVerifyError(null);
  };

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 600);
  };

  const handleVerify = async () => {
    if (isVerifying || isExpired) return;

    const trimmedUtr = utr.trim();
    if (!trimmedUtr) {
      triggerShake();
      const msg = 'Please enter your UTR number.';
      setVerifyError(msg);
      setUtrErrorModal(msg);
      return;
    }

    if (trimmedUtr.length < 6 || trimmedUtr.length > 30) {
      triggerShake();
      const msg = 'Please enter a valid UTR number (6 to 30 characters).';
      setVerifyError(msg);
      setUtrErrorModal(msg);
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);

    try {
      const verifyUrl = `${API_URL}/api/payment-link/${encodeURIComponent(id)}/verify`;
      const verifyBody = sessionId
        ? { utr: trimmedUtr, session_id: sessionId }
        : { utr: trimmedUtr };

      const res = await fetch(verifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(verifyBody),
      });

      let resData: any = {};
      try {
        resData = await res.json();
      } catch {
        resData = {};
      }

      const verifyCode = String(resData?.code || '').toUpperCase();
      if (verifyCode === 'LINK_USED_UP') {
        try { sessionStorage.removeItem(`hamropay_session_${id}`); } catch {}
        setErrorKind('link_used_up');
        setErrorMessage(resData?.message || 'This link has reached its limit');
        setIsVerifying(false);
        return;
      }

      if (res.status === 410 || verifyCode === 'LINK_EXPIRED') {
        try { sessionStorage.removeItem(`hamropay_session_${id}`); } catch {}
        setErrorKind('link_expired');
        setErrorMessage(resData?.message || 'This payment link has expired and can no longer accept payments.');
        setIsVerifying(false);
        return;
      }

      if (res.status === 403 || verifyCode === 'LINK_DISABLED') {
        setErrorKind('inactive');
        setErrorMessage('This payment link is currently disabled by the merchant. Please contact the merchant.');
        setIsVerifying(false);
        return;
      }

      if (res.status === 502) {
        triggerShake();
        const msg = resData?.message || 'Could not check right now, please try again in a moment.';
        setVerifyError(msg);
        setUtrErrorModal(msg);
        setIsVerifying(false);
        return;
      }

      if (res.ok && resData?.success !== false) {
        try {
          sessionStorage.removeItem(`hamropay_session_${id}`);
        } catch {}
        setOrderResult(resData?.data || resData);
        setIsSuccess(true);
        if (resData?.test_mode || resData?.data?.test || data?.is_test) {
          showToast('Test payment verified!', 'success');
        } else {
          showToast('Payment verified successfully!', 'success');
        }
      } else {
        triggerShake();
        const msg = resData?.message || resData?.error || 'Verification failed. Please check your UTR.';
        setVerifyError(msg);
        setUtrErrorModal(msg);
      }
    } catch {
      triggerShake();
      const msg = 'Network error during verification. Please try again.';
      setVerifyError(msg);
      setUtrErrorModal(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  // Route to developer API order view if HP...
  if (isApiOrderId(id)) {
    return <DeveloperOrderPay orderId={id} onBackToDashboard={onBackToDashboard} />;
  }

  const isTestMode = Boolean(data?.is_test);
  const title = data?.title || 'Payment Checkout';
  const merchantName = branding.brand_name || data?.merchant_name || 'Merchant';
  const displayAmount = payAmount > 0 ? payAmount.toFixed(2) : (data?.amount ? data.amount.toFixed(2) : '0.00');
  const hasUniqueAmount = baseAmount > 0 && payAmount > 0 && payAmount !== baseAmount;

  const upiPayUrl = (() => {
    if (sessionUpiUri) {
      const hasTn = /[?&]tn=/i.test(sessionUpiUri);
      if (hasTn || !title) return sessionUpiUri;
      const sep = sessionUpiUri.includes('?') ? '&' : '?';
      return `${sessionUpiUri}${sep}tn=${encodeURIComponent(title)}`;
    }
    if (activeUpi) {
      return `upi://pay?pa=${encodeURIComponent(activeUpi)}&pn=${encodeURIComponent(merchantName)}&am=${displayAmount}&cu=INR&tn=${encodeURIComponent(title)}`;
    }
    return '';
  })();

  const qrImageSrc = sessionQrCode || `${API_URL}/api/payment-link/${encodeURIComponent(id)}/qr`;

  const shellStatus: 'active' | 'paid' | 'failed' | 'cancelled' | 'expired' | 'error' = isSuccess
    ? 'paid'
    : isCancelled
    ? 'cancelled'
    : failedState !== null
    ? 'failed'
    : isExpired
    ? 'expired'
    : errorKind !== null
    ? 'error'
    : 'active';

  const paymentsLeftText = (() => {
    if (data?.usage_limit === null || data?.usage_limit === undefined) return null;
    const rawLeft =
      typeof data.payments_left === 'number'
        ? data.payments_left
        : Math.max(0, Number(data.usage_limit) - Number(data.total_orders ?? data.orders ?? 0));
    return `${rawLeft} ${rawLeft === 1 ? 'payment' : 'payments'} left`;
  })();

  const errorTitleMap: Record<ErrorKind, string> = {
    '404': 'Payment Link Not Found',
    '409': 'Merchant Unavailable',
    '429': 'Too Many Checkouts',
    link_expired: 'This link has expired',
    link_used_up: 'Link Limit Reached',
    network: 'Connection Error',
    no_upi: 'Payment Unavailable',
    order_unsupported: 'Payment Link Required',
    inactive: 'Payment Link Disabled',
    generic: 'Unable to Load Payment',
  };

  return (
    <PaymentFlowShell
      merchantName={merchantName}
      logoUrl={branding.logo_url}
      title={title}
      note={data?.note}
      txnId={orderResult?.order_id || sessionId || id || 'CHECKOUT'}
      amountFormatted={displayAmount}
      hasUniqueAmount={hasUniqueAmount}
      expiresAt={expiresAt}
      serverTimeOffset={serverTimeOffset}
      defaultExpirySeconds={TOTAL_SECONDS}
      brandPoweredBy={branding.powered_by || 'HamroPay'}
      footerText={branding.footer}
      theme={branding}
      checkoutScope="link"
      hideBranding={Boolean(branding.hide_branding)}
      paymentsLeftText={paymentsLeftText}
      redirectCountdown={redirectCountdown}
      redirectUrl={safeRedirectUrl}
      onContinueRedirect={
        safeRedirectUrl
          ? () => {
              window.location.href = safeRedirectUrl;
            }
          : undefined
      }
      isTestMode={isTestMode}
      isEmbeddedQuery={isEmbeddedQuery}
      upiPayUrl={upiPayUrl}
      qrImageSrc={qrImageSrc}
      autoDetect={autoDetect}
      supportEmail={data?.support_email || data?.merchant_email}
      supportPhone={data?.support_phone || data?.merchant_phone}
      isLoading={isLoading}
      status={shellStatus}
      errorInfo={
        errorKind !== null
          ? {
              title: errorTitleMap[errorKind],
              message:
                errorKind === '429'
                  ? errorMessage || 'Too many people are paying right now. Please try again in a minute.'
                  : errorMessage || 'Unable to load payment.',
              canRetry: errorKind === 'network' || errorKind === '429',
            }
          : null
      }
      resultInfo={{
        txnId: orderResult?.order_id || sessionId || id,
        orderId: orderResult?.order_id,
        utr: utr || orderResult?.utr || failedState?.utr,
        reason:
          failedState?.message ||
          (isCancelled
            ? 'Cancelled by user'
            : isExpired
            ? 'Payment session expired'
            : errorMessage),
      }}
      enableUtrEntry={true}
      utr={utr}
      onUtrChange={handleUtrChange}
      onFillTestUtr={isTestMode ? () => setUtr('000000000000') : undefined}
      onVerifyUtr={handleVerify}
      isVerifyingUtr={isVerifying}
      verifyError={verifyError}
      utrErrorModal={utrErrorModal}
      onDismissUtrErrorModal={() => setUtrErrorModal(null)}
      utrHintText={
        !isTestMode && (sessionUpiUri.includes('tr=') || upiPayUrl.includes('tr='))
          ? 'Enter the UTR / Paytm transaction ID shown in your Paytm app after paying'
          : 'Find UTR in your bank app transaction history'
      }
      isShaking={isShaking}
      testActions={
        isTestMode
          ? {
              loading: testActionLoading,
              onAction: handleTestAction,
            }
          : undefined
      }
      onExpire={() => setIsExpired(true)}
      onDownloadQr={handleDownloadQr}
      isDownloadingQr={isDownloading}
      onCancelConfirm={handleCancelPayment}
      onRetryLoad={() => {
        sessionCreatingRef.current = false;
        loadPaymentData();
      }}
      onPayAgain={startNewCheckout}
      onDone={safeRedirectUrl && shouldAutoRedirect ? () => { window.location.href = safeRedirectUrl; } : handleGoHome}
      doneLabel={safeRedirectUrl && shouldAutoRedirect ? 'OK' : isSuccess ? 'Done' : 'Return Home'}
      toast={{ show: toastShow, msg: toastMsg, type: toastType }}
    />
  );
};

export { PayPage };
export default PayPage;
