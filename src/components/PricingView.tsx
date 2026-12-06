import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  ArrowUpRight,
  CheckCircle2,
  XCircle,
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
      return {
        accentText: 'text-slate-300',
        iconBg: 'bg-slate-400/12 border-slate-400/25 text-slate-300',
        Icon: Zap,
        subtitle: 'For testing and personal links',
        tag: null,
        isPopular: false,
      };
    case 'BASIC':
      return {
        accentText: 'text-[#ffb834]',
        iconBg: 'bg-[#ffb834]/12 border-[#ffb834]/25 text-[#ffb834]',
        Icon: Award,
        subtitle: 'For solo creators & freelancers',
        tag: 'Starter',
        isPopular: false,
      };
    case 'STARTER':
      return {
        accentText: 'text-[#a78bfa]',
        iconBg: 'bg-[#a78bfa]/12 border-[#a78bfa]/25 text-[#a78bfa]',
        Icon: Rocket,
        subtitle: 'For early-stage storefronts',
        tag: null,
        isPopular: false,
      };
    case 'GROWTH':
      return {
        accentText: 'text-[#5b8dff]',
        iconBg: 'bg-[#5b8dff]/15 border-[#5b8dff]/30 text-[#5b8dff]',
        Icon: Star,
        subtitle: 'For growing merchants & API apps',
        tag: 'Most Popular',
        isPopular: true,
      };
    case 'BUSINESS':
      return {
        accentText: 'text-[#ff4d6d]',
        iconBg: 'bg-[#ff1e4b]/15 border-[#ff1e4b]/30 text-[#ff4d6d]',
        Icon: Code2,
        subtitle: 'For high-volume stores & webhooks',
        tag: 'API + Themes',
        isPopular: false,
      };
    case 'ADVANCE':
      return {
        accentText: 'text-[#ffb834]',
        iconBg: 'bg-[#ffb834]/15 border-[#ffb834]/30 text-[#ffb834]',
        Icon: Crown,
        subtitle: 'White-label checkout & priority limits',
        tag: 'Branding',
        isPopular: false,
      };
    case 'ELITE':
      return {
        accentText: 'text-[#c084fc]',
        iconBg: 'bg-[#a78bfa]/15 border-[#a78bfa]/30 text-[#c084fc]',
        Icon: Sparkles,
        subtitle: 'Maximum scale with lowest fees',
        tag: 'Max Scale',
        isPopular: false,
      };
    default:
      return {
        accentText: 'text-[#5b8dff]',
        iconBg: 'bg-[#5b8dff]/12 border-[#5b8dff]/25 text-[#5b8dff]',
        Icon: Shield,
        subtitle: 'Merchant payment tier',
        tag: null,
        isPopular: false,
      };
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
      : `${plan.links_per_month.toLocaleString('en-IN')}/mo payment links`;

  const expiryText =
    plan.link_expiry_days === null
      ? 'Links never expire'
      : `${plan.link_expiry_days}-day link validity`;

  const maxAmountText =
    plan.max_amount === null
      ? 'No per-link amount cap'
      : `Up to ₹${plan.max_amount.toLocaleString('en-IN')} per transaction`;

  const commissionText = `${plan.commission}% platform commission`;

  const webhooksLocked = plan.webhooks === 0;
  const webhooksText =
    plan.webhooks === null
      ? 'Unlimited webhooks'
      : plan.webhooks === 0
        ? 'Webhooks'
        : `${plan.webhooks} webhook endpoint${plan.webhooks === 1 ? '' : 's'}`;

  const accountsText = formatAccountsText(plan.accounts);

  const storeFeatures = [
    ...(plan.store_products !== undefined
      ? [
          {
            text:
              plan.store_products === null
                ? 'Unlimited store products'
                : plan.store_products === 0
                  ? 'Store products'
                  : `${plan.store_products.toLocaleString('en-IN')} store products`,
            locked: plan.store_products === 0,
          },
        ]
      : []),
    ...(plan.store_orders_per_month !== undefined
      ? [
          {
            text:
              plan.store_orders_per_month === null
                ? 'Unlimited store orders/mo'
                : plan.store_orders_per_month === 0
                  ? 'Store orders'
                  : `${plan.store_orders_per_month.toLocaleString('en-IN')}/mo store orders`,
            locked: plan.store_orders_per_month === 0,
          },
        ]
      : []),
    ...(plan.store_custom !== undefined
      ? [{ text: 'Custom store design', locked: !plan.store_custom }]
      : []),
  ];

  const all = [
    { text: linksText, locked: false },
    { text: expiryText, locked: false },
    { text: maxAmountText, locked: false },
    { text: commissionText, locked: false },
    { text: accountsText, locked: false },
    { text: webhooksText, locked: webhooksLocked },
    ...storeFeatures,
    { text: 'Developer Portal & API', locked: !hasDeveloperPortalAccess(plan) },
    { text: 'API integration docs', locked: !hasApiDocsAccess(plan) },
    { text: 'Custom themes & QR styling', locked: !(plan.custom_pages || plan.qr_theme) },
    { text: 'Custom branding & logo', locked: !plan.branding },
    ...(plan.advanced_api ? [{ text: 'Advanced API access', locked: false }] : []),
    ...(plan.multiple_pages ? [{ text: 'Multiple checkout pages', locked: false }] : []),
  ];

  // Put unlocked capabilities cleanly before locked ones for effortless scanning
  return [...all.filter((f) => !f.locked), ...all.filter((f) => f.locked)];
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

