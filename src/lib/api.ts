import { API_URL, apiCall, publicApiCall } from '../services/api';
import { PaymentLink, Transaction, Notification, MerchantProfile } from '../types';

export { apiCall, publicApiCall };

export const DEFAULT_API_BASE = API_URL;

export interface ApiConfig {
  baseUrl: string;
  isEnabled: boolean;
  isSimulatedFallback: boolean;
  token: string;
}

export function getApiConfig(): ApiConfig {
  return {
    baseUrl: DEFAULT_API_BASE,
    isEnabled: true,
    isSimulatedFallback: false,
    token: localStorage.getItem('hamropay_token') || '',
  };
}

export function saveApiConfig(config: ApiConfig) {
  if (config.token) {
    localStorage.setItem('hamropay_token', config.token);
  }
}

export const ApiService = {
  async getMe() {
    try {
      const merchant = JSON.parse(localStorage.getItem('hamropay_merchant') || '{}');
      return {
        success: true,
        user: {
          name: merchant.name || 'Merchant',
          email: merchant.email || '',
          phone: '',
          emailReceipts: true,
          withdrawalAlerts: true,
          plan: merchant.plan_name || undefined,
          plan_name: merchant.plan_name || undefined,
          plan_expires_at: merchant.plan_expires_at || null,
        },
        error: undefined as string | undefined
      };
    } catch (err: any) {
      return { success: false, user: null as any, error: err.message };
    }
  },

  async getTransactions(localFallback?: Transaction[]) {
    try {
      const data = await apiCall('/wallet/transactions', 'GET');
      const list = Array.isArray(data) ? data : (data?.transactions || []);
      const mapped: Transaction[] = list.map((item: any, idx: number) => ({
        id: item.id || item.transaction_id || `tx-${idx}`,
        ref: item.ref || item.order_id || item.utr || `TXN${1000 + idx}`,
        name: item.customer_name || item.name || item.upi_id || 'UPI Customer',
        amount: Number(item.amount || item.net_amount || 0),
        type: 'received',
        status: item.status === 'success' || item.status === 'PAID' ? 'Success' : item.status === 'failed' ? 'Failed' : 'Pending',
        date: item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recent'
      }));
      return { transactions: mapped, isSimulated: false };
    } catch (err: any) {
      console.error('[ApiService.getTransactions failed]:', err);
      throw err;
    }
  },

  async getLinks(_localFallback?: PaymentLink[]) {
    try {
      const data = await apiCall('/api/payment-link/list', 'GET');
      const list = Array.isArray(data) ? data : (data?.links || []);
      const mapped: PaymentLink[] = list.map((item: any) => ({
        id: item.link_id || item.id,
        link_id: item.link_id,
        title: item.title,
        amount: Number(item.amount || 0),
        active: item.status === 'active',
        is_test: !!item.is_test,
        note: item.note || '',
        orders: Number(item.total_orders ?? item.orders ?? 0),
        total_orders: Number(item.total_orders ?? item.orders ?? 0),
        date: item.created_at
          ? new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
          : 'Recent',
        created_at: item.created_at || undefined,
        expires_at: item.expires_at || null,
        expiry: item.expires_at || item.expiry || undefined,
        redirectUrl: item.redirect_url || undefined,
        redirect_url: item.redirect_url || null,
        usageLimit:
          item.usage_limit !== null && item.usage_limit !== undefined
            ? Number(item.usage_limit)
            : undefined,
        usage_limit:
          item.usage_limit !== null && item.usage_limit !== undefined
            ? Number(item.usage_limit)
            : null,
        payment_url: item.payment_url || '',
      }));
      return { links: mapped, isSimulated: false };
    } catch (err: any) {
      console.error('[ApiService.getLinks failed]:', err);
      throw err;
    }
  },

  async createLink(link: Omit<PaymentLink, 'id' | 'orders' | 'date'>, _localFallback?: PaymentLink[]) {
    try {
      const payload: Record<string, any> = {
        title: link.title,
        amount: link.amount,
        note: (link as any).note || '',
        is_test: !!link.is_test,
      };

      const rawRedirect = link.redirectUrl ?? link.redirect_url;
      payload.redirect_url =
        typeof rawRedirect === 'string' && rawRedirect.trim() ? rawRedirect.trim() : null;

      const rawUsage = link.usageLimit ?? link.usage_limit;
      payload.usage_limit =
        rawUsage !== undefined && rawUsage !== null && Number.isInteger(Number(rawUsage)) && Number(rawUsage) >= 1
          ? Number(rawUsage)
          : null;

      if (link.expiry !== undefined && link.expiry !== null && link.expiry !== '') {
        const expNorm = String(link.expiry).trim().toLowerCase();
        if (expNorm === 'never') {
          payload.expiry_days = 'never';
        } else {
          const m = expNorm.match(/^(\d+)d?$/);
          if (m) {
            const days = Number(m[1]);
            if (Number.isInteger(days) && days >= 1 && days <= 3650) {
              payload.expiry_days = days;
            }
          }
        }
      }

      const data = await apiCall('/api/payment-link/create', 'POST', payload);
      const realId = data?.link_id || data?.id;
      if (!realId) {
        throw new Error('Backend did not return a valid link_id');
      }
      const newLink: PaymentLink = {
        id: realId,
        link_id: realId,
        title: data.title || link.title,
        amount: Number(data.amount || link.amount),
        active: data.status === 'active',
        is_test: !!data.is_test,
        note: data.note || (link as any).note || '',
        orders: Number(data.total_orders ?? 0),
        total_orders: Number(data.total_orders ?? 0),
        date: data.created_at
          ? new Date(data.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
          : 'Created just now',
        created_at: data.created_at || undefined,
        expires_at: data.expires_at || null,
        expiry: data.expires_at || data.expiry || undefined,
        redirectUrl: data.redirect_url || payload.redirect_url || undefined,
        redirect_url: data.redirect_url ?? payload.redirect_url ?? null,
        usageLimit:
          data.usage_limit !== undefined && data.usage_limit !== null
            ? Number(data.usage_limit)
            : payload.usage_limit ?? undefined,
        usage_limit:
          data.usage_limit !== undefined && data.usage_limit !== null
            ? Number(data.usage_limit)
            : payload.usage_limit ?? null,
        payment_url: data.payment_url || '',
      };
      return { link: newLink, isSimulated: false };
    } catch (err: any) {
      console.error('[ApiService.createLink failed]:', err);
      throw err;
    }
  },

  async updateLink(id: string | number, updates: Partial<PaymentLink>, _localFallback?: PaymentLink[]) {
    const payload: Record<string, any> = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.amount !== undefined) payload.amount = updates.amount;
    if (updates.note !== undefined) payload.note = updates.note;
    if (updates.is_test !== undefined) payload.is_test = updates.is_test;
    if (updates.active !== undefined) payload.status = updates.active ? 'active' : 'inactive';
    if ((updates as any).status !== undefined) payload.status = (updates as any).status;
    if ('redirectUrl' in updates || 'redirect_url' in updates) {
      const rawRedirect = updates.redirectUrl ?? updates.redirect_url;
      payload.redirect_url =
        typeof rawRedirect === 'string' && rawRedirect.trim() ? rawRedirect.trim() : null;
    }
    if ('usageLimit' in updates || 'usage_limit' in updates) {
      const rawUsage = updates.usageLimit ?? updates.usage_limit;
      payload.usage_limit =
        rawUsage !== undefined && rawUsage !== null && Number.isInteger(Number(rawUsage)) && Number(rawUsage) >= 1
          ? Number(rawUsage)
          : null;
    }
    if ('expiry' in updates && updates.expiry !== undefined && updates.expiry !== null && updates.expiry !== '') {
      const expNorm = String(updates.expiry).trim().toLowerCase();
      if (expNorm === 'never') {
        payload.expiry_days = 'never';
      } else {
        const m = expNorm.match(/^(\d+)d?$/);
        if (m) {
          const days = Number(m[1]);
          if (Number.isInteger(days) && days >= 1 && days <= 3650) {
            payload.expiry_days = days;
          }
        }
      }
    }

    const data = await apiCall(`/api/payment-link/${id}`, 'PATCH', payload);
    return { success: true, data, isSimulated: false };
  },

  async toggleLinkActive(id: string | number, active: boolean) {
    const data = await apiCall(`/api/payment-link/${id}`, 'PATCH', {
      status: active ? 'active' : 'inactive'
    });
    return { success: true, data, isSimulated: false };
  },

  async getUserProfile() {
    const merchant = JSON.parse(localStorage.getItem('hamropay_merchant') || '{}');
    return {
      success: true,
      profile: {
        name: merchant.name || 'Merchant',
        email: merchant.email || '',
        phone: '',
        emailReceipts: true,
        withdrawalAlerts: true,
      },
      isSimulated: false,
      error: undefined as string | undefined,
    };
  },

  async updateProfile(profile: MerchantProfile) {
    const merchant = JSON.parse(localStorage.getItem('hamropay_merchant') || '{}');
    merchant.name = profile.name;
    merchant.email = profile.email;
    localStorage.setItem('hamropay_merchant', JSON.stringify(merchant));
    return { success: true, isSimulated: false };
  },

  async getNotifications(notifications: Notification[]) {
    return { notifications, isSimulated: false };
  },

  async markAllNotificationsRead() {
    return { isSimulated: false };
  },

  async getReferral() {
    return { isSimulated: false, referralCode: 'HAMRO-VIP', referralsCount: 0, referralEarnings: 0 };
  },

  async submitSupport(topic: string, message: string, name?: string, email?: string) {
    return { success: true, isSimulated: false };
  }
};
