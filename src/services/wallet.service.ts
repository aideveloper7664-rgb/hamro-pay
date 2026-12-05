import { apiCall } from './api';
import { PaymentRow } from '../types';

export interface GetPaymentsParams {
  before?: string;
  limit?: number;
}

export interface PaymentsResponse {
  payments: PaymentRow[];
  has_more: boolean;
  next_before: string | null;
}

export interface WalletBalanceInfo {
  balance?: number;
  available_balance?: number;
  total_earned?: number;
  credits?: number;
  plan_name?: string;
  plan_expires_at?: string | null;
}

export interface WithdrawPayload {
  amount: number;
  method: 'upi' | 'bank';
  upi_id?: string;
  account_number?: string;
  ifsc?: string;
  bank_name?: string;
  account_holder?: string;
}

export const getWalletBalance = async (): Promise<WalletBalanceInfo> => {
  const res: any = await apiCall('/api/wallet/balance');
  return (res?.data !== undefined ? res.data : res) || {};
};

export const withdrawFromWallet = async (payload: WithdrawPayload) =>
  apiCall('/wallet/withdraw', 'POST', payload);

export const convertCashToCredit = async (amount: number) => {
  try {
    return await apiCall('/wallet/convert-to-credit', 'POST', { amount });
  } catch (err: any) {
    if (err?.status === 404) {
      return apiCall('/api/wallet/convert-to-credit', 'POST', { amount });
    }
    throw err;
  }
};

export const getTransactions = async () => apiCall('/wallet/transactions');

export const getPayments = async (params: GetPaymentsParams = {}): Promise<PaymentsResponse> => {
  const queryParts: string[] = [];
  if (params.limit !== undefined) {
    queryParts.push(`limit=${encodeURIComponent(params.limit)}`);
  }
  if (params.before) {
    queryParts.push(`before=${encodeURIComponent(params.before)}`);
  }
  const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
  const res: any = await apiCall(`/wallet/payments${queryString}`);
  const data = (res?.data !== undefined ? res.data : res) || {};
  return {
    payments: Array.isArray(data.payments) ? data.payments : (Array.isArray(res) ? res : []),
    has_more: Boolean(data.has_more),
    next_before: data.next_before || null,
  };
};
