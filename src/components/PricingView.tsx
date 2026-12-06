import React, { useState, useEffect, useCallback } from 'react';
import {
  Zap,
  Check,
  Lock,
  Award,
  Crown,
  Code2,
  Star,
  Sparkles,
  Loader2,
  Shield,
  Rocket,
  Clock,
  RefreshCw,
  AlertCircle,
  QrCode,
  Receipt,
  X,
} from 'lucide-react';
import { CurrentPlanState, PlanDefinition, PlanDurationOption } from '../types';
import {
  getPlans,
  getCurrentPlan,
  getPlanDurations,
  buildFallbackPlanDurations,
  getDaysLeftFromExpiry,
  hasDeveloperPortalAccess,
  hasApiDocsAccess,
  ShowToastFn,
} from '../services/plans.service';
import {
  BillingOrder,
  createBillingCheckout,
  getBillingOrders,
  formatBillingError,
} from '../services/billing.service';
import { getCreditBalance } from '../services/credits.service';
import BillingCheckoutModal from './BillingCheckoutModal';

interface PricingViewProps {
  currentPlanState?: CurrentPlanState | null;
  plansCatalog?: PlanDefinition[];
  onPlanUpdated?: (nextState: CurrentPlanState) => void;
  showToast?: ShowToastFn;
  onViewChange?: (view: string) => void;
}

const getPlanStyleMeta = (name: string) => {
  const upper = name.toUpperCase();
  switch (upper) {
    case 'FREE':
      return { iconType: 'slate', Icon: Zap, tag: null, isPopular: false };
    case 'BASIC':
      return { iconType: 'gold', Icon: Award, tag: 'Starter', isPopular: false };
    case 'STARTER':
      return { iconType: 'purple', Icon: Rocket, tag: null, isPopular: false };
    case 'GROWTH':
      return { iconType: 'blue', Icon: Star, tag: null, isPopular: true };
    case 'BUSINESS':
      return { iconType: 'red', Icon: Code2, tag: 'API + Themes', isPopular: false };
    case 'ADVANCE':
      return { iconType: 'gold', Icon: Crown, tag: 'Branding', isPopular: false };
    case 'ELITE':
      return { iconType: 'purple', Icon: Sparkles, tag: 'Max Scale', isPopular: false };
    default:
      return { iconType: 'blue', Icon: Shield, tag: null, isPopular: false };
  }
};

const formatAccountsText = (accounts?: PlanDefinition['accounts']): string => {
  if (!accounts) return 'Cashier accounts';
  const vals = [accounts.fampay, accounts.paytm_mid, accounts.amazon];
  const allNull = vals.every((v) => v === null);
  if (allNull) return 'Unlimited cashier accounts';
  if (vals[0] !== null && vals[0] === vals[1] && vals[1] === vals[2]) {
    const n = vals[0]!;
    return `${n} account${n === 1 ? '' : 's'} per provider`;
  }
  const fmt = (v: number | null) => (v === null ? '∞' : String(v));
  return `FamPay ${fmt(accounts.fampay)} · Paytm ${fmt(accounts.paytm_mid)} · Amazon ${fmt(accounts.amazon)}`;
};

