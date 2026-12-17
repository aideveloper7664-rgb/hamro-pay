import { PanelLeft, RefreshCw, Copy, Check, Eye, EyeOff, AlertTriangle, ExternalLink, Loader2, KeyRound, Globe, Radio, Plus, Trash2, ArrowUpRight, Lock, Zap, Key, Send } from 'lucide-react';
import { getTokenInfo, generateKey, regenerateKey, setMode, getApiOrders, getWebhooks, addWebhook, deleteWebhook, createApiOrder, testWebhook } from '../services/developer.service';
import { CashierAccount, getCashierProviderMeta } from '../services/cashier.service';
import { CurrentPlanState, PlanDefinition } from '../types';
import { getRequiredPlanName, hasDeveloperPortalAccess, hasApiDocsAccess, isApiDisabledError, notifyApiOrPlanError, ShowToastFn } from '../services/plans.service';
import UpgradeRequiredView from './UpgradeRequiredView';
import ApiSettingsCard from './ApiSettingsCard';
import WebhookDeliveryLog from './WebhookDeliveryLog';
import ApiWebhookExtras from './ApiWebhookExtras';
import { useState, useEffect, useRef } from 'react';

interface DeveloperPortalViewProps {
  showToast: ShowToastFn;
  onOpenSidebar?: () => void;
  onViewChange?: (view: string) => void;
  gatewayMode: 'live' | 'test';
  setGatewayMode: (mode: 'live' | 'test') => void;
  activeCashier?: CashierAccount | null;
  planState?: CurrentPlanState | null;
  plansCatalog?: PlanDefinition[];
  onDeveloperUpdated?: () => void;
  onCashierChanged?: (active: CashierAccount | null) => void;
  refreshTrigger?: number;
}

export interface DeveloperOrder {
  order_id: string;
  title?: string;
  amount: number;
  pay_amount?: number;
  status: 'pending' | 'success' | 'failed' | 'paid' | 'expired' | 'cancelled';
  reason?: string | null;
  utr?: string | null;
  mode?: 'live' | 'test';
  created_at?: string;
}

