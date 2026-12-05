import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Coins,
  RefreshCw,
  Sparkles,
  Award,
  Loader2,
  TrendingUp,
  ArrowUpRight,
  X,
  ShieldCheck,
  Zap,
  QrCode,
  Receipt,
  Wallet,
  Building2,
  AlertCircle,
} from 'lucide-react';
import { getCreditBalance, getCreditHistory, CreditTransaction } from '../services/credits.service';
import { getBonusBalance, convertBonusToCredit } from '../services/promo.service';
import {
  getWalletBalance,
  withdrawFromWallet,
  convertCashToCredit,
} from '../services/wallet.service';
import {
  BillingOrder,
  createBillingCheckout,
  getBillingOrders,
  formatBillingError,
} from '../services/billing.service';
import { ShowToastFn } from '../services/plans.service';
import BillingCheckoutModal from './BillingCheckoutModal';

interface WalletViewProps {
  onViewChange: (view: string) => void;
  showToast?: ShowToastFn;
  onRefreshWallet?: () => void;
  onRefreshPlan?: () => void;
}

const CREDIT_PRESETS = [100, 250, 500, 1000, 2000];
const MAX_TWO_DECIMALS_REGEX = /^\d+(\.\d{1,2})?$/;
const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/;
const BANK_ACC_REGEX = /^\d{6,20}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

