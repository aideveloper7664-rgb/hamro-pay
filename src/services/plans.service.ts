import { apiCall, publicApiCall, PLAN_ERROR_CODES } from './api';
import { CurrentPlanState, PlanDefinition, PlanDurationOption, PlanType } from '../types';

export type ToastAction = {
  label: string;
  onClick: () => void;
};

export type ShowToastFn = (
  msg: string,
  type?: 'success' | 'error' | 'info',
  action?: ToastAction
) => void;

export const getPlans = async (): Promise<PlanDefinition[]> => {
  const res = await publicApiCall('/api/plans');
  const list = Array.isArray(res) ? res : (res?.plans || res?.data || []);
  return Array.isArray(list) ? list : [];
};

const KNOWN_PLANS = new Set<string>([
  'FREE',
  'BASIC',
  'STARTER',
  'GROWTH',
  'BUSINESS',
  'ADVANCE',
  'ELITE',
]);

export const normalizePlanName = (raw?: string | null): PlanType => {
  const upper = String(raw || '').trim().toUpperCase();
  return (KNOWN_PLANS.has(upper) ? upper : 'FREE') as PlanType;
};

export const normalizeCurrentPlan = (
  raw: any,
  catalog: PlanDefinition[] = []
): CurrentPlanState => {
  const rawPlan = raw?.plan;
  const planNameRaw =
    typeof rawPlan === 'string'
      ? rawPlan
      : rawPlan?.name || raw?.plan_name || raw?.plan_id || raw?.name;

  if (!planNameRaw) {
    throw new Error('Plan data missing from server response');
  }

  const normalizedName = normalizePlanName(planNameRaw);
  const fromCatalog = catalog.find(
    (p) => p.name.toUpperCase() === normalizedName
  );

  const planObj: PlanDefinition =
    typeof rawPlan === 'object' && rawPlan !== null
      ? {
          ...(fromCatalog || ({} as PlanDefinition)),
          ...rawPlan,
          name: String(rawPlan.name || normalizedName).toUpperCase(),
          accounts: {
            ...(fromCatalog?.accounts || { fampay: null, paytm_mid: null, amazon: null }),
            ...(rawPlan.accounts || {}),
          },
        }
      : {
          ...(fromCatalog || ({} as PlanDefinition)),
          name: normalizedName,
        };

  const rawUsage = raw?.usage || {};
  const linksLimit =
    rawUsage.links_limit !== undefined
      ? rawUsage.links_limit
      : planObj.links_per_month ?? null;
  const webhooksLimit =
    rawUsage.webhooks_limit !== undefined
      ? rawUsage.webhooks_limit
      : planObj.webhooks ?? null;

  return {
    plan: planObj,
    expires_at: raw?.expires_at ?? null,
    usage: {
      links_used: Number(rawUsage.links_used ?? 0),
      links_limit: linksLimit ?? null,
      webhooks_used: Number(rawUsage.webhooks_used ?? 0),
      webhooks_limit: webhooksLimit ?? null,
      accounts_used: Number(rawUsage.accounts_used ?? 0),
      accounts_limit:
        rawUsage.accounts_limit !== undefined
          ? rawUsage.accounts_limit
          : undefined,
    },
  };
};

export const getCurrentPlan = async (
  catalog: PlanDefinition[] = []
): Promise<CurrentPlanState> => {
  const res = await apiCall('/api/plans/current');
  return normalizeCurrentPlan(res, catalog);
};

export const upgradePlan = async (plan_id: string, months = 1) =>
  apiCall('/api/plans/upgrade', 'POST', { plan_id, months });

const FALLBACK_DURATIONS: Array<{ months: number; discount_percent: number; duration_days: number }> = [
  { months: 1, discount_percent: 0, duration_days: 30 },
  { months: 3, discount_percent: 2, duration_days: 90 },
  { months: 6, discount_percent: 5, duration_days: 180 },
  { months: 12, discount_percent: 12, duration_days: 365 },
  { months: 24, discount_percent: 25, duration_days: 730 },
];