const buildPlanFeatures = (plan: PlanDefinition) => {
  const linksText =
    plan.links_per_month === null
      ? 'Unlimited payment links'
      : `${plan.links_per_month.toLocaleString('en-IN')}/month payment links`;
  const linksBold =
    plan.links_per_month === null
      ? 'Unlimited'
      : `${plan.links_per_month.toLocaleString('en-IN')}/month`;

  const expiryText =
    plan.link_expiry_days === null
      ? 'Never expires'
      : `${plan.link_expiry_days} day link expiry`;
  const expiryBold =
    plan.link_expiry_days === null ? 'Never expires' : `${plan.link_expiry_days} day`;

  const maxAmountText =
    plan.max_amount === null
      ? 'Unlimited amount per link'
      : `Up to ₹${plan.max_amount.toLocaleString('en-IN')} per link`;
  const maxAmountBold =
    plan.max_amount === null ? 'Unlimited' : `₹${plan.max_amount.toLocaleString('en-IN')}`;

  const commissionText = `${plan.commission}% commission`;
  const commissionBold = `${plan.commission}%`;

  const webhooksLocked = plan.webhooks === 0;
  const webhooksText =
    plan.webhooks === null
      ? 'Unlimited webhooks'
      : plan.webhooks === 0
        ? 'Webhooks'
        : `${plan.webhooks} webhook${plan.webhooks === 1 ? '' : 's'}`;
  const webhooksBold =
    plan.webhooks === null ? 'Unlimited' : plan.webhooks === 0 ? '' : String(plan.webhooks);

  const accountsText = formatAccountsText(plan.accounts);

  const storeProductsFeature =
    plan.store_products !== undefined
      ? [
          {
            text:
              plan.store_products === null
                ? 'Unlimited store products'
                : plan.store_products === 0
                  ? 'Store products'
                  : `${plan.store_products.toLocaleString('en-IN')} store products`,
            locked: plan.store_products === 0,
            bold:
              plan.store_products === null
                ? 'Unlimited'
                : plan.store_products === 0
                  ? ''
                  : String(plan.store_products),
          },
        ]
      : [];

  const storeOrdersFeature =
    plan.store_orders_per_month !== undefined
      ? [
          {
            text:
              plan.store_orders_per_month === null
                ? 'Unlimited store orders/mo'
                : plan.store_orders_per_month === 0
                  ? 'Store orders'
                  : `${plan.store_orders_per_month.toLocaleString('en-IN')}/mo store orders`,
            locked: plan.store_orders_per_month === 0,
            bold:
              plan.store_orders_per_month === null
                ? 'Unlimited'
                : plan.store_orders_per_month === 0
                  ? ''
                  : `${plan.store_orders_per_month.toLocaleString('en-IN')}/mo`,
          },
        ]
      : [];

  const storeCustomFeature =
    plan.store_custom !== undefined
      ? [{ text: 'Custom store design', locked: !plan.store_custom, bold: '' }]
      : [];

  return [
    { text: linksText, locked: false, bold: linksBold },
    { text: expiryText, locked: false, bold: expiryBold },
    { text: maxAmountText, locked: false, bold: maxAmountBold },
    { text: commissionText, locked: false, bold: commissionBold },
    { text: accountsText, locked: false, bold: '' },
    { text: webhooksText, locked: webhooksLocked, bold: webhooksBold },
    ...storeProductsFeature,
    ...storeOrdersFeature,
    ...storeCustomFeature,
    { text: 'Developer Portal & API', locked: !hasDeveloperPortalAccess(plan), bold: '' },
    { text: 'API integration docs', locked: !hasApiDocsAccess(plan), bold: '' },
    { text: 'Custom themes & QR styling', locked: !(plan.custom_pages || plan.qr_theme), bold: '' },
    { text: 'Custom branding & logo', locked: !plan.branding, bold: '' },
    ...(plan.advanced_api ? [{ text: 'Advanced API access', locked: false, bold: '' }] : []),
    ...(plan.multiple_pages ? [{ text: 'Multiple checkout pages', locked: false, bold: '' }] : []),
  ];
};

const computeTotalAccountLimit = (accounts?: PlanDefinition['accounts']): number | null => {
  if (!accounts) return null;
  const vals = [accounts.fampay, accounts.paytm_mid, accounts.amazon];
  if (vals.some((v) => v === null)) return null;
  return vals.reduce<number>((sum, v) => sum + Number(v || 0), 0);
};