export default function DeveloperPortalView({
  showToast,
  onOpenSidebar,
  onViewChange,
  gatewayMode,
  setGatewayMode,
  activeCashier,
  planState,
  plansCatalog = [],
  onDeveloperUpdated,
  onCashierChanged,
  refreshTrigger = 0,
}: DeveloperPortalViewProps) {
  const activePlan = planState?.plan;
  const portalAllowed = hasDeveloperPortalAccess(activePlan);
  const apiOrdersEnabled = portalAllowed && Boolean(activePlan?.api_orders);
  const apiDocsEnabled = hasApiDocsAccess(activePlan);
  const reqApiPlan = getRequiredPlanName(plansCatalog, (p) => hasDeveloperPortalAccess(p), 'BASIC');
  const reqDocsPlan = getRequiredPlanName(plansCatalog, (p) => hasApiDocsAccess(p), 'BASIC');
  const reqWebhookPlan = getRequiredPlanName(
    plansCatalog,
    (p) => p.webhooks === null || Number(p.webhooks) > 0,
    'GROWTH'
  );
  const [apiDisabledLocked, setApiDisabledLocked] = useState(false);

  const activeAccountLabel = activeCashier
    ? `${getCashierProviderMeta(activeCashier.type).label} account`
    : 'connected payment account';
  const [realKey, setRealKey] = useState<string | null>(null);
  const [isGenerated, setIsGenerated] = useState<boolean>(false);
  const [keyCreatedAt, setKeyCreatedAt] = useState<string>('Active');
  const [isRevealed, setIsRevealed] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [confirmRegenOpen, setConfirmRegenOpen] = useState(false);
  const [confirmModeSwitch, setConfirmModeSwitch] = useState<'live' | 'test' | null>(null);

  // Loading & error state for token
  const [isLoadingToken, setIsLoadingToken] = useState(true);
  const [tokenError, setTokenError] = useState<string | null>(null);

  // Gateway mode switching
  const [isSwitchingMode, setIsSwitchingMode] = useState(false);

  // Try it card state
  const [tryAmount, setTryAmount] = useState<string>('10');
  const [isCreatingTryOrder, setIsCreatingTryOrder] = useState(false);
  const [lastCreatedOrder, setLastCreatedOrder] = useState<{ id: string; url: string } | null>(null);

  // Webhooks state (multiple supported by backend based on plan limit)
  const [webhooksList, setWebhooksList] = useState<{ url: string }[]>([]);
  const [webhookLimit, setWebhookLimit] = useState<number | null>(
    activePlan?.webhooks !== undefined ? activePlan.webhooks : null
  );
  const [webhooksEnabled, setWebhooksEnabled] = useState<boolean>(
    Boolean(activePlan && activePlan.webhooks !== 0)
  );
  const [whInput, setWhInput] = useState('');
  const [webhookError, setWebhookError] = useState<string | null>(null);
  const [isSavingWebhook, setIsSavingWebhook] = useState(false);
  const [deletingUrl, setDeletingUrl] = useState<string | null>(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [testingUrl, setTestingUrl] = useState<string | null>(null);
  const [webhookLogKey, setWebhookLogKey] = useState(0);

  // Developer orders state
  const [orders, setOrders] = useState<DeveloperOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [orderStats, setOrderStats] = useState<{ total: number; success: number; pending: number; failed: number } | null>(null);

  const maskedKey = realKey ? `${realKey.slice(0, 6)}${'•'.repeat(Math.max(16, Math.min(realKey.length - 6, 30)))}` : '';

  // 1. Fetch token on mount (never auto-generates)
  const fetchTokenInfo = async () => {
    if (!portalAllowed || apiDisabledLocked) return;
    setIsLoadingToken(true);
    setTokenError(null);
    try {
      const info: any = await getTokenInfo();
      const data = info?.data !== undefined ? info.data : info;
      if (data?.mode === 'live' || data?.mode === 'test') {
        setGatewayMode(data.mode);
      }
      const hasGeneratedKey = Boolean(data?.generated && data?.api_key);
      setIsGenerated(hasGeneratedKey);
      setRealKey(hasGeneratedKey ? String(data.api_key) : null);
      if (data?.created_at) {
        setKeyCreatedAt(new Date(data.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
      }
    } catch (err: any) {
      if (isApiDisabledError(err)) {
        setApiDisabledLocked(true);
        return;
      }
      setTokenError(err?.message || 'Could not load developer token settings.');
    } finally {
      setIsLoadingToken(false);
    }
  };

  // 2. Fetch webhooks
  const fetchWebhooks = async () => {
    if (!portalAllowed || apiDisabledLocked) return;
    try {
      const { webhooks, limit, enabled } = await getWebhooks();
      setWebhooksList(webhooks);
      setWebhookLimit(limit !== undefined ? limit : (activePlan?.webhooks ?? null));
      setWebhooksEnabled(enabled);
    } catch (err: any) {
      if (isApiDisabledError(err)) {
        setApiDisabledLocked(true);
      }
    }
  };

  // 3. Fetch developer orders
  const fetchOrders = async (silent = false) => {
    if (!portalAllowed || apiDisabledLocked) return;
    if (!silent) setIsLoadingOrders(true);
    try {
      const res = await getApiOrders();
      const data = res?.data !== undefined ? res.data : res;
      if (Array.isArray(data)) {
        setOrders(data);
      }
      if (res?.stats && typeof res.stats.total === 'number') {
        setOrderStats(res.stats);
      }
    } catch (err: any) {
      if (isApiDisabledError(err)) {
        setApiDisabledLocked(true);
      }
    } finally {
      if (!silent) setIsLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (!portalAllowed || apiDisabledLocked) {
      setIsLoadingToken(false);
      return;
    }
    fetchTokenInfo();
    fetchWebhooks();
    fetchOrders();
  }, [portalAllowed, apiDisabledLocked]);

  // 4. Auto-refresh orders every 10s if pending, else 60s
  const ordersRef = useRef(orders);
  ordersRef.current = orders;

  useEffect(() => {
    if (!portalAllowed || apiDisabledLocked) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchOrders(true);
    }, 10000);
    // refresh right away when the tab / window becomes active again
    const onFocus = () => { if (!document.hidden) fetchOrders(true); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [orders, portalAllowed, apiDisabledLocked]);

  const handleCopy = () => {
    if (!realKey) return;
    navigator.clipboard?.writeText(realKey).then(() => {
      setCopiedKey(true);
      showToast('API Key copied to clipboard!', 'success');
      setTimeout(() => setCopiedKey(false), 1600);
    }).catch(() => {
      showToast('Copy failed. Please copy key manually.', 'error');
    });
  };

  const effectiveWebhookLimit =
    webhookLimit !== undefined ? webhookLimit : (activePlan?.webhooks ?? null);
  const isWebhookLocked = !webhooksEnabled || effectiveWebhookLimit === 0;
  const canAddMoreWebhooks =
    !isWebhookLocked &&
    (effectiveWebhookLimit === null || webhooksList.length < effectiveWebhookLimit);

  const goToPlans = () => onViewChange?.('pricing');

  const handleGenerate = async () => {
    if (!apiOrdersEnabled) {
      showToast(`API keys & orders require ${reqApiPlan} plan.`, 'error', {
        label: 'Upgrade',
        onClick: goToPlans,
      });
      return;
    }

    setRegenerating(true);
    try {
      const res: any = await generateKey();
      const data = res?.data !== undefined ? res.data : res;
      if (data?.api_key) {
        setRealKey(String(data.api_key));
        setIsGenerated(true);
        setKeyCreatedAt('Just now');
        showToast('Developer API key generated!', 'success');
        onDeveloperUpdated?.();
      } else {
        throw new Error(res?.message || 'Failed to generate API key');
      }
    } catch (err: any) {
      if (isApiDisabledError(err)) {
        setApiDisabledLocked(true);
        return;
      }
      notifyApiOrPlanError(err, 'Could not generate API key.', showToast, goToPlans);
    } finally {
      setRegenerating(false);
    }
  };

  const handleRegenerateClick = () => {
    if (!apiOrdersEnabled) {
      showToast(`API keys & orders require ${reqApiPlan} plan.`, 'error', {
        label: 'Upgrade',
        onClick: goToPlans,
      });
      return;
    }
    setConfirmRegenOpen(true);
  };

  const handleConfirmRegenerate = async () => {
    setConfirmRegenOpen(false);
    setRegenerating(true);
    try {
      const res: any = await regenerateKey();
      const data = res?.data !== undefined ? res.data : res;
      if (data?.api_key) {
        setRealKey(String(data.api_key));
        setIsGenerated(true);
        setKeyCreatedAt('Just now');
        showToast('API Key regenerated successfully!', 'success');
        onDeveloperUpdated?.();
      } else {
        throw new Error(res?.message || 'Failed to regenerate key');
      }
    } catch (err: any) {
      if (isApiDisabledError(err)) {
        setApiDisabledLocked(true);
        return;
      }
      notifyApiOrPlanError(
        err,
        'Could not regenerate key. Your active key remains valid.',
        showToast,
        goToPlans
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleModeSelect = (mode: 'live' | 'test') => {
    if (!apiOrdersEnabled) {
      showToast(`Gateway API mode switching requires ${reqApiPlan} plan.`, 'error', {
        label: 'Upgrade',
        onClick: goToPlans,
      });
      return;
    }
    if (mode === gatewayMode || isSwitchingMode) return;
    setConfirmModeSwitch(mode);
  };

  const handleConfirmModeSwitch = async () => {
    const mode = confirmModeSwitch;
    setConfirmModeSwitch(null);
    if (!mode || mode === gatewayMode || isSwitchingMode) return;

    setIsSwitchingMode(true);
    try {
      const res: any = await setMode(mode);
      const data = res?.data !== undefined ? res.data : res;
      setGatewayMode(data?.mode || mode);
      showToast(`Gateway mode switched to ${mode.toUpperCase()}`, 'success');
      onDeveloperUpdated?.();
    } catch (e: any) {
      if (isApiDisabledError(e)) {
        setApiDisabledLocked(true);
        return;
      }
      notifyApiOrPlanError(e, 'Failed to switch gateway mode.', showToast, goToPlans);
    } finally {
      setIsSwitchingMode(false);
    }
  };

  const handleTryIt = async () => {
    if (!apiOrdersEnabled) {
      showToast(`Developer API orders require ${reqApiPlan} plan.`, 'error', {
        label: 'Upgrade',
        onClick: goToPlans,
      });
      return;
    }
    const amt = Number(tryAmount);
    if (isNaN(amt) || amt < 1) {
      showToast('Enter an amount of at least ₹1.', 'error');
      return;
    }
    if (activePlan?.max_amount !== null && activePlan?.max_amount !== undefined && amt > activePlan.max_amount) {
      showToast(
        `Your ${activePlan.name} plan allows up to ₹${activePlan.max_amount.toLocaleString('en-IN')} per order.`,
        'error',
        { label: 'Upgrade', onClick: goToPlans }
      );
      return;
    }
    if (!isGenerated || !realKey) {
      showToast('Generate your Developer API key first to test API orders.', 'info');
      return;
    }

    setIsCreatingTryOrder(true);
    try {
      const resp: any = await createApiOrder({ amount: amt, title: 'Try it Checkout' }, realKey);
      const data = resp?.data !== undefined ? resp.data : resp;
      if (data?.payment_url) {
        setLastCreatedOrder({ id: data.order_id, url: data.payment_url });
        showToast(`Order ${data.order_id} created! Open checkout below.`, 'success');
        fetchOrders(true);
      } else {
        throw new Error(resp?.message || 'Could not retrieve payment checkout URL.');
      }
    } catch (e: any) {
      if (isApiDisabledError(e)) {
        setApiDisabledLocked(true);
        return;
      }
      notifyApiOrPlanError(e, 'Failed to create try order.', showToast, goToPlans);
    } finally {
      setIsCreatingTryOrder(false);
    }
  };

  const isPrivateOrDisallowedIpv4 = (parts: number[]): boolean => {
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a >= 224) return true;
    return false;
  };

  const validatePublicWebhookUrl = (raw: string): string | null => {
    if (!raw) return 'Please enter a valid HTTP/HTTPS URL.';
    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      return 'Webhook URL not allowed: invalid URL format.';
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Webhook URL not allowed: only http:// or https:// URLs are supported.';
    }
    const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (!host) {
      return 'Webhook URL not allowed: missing hostname.';
    }
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.arpa')
    ) {
      return 'Webhook URL not allowed: localhost and internal domains are blocked.';
    }
    if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
      return 'Webhook URL not allowed: numeric IP hostnames are blocked.';
    }
    const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4Match) {
      const octets = ipv4Match.slice(1).map(Number);
      if (octets.some((n) => n < 0 || n > 255)) {
        return 'Webhook URL not allowed: invalid IPv4 address.';
      }
      if (isPrivateOrDisallowedIpv4(octets)) {
        return 'Webhook URL not allowed: private, loopback, or link-local IP addresses are blocked.';
      }
      return null;
    }
    if (host.includes(':')) {
      if (
        host === '::' ||
        host === '::1' ||
        /^0*:0*:0*:0*:0*:0*:0*:[01]$/.test(host) ||
        /^fe[89ab][0-9a-f]:/i.test(host) ||
        /^fe[89ab]$/i.test(host) ||
        /^f[cd][0-9a-f]*:/i.test(host) ||
        /^ff[0-9a-f]*:/i.test(host)
      ) {
        return 'Webhook URL not allowed: loopback, link-local, or private IPv6 addresses are blocked.';
      }
      const mappedMatch = host.match(/^::ffff:(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/i);
      if (mappedMatch) {
        const octets = mappedMatch.slice(1).map(Number);
        if (octets.some((n) => n < 0 || n > 255) || isPrivateOrDisallowedIpv4(octets)) {
          return 'Webhook URL not allowed: private or loopback IP addresses are blocked.';
        }
      } else if (host.startsWith('::ffff:')) {
        return 'Webhook URL not allowed: mapped IPv6 addresses are blocked.';
      }
      return null;
    }
    if (!host.includes('.')) {
      return 'Webhook URL not allowed: please enter a valid public domain name.';
    }
    return null;
  };

  const handleAddWebhook = async () => {
    if (isSavingWebhook) return;
    setWebhookError(null);
    if (isWebhookLocked) {
      showToast(`Webhooks require ${reqWebhookPlan} plan.`, 'error', {
        label: 'Upgrade',
        onClick: goToPlans,
      });
      return;
    }
    const url = whInput.trim();
    const urlError = validatePublicWebhookUrl(url);
    if (urlError) {
      setWebhookError(urlError);
      showToast(urlError, 'error');
      return;
    }
    if (effectiveWebhookLimit !== null && webhooksList.length >= effectiveWebhookLimit) {
      showToast(
        `Webhook limit (${effectiveWebhookLimit}) reached on your plan.`,
        'error',
        { label: 'Upgrade', onClick: goToPlans }
      );
      return;
    }

    setIsSavingWebhook(true);
    try {
      await addWebhook(url);
      setWhInput('');
      setWebhookError(null);
      await fetchWebhooks();
      showToast('Webhook URL saved successfully!', 'success');
      onDeveloperUpdated?.();
    } catch (err: any) {
      if (isApiDisabledError(err)) {
        setApiDisabledLocked(true);
        return;
      }
      if (err?.message) {
        setWebhookError(err.message);
      }
      notifyApiOrPlanError(err, 'Failed to save webhook.', showToast, goToPlans);
    } finally {
      setIsSavingWebhook(false);
    }
  };

  // Test: sends a signed sample "payment.test" event to a SAVED webhook URL and reports the answer.
  const handleTestWebhook = async (url?: string) => {
    if (testingUrl) return;
    if (!url && whInput.trim() && !webhooksList.some((w) => w.url === whInput.trim())) {
      showToast('Save this URL with "Set Webhook" first, then test it.', 'info');
      return;
    }
    if (webhooksList.length === 0) {
      showToast('Add a webhook URL first.', 'info');
      return;
    }
    const target = url || (webhooksList.length === 1 ? webhooksList[0].url : undefined);
    setTestingUrl(target || '*');
    try {
      const list = await testWebhook(target);
      const bad = list.find((r) => !r.ok);
      if (bad) showToast(bad.error || 'Webhook test failed', 'error');
      else showToast(`Test delivered · HTTP ${list[0]?.status ?? 200} · ${list[0]?.ms ?? 0} ms`, 'success');
      setWebhookLogKey((k) => k + 1);
    } catch (err: any) {
      notifyApiOrPlanError(err, 'Webhook test failed.', showToast, goToPlans);
    } finally {
      setTestingUrl(null);
    }
  };

  const handleDeleteWebhook = async (targetUrl?: string) => {
    if (targetUrl) {
      setDeletingUrl(targetUrl);
    } else {
      setIsDeletingAll(true);
    }
    try {
      await deleteWebhook(targetUrl);
      if (targetUrl) {
        setWebhooksList((prev) => prev.filter((w) => w.url !== targetUrl));
        showToast('Webhook removed.', 'info');
      } else {
        setWebhooksList([]);
        showToast('All webhooks removed.', 'info');
      }
      onDeveloperUpdated?.();
    } catch (err: any) {
      if (isApiDisabledError(err)) {
        setApiDisabledLocked(true);
        return;
      }
      notifyApiOrPlanError(err, 'Failed to delete webhook.', showToast, goToPlans);
    } finally {
      setDeletingUrl(null);
      setIsDeletingAll(false);
    }
  };

  const successfulOrders = orders.filter(o => o.status === 'success' || o.status === 'paid');
  const thisMonthVolume = successfulOrders.reduce((sum, o) => sum + (Number(o.pay_amount || o.amount) || 0), 0);

  if (!portalAllowed || apiDisabledLocked) {
    return (
      <div className="min-h-screen text-[#fff2f4] flex flex-col">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="w-9 h-9 rounded-[11px] bg-[#1a050a] border border-[#831f33] flex items-center justify-center text-[#ff8ca3] hover:text-white hover:border-[#ff2d55] hover:bg-[#280810] transition-all cursor-pointer shadow-[0_2px_10px_rgba(255,30,75,0.15)] active:scale-95"
              aria-label="Open navigation menu"
              onClick={onOpenSidebar}
              title="Toggle Menu"
            >
              <PanelLeft className="w-4.5 h-4.5 stroke-[2.2]" />
            </button>
          </div>
          <div className="topbar-center">Hamro API</div>
          <div className="topbar-right" />
        </header>

        <div className="page-content space-y-6">
          <UpgradeRequiredView
            title="Upgrade required"
            message={`Developer Portal & API docs are available from the ${reqApiPlan} plan`}
            requiredPlanName={reqApiPlan}
            currentPlanName={activePlan?.name || 'FREE'}
            pageTitle="Developer Portal"
            onUpgrade={goToPlans}
            onBackToDashboard={() => onViewChange?.('dashboard')}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#fff2f4] flex flex-col">
      {/* Top Nav Header */}
      <header className="topbar">
        <div className="topbar-left">
          <button 
            className="w-9 h-9 rounded-[11px] bg-[#1a050a] border border-[#831f33] flex items-center justify-center text-[#ff8ca3] hover:text-white hover:border-[#ff2d55] hover:bg-[#280810] transition-all cursor-pointer shadow-[0_2px_10px_rgba(255,30,75,0.15)] active:scale-95" 
            aria-label="Open navigation menu" 
            onClick={onOpenSidebar} 
            title="Toggle Menu"
          >
            <PanelLeft className="w-4.5 h-4.5 stroke-[2.2]" />
          </button>
        </div>
        <div className="topbar-center">Hamro API</div>
        <div className="topbar-right">
          <button 
            className="icon-btn" 
            aria-label="Notifications" 
            onClick={() => onViewChange?.('notifications')} 
            title="Notifications"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/>
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
            </svg>
            <span className="badge-dot"></span>
          </button>
        </div>
      </header>

      <div className="page-content animate-[fadeInUp_0.3s_cubic-bezier(0.16,1,0.3,1)_both] space-y-6">

        {/* Error banner if token fetch failed */}
        {tokenError && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{tokenError}</span>
            </div>
            <button
              onClick={fetchTokenInfo}
              className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Page Header */}
        <div className="page-header flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="page-head-left">
            <div className="page-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>
              </svg>
            </div>
            <div className="page-info">
              <h1>Developer Portal — Hamro API</h1>
              <p>Accept direct UPI payments via API on your custom website or app</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Live / Test Mode Segmented Switch */}
            <div
              role="group"
              aria-label="Gateway mode"
              className="inline-flex items-center p-1 rounded-[10px] bg-black/60 border border-white/10 gap-1"
            >
              <button
                type="button"
                onClick={() => handleModeSelect('live')}
                disabled={isSwitchingMode || !apiOrdersEnabled}
                className={`px-3 py-1.5 rounded-[8px] text-[11px] font-extrabold transition cursor-pointer disabled:opacity-50 ${
                  gatewayMode === 'live'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                Live
              </button>
              <button
                type="button"
                onClick={() => handleModeSelect('test')}
                disabled={isSwitchingMode || !apiOrdersEnabled}
                className={`px-3 py-1.5 rounded-[8px] text-[11px] font-extrabold transition cursor-pointer disabled:opacity-50 ${
                  gatewayMode === 'test'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                Test
              </button>
            </div>

            {apiDocsEnabled ? (
              <a
                href="/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-[10px] bg-gradient-to-r from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold flex items-center gap-1.5 shadow-[0_4px_14px_rgba(255,23,68,0.28)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer shrink-0 no-underline"
                title="Open API Docs"
              >
                <span>API Docs</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={goToPlans}
                className="px-3.5 py-2 rounded-[10px] bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0"
                title={`API Docs require ${reqDocsPlan}`}
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>API Docs · Upgrade to {reqDocsPlan}</span>
              </button>
            )}
          </div>
        </div>

        {/* Test Mode Warning Banner */}
        {gatewayMode === 'test' && (
          <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-between gap-3 text-xs text-amber-200">
            <div className="flex items-center gap-2.5">
              <Radio className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-bold">TEST MODE – no real money</span>
            </div>
            <button
              type="button"
              onClick={() => handleModeSelect('live')}
              disabled={isSwitchingMode || !apiOrdersEnabled}
              className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-100 text-[11px] font-extrabold transition cursor-pointer shrink-0 disabled:opacity-50"
            >
              Switch to Live
            </button>
          </div>
        )}



        {/* Plan Lock Banner for FREE or non-API tiers */}
        {!apiOrdersEnabled && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[rgba(255,30,75,0.14)] to-[rgba(255,184,52,0.08)] border border-[rgba(255,45,85,0.35)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[rgba(255,30,75,0.18)] border border-[rgba(255,45,85,0.35)] flex items-center justify-center text-[#ff4d6d] shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <div className="font-display text-xs font-bold text-[#f5eef0]">
                  Developer API &amp; Orders Locked on {activePlan?.name || 'FREE'}
                </div>
                <p className="text-[11.5px] text-[#e5b8c4] mt-0.5">
                  Upgrade to <strong className="text-white">{reqApiPlan}</strong> to create API payment orders, switch gateway mode, and configure webhooks.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={goToPlans}
              className="px-4 py-2 rounded-[10px] bg-gradient-to-r from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/25 hover:brightness-110 cursor-pointer shrink-0"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Upgrade to {reqApiPlan}</span>
            </button>
          </div>
        )}

        {/* Stat Cards - 2 rows (2 cards per row) */}
        <div className="stats-grid !grid-cols-1 sm:!grid-cols-2">
          <div className="stat-card" data-accent="blue">
            <div className="stat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
                <path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>
              </svg>
            </div>
            <div className="stat-label">API Orders</div>
            <div className="stat-value">{orderStats ? orderStats.total : orders.length}</div>
          </div>

          <div className="stat-card" data-accent="green">
            <div className="stat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9"/>
                <path d="m8.5 12.5 2.5 2.5 4.5-5"/>
              </svg>
            </div>
            <div className="stat-label">Successful</div>
            <div className="stat-value">{orderStats ? orderStats.success : successfulOrders.length}</div>
          </div>

          <div className="stat-card" data-accent="gold">
            <div className="stat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 17l5-6 4 4 8-10"/>
                <path d="M15 5h5v5"/>
              </svg>
            </div>
            <div className="stat-label">This Month</div>
            <div className="stat-value">₹{thisMonthVolume.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
          </div>

          <div className="stat-card" data-accent="gold">
            <div className="stat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9"/>
                <path d="M12 7v5l3 2"/>
              </svg>
            </div>
            <div className="stat-label">Mode Status</div>
            <div className="stat-value uppercase" style={{ color: gatewayMode === 'live' ? '#2bf29a' : '#ffb834', fontSize: '18px' }}>
              {gatewayMode}
            </div>
          </div>
        </div>

        {/* API Settings: mode switch + payment routing (below the dashboard stats) */}
        <ApiSettingsCard
          gatewayMode={gatewayMode}
          apiOrdersEnabled={apiOrdersEnabled}
          isSwitchingMode={isSwitchingMode}
          onSelectMode={handleModeSelect}
          reqApiPlan={reqApiPlan}
          onViewChange={(view) => onViewChange?.(view)}
          showToast={showToast}
          onCashierChanged={onCashierChanged}
          refreshTrigger={refreshTrigger}
        />

        {/* API KEY PANEL */}
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title-wrap">
              <div className="panel-icon">
                <KeyRound className="w-5 h-5 text-[#ff4d6d]" />
              </div>
              <div className="panel-title-text">
                <h2>Your Hamro API Key</h2>
                <p>Pass in request body as <code>hamro_api</code> or via the <code>X-HamroAPI-Key</code> header</p>
              </div>
            </div>
          </div>

          <div className="warn-banner">
            <span className="warn-icon">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </span>
            <span>Keep this private — anyone with this key can create payment orders billed to your account.</span>
          </div>

          {isLoadingToken ? (
            <div className="p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#ff4d6d]" />
              <span>Loading developer credentials...</span>
            </div>
          ) : !isGenerated || !realKey ? (
            <div className="p-5 rounded-2xl bg-black/45 border border-[rgba(255,45,85,0.2)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-display text-sm font-bold text-[#f5eef0]">No Developer API key generated yet</div>
                <p className="text-xs text-[#a08b92]">
                  Generate your secret key to authenticate Developer API calls.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={regenerating || !apiOrdersEnabled}
                className="px-5 py-2.5 rounded-[10px] bg-gradient-to-r from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-rose-600/25 hover:brightness-110 active:scale-95 transition cursor-pointer shrink-0 disabled:opacity-50"
              >
                {regenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
                <span>{regenerating ? 'Generating...' : 'Generate my API key'}</span>
              </button>
            </div>
          ) : (
            <>
              <div className="api-key-field">
                <div className="key-input-wrap">
                  <input 
                    className="key-input" 
                    type="text" 
                    value={isRevealed ? realKey : maskedKey} 
                    readOnly 
                    style={{ letterSpacing: isRevealed ? '0.5px' : '2px' }}
                  />
                </div>
                <button 
                  type="button"
                  className="icon-action" 
                  onClick={() => setIsRevealed(!isRevealed)} 
                  aria-label="Reveal key" 
                  title="Show / hide"
                  style={{ color: isRevealed ? '#2bf29a' : '' }}
                >
                  {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button 
                  type="button"
                  className={`icon-action ${copiedKey ? 'copied' : ''}`} 
                  onClick={handleCopy} 
                  aria-label="Copy key" 
                  title="Copy"
                >
                  {copiedKey ? <Check className="w-4 h-4 text-[#2bf29a]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <div className="key-meta">
                <div className="key-created text-xs text-slate-400">
                  Status: <strong style={{ color: '#fff', marginLeft: '4px' }}>{keyCreatedAt}</strong>
                </div>
                <button
                  type="button"
                  className="btn-danger disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleRegenerateClick}
                  disabled={regenerating || !apiOrdersEnabled}
                >
                  {!apiOrdersEnabled ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Upgrade to {reqApiPlan}</span>
                    </>
                  ) : (
                    <>
                      {regenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      <span>{regenerating ? 'Regenerating...' : 'Regenerate'}</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {isGenerated && realKey && (
            <div className="key-footer-note">
              Regenerating instantly disables the old key — update it everywhere you've used it.
            </div>
          )}
        </div>

        {/* GATEWAY MODE PANEL (ASLI) */}
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title-wrap">
              <div className="panel-icon gold">
                <Radio className="w-5 h-5 text-amber-400" />
              </div>
              <div className="panel-title-text">
                <h2>Gateway Mode</h2>
                <p>Live traffic vs. safe simulator testing</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!apiOrdersEnabled && (
                <button
                  type="button"
                  onClick={goToPlans}
                  className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/35 flex items-center gap-1 cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  <span>Upgrade to {reqApiPlan}</span>
                </button>
              )}
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                gatewayMode === 'live'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}>
                {gatewayMode.toUpperCase()} MODE ACTIVE
              </span>
            </div>
          </div>

          <div className="gateway-desc text-xs text-slate-300 leading-relaxed mb-4">
            Applies to API orders created with <code>/api/developer/create-order</code>.<br />
            <strong>Live:</strong> real UPI checkout, real money, payment auto-detected from your {activeAccountLabel}.<br />
            <strong>Test:</strong> no real money; customer sees a simulator and can select Success, Failed, or Cancelled directly.
          </div>

          {/* TRY IT CARD */}
          <div className="p-4 rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Try It Out</span>
                <span className="text-[10px] uppercase font-bold text-slate-400">Interactive Order Test</span>
              </h3>
              {activePlan?.max_amount !== null && activePlan?.max_amount !== undefined && (
                <span className="text-[10.5px] font-bold text-slate-400">
                  Max ₹{activePlan.max_amount.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2">
              <input 
                type="number" 
                min="1"
                value={tryAmount}
                onChange={(e) => setTryAmount(e.target.value)}
                disabled={!apiOrdersEnabled}
                className="flex-1 bg-black/60 border border-white/15 rounded-xl px-3 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-rose-500 disabled:opacity-50" 
                placeholder="Amount (₹)" 
              />
              {apiOrdersEnabled ? (
                <button 
                  className="btn-primary flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer" 
                  onClick={handleTryIt}
                  disabled={isCreatingTryOrder}
                >
                  {isCreatingTryOrder ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
                  <span>Create Order &amp; Open Checkout</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goToPlans}
                  className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Upgrade to {reqApiPlan}</span>
                </button>
              )}
            </div>

            <p className="text-[11.5px] text-slate-400 leading-relaxed">
              {gatewayMode === 'live' 
                ? '⚠️ Live mode: this generates a real order. You must pay via UPI to complete it.' 
                : 'ℹ️ Test mode: safe simulation. You can click Success/Failed/Cancelled on the checkout page.'}
            </p>

            {lastCreatedOrder && (
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300 truncate">Order: {lastCreatedOrder.id}</span>
                <a 
                  href={lastCreatedOrder.url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-rose-400 hover:text-white flex items-center gap-1 shrink-0 font-sans font-bold"
                >
                  <span>Re-open</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* WEBHOOKS PANEL */}
        <div className="panel">
          <div className="panel-head">
            <div className="panel-title-wrap">
              <div className="panel-icon blue">
                <Globe className="w-5 h-5 text-sky-400" />
              </div>
              <div className="panel-title-text">
                <h2>Webhooks</h2>
                <p>Instant server-to-server notifications for order status changes</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isWebhookLocked ? (
                <button
                  type="button"
                  onClick={goToPlans}
                  className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/35 flex items-center gap-1 cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  <span>Upgrade to {reqWebhookPlan}</span>
                </button>
              ) : (
                <span className="wh-badge">
                  {webhooksList.length} / {effectiveWebhookLimit === null ? 'Unlimited' : effectiveWebhookLimit} used
                </span>
              )}
            </div>
          </div>

          <div className="wh-desc text-xs text-slate-400">
            Hamro Pay dispatches an instant HTTP POST to your webhook endpoint whenever an API order updates to <code>success</code>, <code>failed</code>, or <code>cancelled</code>.
          </div>

          {isWebhookLocked ? (
            <div className="p-4 rounded-xl bg-black/45 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5 text-xs text-amber-200">
                <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Webhooks are locked on <strong className="text-white">{activePlan?.name || 'FREE'}</strong>. Upgrade to add webhook URLs.
                </span>
              </div>
              <button
                type="button"
                onClick={goToPlans}
                className="px-3.5 py-2 rounded-[10px] bg-gradient-to-r from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Upgrade to {reqWebhookPlan}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 mb-4">
              {webhooksList.length > 0 && (
                <div className="space-y-2">
                  {webhooksList.map((wh, i) => (
                    <div key={`${wh.url}-${i}`} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-black/50 border border-emerald-500/30 text-xs font-mono">
                      <span className="text-emerald-400 font-semibold truncate mr-2">✓ {wh.url}</span>
                      <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTestWebhook(wh.url)}
                        disabled={testingUrl !== null}
                        className="text-sky-300 hover:text-white transition font-sans font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        {testingUrl === wh.url ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        <span>Test</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => handleDeleteWebhook(wh.url)}
                        disabled={deletingUrl === wh.url || isDeletingAll}
                        className="text-rose-400 hover:text-white transition font-sans font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        {deletingUrl === wh.url ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                        <span>Delete</span>
                      </button>
                      </div>
                    </div>
                  ))}
                  {webhooksList.length > 1 && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleDeleteWebhook()}
                        disabled={isDeletingAll}
                        className="text-[11px] font-bold text-rose-400 hover:text-rose-300 underline cursor-pointer disabled:opacity-50"
                      >
                        {isDeletingAll ? 'Removing all...' : 'Remove all webhooks'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {canAddMoreWebhooks ? (
                <div className="space-y-2">
                  <div className="wh-input-row flex flex-col sm:flex-row gap-2">
                    <div className="input-wrap flex-1">
                      <input 
                        className={`wh-input w-full bg-black/60 border rounded-xl px-3 py-2.5 text-xs font-mono text-white ${webhookError ? 'border-rose-500/70' : 'border-white/15'}`}
                        type="url" 
                        value={whInput} 
                        onChange={(e) => {
                          setWhInput(e.target.value);
                          if (webhookError) setWebhookError(null);
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddWebhook()}
                        placeholder="https://yourdomain.com/api/hamropay/webhook" 
                      />
                    </div>
                    <button 
                      className="btn-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed" 
                      onClick={handleAddWebhook}
                      disabled={isSavingWebhook}
                    >
                      {isSavingWebhook ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>Set Webhook</span>
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 bg-white/10 border border-white/15 text-white hover:bg-white/15 disabled:opacity-50"
                      onClick={() => handleTestWebhook()}
                      disabled={testingUrl !== null}
                    >
                      {testingUrl === '*' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>Test</span>
                    </button>
                  </div>
                  {webhookError && (
                    <div className="text-[11.5px] font-semibold text-rose-400 px-1">
                      {webhookError}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300">
                  <span>All {effectiveWebhookLimit} webhook slot{effectiveWebhookLimit === 1 ? '' : 's'} used.</span>
                  <button
                    type="button"
                    onClick={goToPlans}
                    className="text-rose-400 hover:text-rose-300 font-extrabold cursor-pointer"
                  >
                    Upgrade for more
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="payload-box">
            <div className="payload-label">PAYLOAD FORMAT</div>
            <div className="payload-code">
              {`{ "event": "payment.success", "order_id": "HP...", "link_id": null, "utr": "...", "amount": 100, "net_amount": 100, "commission": 2 }`}
            </div>
          </div>

          <ApiWebhookExtras showToast={showToast} webhookLimit={effectiveWebhookLimit as number | null} reloadKey={webhookLogKey} />
          <WebhookDeliveryLog showToast={showToast} reloadKey={webhookLogKey} />
        </div>

        {/* DEVELOPER ORDERS TABLE */}
        <div className="panel">
          <div className="panel-head flex items-center justify-between">
            <div className="panel-title-wrap">
              <div className="panel-title-text">
                <h2>API Orders History</h2>
                <p>Real-time log of orders generated via Developer API</p>
              </div>
            </div>
            <button 
              onClick={() => fetchOrders(false)} 
              disabled={isLoadingOrders}
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 flex items-center gap-1.5 cursor-pointer transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingOrders ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="empty-state py-8 text-center text-slate-400 space-y-2">
              <div className="text-xs">No Developer API orders created yet.</div>
              <div className="text-[11px] text-slate-500">
                Call <code>POST /api/developer/create-order</code> or use the "Try It Out" card above to test.
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider font-extrabold">
                    <th className="py-2.5 px-3">Order ID</th>
                    <th className="py-2.5 px-3">Title</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Mode</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {orders.map((ord, idx) => (
                    <tr key={ord.order_id || idx} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-3 font-mono font-bold text-white">
                        {ord.order_id}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {ord.title || 'API Order'}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-400">
                        ₹{(Number(ord.pay_amount || ord.amount) || 0).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${ord.mode === 'test' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                          {ord.mode || 'live'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          ord.status === 'success' || ord.status === 'paid'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : ord.status === 'pending'
                              ? 'bg-amber-500/20 text-amber-300 animate-pulse'
                              : 'bg-rose-500/20 text-rose-300'
                        }`}>
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
                        {ord.created_at ? new Date(ord.created_at).toLocaleDateString() : 'Recent'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* Confirm Regenerate Key Modal */}
      {confirmRegenOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040102]/85 backdrop-blur-md"
          onClick={() => setConfirmRegenOpen(false)}
        >
          <div
            className="relative w-full max-w-[420px] rounded-[16px] bg-[#110508] border border-rose-500/35 p-6 space-y-4 shadow-[0_32px_80px_rgba(0,0,0,0.85)] text-[#f5eef0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/35 grid place-items-center text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#f5eef0]">Regenerate API Key?</h3>
            </div>
            <p className="text-xs text-[#a08b92] leading-relaxed">
              Your old key stops working immediately. Update all your websites and servers that use it.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRegenOpen(false)}
                className="px-4 py-2 rounded-[10px] bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#f5eef0] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRegenerate}
                className="px-4 py-2 rounded-[10px] bg-gradient-to-br from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold shadow-md shadow-rose-600/25 hover:brightness-110 transition cursor-pointer"
              >
                Regenerate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Gateway Mode Switch Modal */}
      {confirmModeSwitch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040102]/85 backdrop-blur-md"
          onClick={() => setConfirmModeSwitch(null)}
        >
          <div
            className="relative w-full max-w-[420px] rounded-[16px] bg-[#110508] border border-amber-500/35 p-6 space-y-4 shadow-[0_32px_80px_rgba(0,0,0,0.85)] text-[#f5eef0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/35 grid place-items-center text-amber-400 shrink-0">
                <Radio className="w-5 h-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-[#f5eef0]">
                Switch to {confirmModeSwitch.toUpperCase()} mode?
              </h3>
            </div>
            <p className="text-xs text-[#a08b92] leading-relaxed">
              {confirmModeSwitch === 'live'
                ? `Customers will make real UPI payments directly into your ${activeAccountLabel}.`
                : 'Real payments will stop for API orders. Customers will see a test simulator instead.'}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModeSwitch(null)}
                className="px-4 py-2 rounded-[10px] bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#f5eef0] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmModeSwitch}
                className="px-4 py-2 rounded-[10px] bg-gradient-to-br from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold shadow-md shadow-rose-600/25 hover:brightness-110 transition cursor-pointer"
              >
                Switch to {confirmModeSwitch.toUpperCase()}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
