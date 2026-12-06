import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw, Plus, ArrowUpRight, CheckCircle2, Lock
} from 'lucide-react';
import { FamPayIcon, PaytmIcon, AmazonPayIcon } from './BrandIcons';
import {
  CashierAccount,
  getCashierProviderMeta,
  maskUpiId
} from '../services/cashier.service';
import {
  getDeveloperRouting,
  updateDeveloperRouting,
  RoutingAccount,
} from '../services/developer.service';
import { notifyApiOrPlanError, ShowToastFn } from '../services/plans.service';

interface PaymentRoutingCardProps {
  onViewChange: (view: string) => void;
  showToast?: ShowToastFn;
  onCashierChanged?: (active: CashierAccount | null) => void;
  refreshTrigger?: number;
}

const getProviderBrandBadge = (type?: string) => {
  const norm = (type || '').toLowerCase();
  if (norm === 'amazon') {
    return {
      Icon: AmazonPayIcon,
      bg: '#232f3e',
      border: 'rgba(255, 153, 0, 0.45)',
    };
  }
  if (norm === 'paytm' || norm === 'paytm_mid') {
    return {
      Icon: PaytmIcon,
      bg: '#ffffff',
      border: 'rgba(0, 186, 242, 0.5)',
    };
  }
  return {
    Icon: FamPayIcon,
    bg: 'linear-gradient(135deg, #17171c, #0c0c10)',
    border: 'rgba(255, 138, 0, 0.45)',
  };
};