const OVERLAY_TRANSITION = { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const };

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

  const renderUsageColumn = (
    label: string,
    used: number,
    limit: number | null,
    subHint: string
  ) => {
    const isUnlimited = limit === null;
    const pct = isUnlimited || limit <= 0 ? 0 : Math.min(100, Math.round((used / limit) * 100));
    const isNearLimit = !isUnlimited && limit > 0 && pct >= 85;

    return (
      <div className="p-4 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-semibold text-[#83686e]">{label}</span>
          <span className="text-xs font-extrabold font-display tabular-nums text-white">
            {used.toLocaleString('en-IN')} / {isUnlimited ? '∞' : limit.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isUnlimited
                ? 'bg-[#2bf29a]'
                : isNearLimit
                  ? 'bg-gradient-to-r from-[#ffb020] to-[#ff1e4b]'
                  : 'bg-gradient-to-r from-[#2bf29a] to-[#00b4d8]'
            }`}
            style={{ width: isUnlimited ? '100%' : `${Math.max(used > 0 ? 6 : 0, pct)}%` }}
          />
        </div>
        <span className="text-[11px] text-[#b89fa5] tabular-nums">{subHint}</span>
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

  const maxDiscountPercent = globalDurations.reduce(
    (m, d) => Math.max(m, Number(d.discount_percent || 0)),
    0
  );

  return (
    <div className="page-content space-y-6 pb-16">
      {/* Compact Native Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#ff1e4b] to-[#b8002c] grid place-items-center text-white shrink-0 shadow-[0_8px_22px_rgba(255,30,75,0.28)]">
            <Crown className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-[22px] font-extrabold tracking-tight text-white">
              Upgrade Plan
            </h1>
            {activePlanName && activePlan ? (
              <div className="flex items-center gap-2 text-xs text-[#b89fa5] mt-0.5 flex-wrap">
                <span className="text-[#2bf29a] font-bold">{activePlanName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{activePlan.commission}% commission</span>
                {activePlan.price > 0 && daysLeft !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-[#e5d2d6]">
                      <Clock className="w-3 h-3 text-[#2bf29a]" />
                      {daysLeft === 0
                        ? 'Expires today'
                        : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#b89fa5] mt-0.5">
                Scale limits, lower commission, and unlock Store &amp; Developer API features
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onViewChange?.('wallet')}
          className="h-10 px-4 rounded-xl bg-[#0e0306] hover:bg-[#1a060c] border border-white/10 hover:border-rose-500/35 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>Buy Credits</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#ff4d6d]" />
        </button>
      </header>

      {/* Unified Active Plan & Usage Strip (Single Elevation, Hairline Dividers) */}
      {!currentState || !activePlan || !activePlanName ? (
        <div className="rounded-2xl bg-[#0e0306] border border-white/[0.08] p-5 animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-white/[0.04]" />
            ))}
          </div>
        </div>
      ) : (
        <section className="rounded-2xl bg-[#0e0306] border border-rose-500/20 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
            <div className="lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-[#83686e]">Current Plan</span>
                <span className="text-[11.5px] font-bold text-[#2bf29a] tabular-nums">
                  {activePlan.commission}% fee
                </span>
              </div>
              <div className="font-display text-lg font-extrabold text-white tracking-tight">
                {activePlanName}
              </div>
              <p className="text-[11.5px] text-[#b89fa5]">
                {activePlan.price > 0 && currentState.expires_at
                  ? `Active until ${formatDateShort(currentState.expires_at)}`
                  : 'Free tier · instant activation via UPI QR'}
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
              {renderUsageColumn(
                'Monthly links',
                linksUsed,
                linksLimit,
                linksLimit === null
                  ? 'Unlimited monthly links'
                  : `${Math.max(0, linksLimit - linksUsed)} remaining`
              )}
              {renderUsageColumn(
                'Webhooks',
                webhooksUsed,
                webhooksLimit,
                webhooksLimit === 0
                  ? 'Available on paid tiers'
                  : webhooksLimit === null
                    ? 'Unlimited endpoints'
                    : `${Math.max(0, webhooksLimit - webhooksUsed)} slots open`
              )}
              {renderUsageColumn(
                'Cashier accounts',
                accountsUsed,
                accountsLimit,
                accountsLimit === null ? 'Unlimited connections' : 'FamPay, Paytm & Amazon'
              )}
            </div>
          </div>
        </section>
      )}

      {/* Segmented Billing Duration Bar */}
      {!isLoading && !loadError && plans.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-white">Billing cycle</h2>
            <p className="text-xs text-[#b89fa5]">
              {maxDiscountPercent > 0
                ? `Lock a longer duration to save up to ${maxDiscountPercent}%`
                : 'Choose how long to activate or extend your plan'}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Plan duration"
            className="relative inline-flex items-center gap-1 p-1 rounded-2xl bg-[#0e0306] border border-rose-500/20 overflow-x-auto max-w-full"
          >
            {globalDurations.map((opt) => {
              const isSelected = selectedMonths === opt.months;
              return (
                <button
                  key={opt.months}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedMonths(opt.months)}
                  className={`relative z-10 h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected ? 'text-white' : 'text-[#b89fa5] hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="pricing-duration-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] shadow-[0_4px_14px_rgba(255,30,75,0.32)] -z-10"
                    />
                  )}
                  <span>
                    {opt.months} {opt.months === 1 ? 'Month' : 'Months'}
                  </span>
                  {opt.discount_percent > 0 && (
                    <span
                      className={`text-[10.5px] font-extrabold tabular-nums ${
                        isSelected ? 'text-[#2bf29a]' : 'text-[#2bf29a]/90'
                      }`}
                    >
                      -{opt.discount_percent}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Plans Comparison Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-[440px] rounded-2xl bg-[#0e0306] border border-white/[0.06]"
            />
          ))}
        </div>
      ) : loadError ? (
        <div className="rounded-2xl bg-[#0e0306] border border-rose-500/25 p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-[#ff4d6d] mx-auto" />
          <div className="font-display text-sm font-bold text-white">{loadError}</div>
          <button
            type="button"
            onClick={fetchData}
            className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition hover:brightness-110"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
          {plans.map((plan) => {
            const meta = getPlanStyleMeta(plan.name);
            const PlanIcon = meta.Icon;
            const isCurrent = Boolean(activePlanName && plan.name.toUpperCase() === activePlanName);
            const isFree = Number(plan.price) === 0;
            const features = buildPlanFeatures(plan);
            const isUpgrading = checkingOutPlan === plan.name;
            const durationOpt = getOptionForPlan(plan, selectedMonths);
            const displayPrice = isFree ? 0 : durationOpt.final_price;
            const originalTotal = isFree ? 0 : durationOpt.base_price;
            const displayDays = isFree ? plan.duration_days || 30 : durationOpt.duration_days;
            const perMonthPrice =
              selectedMonths > 1 && !isFree
                ? Math.round((displayPrice / selectedMonths) * 100) / 100
                : null;

            const cardBorder = isCurrent
              ? 'border-[#2bf29a]/45 shadow-[0_12px_32px_rgba(43,242,154,0.08)]'
              : meta.isPopular
                ? 'border-[#5b8dff]/45 shadow-[0_12px_32px_rgba(91,141,255,0.08)]'
                : 'border-white/[0.08] hover:border-rose-500/35';

            return (
              <article
                key={plan.name}
                className={`rounded-2xl bg-[#0e0306] border ${cardBorder} p-5 flex flex-col transition-colors duration-200`}
              >
                {/* Header: Icon + Name + Quiet Status Label */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border grid place-items-center shrink-0 ${meta.iconBg}`}
                    >
                      <PlanIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-extrabold text-white tracking-tight truncate">
                        {plan.name}
                      </h3>
                      <p className="text-[11px] text-[#83686e] truncate">{meta.subtitle}</p>
                    </div>
                  </div>

                  {isCurrent ? (
                    <span className="text-[11px] font-bold text-[#2bf29a] shrink-0 whitespace-nowrap">
                      Active
                    </span>
                  ) : meta.tag ? (
                    <span className={`text-[11px] font-bold shrink-0 whitespace-nowrap ${meta.accentText}`}>
                      {meta.tag}
                    </span>
                  ) : null}
                </div>

                {/* Price Block */}
                <div className="mt-5 pb-4 border-b border-white/[0.08]">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="font-display text-3xl font-extrabold text-white tabular-nums tracking-tight">
                      ₹{formatMoney(displayPrice)}
                    </span>
                    {!isFree && (
                      <span className="text-xs font-medium text-[#83686e] tabular-nums">
                        / {displayDays}d
                      </span>
                    )}
                    {!isFree && durationOpt.discount_percent > 0 && originalTotal > displayPrice && (
                      <span className="ml-auto text-[11px] font-bold text-[#2bf29a] tabular-nums">
                        Save {durationOpt.discount_percent}%
                      </span>
                    )}
                  </div>
                  <div className="text-[11.5px] text-[#b89fa5] mt-1 min-h-[18px] tabular-nums">
                    {isFree ? (
                      'Free forever'
                    ) : perMonthPrice !== null ? (
                      <>
                        <span>₹{formatMoney(perMonthPrice)}/mo</span>
                        {durationOpt.discount_percent > 0 && (
                          <>
                            <span className="mx-1.5 text-[#83686e]">·</span>
                            <span className="line-through text-[#83686e]">
                              ₹{formatMoney(originalTotal)}
                            </span>
                          </>
                        )}
                      </>
                    ) : (
                      `${selectedMonths} month billing`
                    )}
                  </div>
                </div>

                {/* Quick Limit Matrix (3 At-a-Glance Metrics) */}
                <div className="grid grid-cols-3 divide-x divide-white/[0.08] py-3 border-b border-white/[0.08] text-center">
                  <div className="px-1">
                    <div className="text-[10.5px] text-[#83686e] font-medium">Fee</div>
                    <div className="text-xs font-bold text-white tabular-nums mt-0.5">
                      {plan.commission}%
                    </div>
                  </div>
                  <div className="px-1">
                    <div className="text-[10.5px] text-[#83686e] font-medium">Links/mo</div>
                    <div className="text-xs font-bold text-white tabular-nums mt-0.5">
                      {plan.links_per_month === null
                        ? 'Unlimited'
                        : plan.links_per_month.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="px-1">
                    <div className="text-[10.5px] text-[#83686e] font-medium">Max/Txn</div>
                    <div className="text-xs font-bold text-white tabular-nums mt-0.5">
                      {plan.max_amount === null
                        ? 'Unlimited'
                        : `₹${plan.max_amount >= 1000 ? `${Math.round(plan.max_amount / 1000)}k` : plan.max_amount}`}
                    </div>
                  </div>
                </div>

                {/* Features List */}
                <ul className="py-4 space-y-2.5 flex-1">
                  {features.map((feat, idx) => (
                    <li
                      key={idx}
                      className={`flex items-start gap-2 text-xs leading-snug ${
                        feat.locked ? 'text-[#6c555b]' : 'text-[#d4c2c7]'
                      }`}
                    >
                      {feat.locked ? (
                        <Lock className="w-3.5 h-3.5 text-[#5c454b] shrink-0 mt-0.5" />
                      ) : (
                        <Check className="w-3.5 h-3.5 text-[#2bf29a] shrink-0 mt-0.5" />
                      )}
                      <span className={feat.locked ? 'line-through decoration-white/15' : ''}>
                        {feat.text}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Card Action Button */}
                <div className="pt-2">
                  {isCurrent && isFree ? (
                    <button
                      type="button"
                      disabled
                      className="w-full h-11 rounded-xl bg-white/[0.04] border border-white/10 text-[#2bf29a] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-default"
                    >
                      <Check className="w-4 h-4" />
                      <span>Current Plan</span>
                    </button>
                  ) : isFree ? (
                    <button
                      type="button"
                      disabled
                      className="w-full h-11 rounded-xl bg-white/[0.03] border border-white/[0.06] text-[#83686e] text-xs font-bold inline-flex items-center justify-center cursor-default"
                    >
                      <span>Free Tier</span>
                    </button>
                  ) : isCurrent ? (
                    <button
                      type="button"
                      onClick={() => openPlanPurchaseModal(plan)}
                      disabled={Boolean(checkingOutPlan)}
                      className="w-full h-11 px-4 rounded-xl bg-[#2bf29a]/12 hover:bg-[#2bf29a]/20 border border-[#2bf29a]/35 text-[#2bf29a] text-xs font-bold inline-flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {isUpgrading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span className="tabular-nums">
                        {isUpgrading
                          ? 'Opening...'
                          : `Extend +${displayDays}d · ₹${formatMoney(displayPrice)}`}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openPlanPurchaseModal(plan)}
                      disabled={Boolean(checkingOutPlan)}
                      className="w-full h-11 px-4 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] hover:brightness-110 active:scale-[0.98] text-white text-xs font-bold shadow-[0_8px_22px_rgba(255,30,75,0.28)] inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {isUpgrading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <QrCode className="w-4 h-4" />
                      )}
                      <span className="tabular-nums">
                        {isUpgrading
                          ? 'Opening...'
                          : `Upgrade · ₹${formatMoney(displayPrice)}`}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Quiet Billing Footer Note */}
      <p className="text-center text-xs text-[#83686e]">
        Instant activation &amp; automatic renewals via <span className="text-[#d4c2c7] font-semibold">UPI QR</span>.
        {maxDiscountPercent > 0 && (
          <> Save up to <span className="text-[#2bf29a] font-semibold">{maxDiscountPercent}%</span> on 24-month plans.</>
        )}
      </p>

      {/* Billing Order History */}
      {billingOrders.length > 0 && (
        <section className="rounded-2xl bg-[#0e0306] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Receipt className="w-4 h-4 text-[#ff4d6d]" />
              <h3 className="font-display text-sm font-bold text-white">Billing History</h3>
            </div>
            <button
              type="button"
              onClick={loadBillingOrders}
              disabled={loadingOrders}
              className="h-8 px-3 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-[#d4c2c7] inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-semibold text-[#83686e]">
                  <th className="py-2.5 px-5">Plan / Item</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">UTR</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {billingOrders.slice(0, 10).map((ord) => {
                  const statusLower = String(ord.status || '').toLowerCase();
                  const isPaid = statusLower === 'paid';
                  const isPending = statusLower === 'pending';
                  return (
                    <tr key={ord.order_id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-5 font-semibold text-white whitespace-nowrap">
                        {ord.kind === 'plan'
                          ? `${ord.plan_name || 'Plan'}${ord.months ? ` · ${ord.months}m` : ' Plan'}`
                          : `${(ord.credits ?? ord.base_amount).toLocaleString('en-IN')} Credits`}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#2bf29a] whitespace-nowrap">
                        ₹{Number(ord.pay_amount ?? ord.base_amount).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold capitalize ${
                            isPaid
                              ? 'text-[#2bf29a]'
                              : isPending
                                ? 'text-[#ffb834]'
                                : 'text-[#83686e]'
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : isPending ? (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{ord.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11.5px] text-[#b89fa5]">
                        {ord.utr || '—'}
                      </td>
                      <td className="py-3 px-4 text-[#83686e] tabular-nums whitespace-nowrap">
                        {ord.created_at
                          ? new Date(ord.created_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })
                          : '—'}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        {isPending ? (
                          <button
                            type="button"
                            disabled={checkingOutPlan === ord.order_id}
                            onClick={() => resumeOrderCheckout(ord)}
                            className="h-8 px-3 rounded-lg bg-[#ff1e4b]/15 hover:bg-[#ff1e4b]/25 border border-[#ff1e4b]/35 text-[11.5px] font-bold text-white cursor-pointer transition"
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
        </section>
      )}

      {/* Native Duration & Checkout Confirmation Sheet */}
      <AnimatePresence>
        {selectedPlanForModal && activeModalDuration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={OVERLAY_TRANSITION}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => !checkingOutPlan && setSelectedPlanForModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 16 }}
              transition={OVERLAY_TRANSITION}
              className="w-full sm:max-w-[520px] rounded-t-3xl sm:rounded-2xl bg-[#0e0306] border border-rose-500/25 shadow-2xl overflow-hidden text-white"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff1e4b] to-[#b8002c] grid place-items-center text-white shrink-0">
                    <Crown className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-white truncate">
                      {selectedPlanForModal.name} Plan
                    </h3>
                    <p className="text-xs text-[#b89fa5]">
                      {selectedMonths} month{selectedMonths === 1 ? '' : 's'} · {activeModalDuration.duration_days} days validity
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(checkingOutPlan)}
                  onClick={() => setSelectedPlanForModal(null)}
                  className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] grid place-items-center text-[#b89fa5] hover:text-white cursor-pointer shrink-0"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-bold text-[#e8d8dc]">Choose duration</span>
                    {loadingPlanDurations && (
                      <span className="text-[11px] text-[#b89fa5] inline-flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Updating rates</span>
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
                          className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                            isPicked
                              ? 'bg-[#ff1e4b]/12 border-[#ff1e4b] shadow-[0_0_0_1px_rgba(255,30,75,0.25)]'
                              : 'bg-[#070102] border-white/[0.08] hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white">
                              {opt.months} {opt.months === 1 ? 'Month' : 'Months'}
                            </span>
                            {opt.discount_percent > 0 && (
                              <span className="text-[11px] font-extrabold text-[#2bf29a] tabular-nums">
                                Save {opt.discount_percent}%
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 font-display text-base font-extrabold text-white tabular-nums">
                            ₹{formatMoney(opt.final_price)}
                          </div>
                          <div className="text-[11px] text-[#b89fa5] tabular-nums mt-0.5">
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
                    className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/35 text-rose-200 text-xs flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-[#ff4d6d] shrink-0 mt-0.5" />
                    <span className="font-semibold">{modalError}</span>
                  </div>
                )}

                {/* Clean Hairline Order Summary */}
                <div className="pt-3 border-t border-white/[0.08] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#83686e]">Plan</span>
                    <span className="font-semibold text-white">
                      {selectedPlanForModal.name} ({activeModalDuration.months}m)
                    </span>
                  </div>
                  {activeModalDuration.discount_amount > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#83686e]">Duration savings</span>
                      <span className="font-semibold text-[#2bf29a] tabular-nums">
                        -₹{formatMoney(activeModalDuration.discount_amount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
                    <span className="font-bold text-[#e8d8dc]">Total payable</span>
                    <span className="font-display text-lg font-extrabold text-white tabular-nums">
                      ₹{formatMoney(activeModalDuration.final_price)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Boolean(checkingOutPlan)}
                  onClick={() => startPlanCheckout(selectedPlanForModal.name, selectedMonths)}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] hover:brightness-110 active:scale-[0.99] text-white text-xs font-bold shadow-[0_8px_22px_rgba(255,30,75,0.3)] inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  {checkingOutPlan ? (
                    <Loader2 className="animate-spin w-4 h-4" />
                  ) : (
                    <>
                      <QrCode className="w-4 h-4" />
                      <span className="tabular-nums">
                        Pay ₹{formatMoney(activeModalDuration.final_price)} via UPI QR
                      </span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
