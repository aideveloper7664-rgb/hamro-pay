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
  AlertCircle,
} from 'lucide-react';
import { getCreditBalance, getCreditHistory, CreditTransaction } from '../services/credits.service';
import { getBonusBalance, convertBonusToCredit } from '../services/promo.service';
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
  // 1. Hamro Credit & Bonus Balances
  const [creditBalance, setCreditBalance] = useState<number>(0);
  const [creditHistory, setCreditHistory] = useState<CreditTransaction[]>([]);
  const [billingOrders, setBillingOrders] = useState<BillingOrder[]>([]);
  const [bonusBalance, setBonusBalance] = useState<number>(0);

  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);

  // Modals state
  const [isBuyCreditsOpen, setIsBuyCreditsOpen] = useState<boolean>(false);
  const [isConvertBonusOpen, setIsConvertBonusOpen] = useState<boolean>(false);

  const [checkoutOrder, setCheckoutOrder] = useState<BillingOrder | null>(null);
  const [lastRequestedAmount, setLastRequestedAmount] = useState<number>(500);
  const [resumingOrderId, setResumingOrderId] = useState<string | null>(null);

  // Modal Inputs & Inline Errors
  const [buyAmount, setBuyAmount] = useState<string>('500');
  const [buyError, setBuyError] = useState<string | null>(null);

  const [convertBonusAmt, setConvertBonusAmt] = useState<string>('100');
  const [convertBonusError, setConvertBonusError] = useState<string | null>(null);

  const [isSubmittingBuy, setIsSubmittingBuy] = useState<boolean>(false);
  const [isSubmittingConvert, setIsSubmittingConvert] = useState<boolean>(false);

  const notify = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (showToast) showToast(msg, type);
  };

  // Load Credits, Bonus, History and Billing Orders
  const fetchAllCredits = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [creditRes, bonusRes, histRes, ordersRes] = await Promise.allSettled([
        getCreditBalance(),
        getBonusBalance(),
        getCreditHistory(),
        getBillingOrders(),
      ]);

      if (creditRes.status === 'fulfilled' && creditRes.value) {
        const val = creditRes.value;
        if (typeof val.balance === 'number') setCreditBalance(val.balance);
        else if (typeof val === 'number') setCreditBalance(val);
      }

      if (bonusRes.status === 'fulfilled' && bonusRes.value) {
        const val = bonusRes.value;
        if (typeof val.balance === 'number') setBonusBalance(val.balance);
        else if (typeof val.bonus === 'number') setBonusBalance(val.bonus);
        else if (typeof val === 'number') setBonusBalance(val);
      }

      if (histRes.status === 'fulfilled' && Array.isArray(histRes.value)) {
        setCreditHistory(histRes.value);
      }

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

  const renderBillingStatus = (status: string) => {
    const s = String(status || '').toLowerCase();
    if (s === 'paid') return <span className="ga-pill ga-pill-ok">{status}</span>;
    if (s === 'pending') return <span className="ga-pill ga-pill-wait">{status}</span>;
    return (
      <span className="ga-pill bg-white/[0.06] text-[#b89fa5] border border-white/15">
        {status}
      </span>
    );
  };

  const renderCreditStatus = (status?: string) => {
    const ok = status === 'Completed' || status === 'Approved';
    return (
      <span className={`ga-pill ${ok ? 'ga-pill-ok' : 'ga-pill-wait'}`}>
        {status || 'Pending'}
      </span>
    );
  };

  return (
    <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-[16px] bg-gradient-to-br from-[#ffb834]/25 to-[#ff1e4b]/10 border border-[#ffb834]/35 flex items-center justify-center text-[#ffca63] shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#fff2f4] leading-tight">
              Hamro Credits &amp; Bonus
            </h1>
            <p className="text-[13px] text-[#b89fa5] mt-0.5 truncate">
              Buy credits via UPI QR and convert reward bonuses.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={fetchAllCredits}
            disabled={isLoadingData}
            className="ga-btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-bold disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 text-[#ff7a93] ${isLoadingData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setBuyError(null);
              setIsBuyCreditsOpen(true);
            }}
            className="ga-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-[13px]"
          >
            <QrCode className="w-4 h-4" />
            <span>Buy Credits</span>
          </button>
        </div>
      </div>

      {/* Direct UPI Notice */}
      <div
        className="rounded-[20px] px-4 py-3.5 sm:px-5 sm:py-4 border border-[#2bf29a]/28 flex items-start sm:items-center gap-3"
        style={{
          background: 'rgba(43, 242, 154, 0.08)',
          WebkitBackdropFilter: 'blur(18px) saturate(140%)',
          backdropFilter: 'blur(18px) saturate(140%)',
        }}
      >
        <div className="w-9 h-9 rounded-[12px] bg-[#2bf29a]/15 border border-[#2bf29a]/30 flex items-center justify-center text-[#52f7ad] shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <p className="text-[13px] text-[#e5f9f0] leading-relaxed">
          <strong className="text-white">Direct UPI Settlements:</strong> Customer payments reach
          your connected UPI account instantly — HamroPay never holds your cash balance. Platform
          commissions are deducted from <strong className="text-white">Hamro Credits</strong> (₹1 = 1 credit).
        </p>
      </div>

      {/* Main Balance Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Hamro Credits Hero Card */}
        <div
          className="ga-card lg:col-span-6 p-6 sm:p-7 flex flex-col justify-between gap-6 relative overflow-hidden"
          style={{
            background: 'linear-gradient(145deg, rgba(255, 30, 75, 0.16), rgba(255, 242, 244, 0.06))',
            borderColor: 'rgba(255, 77, 109, 0.28)',
          }}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-[12px] font-extrabold tracking-wider uppercase text-[#ff9bb0]">
                <Zap className="w-4 h-4 text-[#ffca63]" />
                <span>Hamro Credits</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBuyError(null);
                  setIsBuyCreditsOpen(true);
                }}
                className="w-9 h-9 rounded-[12px] bg-white/[0.08] border border-white/[0.16] flex items-center justify-center text-white hover:bg-[#ff1e4b]/30 hover:border-[#ff4d6d]/60 transition-colors cursor-pointer"
                title="Buy Credits"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {isLoadingData ? (
              <div className="ga-skeleton h-10 w-48" />
            ) : (
              <div className="text-[34px] sm:text-[42px] font-extrabold tracking-tight text-white tabular-nums leading-none">
                ₹ {creditBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            )}

            <p className="text-[13.5px] text-[#d6c2c7] leading-relaxed max-w-md">
              Used automatically to deduct small commissions on live UPI payments. Top up instantly via UPI QR.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setBuyError(null);
              setIsBuyCreditsOpen(true);
            }}
            className="ga-btn-primary w-full py-3 px-4 text-[13.5px] inline-flex items-center justify-center gap-2"
          >
            <QrCode className="w-4 h-4" />
            <span>Buy Credits via UPI QR</span>
          </button>
        </div>

        {/* Right: Hamro Bonus + Quick Cards */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div
            className="ga-card p-6 flex flex-col gap-4 flex-1 justify-between"
            style={{
              background: 'linear-gradient(145deg, rgba(255, 184, 52, 0.14), rgba(255, 242, 244, 0.05))',
              borderColor: 'rgba(255, 184, 52, 0.28)',
            }}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-[12px] font-extrabold tracking-wider uppercase text-[#ffca63]">
                  <Coins className="w-4 h-4" />
                  <span>Hamro Bonus</span>
                </div>
                <span className="ga-pill ga-pill-wait">Rewards</span>
              </div>

              {isLoadingData ? (
                <div className="ga-skeleton h-9 w-40" />
              ) : (
                <div className="text-[28px] sm:text-[34px] font-extrabold tracking-tight text-white tabular-nums leading-none">
                  ₹ {bonusBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              )}

              <p className="text-[13px] text-[#d6c2c7]">
                Earned via promo codes and vouchers. Convert directly into Hamro Credits.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setConvertBonusError(null);
                setConvertBonusAmt(bonusBalance > 0 ? String(Math.min(100, bonusBalance)) : '0');
                setIsConvertBonusOpen(true);
              }}
              disabled={bonusBalance <= 0}
              className="w-full py-2.5 px-4 rounded-[14px] bg-[#ffb834]/16 border border-[#ffb834]/45 text-[#ffca63] text-[13px] font-bold inline-flex items-center justify-center gap-2 hover:bg-[#ffb834]/24 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Coins className="w-4 h-4" />
              <span>Convert Bonus to Credit</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="ga-card ga-card-interactive p-4 sm:p-5 flex flex-col gap-2.5">
              <div className="w-10 h-10 rounded-[14px] bg-[#2bf29a]/14 border border-[#2bf29a]/30 flex items-center justify-center text-[#52f7ad]">
                <Award className="w-[18px] h-[18px]" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#b89fa5]">Platform Fee</div>
                <div className="text-[17px] sm:text-[19px] font-extrabold text-[#fff2f4] mt-0.5">Zero Hold</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onViewChange('referral')}
              className="ga-card ga-card-interactive p-4 sm:p-5 flex flex-col gap-2.5 text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-[14px] bg-[#ffb834]/14 border border-[#ffb834]/30 flex items-center justify-center text-[#ffca63]">
                <TrendingUp className="w-[18px] h-[18px]" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#b89fa5]">Referral Rewards</div>
                <div className="text-[17px] sm:text-[19px] font-extrabold text-[#fff2f4] mt-0.5 inline-flex items-center gap-1">
                  <span>Earn Credits</span>
                  <ArrowUpRight className="w-4 h-4 text-[#ffca63]" />
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* QR Billing Orders Panel */}
      {billingOrders.length > 0 && (
        <div className="ga-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[12px] bg-[#ff4d6d]/15 border border-[#ff4d6d]/30 flex items-center justify-center text-[#ff8ca3]">
                <Receipt className="w-4 h-4" />
              </div>
              <h2 className="text-[16px] font-extrabold text-[#fff2f4]">QR Billing Orders</h2>
            </div>
            <button
              type="button"
              onClick={fetchAllCredits}
              className="ga-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-bold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Desktop Table Rows */}
          <div className="hidden md:block space-y-2">
            <div className="grid grid-cols-[1.6fr_130px_110px_1.2fr_120px] gap-3 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8f747b]">
              <div>Item</div>
              <div>Pay Amount</div>
              <div>Status</div>
              <div>UTR</div>
              <div className="text-right">Action</div>
            </div>
            {billingOrders.slice(0, 10).map((ord) => {
              const isPending = String(ord.status || '').toLowerCase() === 'pending';
              return (
                <div
                  key={ord.order_id}
                  className="ga-row grid grid-cols-[1.6fr_130px_110px_1.2fr_120px] gap-3 items-center px-4 py-3 text-[13px]"
                >
                  <div className="font-bold text-white truncate">
                    {ord.kind === 'plan'
                      ? `${ord.plan_name || 'Plan'}${ord.months ? ` · ${ord.months}m` : ' Plan'}`
                      : `${(ord.credits ?? ord.base_amount).toLocaleString('en-IN')} Credits`}
                  </div>
                  <div className="font-mono font-extrabold text-[#52f7ad] tabular-nums">
                    ₹{Number(ord.pay_amount ?? ord.base_amount).toFixed(2)}
                  </div>
                  <div>{renderBillingStatus(ord.status)}</div>
                  <div className="font-mono text-[#d6c2c7] text-[12px] truncate">
                    {ord.utr || '—'}
                  </div>
                  <div className="text-right">
                    {isPending ? (
                      <button
                        type="button"
                        disabled={Boolean(resumingOrderId)}
                        onClick={() => handleResumeOrder(ord)}
                        className="ga-btn-primary px-3 py-1.5 text-[12px] disabled:opacity-60"
                      >
                        {resumingOrderId === ord.order_id ? 'Opening...' : 'Pay QR'}
                      </button>
                    ) : (
                      <span className="font-mono text-[11.5px] text-[#8f747b]">
                        {ord.order_id.slice(0, 10)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-2.5">
            {billingOrders.slice(0, 10).map((ord) => {
              const isPending = String(ord.status || '').toLowerCase() === 'pending';
              return (
                <div key={ord.order_id} className="ga-row p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-[13.5px] text-white min-w-0 truncate">
                      {ord.kind === 'plan'
                        ? `${ord.plan_name || 'Plan'}${ord.months ? ` · ${ord.months}m` : ' Plan'}`
                        : `${(ord.credits ?? ord.base_amount).toLocaleString('en-IN')} Credits`}
                    </div>
                    {renderBillingStatus(ord.status)}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
                    <div className="font-mono font-extrabold text-[15px] text-[#52f7ad] tabular-nums">
                      ₹{Number(ord.pay_amount ?? ord.base_amount).toFixed(2)}
                    </div>
                    {isPending ? (
                      <button
                        type="button"
                        disabled={Boolean(resumingOrderId)}
                        onClick={() => handleResumeOrder(ord)}
                        className="ga-btn-primary px-3 py-1.5 text-[12px] disabled:opacity-60"
                      >
                        {resumingOrderId === ord.order_id ? 'Opening...' : 'Pay QR'}
                      </button>
                    ) : (
                      <span className="font-mono text-[11.5px] text-[#8f747b]">
                        {ord.order_id.slice(0, 10)}
                      </span>
                    )}
                  </div>
                  {ord.utr && (
                    <div className="text-[11.5px] text-[#b89fa5] font-mono truncate">
                      UTR: {ord.utr}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Credit Transaction History Panel */}
      <div className="ga-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-[16px] font-extrabold text-[#fff2f4]">Credit Transaction History</h2>
          <button
            type="button"
            onClick={() => onViewChange('transactions')}
            className="ga-btn-ghost inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-[12.5px] font-bold"
          >
            <span>View Payment History</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {isLoadingData ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="ga-row p-4 flex items-center justify-between gap-4">
                <div className="ga-skeleton h-4 w-1/3" />
                <div className="ga-skeleton h-4 w-20" />
                <div className="ga-skeleton h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : creditHistory.length === 0 ? (
          <div className="py-12 px-4 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-[16px] bg-white/[0.06] border border-white/[0.12] flex items-center justify-center text-[#ffca63] mb-3.5">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="text-[15px] font-extrabold text-[#fff2f4]">No Credit Transactions Yet</div>
            <p className="text-[13px] text-[#b89fa5] mt-1 max-w-sm">
              Purchased credits and converted bonuses will appear here in real time.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Rows */}
            <div className="hidden md:block space-y-2">
              <div className="grid grid-cols-[1.2fr_1.4fr_110px_110px_1.2fr] gap-3 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8f747b]">
                <div>Date</div>
                <div>Type</div>
                <div>Amount</div>
                <div>Status</div>
                <div className="text-right">UTR / Ref</div>
              </div>
              {creditHistory.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="ga-row grid grid-cols-[1.2fr_1.4fr_110px_110px_1.2fr] gap-3 items-center px-4 py-3 text-[13px]"
                >
                  <div className="font-mono text-[12px] text-[#b89fa5] truncate">
                    {item.created_at || item.date || 'Today'}
                  </div>
                  <div className="font-bold text-white truncate">
                    {item.type || 'Credit Purchase'}
                  </div>
                  <div className="font-mono font-extrabold text-[#52f7ad] tabular-nums">
                    +₹{item.amount}
                  </div>
                  <div>{renderCreditStatus(item.status)}</div>
                  <div className="font-mono text-[12px] text-[#d6c2c7] text-right truncate">
                    {item.utr || '—'}
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile Stacked Cards */}
            <div className="md:hidden space-y-2.5">
              {creditHistory.map((item, idx) => (
                <div key={item.id || idx} className="ga-row p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-[13.5px] text-white truncate">
                        {item.type || 'Credit Purchase'}
                      </div>
                      <div className="text-[11.5px] font-mono text-[#b89fa5] mt-0.5">
                        {item.created_at || item.date || 'Today'}
                      </div>
                    </div>
                    {renderCreditStatus(item.status)}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
                    <div className="font-mono font-extrabold text-[15px] text-[#52f7ad] tabular-nums">
                      +₹{item.amount}
                    </div>
                    <div className="font-mono text-[11.5px] text-[#d6c2c7] truncate">
                      {item.utr || '—'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* BUY CREDITS AMOUNT MODAL */}
      {isBuyCreditsOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
          style={{ WebkitBackdropFilter: 'blur(8px)', backdropFilter: 'blur(8px)' }}
          onClick={() => !isSubmittingBuy && setIsBuyCreditsOpen(false)}
        >
          <div
            className="ga-modal w-full sm:max-w-[440px] rounded-t-[24px] sm:rounded-[24px] border border-white/[0.15] shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-hidden"
            style={{
              background: 'linear-gradient(180deg, rgba(30, 12, 18, 0.94), rgba(12, 4, 7, 0.96))',
              WebkitBackdropFilter: 'blur(20px) saturate(140%)',
              backdropFilter: 'blur(20px) saturate(140%)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.10]">
              <div className="w-10 h-10 rounded-[14px] bg-[#ff4d6d]/18 border border-[#ff4d6d]/35 flex items-center justify-center text-[#ff8ca3] shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[16px] font-extrabold text-white">Buy Hamro Credits</div>
              </div>
              <button
                type="button"
                disabled={isSubmittingBuy}
                onClick={() => setIsBuyCreditsOpen(false)}
                className="w-9 h-9 rounded-[12px] bg-white/[0.06] border border-white/[0.12] flex items-center justify-center text-[#d6c2c7] hover:text-white hover:bg-white/[0.12] transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-[13px] text-[#b89fa5] leading-relaxed">
                Choose a whole number amount from <strong className="text-white">₹10</strong> to{' '}
                <strong className="text-white">₹10,000</strong> (₹1 = 1 credit). Pay via UPI QR for automatic activation.
              </p>

              <div className="flex flex-wrap gap-2">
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
                      className={`px-3.5 py-2 rounded-[12px] text-[12.5px] font-extrabold font-mono border transition-all cursor-pointer tabular-nums ${
                        selected
                          ? 'bg-[#ff1e4b]/25 border-[#ff4d6d] text-white'
                          : 'bg-white/[0.05] border-white/[0.12] text-[#d6c2c7] hover:bg-white/[0.10]'
                      }`}
                    >
                      ₹{preset.toLocaleString('en-IN')}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleBuyCreditsSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-bold text-[#d6c2c7] flex items-center gap-1">
                    <span>Credit Amount (₹10 – ₹10,000)</span>
                    <span className="text-[#ff4d6d]">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={buyAmount}
                    disabled={isSubmittingBuy}
                    onChange={(e) => {
                      setBuyAmount(e.target.value.replace(/[^0-9]/g, ''));
                      if (buyError) setBuyError(null);
                    }}
                    className="ga-input w-full px-4 py-3 text-[15px] font-mono font-bold tabular-nums"
                    placeholder="500"
                  />
                </div>

                {buyError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3 rounded-[14px] bg-[#ff1e4b]/14 border border-[#ff4d6d]/40 text-[#ffb3c1] text-[12.5px]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff7a93]" />
                    <span>{buyError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={isSubmittingBuy}
                    onClick={() => setIsBuyCreditsOpen(false)}
                    className="ga-btn-ghost py-2.5 px-4 text-[13px] font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingBuy}
                    className="ga-btn-primary py-2.5 px-4 text-[13px] inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {isSubmittingBuy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Pay via UPI QR</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* CONVERT BONUS MODAL */}
      {isConvertBonusOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
          style={{ WebkitBackdropFilter: 'blur(8px)', backdropFilter: 'blur(8px)' }}
          onClick={() => !isSubmittingConvert && setIsConvertBonusOpen(false)}
        >
          <div
            className="ga-modal w-full sm:max-w-[440px] rounded-t-[24px] sm:rounded-[24px] border border-white/[0.15] shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-hidden"
            style={{
              background: 'linear-gradient(180deg, rgba(30, 16, 12, 0.94), rgba(12, 5, 7, 0.96))',
              WebkitBackdropFilter: 'blur(20px) saturate(140%)',
              backdropFilter: 'blur(20px) saturate(140%)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.10]">
              <div className="w-10 h-10 rounded-[14px] bg-[#ffb834]/18 border border-[#ffb834]/35 flex items-center justify-center text-[#ffca63] shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[16px] font-extrabold text-white">Convert Bonus to Credits</div>
              </div>
              <button
                type="button"
                disabled={isSubmittingConvert}
                onClick={() => setIsConvertBonusOpen(false)}
                className="w-9 h-9 rounded-[12px] bg-white/[0.06] border border-white/[0.12] flex items-center justify-center text-[#d6c2c7] hover:text-white hover:bg-white/[0.12] transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="ga-surface-inset px-4 py-3 flex items-center justify-between text-[13px]">
                <span className="text-[#b89fa5]">Available Bonus</span>
                <strong className="font-mono text-[#ffca63] tabular-nums">
                  ₹{bonusBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </strong>
              </div>

              <form onSubmit={handleConvertBonusSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-bold text-[#d6c2c7] flex items-center gap-1">
                    <span>Amount to Convert (₹)</span>
                    <span className="text-[#ff4d6d]">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={convertBonusAmt}
                    disabled={isSubmittingConvert}
                    onChange={(e) => {
                      setConvertBonusAmt(e.target.value);
                      if (convertBonusError) setConvertBonusError(null);
                    }}
                    className="ga-input w-full px-4 py-3 text-[15px] font-mono font-bold tabular-nums"
                  />
                </div>

                {convertBonusError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3 rounded-[14px] bg-[#ff1e4b]/14 border border-[#ff4d6d]/40 text-[#ffb3c1] text-[12.5px]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff7a93]" />
                    <span>{convertBonusError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={isSubmittingConvert}
                    onClick={() => setIsConvertBonusOpen(false)}
                    className="ga-btn-ghost py-2.5 px-4 text-[13px] font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingConvert}
                    className="ga-btn-primary py-2.5 px-4 text-[13px] inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {isSubmittingConvert ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Confirm Conversion</span>
                    )}
                  </button>
                </div>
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