const parseDecimalAmount = (raw: string): { value: number | null; error: string | null } => {
  const trimmed = raw.trim();
  if (!trimmed || !MAX_TWO_DECIMALS_REGEX.test(trimmed)) {
    return { value: null, error: 'Enter a valid number with up to 2 decimal places.' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) {
    return { value: null, error: 'Amount must be greater than 0.' };
  }
  return { value: num, error: null };
};

export default function WalletView({
  onViewChange,
  showToast,
  onRefreshWallet,
  onRefreshPlan,
}: WalletViewProps) {
  // 1. Hamro Credit, Cash & Bonus Balances
  const [cashBalance, setCashBalance] = useState<number>(0);
  const [totalCredited, setTotalCredited] = useState<number | null>(null);
  const [creditBalance, setCreditBalance] = useState<number>(0);
  const [creditHistory, setCreditHistory] = useState<CreditTransaction[]>([]);
  const [billingOrders, setBillingOrders] = useState<BillingOrder[]>([]);
  const [bonusBalance, setBonusBalance] = useState<number>(0);

  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);

  // Modals state
  const [isBuyCreditsOpen, setIsBuyCreditsOpen] = useState<boolean>(false);
  const [isConvertBonusOpen, setIsConvertBonusOpen] = useState<boolean>(false);
  const [isConvertCashOpen, setIsConvertCashOpen] = useState<boolean>(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState<boolean>(false);

  const [checkoutOrder, setCheckoutOrder] = useState<BillingOrder | null>(null);
  const [lastRequestedAmount, setLastRequestedAmount] = useState<number>(500);
  const [resumingOrderId, setResumingOrderId] = useState<string | null>(null);

  // Modal Inputs & Inline Errors
  const [buyAmount, setBuyAmount] = useState<string>('500');
  const [buyError, setBuyError] = useState<string | null>(null);

  const [convertBonusAmt, setConvertBonusAmt] = useState<string>('100');
  const [convertBonusError, setConvertBonusError] = useState<string | null>(null);

  const [convertCashAmt, setConvertCashAmt] = useState<string>('100');
  const [convertCashError, setConvertCashError] = useState<string | null>(null);

  const [withdrawMethod, setWithdrawMethod] = useState<'upi' | 'bank'>('upi');
  const [withdrawAmt, setWithdrawAmt] = useState<string>('');
  const [withdrawUpi, setWithdrawUpi] = useState<string>('');
  const [withdrawAccNum, setWithdrawAccNum] = useState<string>('');
  const [withdrawIfsc, setWithdrawIfsc] = useState<string>('');
  const [withdrawBankName, setWithdrawBankName] = useState<string>('');
  const [withdrawHolder, setWithdrawHolder] = useState<string>('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  const [isSubmittingBuy, setIsSubmittingBuy] = useState<boolean>(false);
  const [isSubmittingConvert, setIsSubmittingConvert] = useState<boolean>(false);
  const [isSubmittingConvertCash, setIsSubmittingConvertCash] = useState<boolean>(false);
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState<boolean>(false);

  const notify = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (showToast) showToast(msg, type);
  };

  // Load Wallet Cash, Credits, Bonus, History and Billing Orders
  const fetchAllCredits = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [walletRes, creditRes, bonusRes, histRes, ordersRes] = await Promise.allSettled([
        getWalletBalance(),
        getCreditBalance(),
        getBonusBalance(),
        getCreditHistory(),
        getBillingOrders(),
      ]);

      // 0. Hamro Cash Wallet Balance
      if (walletRes.status === 'fulfilled' && walletRes.value) {
        const w = walletRes.value;
        const cashVal = Number(w.balance ?? w.available_balance ?? 0);
        if (Number.isFinite(cashVal)) setCashBalance(cashVal);
        if (typeof w.total_earned === 'number' && Number.isFinite(w.total_earned)) {
          setTotalCredited(w.total_earned);
        }
      }

      // 1. Credit Balance
      if (creditRes.status === 'fulfilled' && creditRes.value) {
        const val = creditRes.value;
        if (typeof val.balance === 'number') setCreditBalance(val.balance);
        else if (typeof val === 'number') setCreditBalance(val);
      }

      // 2. Bonus Balance
      if (bonusRes.status === 'fulfilled' && bonusRes.value) {
        const val = bonusRes.value;
        if (typeof val.balance === 'number') setBonusBalance(val.balance);
        else if (typeof val.bonus === 'number') setBonusBalance(val.bonus);
        else if (typeof val === 'number') setBonusBalance(val);
      }

      // 3. Credit History
      if (histRes.status === 'fulfilled' && Array.isArray(histRes.value)) {
        setCreditHistory(histRes.value);
      }

      // 4. Billing Orders
      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value)) {
        setBillingOrders(ordersRes.value);
      }
    } catch {
      // Graceful fallback
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchAllCredits();
  }, [fetchAllCredits]);

  // Handle Buy Credits via QR Checkout
  const startCreditsCheckout = async (amt: number) => {
    if (isSubmittingBuy) return;
    setIsSubmittingBuy(true);
    setBuyError(null);
    setLastRequestedAmount(amt);
    try {
      const order = await createBillingCheckout({ kind: 'credits', amount: amt });
      setIsBuyCreditsOpen(false);
      setCheckoutOrder(order);
      getBillingOrders().then(setBillingOrders).catch(() => {});
    } catch (err: any) {
      const msg = formatBillingError(err, 'Failed to start credit purchase.');
      setBuyError(msg);
      notify(msg, 'error');
    } finally {
      setIsSubmittingBuy(false);
    }
  };

  const handleBuyCreditsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingBuy) return;
    setBuyError(null);
    const trimmed = buyAmount.trim();
    if (!/^\d+$/.test(trimmed)) {
      setBuyError('Enter a whole number between ₹10 and ₹10,000.');
      return;
    }
    const amt = Number(trimmed);
    if (!Number.isInteger(amt) || amt < 10 || amt > 10000) {
      setBuyError('Enter a whole number amount between ₹10 and ₹10,000.');
      return;
    }
    await startCreditsCheckout(amt);
  };

  const handleResumeOrder = async (ord: BillingOrder) => {
    if (resumingOrderId) return;
    setResumingOrderId(ord.order_id);
    try {
      const freshOrder =
        ord.kind === 'plan' && ord.plan_name
          ? await createBillingCheckout({
              kind: 'plan',
              plan: ord.plan_name,
              months: ord.months || 1,
            })
          : await createBillingCheckout({
              kind: 'credits',
              amount: Number(ord.credits ?? ord.base_amount),
            });
      if (ord.kind === 'credits') {
        setLastRequestedAmount(Number(ord.credits ?? ord.base_amount));
      }
      setCheckoutOrder(freshOrder);
    } catch (err: any) {
      notify(formatBillingError(err, 'Unable to open payment order.'), 'error');
    } finally {
      setResumingOrderId(null);
    }
  };

  const handleCheckoutFulfilled = (fulfilledOrder: BillingOrder) => {
    fetchAllCredits();
    onRefreshWallet?.();
    onRefreshPlan?.();
    notify(
      fulfilledOrder.kind === 'credits'
        ? `${(fulfilledOrder.credits ?? fulfilledOrder.base_amount).toLocaleString('en-IN')} Hamro Credits added!`
        : `${fulfilledOrder.plan_name || 'Plan'} activated!`,
      'success'
    );
  };

  // Handle Convert Bonus to Credit
  const handleConvertBonusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingConvert) return;
    setConvertBonusError(null);
    const parsed = parseDecimalAmount(convertBonusAmt);
    if (parsed.value === null) {
      setConvertBonusError(parsed.error || 'Enter a valid amount.');
      return;
    }
    if (parsed.value > bonusBalance) {
      setConvertBonusError('Amount exceeds your available Hamro Bonus balance.');
      return;
    }

    setIsSubmittingConvert(true);
    try {
      const res = await convertBonusToCredit(parsed.value);
      notify(res?.message || `Successfully converted ₹${parsed.value} Bonus to Hamro Credits!`, 'success');
      setIsConvertBonusOpen(false);
      fetchAllCredits();
      onRefreshWallet?.();
    } catch (err: any) {
      const msg = err?.message || 'Failed to convert Bonus to Credits.';
      setConvertBonusError(msg);
      notify(msg, 'error');
    } finally {
      setIsSubmittingConvert(false);
    }
  };

  // Handle Convert Hamro Cash to Credit
  const handleConvertCashSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingConvertCash) return;
    setConvertCashError(null);
    const parsed = parseDecimalAmount(convertCashAmt);
    if (parsed.value === null) {
      setConvertCashError(parsed.error || 'Enter a valid amount.');
      return;
    }
    if (parsed.value > cashBalance) {
      setConvertCashError('Amount exceeds your available Hamro Cash balance.');
      return;
    }

    setIsSubmittingConvertCash(true);
    try {
      const res: any = await convertCashToCredit(parsed.value);
      notify(
        res?.message || `Successfully converted ₹${parsed.value} Hamro Cash to Hamro Credits!`,
        'success'
      );
      setIsConvertCashOpen(false);
      fetchAllCredits();
      onRefreshWallet?.();
    } catch (err: any) {
      const msg = err?.message || 'Failed to convert Hamro Cash to Credits.';
      setConvertCashError(msg);
      notify(msg, 'error');
    } finally {
      setIsSubmittingConvertCash(false);
    }
  };

  // Handle Withdraw from Hamro Cash
  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingWithdraw) return;
    setWithdrawError(null);

    const parsed = parseDecimalAmount(withdrawAmt);
    if (parsed.value === null) {
      setWithdrawError(parsed.error || 'Enter a valid amount.');
      return;
    }
    if (parsed.value < 1) {
      setWithdrawError('Minimum withdrawal amount is ₹1.');
      return;
    }
    if (parsed.value > cashBalance) {
      setWithdrawError('Amount exceeds your available Hamro Cash balance.');
      return;
    }

    if (withdrawMethod === 'upi') {
      const cleanUpi = withdrawUpi.trim();
      if (!UPI_ID_REGEX.test(cleanUpi)) {
        setWithdrawError('Enter a valid UPI ID (e.g. name@bank).');
        return;
      }

      setIsSubmittingWithdraw(true);
      try {
        const res: any = await withdrawFromWallet({
          amount: parsed.value,
          method: 'upi',
          upi_id: cleanUpi,
        });
        notify(res?.message || 'Withdrawal request submitted!', 'success');
        setIsWithdrawOpen(false);
        setWithdrawAmt('');
        fetchAllCredits();
        onRefreshWallet?.();
      } catch (err: any) {
        const msg = err?.message || 'Failed to submit withdrawal request.';
        setWithdrawError(msg);
        notify(msg, 'error');
      } finally {
        setIsSubmittingWithdraw(false);
      }
      return;
    }

    // Bank method validation
    const cleanAcc = withdrawAccNum.trim();
    const cleanIfsc = withdrawIfsc.trim().toUpperCase();
    const cleanBank = withdrawBankName.trim();
    const cleanHolder = withdrawHolder.trim();

    if (!BANK_ACC_REGEX.test(cleanAcc)) {
      setWithdrawError('Account number must be 6 to 20 digits.');
      return;
    }
    if (!IFSC_REGEX.test(cleanIfsc)) {
      setWithdrawError('Enter a valid IFSC code (e.g. HDFC0001234).');
      return;
    }
    if (cleanBank.length < 2) {
      setWithdrawError('Bank name is required.');
      return;
    }
    if (cleanHolder.length < 2) {
      setWithdrawError('Account holder name is required.');
      return;
    }

    setIsSubmittingWithdraw(true);
    try {
      const res: any = await withdrawFromWallet({
        amount: parsed.value,
        method: 'bank',
        account_number: cleanAcc,
        ifsc: cleanIfsc,
        bank_name: cleanBank,
        account_holder: cleanHolder,
      });
      notify(res?.message || 'Bank withdrawal request submitted!', 'success');
      setIsWithdrawOpen(false);
      setWithdrawAmt('');
      fetchAllCredits();
      onRefreshWallet?.();
    } catch (err: any) {
      const msg = err?.message || 'Failed to submit bank withdrawal request.';
      setWithdrawError(msg);
      notify(msg, 'error');
    } finally {
      setIsSubmittingWithdraw(false);
    }
  };

  return (
    <div className="hp-w-root">
      <div className="hp-w-container">
        {/* Page Header */}
        <div className="hp-w-page-header">
          <div className="hp-w-page-head-left">
            <div className="hp-w-page-icon">
              <Zap />
            </div>
            <div className="hp-w-page-info">
              <h1>Hamro Credits &amp; Balances</h1>
              <p>Manage Hamro Cash, buy credits via UPI QR, and convert reward bonuses</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              onClick={fetchAllCredits}
              disabled={isLoadingData}
              className="hp-w-panel-action"
              style={{ cursor: 'pointer' }}
            >
              <RefreshCw className={isLoadingData ? 'animate-spin' : ''} style={{ width: 14, height: 14 }} />
              <span>Refresh</span>
            </button>
            <button
              onClick={() => {
                setBuyError(null);
                setIsBuyCreditsOpen(true);
              }}
              className="btn-primary"
              style={{ cursor: 'pointer', padding: '9px 16px', fontSize: '12.5px' }}
            >
              <QrCode style={{ width: 14, height: 14 }} />
              <span>Buy Credits</span>
            </button>
          </div>
        </div>

        {/* Direct UPI Notice */}
        <div
          style={{
            padding: '14px 18px',
            borderRadius: '16px',
            background: 'rgba(43, 242, 154, 0.08)',
            border: '1px solid rgba(43, 242, 154, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <ShieldCheck style={{ width: 20, height: 20, color: '#2bf29a', flexShrink: 0 }} />
          <div style={{ fontSize: '12.5px', color: '#e5f9f0', lineHeight: 1.4 }}>
            <strong style={{ color: '#fff' }}>Direct UPI Settlements:</strong> Customer payments reach
            your connected UPI account instantly. Platform commissions are deducted from{' '}
            <strong>Hamro Credits</strong> (₹1 = 1 credit), while <strong>Hamro Cash</strong> holds
            merchant wallet funds from refunds or admin credits for buying plans, converting to credits, or
            withdrawing.
          </div>
        </div>

        {/* WALLET GRID: Cash + Credits (Left), Bonus + Stats (Right) */}
        <div className="hp-w-wallet-grid">
          {/* Left Stack: Hamro Cash + Hamro Credits */}
          <div className="hp-w-left-stack">
            {/* Hamro Cash Card */}
            <div className="hp-w-cash-card">
              <div className="hp-w-cash-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>HAMRO CASH</span>
                {totalCredited !== null && totalCredited > 0 && (
                  <span style={{ fontSize: '10px', opacity: 0.9 }}>
                    Total Credited: ₹{totalCredited.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                )}
              </div>
              <div className="hp-w-cash-amount" style={{ marginBottom: '10px' }}>
                ₹ {cashBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <p style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.88)', lineHeight: 1.45, marginBottom: '16px', position: 'relative', zIndex: 1 }}>
                Merchant wallet balance for buying plans, converting to credits, and withdrawals (topped up via refunds or admin credits).
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', position: 'relative', zIndex: 1 }}>
                <button
                  type="button"
                  disabled={cashBalance < 1}
                  onClick={() => {
                    setWithdrawError(null);
                    setIsWithdrawOpen(true);
                  }}
                  className="hp-w-withdraw-btn"
                  style={{ opacity: cashBalance < 1 ? 0.55 : 1, cursor: cashBalance < 1 ? 'not-allowed' : 'pointer' }}
                >
                  <Wallet />
                  <span>Withdraw</span>
                </button>
                <button
                  type="button"
                  disabled={cashBalance <= 0}
                  onClick={() => {
                    setConvertCashError(null);
                    setConvertCashAmt(cashBalance > 0 ? String(Math.min(100, cashBalance)) : '0');
                    setIsConvertCashOpen(true);
                  }}
                  className="hp-w-withdraw-btn"
                  style={{ opacity: cashBalance <= 0 ? 0.55 : 1, cursor: cashBalance <= 0 ? 'not-allowed' : 'pointer' }}
                >
                  <Coins />
                  <span>To Credits</span>
                </button>
              </div>
            </div>

            {/* Hamro Credit Card */}
            <div className="hp-w-credit-card" style={{ padding: '24px' }}>
              <div className="hp-w-credit-head">
                <div className="hp-w-credit-label">
                  <span className="bolt">⚡</span>
                  <span>HAMRO CREDITS</span>
                </div>
                <button
                  onClick={() => {
                    setBuyError(null);
                    setIsBuyCreditsOpen(true);
                  }}
                  className="hp-w-credit-plus"
                  title="Buy Credits"
                >
                  <Plus />
                </button>
              </div>
              <div className="hp-w-credit-amount" style={{ fontSize: '32px', margin: '14px 0 8px' }}>
                ₹ {creditBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="hp-w-credit-desc" style={{ marginBottom: '18px' }}>
                Used automatically to deduct small commissions on live UPI payments. Top up instantly via UPI QR.
              </div>
              <button
                onClick={() => {
                  setBuyError(null);
                  setIsBuyCreditsOpen(true);
                }}
                className="btn-primary"
                style={{ width: '100%', padding: '10px 16px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                <QrCode style={{ width: 14, height: 14 }} />
                <span>Buy Credits via UPI QR</span>
              </button>
            </div>
          </div>

          {/* Right: Hamro Bonus & Referral Rewards */}
          <div className="hp-w-left-stack">
            {/* Hamro Bonus */}
            <div className="hp-w-bonus-card">
              <div className="hp-w-bonus-head">
                <div className="hp-w-bonus-label">
                  <Coins />
                  <span>HAMRO BONUS</span>
                </div>
                <div className="hp-w-bonus-badge">REWARDS</div>
              </div>
              <div className="hp-w-bonus-amount">
                ₹ {bonusBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="hp-w-bonus-desc" style={{ marginBottom: '12px' }}>
                Earned via promo codes and vouchers. Easily convert to Hamro Credits.
              </div>
              <button
                onClick={() => {
                  setConvertBonusError(null);
                  setConvertBonusAmt(bonusBalance > 0 ? String(Math.min(100, bonusBalance)) : '0');
                  setIsConvertBonusOpen(true);
                }}
                disabled={bonusBalance <= 0}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  background: 'rgba(255, 184, 52, 0.16)',
                  border: '1px solid rgba(255, 184, 52, 0.45)',
                  color: '#ffb834',
                  fontSize: '12px',
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: bonusBalance <= 0 ? 'not-allowed' : 'pointer',
                  opacity: bonusBalance <= 0 ? 0.5 : 1,
                }}
              >
                <Coins style={{ width: 14, height: 14 }} />
                <span>Convert Bonus to Credit</span>
              </button>
            </div>

            {/* Referral Stats */}
            <div className="hp-w-stats-grid">
              <div className="hp-w-stat-card" data-accent="green">
                <div className="hp-w-stat-icon">
                  <Award />
                </div>
                <div className="hp-w-stat-label">PLATFORM FEE</div>
                <div className="hp-w-stat-value">
                  Zero Hold
                </div>
              </div>

              <div
                className="hp-w-stat-card"
                data-accent="gold"
                style={{ cursor: 'pointer' }}
                onClick={() => onViewChange('referral')}
              >
                <div className="hp-w-stat-icon">
                  <TrendingUp />
                </div>
                <div className="hp-w-stat-label">REFERRAL REWARDS</div>
                <div className="hp-w-stat-value">
                  Earn Credits
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Billing Orders Panel */}
        {billingOrders.length > 0 && (
          <div className="hp-w-panel" style={{ marginBottom: '20px' }}>
            <div className="hp-w-panel-head">
              <div className="hp-w-panel-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Receipt style={{ width: 16, height: 16, color: '#ff8ca3' }} />
                <span>QR Billing Orders</span>
              </div>
              <button
                onClick={fetchAllCredits}
                className="hp-w-panel-action"
                style={{ cursor: 'pointer' }}
              >
                <RefreshCw className={isLoadingData ? 'animate-spin' : ''} style={{ width: 12, height: 12 }} />
                <span>Refresh</span>
              </button>
            </div>
            <div className="hp-tx-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255, 45, 85, 0.12)', color: 'var(--hp-w-muted-dim)', fontSize: '10.5px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px' }}>
                    <th style={{ padding: '10px 14px' }}>Item</th>
                    <th style={{ padding: '10px 14px' }}>Pay Amount</th>
                    <th style={{ padding: '10px 14px' }}>Status</th>
                    <th style={{ padding: '10px 14px' }}>UTR</th>
                    <th style={{ padding: '10px 14px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {billingOrders.slice(0, 10).map((ord) => {
                    const statusLower = String(ord.status || '').toLowerCase();
                    const isPaid = statusLower === 'paid';
                    const isPending = statusLower === 'pending';
                    return (
                      <tr key={ord.order_id} style={{ borderBottom: '1px solid rgba(255, 45, 85, 0.08)' }}>
                        <td style={{ padding: '12px 14px', fontWeight: 800, color: '#fff' }}>
                          {ord.kind === 'plan'
                            ? `${ord.plan_name || 'Plan'}${ord.months ? ` · ${ord.months}m` : ' Plan'}`
                            : `${(ord.credits ?? ord.base_amount).toLocaleString('en-IN')} Credits`}
                        </td>
                        <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 900, color: '#2bf29a' }}>
                          ₹{Number(ord.pay_amount ?? ord.base_amount).toFixed(2)}
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{
                            padding: '3px 9px',
                            borderRadius: '999px',
                            fontSize: '10px',
                            fontWeight: 900,
                            textTransform: 'uppercase',
                            background: isPaid
                              ? 'rgba(43, 242, 154, 0.14)'
                              : isPending
                                ? 'rgba(255, 184, 52, 0.14)'
                                : 'rgba(255, 255, 255, 0.06)',
                            color: isPaid ? '#2bf29a' : isPending ? '#ffb834' : '#b89fa5',
                            border: `1px solid ${
                              isPaid
                                ? 'rgba(43, 242, 154, 0.35)'
                                : isPending
                                  ? 'rgba(255, 184, 52, 0.35)'
                                  : 'rgba(255, 255, 255, 0.12)'
                            }`,
                          }}>
                            {ord.status}
                          </span>
                        </td>
                        <td style={{ padding: '12px 14px', fontFamily: 'monospace', color: '#b89fa5' }}>
                          {ord.utr || '—'}
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          {isPending ? (
                            <button
                              type="button"
                              disabled={Boolean(resumingOrderId)}
                              onClick={() => handleResumeOrder(ord)}
                              style={{
                                padding: '4px 10px',
                                borderRadius: '8px',
                                background: 'rgba(255, 30, 75, 0.2)',
                                border: '1px solid rgba(255, 45, 85, 0.4)',
                                color: '#fff',
                                fontSize: '11px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {resumingOrderId === ord.order_id ? 'Opening...' : 'Pay QR'}
                            </button>
                          ) : (
                            <span style={{ fontFamily: 'monospace', fontSize: '11px', color: '#83686e' }}>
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

        {/* Credit Transaction History Panel */}
        <div className="hp-w-panel">
          <div className="hp-w-panel-head">
            <div className="hp-w-panel-title">Credit Transaction History</div>
            <button
              onClick={() => onViewChange('transactions')}
              className="hp-w-panel-action"
            >
              <span>View Payment History</span>
              <ArrowUpRight style={{ width: 12, height: 12 }} />
            </button>
          </div>

          {creditHistory.length === 0 ? (
            <div className="hp-w-empty-state">
              <div className="hp-w-empty-icon">
                <Sparkles />
              </div>
              <div className="hp-w-empty-title">No Credit Transactions Yet</div>
              <div style={{ fontSize: '12px', color: 'var(--hp-w-muted)', maxWidth: 360 }}>
                Purchased credits and converted bonuses will appear here in your real-time log.
              </div>
            </div>
          ) : (
            <div className="hp-tx-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255, 45, 85, 0.12)', color: 'var(--hp-w-muted-dim)', fontSize: '10.5px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px' }}>
                    <th style={{ padding: '10px 14px' }}>Date</th>
                    <th style={{ padding: '10px 14px' }}>Type</th>
                    <th style={{ padding: '10px 14px' }}>Amount</th>
                    <th style={{ padding: '10px 14px' }}>Status</th>
                    <th style={{ padding: '10px 14px' }}>UTR / Ref</th>
                  </tr>
                </thead>
                <tbody>
                  {creditHistory.map((item, idx) => (
                    <tr key={item.id || idx} style={{ borderBottom: '1px solid rgba(255, 45, 85, 0.08)' }}>
                      <td style={{ padding: '12px 14px', fontFamily: 'monospace', color: 'var(--hp-w-muted)' }}>
                        {item.created_at || item.date || 'Today'}
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 800, color: '#fff' }}>
                        {item.type || 'Credit Purchase'}
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 900, color: '#2bf29a' }}>
                        +₹{item.amount}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          padding: '3px 9px',
                          borderRadius: '999px',
                          fontSize: '10px',
                          fontWeight: 900,
                          background: item.status === 'Completed' || item.status === 'Approved' ? 'rgba(43, 242, 154, 0.14)' : 'rgba(255, 184, 52, 0.14)',
                          color: item.status === 'Completed' || item.status === 'Approved' ? '#2bf29a' : '#ffb834',
                          border: `1px solid ${item.status === 'Completed' || item.status === 'Approved' ? 'rgba(43, 242, 154, 0.35)' : 'rgba(255, 184, 52, 0.35)'}`,
                        }}>
                          {item.status || 'Pending'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', fontFamily: 'monospace', color: '#b89fa5' }}>
                        {item.utr || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* BUY CREDITS AMOUNT MODAL */}
      {isBuyCreditsOpen && (
        <div className="hp-w-modal-scrim" onClick={() => !isSubmittingBuy && setIsBuyCreditsOpen(false)}>
          <div className="hp-w-credit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="hp-w-modal-head">
              <div className="hp-w-modal-head-icon">
                <QrCode />
              </div>
              <div className="hp-w-modal-head-text">
                <div className="hp-w-modal-title">Buy Hamro Credits</div>
              </div>
              <button
                type="button"
                disabled={isSubmittingBuy}
                onClick={() => setIsBuyCreditsOpen(false)}
                className="hp-w-modal-close"
              >
                <X />
              </button>
            </div>

            <div className="hp-w-credit-body">
              <p style={{ fontSize: '12px', color: 'var(--hp-w-muted)', marginBottom: '14px', lineHeight: 1.45 }}>
                Choose a whole number amount from <strong style={{ color: '#fff' }}>₹10</strong> to <strong style={{ color: '#fff' }}>₹10,000</strong> (₹1 = 1 credit). Pay via UPI QR for automatic activation.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                {CREDIT_PRESETS.map((preset) => {
                  const selected = Number(buyAmount) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={isSubmittingBuy}
                      onClick={() => {
                        setBuyAmount(String(preset));
                        setBuyError(null);
                      }}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '10px',
                        fontSize: '12px',
                        fontWeight: 800,
                        fontFamily: 'monospace',
                        cursor: 'pointer',
                        background: selected ? 'rgba(255, 30, 75, 0.24)' : 'rgba(255, 255, 255, 0.05)',
                        border: `1px solid ${selected ? '#ff2d55' : 'rgba(255, 255, 255, 0.12)'}`,
                        color: selected ? '#fff' : '#d4c2c7',
                      }}
                    >
                      ₹{preset.toLocaleString('en-IN')}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleBuyCreditsSubmit} noValidate>
                <div className="hp-w-field">
                  <div className="hp-w-field-label">
                    <span>Credit Amount (₹10 – ₹10,000)</span>
                    <span className="req">*</span>
                  </div>
                  <div className="hp-w-input-wrap-f">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={buyAmount}
                      disabled={isSubmittingBuy}
                      onChange={(e) => {
                        setBuyAmount(e.target.value.replace(/[^0-9]/g, ''));
                        if (buyError) setBuyError(null);
                      }}
                      className="hp-w-input-field mono"
                      placeholder="500"
                    />
                  </div>
                </div>

                {buyError && (
                  <div role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(255, 30, 75, 0.14)', border: '1px solid rgba(255, 45, 85, 0.45)', color: '#ffb3c1', fontSize: '12px', marginBottom: '12px' }}>
                    <AlertCircle style={{ width: 15, height: 15, flexShrink: 0, marginTop: '1px' }} />
                    <span>{buyError}</span>
                  </div>
                )}

                <div className="hp-w-modal-foot" style={{ borderTop: 'none', padding: '12px 0 0' }}>
                  <button
                    type="button"
                    disabled={isSubmittingBuy}
                    onClick={() => setIsBuyCreditsOpen(false)}
                    className="hp-w-modal-btn hp-w-btn-cancel"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingBuy}
                    className="hp-w-modal-btn hp-w-btn-proceed"
                  >
                    {isSubmittingBuy ? <Loader2 className="animate-spin" /> : <span>Pay via UPI QR</span>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* CONVERT BONUS MODAL */}
      {isConvertBonusOpen && (
        <div className="hp-w-modal-scrim" onClick={() => !isSubmittingConvert && setIsConvertBonusOpen(false)}>
          <div className="hp-w-credit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="hp-w-modal-head">
              <div className="hp-w-modal-head-icon">
                <Coins />
              </div>
              <div className="hp-w-modal-head-text">
                <div className="hp-w-modal-title">Convert Bonus to Credits</div>
              </div>
              <button
                type="button"
                disabled={isSubmittingConvert}
                onClick={() => setIsConvertBonusOpen(false)}
                className="hp-w-modal-close"
              >
                <X />
              </button>
            </div>

            <div className="hp-w-credit-body">
              <p style={{ fontSize: '12.5px', color: 'var(--hp-w-muted)', marginBottom: '14px' }}>
                Available Bonus: <strong style={{ color: '#fff' }}>₹{bonusBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </p>

              <form onSubmit={handleConvertBonusSubmit} noValidate>
                <div className="hp-w-field">
                  <div className="hp-w-field-label">
                    <span>Amount to Convert (₹)</span>
                    <span className="req">*</span>
                  </div>
                  <div className="hp-w-input-wrap-f">
                    <input
                      type="number"
                      step="0.01"
                      value={convertBonusAmt}
                      disabled={isSubmittingConvert}
                      onChange={(e) => {
                        setConvertBonusAmt(e.target.value);
                        if (convertBonusError) setConvertBonusError(null);
                      }}
                      className="hp-w-input-field"
                    />
                  </div>
                </div>

                {convertBonusError && (
                  <div role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(255, 30, 75, 0.14)', border: '1px solid rgba(255, 45, 85, 0.45)', color: '#ffb3c1', fontSize: '12px', marginBottom: '12px' }}>
                    <AlertCircle style={{ width: 15, height: 15, flexShrink: 0, marginTop: '1px' }} />
                    <span>{convertBonusError}</span>
                  </div>
                )}

                <div className="hp-w-modal-foot" style={{ borderTop: 'none', padding: '12px 0 0' }}>
                  <button
                    type="button"
                    disabled={isSubmittingConvert}
                    onClick={() => setIsConvertBonusOpen(false)}
                    className="hp-w-modal-btn hp-w-btn-cancel"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingConvert}
                    className="hp-w-modal-btn hp-w-btn-proceed"
                  >
                    {isSubmittingConvert ? <Loader2 className="animate-spin" /> : <span>Confirm Conversion</span>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* CONVERT HAMRO CASH TO CREDITS MODAL */}
      {isConvertCashOpen && (
        <div className="hp-w-modal-scrim" onClick={() => !isSubmittingConvertCash && setIsConvertCashOpen(false)}>
          <div className="hp-w-credit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="hp-w-modal-head">
              <div className="hp-w-modal-head-icon">
                <Wallet />
              </div>
              <div className="hp-w-modal-head-text">
                <div className="hp-w-modal-title">Convert Hamro Cash to Credits</div>
              </div>
              <button
                type="button"
                disabled={isSubmittingConvertCash}
                onClick={() => setIsConvertCashOpen(false)}
                className="hp-w-modal-close"
              >
                <X />
              </button>
            </div>

            <div className="hp-w-credit-body">
              <p style={{ fontSize: '12.5px', color: 'var(--hp-w-muted)', marginBottom: '14px' }}>
                Available Hamro Cash: <strong style={{ color: '#fff' }}>₹{cashBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </p>

              <form onSubmit={handleConvertCashSubmit} noValidate>
                <div className="hp-w-field">
                  <div className="hp-w-field-label">
                    <span>Amount to Convert (₹)</span>
                    <span className="req">*</span>
                  </div>
                  <div className="hp-w-input-wrap-f">
                    <input
                      type="number"
                      step="0.01"
                      value={convertCashAmt}
                      disabled={isSubmittingConvertCash}
                      onChange={(e) => {
                        setConvertCashAmt(e.target.value);
                        if (convertCashError) setConvertCashError(null);
                      }}
                      className="hp-w-input-field"
                    />
                  </div>
                </div>

                {convertCashError && (
                  <div role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(255, 30, 75, 0.14)', border: '1px solid rgba(255, 45, 85, 0.45)', color: '#ffb3c1', fontSize: '12px', marginBottom: '12px' }}>
                    <AlertCircle style={{ width: 15, height: 15, flexShrink: 0, marginTop: '1px' }} />
                    <span>{convertCashError}</span>
                  </div>
                )}

                <div className="hp-w-modal-foot" style={{ borderTop: 'none', padding: '12px 0 0' }}>
                  <button
                    type="button"
                    disabled={isSubmittingConvertCash}
                    onClick={() => setIsConvertCashOpen(false)}
                    className="hp-w-modal-btn hp-w-btn-cancel"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingConvertCash}
                    className="hp-w-modal-btn hp-w-btn-proceed"
                  >
                    {isSubmittingConvertCash ? <Loader2 className="animate-spin" /> : <span>Confirm Conversion</span>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* WITHDRAW HAMRO CASH MODAL */}
      {isWithdrawOpen && (
        <div className="hp-w-modal-scrim" onClick={() => !isSubmittingWithdraw && setIsWithdrawOpen(false)}>
          <div
            className="hp-w-credit-modal"
            style={{ maxWidth: '480px', width: '95%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hp-w-modal-head">
              <div className="hp-w-modal-head-icon">
                <Wallet />
              </div>
              <div className="hp-w-modal-head-text">
                <div className="hp-w-modal-title">Withdraw Hamro Cash</div>
              </div>
              <button
                type="button"
                disabled={isSubmittingWithdraw}
                onClick={() => setIsWithdrawOpen(false)}
                className="hp-w-modal-close"
              >
                <X />
              </button>
            </div>

            <div className="hp-w-credit-body">
              <div className="hp-w-wd-head" style={{ marginBottom: '14px' }}>
                <div className="hp-w-wd-head-title">Available Balance</div>
                <div className="hp-w-balance-badge">
                  ₹<b>{cashBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
                </div>
              </div>

              <div className="hp-w-method-label">Payout Method</div>
              <div className="hp-w-method-row">
                <button
                  type="button"
                  disabled={isSubmittingWithdraw}
                  onClick={() => {
                    setWithdrawMethod('upi');
                    setWithdrawError(null);
                  }}
                  className={`hp-w-method-chip ${withdrawMethod === 'upi' ? 'selected' : ''}`}
                >
                  <span className="hp-w-method-radio" />
                  <div className="hp-w-method-icon">
                    <Zap />
                  </div>
                  <div className="hp-w-method-name">UPI Transfer</div>
                  <span className="hp-w-method-badge instant">UPI ID</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmittingWithdraw}
                  onClick={() => {
                    setWithdrawMethod('bank');
                    setWithdrawError(null);
                  }}
                  className={`hp-w-method-chip ${withdrawMethod === 'bank' ? 'selected' : ''}`}
                >
                  <span className="hp-w-method-radio" />
                  <div className="hp-w-method-icon gold">
                    <Building2 />
                  </div>
                  <div className="hp-w-method-name">Bank Account</div>
                  <span className="hp-w-method-badge hours">NEFT / IMPS</span>
                </button>
              </div>

              <form onSubmit={handleWithdrawSubmit} noValidate>
                <div className="hp-w-field">
                  <div className="hp-w-field-label">
                    <span>Amount (₹1 min, max 2 decimals)</span>
                    <span className="req">*</span>
                  </div>
                  <div className="hp-w-input-wrap-f">
                    <span className="hp-w-input-icon-f text">₹</span>
                    <input
                      type="number"
                      step="0.01"
                      value={withdrawAmt}
                      disabled={isSubmittingWithdraw}
                      onChange={(e) => {
                        setWithdrawAmt(e.target.value);
                        if (withdrawError) setWithdrawError(null);
                      }}
                      placeholder="100.00"
                      className="hp-w-input-field mono"
                    />
                  </div>
                </div>

                {withdrawMethod === 'upi' ? (
                  <div className="hp-w-field">
                    <div className="hp-w-field-label">
                      <span>UPI ID</span>
                      <span className="req">*</span>
                    </div>
                    <div className="hp-w-input-wrap-f">
                      <span className="hp-w-input-icon-f">
                        <Zap />
                      </span>
                      <input
                        type="text"
                        value={withdrawUpi}
                        disabled={isSubmittingWithdraw}
                        onChange={(e) => {
                          setWithdrawUpi(e.target.value);
                          if (withdrawError) setWithdrawError(null);
                        }}
                        placeholder="name@bank"
                        className="hp-w-input-field"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="hp-w-field">
                      <div className="hp-w-field-label">
                        <span>Account Holder Name</span>
                        <span className="req">*</span>
                      </div>
                      <div className="hp-w-input-wrap-f">
                        <input
                          type="text"
                          value={withdrawHolder}
                          disabled={isSubmittingWithdraw}
                          onChange={(e) => {
                            setWithdrawHolder(e.target.value);
                            if (withdrawError) setWithdrawError(null);
                          }}
                          placeholder="Full name on account"
                          style={{ paddingLeft: '14px' }}
                          className="hp-w-input-field"
                        />
                      </div>
                    </div>

                    <div className="hp-w-field">
                      <div className="hp-w-field-label">
                        <span>Bank Name</span>
                        <span className="req">*</span>
                      </div>
                      <div className="hp-w-input-wrap-f">
                        <input
                          type="text"
                          value={withdrawBankName}
                          disabled={isSubmittingWithdraw}
                          onChange={(e) => {
                            setWithdrawBankName(e.target.value);
                            if (withdrawError) setWithdrawError(null);
                          }}
                          placeholder="HDFC Bank"
                          style={{ paddingLeft: '14px' }}
                          className="hp-w-input-field"
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div className="hp-w-field">
                        <div className="hp-w-field-label">
                          <span>Account Number</span>
                          <span className="req">*</span>
                        </div>
                        <div className="hp-w-input-wrap-f">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={withdrawAccNum}
                            disabled={isSubmittingWithdraw}
                            onChange={(e) => {
                              setWithdrawAccNum(e.target.value.replace(/[^0-9]/g, ''));
                              if (withdrawError) setWithdrawError(null);
                            }}
                            placeholder="6–20 digits"
                            style={{ paddingLeft: '14px' }}
                            className="hp-w-input-field mono"
                          />
                        </div>
                      </div>

                      <div className="hp-w-field">
                        <div className="hp-w-field-label">
                          <span>IFSC Code</span>
                          <span className="req">*</span>
                        </div>
                        <div className="hp-w-input-wrap-f">
                          <input
                            type="text"
                            maxLength={11}
                            value={withdrawIfsc}
                            disabled={isSubmittingWithdraw}
                            onChange={(e) => {
                              setWithdrawIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                              if (withdrawError) setWithdrawError(null);
                            }}
                            placeholder="HDFC0001234"
                            style={{ paddingLeft: '14px' }}
                            className="hp-w-input-field mono uppercase"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {withdrawError && (
                  <div role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(255, 30, 75, 0.14)', border: '1px solid rgba(255, 45, 85, 0.45)', color: '#ffb3c1', fontSize: '12px', marginBottom: '12px' }}>
                    <AlertCircle style={{ width: 15, height: 15, flexShrink: 0, marginTop: '1px' }} />
                    <span>{withdrawError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingWithdraw}
                  className="hp-w-withdraw-now-btn"
                >
                  {isSubmittingWithdraw ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <span>Submit Withdrawal</span>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* QR BILLING CHECKOUT MODAL */}
      <BillingCheckoutModal
        order={checkoutOrder}
        onClose={() => {
          setCheckoutOrder(null);
          fetchAllCredits();
        }}
        onRetry={async () => {
          const retryAmt = Number(checkoutOrder?.credits ?? checkoutOrder?.base_amount ?? lastRequestedAmount);
          if (retryAmt >= 10) {
            await startCreditsCheckout(retryAmt);
          }
        }}
        onFulfilled={handleCheckoutFulfilled}
        showToast={showToast}
      />
    </div>
  );
}