const formatMoney = (value: number): string => {
  const num = Number(value || 0);
  return Number.isInteger(num)
    ? num.toLocaleString('en-IN')
    : num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatDateShort = (iso?: string | null): string | null => {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (isNaN(ms)) return null;
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function PricingView({
  currentPlanState: propPlanState,
  plansCatalog: propPlansCatalog,
  onPlanUpdated,
  showToast,
  onViewChange,
}: PricingViewProps) {
  const [plans, setPlans] = useState<PlanDefinition[]>(propPlansCatalog || []);
  const [currentState, setCurrentState] = useState<CurrentPlanState | null>(propPlanState || null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedMonths, setSelectedMonths] = useState<number>(1);
  const [globalDurations, setGlobalDurations] = useState<PlanDurationOption[]>(() =>
    buildFallbackPlanDurations(0)
  );
  const [planDurationsMap, setPlanDurationsMap] = useState<Record<string, PlanDurationOption[]>>({});
  const [loadingPlanDurations, setLoadingPlanDurations] = useState<boolean>(false);

  const [selectedPlanForModal, setSelectedPlanForModal] = useState<PlanDefinition | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [checkingOutPlan, setCheckingOutPlan] = useState<string | null>(null);
  const [checkoutOrder, setCheckoutOrder] = useState<BillingOrder | null>(null);
  const [pendingRetryPlan, setPendingRetryPlan] = useState<{ plan: string; months: number } | null>(
    null
  );
  const [billingOrders, setBillingOrders] = useState<BillingOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);

  const notify = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    showToast?.(msg, type);
  };

  const loadBillingOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const orders = await getBillingOrders();
      setBillingOrders(orders);
    } catch {
      // Keep existing orders on transient failure
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const fetchPlanDurationsFor = useCallback(
    async (planName: string, monthlyPrice: number): Promise<PlanDurationOption[]> => {
      const key = planName.toUpperCase();
      setLoadingPlanDurations(true);
      try {
        const list = await getPlanDurations(key, monthlyPrice);
        setPlanDurationsMap((prev) => ({ ...prev, [key]: list }));
        return list;
      } finally {
        setLoadingPlanDurations(false);
      }
    },
    []
  );

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [fetchedPlans, baseDurations] = await Promise.all([
        getPlans(),
        getPlanDurations(),
      ]);
      setPlans(fetchedPlans);
      setGlobalDurations(baseDurations);

      // Prefetch duration pricing for paid plans in parallel
      const paidPlans = fetchedPlans.filter((p) => Number(p.price) > 0);
      Promise.allSettled(
        paidPlans.map((p) =>
          getPlanDurations(p.name.toUpperCase(), Number(p.price)).then((opts) => ({
            key: p.name.toUpperCase(),
            opts,
          }))
        )
      ).then((results) => {
        const nextMap: Record<string, PlanDurationOption[]> = {};
        for (const r of results) {
          if (r.status === 'fulfilled') {
            nextMap[r.value.key] = r.value.opts;
          }
        }
        if (Object.keys(nextMap).length > 0) {
          setPlanDurationsMap((prev) => ({ ...prev, ...nextMap }));
        }
      });

      try {
        const cur = await getCurrentPlan(fetchedPlans);
        setCurrentState(cur);
        onPlanUpdated?.(cur);
      } catch {
        // Keep propPlanState if /current temporarily unavailable
      }
      loadBillingOrders();
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to load plans');
    } finally {
      setIsLoading(false);
    }
  }, [onPlanUpdated, loadBillingOrders]);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (propPlanState) {
      setCurrentState(propPlanState);
    }
  }, [propPlanState]);

  const activePlan = currentState?.plan ?? null;
  const activePlanName = activePlan?.name ? activePlan.name.toUpperCase() : null;
  const daysLeft = getDaysLeftFromExpiry(currentState?.expires_at || null);
  const usage = currentState?.usage;

  const linksUsed = usage?.links_used ?? 0;
  const linksLimit =
    usage?.links_limit !== undefined ? usage.links_limit : activePlan?.links_per_month ?? null;
  const webhooksUsed = usage?.webhooks_used ?? 0;
  const webhooksLimit =
    usage?.webhooks_limit !== undefined ? usage.webhooks_limit : activePlan?.webhooks ?? null;
  const accountsUsed = usage?.accounts_used ?? 0;
  const accountsLimit =
    usage?.accounts_limit !== undefined
      ? usage.accounts_limit
      : computeTotalAccountLimit(activePlan?.accounts);

  const getOptionForPlan = (plan: PlanDefinition, months: number): PlanDurationOption => {
    const key = plan.name.toUpperCase();
    const list = planDurationsMap[key];
    if (list && list.length > 0) {
      const match = list.find((o) => Number(o.months) === months);
      if (match) return match;
    }
    const baseGlobal = globalDurations.find((g) => Number(g.months) === months);
    const discount_percent = baseGlobal?.discount_percent ?? 0;
    const base_price = Math.round(Number(plan.price) * months * 100) / 100;
    const discount_amount = Math.round(((base_price * discount_percent) / 100) * 100) / 100;
    const final_price = Math.max(0, Math.round((base_price - discount_amount) * 100) / 100);
    return {
      months,
      monthly_price: Number(plan.price),
      base_price,
      discount_percent,
      discount_amount,
      final_price,
      duration_days: baseGlobal?.duration_days ?? (months === 12 ? 365 : months === 24 ? 730 : months * 30),
    };
  };

  const openPlanPurchaseModal = (plan: PlanDefinition) => {
    setModalError(null);
    setSelectedPlanForModal(plan);
    fetchPlanDurationsFor(plan.name, Number(plan.price));
  };

  const startPlanCheckout = async (planName: string, months: number) => {
    if (checkingOutPlan) return;
    setCheckingOutPlan(planName);
    setPendingRetryPlan({ plan: planName, months });
    setModalError(null);
    try {
      const order = await createBillingCheckout({ kind: 'plan', plan: planName, months });
      setSelectedPlanForModal(null);
      setCheckoutOrder(order);
      loadBillingOrders();
    } catch (err: any) {
      const code = String(err?.code || err?.data?.code || '').toUpperCase();
      const msg = formatBillingError(err, 'Unable to start plan checkout');
      if (code === 'MIGRATION_NEEDED') {
        setSelectedMonths(1);
      }
      setModalError(msg);
      notify(msg, 'error');
    } finally {
      setCheckingOutPlan(null);
    }
  };

  const resumeOrderCheckout = async (orderItem: BillingOrder) => {
    const key = orderItem.order_id;
    if (checkingOutPlan) return;
    setCheckingOutPlan(key);
    try {
      const ordMonths = Number(orderItem.months || 1);
      const freshOrder =
        orderItem.kind === 'plan' && orderItem.plan_name
          ? await createBillingCheckout({
              kind: 'plan',
              plan: orderItem.plan_name,
              months: ordMonths,
            })
          : await createBillingCheckout({
              kind: 'credits',
              amount: Number(orderItem.credits ?? orderItem.base_amount),
            });
      if (orderItem.kind === 'plan' && orderItem.plan_name) {
        setPendingRetryPlan({ plan: orderItem.plan_name, months: ordMonths });
      }
      setCheckoutOrder(freshOrder);
    } catch (err: any) {
      const code = String(err?.code || err?.data?.code || '').toUpperCase();
      if (code === 'MIGRATION_NEEDED') {
        setSelectedMonths(1);
      }
      notify(formatBillingError(err, 'Unable to resume payment order'), 'error');
    } finally {
      setCheckingOutPlan(null);
    }
  };

  const handleCheckoutFulfilled = async (fulfilledOrder: BillingOrder) => {
    try {
      const updated = await getCurrentPlan(plans).catch(() => null);
      if (updated) {
        setCurrentState(updated);
        onPlanUpdated?.(updated);
      }
      await getCreditBalance().catch(() => {});
      const expStr = formatDateShort(
        fulfilledOrder.plan_expires_at || updated?.expires_at || null
      );
      notify(
        fulfilledOrder.kind === 'plan'
          ? expStr
            ? `${fulfilledOrder.plan_name || 'Plan'} activated until ${expStr}!`
            : `${fulfilledOrder.plan_name || 'Plan'} activated successfully!`
          : 'Credits added to your balance!',
        'success'
      );
    } finally {
      loadBillingOrders();
    }
  };

  const renderUsageBar = (
    label: string,
    used: number,
    limit: number | null,
    subHint?: string
  ) => {
    const isUnlimited = limit === null;
    const pct = isUnlimited || limit <= 0 ? 0 : Math.min(100, Math.round((used / limit) * 100));
    const isNearLimit = !isUnlimited && limit > 0 && pct >= 85;

    return (
      <div className="p-3.5 rounded-[10px] bg-[#0a0204] border border-[rgba(255,23,68,0.22)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b89fa5]">
            {label}
          </span>
          <span className="text-xs font-bold font-display tabular-nums text-white">
            {used.toLocaleString('en-IN')} / {isUnlimited ? '∞' : limit.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isUnlimited
                ? 'bg-[#22c55e]/75'
                : isNearLimit
                  ? 'bg-gradient-to-r from-[#ffb020] to-[#ff1744]'
                  : 'bg-gradient-to-r from-[#22c55e] to-[#16a34a]'
            }`}
            style={{ width: isUnlimited ? '100%' : `${Math.max(used > 0 ? 6 : 0, pct)}%` }}
          />
        </div>
        {subHint && (
          <div className="text-[10.5px] text-[#83686e] font-semibold">{subHint}</div>
        )}
      </div>
    );
  };

  const modalDurationOptions = selectedPlanForModal
    ? planDurationsMap[selectedPlanForModal.name.toUpperCase()] ||
      buildFallbackPlanDurations(Number(selectedPlanForModal.price))
    : [];
  const activeModalDuration =
    modalDurationOptions.find((d) => Number(d.months) === selectedMonths) ||
    modalDurationOptions[0] ||
    null;

  return (
    <div style={{ paddingBottom: '48px' }}>
      {/* Page Head */}
      <div className="plan-page-head">
        <h1 className="plan-page-title">Choose Your Plan</h1>
        <p className="plan-page-sub">
          Upgrade to unlock higher amounts, more links, API orders, webhooks, and custom checkout branding.
        </p>
        <div className="current-badge">
          <span style={{ color: 'var(--muted, #b89fa5)' }}>Current:</span>
          {!activePlanName ? (
            <span className="inline-block w-20 h-4 rounded-md bg-white/10 animate-pulse align-middle" />
          ) : (
            <span className="plan-name-badge">
              <span className="bolt">⚡</span> {activePlanName}
            </span>
          )}
          {activePlan && activePlan.price > 0 && daysLeft !== null && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2bf29a] pl-2 border-l border-white/15">
              <Clock className="w-3 h-3" />
              {daysLeft === 0 ? 'Expires today' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
            </span>
          )}
        </div>
      </div>

      {/* Current Plan & Usage Summary */}
      {!currentState || !activePlan || !activePlanName ? (
        <div className="mb-7 p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-[rgba(24,6,10,0.86)] to-[rgba(12,2,6,0.96)] border border-[rgba(255,45,85,0.2)] shadow-xl space-y-4 animate-pulse">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[rgba(255,45,85,0.12)]">
            <div className="space-y-2">
              <div className="h-4 w-48 rounded bg-white/10" />
              <div className="h-3 w-64 rounded bg-white/5" />
            </div>
            <div className="h-8 w-32 rounded-xl bg-white/10" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-black/40 border border-white/5" />
            ))}
          </div>
        </div>
      ) : (
        <div className="mb-7 p-4 sm:p-5 rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)] shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[rgba(255,23,68,0.12)]">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-sm font-bold text-[#f5eef0] tracking-tight">
                  Active Plan Usage — {activePlanName}
                </h2>
                <span className="text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {activePlan.commission}% Commission
                </span>
              </div>
              <p className="text-[11.5px] text-[#b89fa5] mt-0.5">
                {activePlan.price > 0 && currentState.expires_at
                  ? `Valid until ${formatDateShort(currentState.expires_at)} (${daysLeft ?? 0} day${daysLeft === 1 ? '' : 's'} left)`
                  : 'Free tier — upgrade anytime via instant UPI QR'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onViewChange?.('wallet')}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-extrabold text-white transition cursor-pointer self-start sm:self-auto"
            >
              + Buy Hamro Credits
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {renderUsageBar(
              'Links this month',
              linksUsed,
              linksLimit,
              linksLimit === null ? 'Unlimited monthly links' : `${Math.max(0, linksLimit - linksUsed)} remaining`
            )}
            {renderUsageBar(
              'Webhooks',
              webhooksUsed,
              webhooksLimit,
              webhooksLimit === 0
                ? 'Locked on current plan'
                : webhooksLimit === null
                  ? 'Unlimited webhooks'
                  : `${Math.max(0, webhooksLimit - webhooksUsed)} slots available`
            )}
            {renderUsageBar(
              'Cashier accounts',
              accountsUsed,
              accountsLimit,
              accountsLimit === null ? 'Unlimited cashier accounts' : 'Across FamPay, Paytm & Amazon Pay'
            )}
          </div>
        </div>
      )}

      {/* Duration Segmented Selector */}
      {!isLoading && !loadError && plans.length > 0 && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)]">
          <div className="text-xs font-bold text-[#f5eef0]">
            Choose duration
            <span className="ml-2 text-[11px] font-medium text-[#b89fa5]">
              Longer durations reduce your monthly rate
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Plan duration">
            {globalDurations.map((opt) => {
              const isSelected = selectedMonths === opt.months;
              return (
                <button
                  key={opt.months}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedMonths(opt.months)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
                    isSelected
                      ? 'bg-[#ff1e4b] text-white border-[#ff4d6d] shadow-[0_4px_14px_rgba(255,30,75,0.35)]'
                      : 'bg-white/5 text-[#d4c2c7] border-white/10 hover:bg-white/10'
                  }`}
                >
                  <span>
                    {opt.months} {opt.months === 1 ? 'Month' : 'Months'}
                  </span>
                  {opt.discount_percent > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isSelected
                          ? 'bg-emerald-950/80 text-[#2bf29a]'
                          : 'bg-emerald-500/15 text-[#2bf29a]'
                      }`}
                    >
                      Save {opt.discount_percent}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Plans Grid */}
      {isLoading ? (
        <div className="plans-grid">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div
              key={i}
              className="plan-card animate-pulse"
              style={{ minHeight: '420px', opacity: 0.6 }}
            />
          ))}
        </div>
      ) : loadError ? (
        <div className="p-8 rounded-2xl bg-[rgba(24,6,10,0.85)] border border-rose-500/30 text-center space-y-3 mb-6">
          <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
          <div className="text-sm font-bold text-white">{loadError}</div>
          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <div className="plans-grid">
          {plans.map((plan) => {
            const meta = getPlanStyleMeta(plan.name);
            const PlanIcon = meta.Icon;
            const isCurrent = Boolean(activePlanName && plan.name.toUpperCase() === activePlanName);
            const isFree = Number(plan.price) === 0;
            const features = buildPlanFeatures(plan);
            const isUpgrading = checkingOutPlan === plan.name;
            const durationOpt = getOptionForPlan(plan, selectedMonths);
            const displayPrice = isFree ? 0 : durationOpt.final_price;
            const displayDays = isFree ? plan.duration_days || 30 : durationOpt.duration_days;
            const perMonthPrice =
              selectedMonths > 1 && !isFree
                ? Math.round((displayPrice / selectedMonths) * 100) / 100
                : null;

            return (
              <div
                key={plan.name}
                className={`plan-card ${isCurrent ? 'active' : ''} ${meta.isPopular ? 'popular' : ''}`}
              >
                {/* Ribbon */}
                {isCurrent ? (
                  <div className="plan-ribbon active-plan">
                    <Check style={{ width: 10, height: 10, strokeWidth: 3 }} />
                    <span>Active Plan</span>
                  </div>
                ) : meta.isPopular ? (
                  <div className="plan-ribbon popular-plan">
                    <Star style={{ width: 10, height: 10, fill: 'currentColor' }} />
                    <span>Most Popular</span>
                  </div>
                ) : null}

                {/* Plan Icon */}
                <div className={`plan-icon ${meta.iconType}`}>
                  <PlanIcon />
                </div>

                {/* Plan Name */}
                <div className="plan-name-title">
                  <span>{plan.name}</span>
                  {meta.tag && <span className="plan-tag">{meta.tag}</span>}
                </div>

                {/* Price */}
                <div className="plan-price-box">
                  {isFree ? (
                    <span className="amount free">₹0</span>
                  ) : (
                    <>
                      <span className="amount">₹{formatMoney(displayPrice)}</span>
                      <span className="period">/{displayDays} days</span>
                      {durationOpt.discount_percent > 0 && (
                        <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-[#2bf29a] border border-emerald-500/30">
                          Save {durationOpt.discount_percent}%
                        </span>
                      )}
                    </>
                  )}
                </div>
                {perMonthPrice !== null && (
                  <div style={{ fontSize: '11px', color: '#b89fa5', marginTop: '-6px', marginBottom: '10px', fontWeight: 600 }}>
                    ₹{formatMoney(perMonthPrice)}/mo · {selectedMonths} months
                  </div>
                )}

                {/* Features List */}
                <div className="plan-features-list">
                  {features.map((feat, idx) => (
                    <div
                      key={idx}
                      className={`plan-feature-item ${feat.locked ? 'locked' : ''}`}
                    >
                      <span className="plan-feature-icon">
                        {feat.locked ? (
                          <Lock style={{ width: 9, height: 9 }} />
                        ) : (
                          <Check style={{ width: 9, height: 9, strokeWidth: 3 }} />
                        )}
                      </span>
                      <span>
                        {feat.bold ? (
                          <>
                            <strong>{feat.bold}</strong>
                            {feat.text.replace(feat.bold, '')}
                          </>
                        ) : (
                          feat.text
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Action Button */}
                {isCurrent && isFree ? (
                  <button className="plan-action-btn current" disabled>
                    <Check style={{ width: 13, height: 13, strokeWidth: 2.6 }} />
                    <span>Current Plan</span>
                  </button>
                ) : isFree ? (
                  <button className="plan-action-btn current" disabled>
                    <span>Free Tier</span>
                  </button>
                ) : isCurrent ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
                    <button
                      type="button"
                      onClick={() => openPlanPurchaseModal(plan)}
                      disabled={Boolean(checkingOutPlan)}
                      className="plan-action-btn upgrade"
                    >
                      {isUpgrading ? (
                        <Loader2 className="animate-spin" style={{ width: 14, height: 14 }} />
                      ) : (
                        <RefreshCw style={{ width: 13, height: 13 }} />
                      )}
                      <span>
                        {isUpgrading
                          ? 'Processing...'
                          : `Renew (+${displayDays}d) — ₹${formatMoney(displayPrice)}`}
                      </span>
                    </button>
                    <span style={{ fontSize: '10px', color: '#2bf29a', textAlign: 'center', fontWeight: 700 }}>
                      Extends active plan by {displayDays} days
                    </span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
                    <button
                      type="button"
                      onClick={() => openPlanPurchaseModal(plan)}
                      disabled={Boolean(checkingOutPlan)}
                      className="plan-action-btn upgrade"
                    >
                      {isUpgrading ? (
                        <Loader2 className="animate-spin" style={{ width: 14, height: 14 }} />
                      ) : (
                        <QrCode style={{ width: 13, height: 13 }} />
                      )}
                      <span>
                        {isUpgrading
                          ? 'Processing...'
                          : `Upgrade — ₹${formatMoney(displayPrice)}`}
                      </span>
                    </button>
                    <span style={{ fontSize: '10px', color: '#ff8ca3', textAlign: 'center', fontWeight: 600 }}>
                      Pay via UPI QR
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Note */}
      <div className="plan-note">
        Choose <strong>1 to 24 months</strong>
        {(() => {
          const maxDisc = globalDurations.reduce(
            (m, d) => Math.max(m, Number(d.discount_percent || 0)),
            0
          );
          return maxDisc > 0 ? ` (save up to ${maxDisc}%)` : '';
        })()}
        . Upgrades &amp; renewals activate automatically via <strong>UPI QR</strong>.
      </div>

      {/* Billing Order History */}
      {billingOrders.length > 0 && (
        <div className="mt-8 p-4 sm:p-5 rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)] shadow-xl space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,23,68,0.12)]">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#ff8ca3]" />
              <h3 className="font-display text-sm font-bold text-[#f5eef0]">Billing Orders History</h3>
            </div>
            <button
              type="button"
              onClick={loadBillingOrders}
              disabled={loadingOrders}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-[#d4c2c7] flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${loadingOrders ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-[#a08b92]">
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Pay Amount</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">UTR</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {billingOrders.slice(0, 10).map((ord) => {
                  const statusLower = String(ord.status || '').toLowerCase();
                  const isPaid = statusLower === 'paid';
                  const isPending = statusLower === 'pending';
                  return (
                    <tr key={ord.order_id} className="border-b border-white/5 last:border-b-0">
                      <td className="py-2.5 pr-3 font-semibold text-[#f5eef0] whitespace-nowrap">
                        {ord.kind === 'plan'
                          ? `${ord.plan_name || 'Plan'}${ord.months ? ` · ${ord.months}m` : ' Plan'}`
                          : `${(ord.credits ?? ord.base_amount).toLocaleString('en-IN')} Credits`}
                      </td>
                      <td className="py-2.5 pr-3 font-display font-bold tabular-nums text-[#22c55e] whitespace-nowrap">
                        ₹{Number(ord.pay_amount ?? ord.base_amount).toFixed(2)}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            isPaid
                              ? 'bg-emerald-500/15 text-[#22c55e] border border-emerald-500/30'
                              : isPending
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : 'bg-white/5 text-[#b89fa5] border border-white/10'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-[#b89fa5]">
                        {ord.utr || '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-[#83686e] whitespace-nowrap">
                        {ord.created_at
                          ? new Date(ord.created_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })
                          : '—'}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        {isPending ? (
                          <button
                            type="button"
                            disabled={checkingOutPlan === ord.order_id}
                            onClick={() => resumeOrderCheckout(ord)}
                            className="px-2.5 py-1 rounded-lg bg-[#ff1e4b]/20 hover:bg-[#ff1e4b]/30 border border-[#ff2d55]/40 text-[11px] font-bold text-white cursor-pointer"
                          >
                            {checkingOutPlan === ord.order_id ? 'Opening...' : 'Pay QR'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#83686e] font-mono">
                            {ord.order_id.slice(0, 10)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CHOOSE DURATION & PAY VIA UPI MODAL */}
      {selectedPlanForModal && activeModalDuration && (
        <div
          className="hp-w-modal-scrim"
          onClick={() => !checkingOutPlan && setSelectedPlanForModal(null)}
        >
          <div
            className="hp-w-credit-modal"
            style={{ maxWidth: '540px', width: '95%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hp-w-modal-head">
              <div className="hp-w-modal-head-icon">
                <Crown />
              </div>
              <div className="hp-w-modal-head-text">
                <div className="hp-w-modal-title">
                  {selectedPlanForModal.name} · {selectedMonths} month
                  {selectedMonths === 1 ? '' : 's'}
                </div>
              </div>
              <button
                type="button"
                disabled={Boolean(checkingOutPlan)}
                onClick={() => setSelectedPlanForModal(null)}
                className="hp-w-modal-close"
              >
                <X />
              </button>
            </div>

            <div className="hp-w-credit-body space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold text-[#fce4e8]">Choose duration</span>
                  {loadingPlanDurations && (
                    <span className="text-[11px] text-[#b89fa5] inline-flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Updating prices
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {modalDurationOptions.map((opt) => {
                    const isPicked = Number(opt.months) === selectedMonths;
                    const perMo = Math.round((opt.final_price / opt.months) * 100) / 100;
                    return (
                      <button
                        key={opt.months}
                        type="button"
                        disabled={Boolean(checkingOutPlan)}
                        onClick={() => {
                          setSelectedMonths(opt.months);
                          setModalError(null);
                        }}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          isPicked
                            ? 'bg-[#ff1e4b]/15 border-[#ff2d55] shadow-[0_0_0_1px_rgba(255,45,85,0.3)]'
                            : 'bg-white/5 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-white">
                            {opt.months} {opt.months === 1 ? 'Month' : 'Months'}
                          </span>
                          {opt.discount_percent > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-[#2bf29a] border border-emerald-500/30">
                              Save {opt.discount_percent}%
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 text-sm font-black text-white tabular-nums">
                          ₹{formatMoney(opt.final_price)} total
                        </div>
                        <div className="text-[11px] text-[#b89fa5] tabular-nums">
                          ₹{formatMoney(perMo)}/mo · {opt.duration_days} days
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {modalError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-950/75 border border-rose-700/60 text-rose-200 text-xs flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span className="font-semibold">{modalError}</span>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b89fa5]">Selected plan</span>
                  <span className="font-bold text-white">
                    {selectedPlanForModal.name} · {activeModalDuration.months} month
                    {activeModalDuration.months === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b89fa5]">Total payable</span>
                  <span className="font-black text-white tabular-nums">
                    ₹{formatMoney(activeModalDuration.final_price)}
                  </span>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  disabled={Boolean(checkingOutPlan)}
                  onClick={() => startPlanCheckout(selectedPlanForModal.name, selectedMonths)}
                  className="hp-w-modal-btn hp-w-btn-proceed justify-center w-full"
                >
                  {checkingOutPlan ? (
                    <Loader2 className="animate-spin w-4 h-4" />
                  ) : (
                    <>
                      <QrCode className="w-4 h-4" />
                      <span>Pay via UPI QR</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UPI QR Checkout Modal */}
      <BillingCheckoutModal
        order={checkoutOrder}
        fulfilledExpiresAt={currentState?.expires_at || null}
        onClose={() => {
          setCheckoutOrder(null);
          loadBillingOrders();
        }}
        onRetry={async () => {
          const targetPlan = pendingRetryPlan?.plan || checkoutOrder?.plan_name;
          const targetMonths = pendingRetryPlan?.months || checkoutOrder?.months || selectedMonths;
          if (!targetPlan) return;
          await startPlanCheckout(targetPlan, targetMonths);
        }}
        onFulfilled={handleCheckoutFulfilled}
        showToast={showToast}
      />
    </div>
  );
}


