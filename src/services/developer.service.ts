import { apiCall, apiCallFull } from './api';

export interface WebhooksResponse {
  webhooks: { url: string }[];
  limit: number | null;
  enabled: boolean;
}

export interface DeveloperTokenInfo {
  api_key: string | null;
  generated: boolean;
  mode?: 'live' | 'test';
  created_at?: string | null;
}

export const getTokenInfo = async (): Promise<DeveloperTokenInfo> => apiCall('/api/developer/token');
export const generateKey = async (): Promise<DeveloperTokenInfo> => apiCall('/api/developer/token/generate', 'POST');
export const regenerateKey = async (): Promise<DeveloperTokenInfo> => apiCall('/api/developer/token/regenerate', 'POST');

export const getWebhooks = async (): Promise<WebhooksResponse> => {
  const res = await apiCallFull('/api/developer/webhooks');
  const rawList = Array.isArray(res?.data)
    ? res.data
    : Array.isArray(res?.webhooks)
      ? res.webhooks
      : [];

  const webhooks = rawList
    .map((item: any) => (typeof item === 'string' ? { url: item } : item))
    .filter((item: any) => Boolean(item?.url));

  const limit =
    res?.limit !== undefined
      ? res.limit
      : res?.data?.limit !== undefined
        ? res.data.limit
        : null;

  const enabled =
    res?.enabled !== undefined
      ? Boolean(res.enabled)
      : res?.data?.enabled !== undefined
        ? Boolean(res.data.enabled)
        : limit === null || Number(limit) > 0;

  return { webhooks, limit, enabled };
};

export const addWebhook = async (url: string) =>
  apiCall('/api/developer/webhooks', 'POST', { url });

export const deleteWebhook = async (url?: string) =>
  apiCall('/api/developer/webhooks', 'DELETE', url ? { url } : undefined);

export const setMode = async (mode: 'test' | 'live') =>
  apiCall('/api/developer/mode', 'POST', { mode });

// full payload: { data: [...latest orders], stats: { total, success, pending, failed } }
export const getApiOrders = async () => apiCallFull('/api/developer/orders?limit=100');

export const createApiOrder = async (data: { amount: number; title?: string }, apiKey: string) =>
  apiCall('/api/developer/create-order', 'POST', data, { 'X-HamroAPI-Key': apiKey });

export interface RoutingAccount {
  id: string;
  _id?: string;
  type?: string;
  cashier_type?: string;
  upi_id?: string;
  upiId?: string;
  phone?: string;
  is_active?: boolean;
  isActive?: boolean;
  allowed_by_plan?: boolean;
  label?: string;
}

export interface DeveloperRoutingResponse {
  accounts: RoutingAccount[];
  active_cashier_id?: string | null;
  note?: string;
}

export const getDeveloperRouting = async (): Promise<DeveloperRoutingResponse> => {
  const res: any = await apiCallFull('/api/developer/routing');
  const payload = res?.data !== undefined && !Array.isArray(res.data) ? res.data : res;
  const rawAccounts = Array.isArray(payload?.accounts)
    ? payload.accounts
    : Array.isArray(payload?.cashiers)
      ? payload.cashiers
      : Array.isArray(res?.data)
        ? res.data
        : [];

  return {
    accounts: rawAccounts.filter((a: any) => a && (a.id || a._id)),
    active_cashier_id: payload?.active_cashier_id ?? res?.active_cashier_id ?? null,
    note: payload?.note ?? res?.note,
  };
};

export const updateDeveloperRouting = async (cashierId: string) =>
  apiCall('/api/developer/routing', 'PUT', { cashier_id: cashierId });

export interface WebhookTestResult {
  url: string;
  ok: boolean;
  status: number | null;
  ms: number;
  error: string | null;
}

// Sends a signed sample "payment.test" event to one saved webhook URL (or all) and returns what the server answered.
export const testWebhook = async (url?: string): Promise<WebhookTestResult[]> => {
  const res: any = await apiCallFull('/api/developer/webhooks/test', 'POST', url ? { url } : {});
  const list = Array.isArray(res?.data) ? res.data : [];
  return list as WebhookTestResult[];
};

export interface WebhookDelivery {
  id: string;
  url: string;
  event: string | null;
  order_id: string | null;
  ok: boolean;
  status_code: number | null;
  duration_ms: number | null;
  error: string | null;
  attempt: number;
  payload: Record<string, unknown> | null;
  created_at: string;
}

export const getWebhookDeliveries = async (limit = 30): Promise<WebhookDelivery[]> => {
  const res: any = await apiCallFull(`/api/developer/webhooks/deliveries?limit=${limit}`);
  return Array.isArray(res?.data) ? res.data : [];
};

export const resendWebhookDelivery = async (id: string): Promise<WebhookTestResult> => {
  const res: any = await apiCallFull(`/api/developer/webhooks/deliveries/${encodeURIComponent(id)}/resend`, 'POST', {});
  return res?.data as WebhookTestResult;
};

// ---- Webhook triggers / switch webhooks / IP whitelist ----
export interface DevSettings {
  webhook_success: boolean;
  webhook_failed: boolean;
  allowed_ips: string[];
  gateway_ips: string[];
  your_ip: string;
}
export interface SavedWebhook { id: string | null; label: string | null; url: string }

export const getDevSettings = async (): Promise<DevSettings> => apiCall('/api/developer/settings');
export const saveDevSettings = async (patch: Partial<Pick<DevSettings, 'webhook_success' | 'webhook_failed' | 'allowed_ips'>>): Promise<DevSettings> =>
  apiCall('/api/developer/settings', 'PUT', patch);
export const getSavedWebhooks = async (): Promise<SavedWebhook[]> => {
  const res = await apiCallFull('/api/developer/webhooks');
  return (Array.isArray(res?.data) ? res.data : []).filter((w: any) => w?.url);
};
export const addLabeledWebhook = async (url: string, label?: string) =>
  apiCall('/api/developer/webhooks', 'POST', { url, ...(label ? { label } : {}) });