function PaymentRoutingCardInner({
  onViewChange,
  showToast,
  onCashierChanged,
  refreshTrigger = 0,
}: PaymentRoutingCardProps) {
  const [accounts, setAccounts] = useState<RoutingAccount[]>([]);
  const [routingNote, setRoutingNote] = useState<string>(
    'Both payment links and store checkouts use the active account.'
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const lastFetchedAtRef = React.useRef<number>(0);

  const loadAccounts = useCallback(async () => {
    lastFetchedAtRef.current = Date.now();
    try {
      const res = await getDeveloperRouting();
      setAccounts(res.accounts);
      if (res.note && res.note.trim()) {
        setRoutingNote(res.note);
      }
    } catch {
      // Keep current state cleanly
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (refreshTrigger > 0 && Date.now() - lastFetchedAtRef.current < 4000) {
      return;
    }
    loadAccounts();
  }, [loadAccounts, refreshTrigger]);

  const handleSelectAccount = async (target: RoutingAccount) => {
    const targetId = target.id || target._id;
    const providerType = (target.type || target.cashier_type || '').toLowerCase();
    const isLegacyPaytm = providerType === 'paytm';
    const isAllowed = target.allowed_by_plan !== false;

    if (!targetId || switchingId || isLegacyPaytm) return;

    if (!isAllowed) {
      showToast?.('Upgrade your plan to activate this payment account.', 'error', {
        label: 'Upgrade',
        onClick: () => onViewChange('pricing'),
      });
      return;
    }

    const alreadyActive = Boolean(target.is_active ?? target.isActive);
    if (alreadyActive) return;

    const previousSnapshot = accounts;
    const optimisticList = accounts.map(acc => {
      const accId = acc.id || acc._id;
      const isSelected = accId === targetId;
      return { ...acc, is_active: isSelected, isActive: isSelected };
    });

    setAccounts(optimisticList);
    setSwitchingId(targetId);

    try {
      await updateDeveloperRouting(targetId);
      const activated = optimisticList.find(a => (a.id || a._id) === targetId) || target;
      onCashierChanged?.({
        id: activated.id || activated._id || targetId,
        type: activated.type || activated.cashier_type,
        cashier_type: activated.cashier_type || activated.type,
        upi_id: activated.upi_id || activated.upiId || '',
        upiId: activated.upiId || activated.upi_id,
        phone: activated.phone || '',
        is_active: true,
        isActive: true,
      });
      const meta = getCashierProviderMeta(providerType);
      showToast?.(`Payment routing switched to ${meta.label}`, 'success');
    } catch (err: unknown) {
      setAccounts(previousSnapshot);
      notifyApiOrPlanError(
        err,
        'Could not switch active account',
        showToast,
        () => onViewChange('pricing')
      );
    } finally {
      setSwitchingId(null);
    }
  };

  const hasFamPay = accounts.some(
    a => (a.type || a.cashier_type || '').toLowerCase() === 'fampay'
  );
  const hasPaytm = accounts.some(a =>
    ['paytm', 'paytm_mid'].includes((a.type || a.cashier_type || '').toLowerCase())
  );
  const hasAmazon = accounts.some(
    a => (a.type || a.cashier_type || '').toLowerCase() === 'amazon'
  );

  return (
    <div className="panel">
      <div className="panel-head flex-wrap gap-3" style={{ paddingBottom: '14px', borderBottom: '1px solid rgba(255,45,85,0.12)' }}>
        <div className="panel-title-wrap">
          <div className="panel-icon green">
            <CheckCircle2 className="w-4.5 h-4.5" />
          </div>
          <div className="panel-title-text">
            <h2>Payment routing</h2>
            <p>{routingNote}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onViewChange('fampay')}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-[#ff9933] transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <FamPayIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{hasFamPay ? 'FamPay' : 'Connect FamPay'}</span>
            {hasFamPay ? <ArrowUpRight className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={() => onViewChange('paytm')}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-sky-400 transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <span className="w-4 h-4 rounded bg-white inline-flex items-center justify-center shrink-0">
              <PaytmIcon className="w-3 h-3" />
            </span>
            <span>{hasPaytm ? 'Paytm' : 'Connect Paytm'}</span>
            {hasPaytm ? <ArrowUpRight className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={() => onViewChange('amazon')}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-amber-400 transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <AmazonPayIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{hasAmazon ? 'Amazon Pay' : 'Connect Amazon Pay'}</span>
            {hasAmazon ? <ArrowUpRight className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {[1, 2].map(i => (
            <div key={i} className="h-16 rounded-xl bg-white/[0.03] animate-pulse border border-white/5" />
          ))}
        </div>
      ) : accounts.length === 0 ? (
        <div className="p-4 rounded-xl bg-black/40 border border-[rgba(255,45,85,0.14)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="text-xs text-[#b89fa5]">
            No payment account connected yet. Connect <strong className="text-white">FamPay</strong>, <strong className="text-white">Amazon Pay</strong>, or <strong className="text-white">Paytm</strong> to accept UPI payments.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onViewChange('fampay')}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer hover:brightness-110 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Connect Account</span>
            </button>
          </div>
        </div>
      ) : (
        <div role="radiogroup" aria-label="Payment routing accounts" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {accounts.map(acc => {
            const accId = acc.id || acc._id || '';
            const providerType = acc.type || acc.cashier_type || '';
            const isLegacyPaytm = providerType.toLowerCase() === 'paytm';
            const allowedByPlan = acc.allowed_by_plan !== false;
            const isActive = !isLegacyPaytm && allowedByPlan && Boolean(acc.is_active ?? acc.isActive);
            const isSwitching = switchingId === accId;
            const meta = getCashierProviderMeta(providerType);
            const brandBadge = getProviderBrandBadge(providerType);
            const BrandIcon = brandBadge.Icon;
            const upi = acc.upi_id || acc.upiId || '';

            if (!allowedByPlan) {
              return (
                <div
                  key={accId}
                  className="w-full p-3 rounded-xl border bg-black/30 border-amber-500/25 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0 opacity-75">
                    <span className="w-4 h-4 rounded-full border-2 border-amber-500/40 flex items-center justify-center shrink-0">
                      <Lock className="w-2.5 h-2.5 text-amber-400" />
                    </span>

                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
                      style={{
                        background: brandBadge.bg,
                        borderColor: brandBadge.border,
                      }}
                    >
                      <BrandIcon className="w-4.5 h-4.5" />
                    </span>

                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#fff2f4] flex items-center gap-1.5 truncate">
                        <span>{acc.label || meta.badgeLabel}</span>
                      </div>
                      <div className="text-[11px] font-mono text-[#b89fa5] truncate">
                        {maskUpiId(upi)}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onViewChange('pricing')}
                    className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#ff1744] to-[#c8102e] text-white text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer hover:brightness-110 transition shrink-0"
                  >
                    <span>Upgrade</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              );
            }

            return (
              <button
                key={accId}
                type="button"
                role="radio"
                aria-checked={isActive}
                disabled={Boolean(switchingId) || isLegacyPaytm}
                onClick={() => handleSelectAccount(acc)}
                className={`w-full text-left p-3 rounded-xl border transition-colors duration-150 flex items-center justify-between gap-2.5 ${
                  isLegacyPaytm
                    ? 'bg-black/25 border-white/10 opacity-60 cursor-not-allowed'
                    : isActive
                    ? 'bg-[rgba(43,242,154,0.08)] border-[#2bf29a]/45 shadow-[0_4px_18px_rgba(43,242,154,0.12)] cursor-pointer'
                    : 'bg-black/40 border-[rgba(255,45,85,0.14)] hover:border-[rgba(255,45,85,0.35)] hover:bg-black/60 cursor-pointer'
                } disabled:opacity-70`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Radio indicator */}
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      isLegacyPaytm
                        ? 'border-slate-700'
                        : isActive
                        ? 'border-[#2bf29a]'
                        : 'border-[#83686e]'
                    }`}
                  >
                    {isSwitching ? (
                      <RefreshCw className="w-2.5 h-2.5 animate-spin text-[#ff4d6d]" />
                    ) : isActive ? (
                      <span className="w-2 h-2 rounded-full bg-[#2bf29a]" />
                    ) : null}
                  </span>

                  {/* Provider Icon */}
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
                    style={{
                      background: brandBadge.bg,
                      borderColor: brandBadge.border,
                    }}
                  >
                    <BrandIcon className="w-4.5 h-4.5" />
                  </span>

                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#fff2f4] flex items-center gap-1.5 truncate">
                      <span>{acc.label || meta.badgeLabel}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[#b89fa5] truncate">
                      {isLegacyPaytm ? `${maskUpiId(upi)} · Reconnect with MID` : maskUpiId(upi)}
                    </div>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                    isLegacyPaytm
                      ? 'bg-amber-500/10 text-amber-300 border border-amber-500/25'
                      : isActive
                      ? 'bg-[#2bf29a]/15 text-[#2bf29a] border border-[#2bf29a]/35'
                      : 'bg-white/5 text-[#83686e] border border-white/10'
                  }`}
                >
                  {isLegacyPaytm ? 'Unsupported' : isActive ? 'Active' : 'Standby'}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const PaymentRoutingCard = React.memo(PaymentRoutingCardInner);
export default PaymentRoutingCard;