export const buildFallbackPlanDurations = (monthlyPrice = 0): PlanDurationOption[] =>
  FALLBACK_DURATIONS.map((d) => {
    const base_price = Math.round(monthlyPrice * d.months * 100) / 100;
    const discount_amount = Math.round(((base_price * d.discount_percent) / 100) * 100) / 100;
    const final_price = Math.max(0, Math.round((base_price - discount_amount) * 100) / 100);
    return {
      months: d.months,
      monthly_price: monthlyPrice,
      base_price,
      discount_percent: d.discount_percent,
      discount_amount,
      final_price,
      duration_days: d.duration_days,
    };
  });

export const getPlanDurations = async (
  plan?: string,
  fallbackMonthlyPrice = 0
): Promise<PlanDurationOption[]> => {
  try {
    const query = plan ? `?plan=${encodeURIComponent(plan)}` : '';
    const res = await publicApiCall(`/api/plans/durations${query}`);
    const list = Array.isArray(res) ? res : (res?.durations || res?.data || []);
    if (Array.isArray(list) && list.length > 0) {
      return list.map((item: any) => {
        const months = Number(item.months || 1);
        const monthly_price = Number(item.monthly_price ?? fallbackMonthlyPrice);
        const discount_percent = Number(item.discount_percent ?? 0);
        const base_price = Number(item.base_price ?? monthly_price * months);
        const discount_amount = Number(
          item.discount_amount ?? Math.round(((base_price * discount_percent) / 100) * 100) / 100
        );
        const final_price = Number(
          item.final_price ?? Math.max(0, Math.round((base_price - discount_amount) * 100) / 100)
        );
        const fallbackDays =
          FALLBACK_DURATIONS.find((f) => f.months === months)?.duration_days ?? months * 30;
        const duration_days = Number(item.duration_days ?? fallbackDays);
        return {
          months,
          monthly_price,
          base_price,
          discount_percent,
          discount_amount,
          final_price,
          duration_days,
        };
      });
    }
  } catch {
    // Fallback strictly when endpoint is unreachable
  }
  return buildFallbackPlanDurations(fallbackMonthlyPrice);
};

export const isPlanBlockError = (err: any): boolean => {
  const code = err?.code || err?.data?.code;
  return Boolean(code && PLAN_ERROR_CODES.has(String(code)));
};

export const getRequiredPlanName = (
  catalog: PlanDefinition[],
  predicate: (plan: PlanDefinition) => boolean,
  fallbackName: string
): string => {
  if (!catalog || catalog.length === 0) return fallbackName;
  const sorted = [...catalog].sort((a, b) => Number(a.price) - Number(b.price));
  const match = sorted.find(predicate);
  return match?.name ? String(match.name) : fallbackName;
};

export const getDaysLeftFromExpiry = (expiresAt: string | null): number | null => {
  if (!expiresAt) return null;
  const expMs = Date.parse(expiresAt);
  if (isNaN(expMs)) return null;
  const diff = expMs - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

export const hasDeveloperPortalAccess = (plan?: PlanDefinition | null): boolean => {
  if (!plan) return false;
  if (typeof plan.developer_portal === 'boolean') return plan.developer_portal;
  if (typeof plan.api_orders === 'boolean') return plan.api_orders;
  return Number(plan.price) > 0;
};

export const hasApiDocsAccess = (plan?: PlanDefinition | null): boolean => {
  if (!plan) return false;
  if (typeof plan.api_docs === 'boolean') return plan.api_docs;
  return hasDeveloperPortalAccess(plan);
};

export const isApiDisabledError = (err: any): boolean => {
  const code = err?.code || err?.data?.code;
  return String(code || '').toUpperCase() === 'PLAN_API_DISABLED';
};

export const notifyApiOrPlanError = (
  err: any,
  fallbackMessage: string,
  showToast?: ShowToastFn,
  onOpenPlans?: () => void
) => {
  if (!showToast) return;
  const msg = err?.message || fallbackMessage;
  if (isPlanBlockError(err) && onOpenPlans) {
    showToast(msg, 'error', {
      label: 'Upgrade',
      onClick: onOpenPlans,
    });
  } else {
    showToast(msg, 'error');
  }
};
