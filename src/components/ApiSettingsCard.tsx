import React, { useCallback, useEffect, useState } from 'react';
import { Check, CreditCard, FlaskConical, Globe, Info, Lock, Plus, RefreshCw, Settings, ShieldCheck, Smartphone, Zap } from 'lucide-react';
import { FamPayIcon, PaytmIcon, AmazonPayIcon } from './BrandIcons';
import { CashierAccount, getCashierProviderMeta, maskUpiId } from '../services/cashier.service';
import { getDeveloperRouting, updateDeveloperRouting, RoutingAccount } from '../services/developer.service';
import { notifyApiOrPlanError, ShowToastFn } from '../services/plans.service';

interface ApiSettingsCardProps {
  gatewayMode: 'live' | 'test';
  apiOrdersEnabled: boolean;
  isSwitchingMode: boolean;
  /** opens the existing confirm dialog, then switches the mode */
  onSelectMode: (mode: 'live' | 'test') => void;
  reqApiPlan: string;
  onViewChange: (view: string) => void;
  showToast?: ShowToastFn;
  onCashierChanged?: (active: CashierAccount | null) => void;
  refreshTrigger?: number;
}

const typeOf = (a: RoutingAccount) => (a.type || a.cashier_type || '').toLowerCase();
const idOf = (a: RoutingAccount) => a.id || a._id || '';
const upiOf = (a: RoutingAccount) => a.upi_id || a.upiId || '';
const isActiveAcc = (a: RoutingAccount) => typeOf(a) !== 'paytm' && a.allowed_by_plan !== false && Boolean(a.is_active ?? a.isActive);

const BrandBadge: React.FC<{ type: string; size?: number }> = ({ type, size = 40 }) => {
  const t = type.toLowerCase();
  const Icon = t === 'amazon' ? AmazonPayIcon : t === 'paytm' || t === 'paytm_mid' ? PaytmIcon : FamPayIcon;
  const bg = t === 'amazon' ? '#232f3e' : t === 'paytm' || t === 'paytm_mid' ? '#ffffff' : 'linear-gradient(135deg,#17171c,#0c0c10)';
  return (
    <span className="rounded-xl flex items-center justify-center shrink-0 border border-white/15" style={{ background: bg, width: size, height: size }}>
      <Icon className="w-5 h-5" />
    </span>
  );
};

const ApiSettingsCard: React.FC<ApiSettingsCardProps> = ({
  gatewayMode, apiOrdersEnabled, isSwitchingMode, onSelectMode, reqApiPlan,
  onViewChange, showToast, onCashierChanged, refreshTrigger = 0,
}) => {
  const [accounts, setAccounts] = useState<RoutingAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setAccounts((await getDeveloperRouting()).accounts); } catch { /* keep list */ } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load, refreshTrigger]);

  const isLive = gatewayMode === 'live';
  const active = accounts.find(isActiveAcc) || null;
  const label = (a: RoutingAccount) => a.label || getCashierProviderMeta(typeOf(a)).badgeLabel;
  const has = (...types: string[]) => accounts.some(a => types.includes(typeOf(a)));

  const choose = async (target: RoutingAccount) => {
    const id = idOf(target);
    if (!id || switchingId || !isLive || typeOf(target) === 'paytm') return;
    if (target.allowed_by_plan === false) {
      showToast?.('Upgrade your plan to use this payment account.', 'error', { label: 'Upgrade', onClick: () => onViewChange('pricing') });
      return;
    }
    if (active && idOf(active) === id) return;
    const before = accounts;
    setAccounts(accounts.map(a => ({ ...a, is_active: idOf(a) === id, isActive: idOf(a) === id })));
    setSwitchingId(id);
    try {
      await updateDeveloperRouting(id);
      onCashierChanged?.({
        id, type: target.type || target.cashier_type, cashier_type: target.cashier_type || target.type,
        upi_id: upiOf(target), upiId: upiOf(target), phone: target.phone || '', is_active: true, isActive: true,
      } as CashierAccount);
      showToast?.(`New payments will go to ${label(target)}`, 'success');
    } catch (err: unknown) {
      setAccounts(before);
      notifyApiOrPlanError(err, 'Could not change payment account', showToast, () => onViewChange('pricing'));
    } finally { setSwitchingId(null); }
  };

  const seg = (mode: 'test' | 'live') => {
    const on = gatewayMode === mode;
    const test = mode === 'test';
    return (
      <button
        type="button"
        key={mode}
        onClick={() => onSelectMode(mode)}
        disabled={isSwitchingMode}
        aria-pressed={on}
        className={`relative z-10 flex-1 rounded-xl px-3 py-3 text-left transition cursor-pointer disabled:opacity-60 ${on ? 'text-white' : 'text-[#b89fa5] hover:text-white'}`}
      >
        <span className="flex items-center gap-2 text-sm font-extrabold">
          {test ? <FlaskConical className="w-4 h-4" /> : <Globe className="w-4 h-4" />} {test ? 'Test' : 'Live'}
          {isSwitchingMode && on && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
        </span>
        <span className="block mt-0.5 text-[11px] leading-snug opacity-75">{test ? 'Simulator, no real money' : 'Real UPI, real money'}</span>
      </button>
    );
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03]" aria-label="API settings">
      <div className="flex items-center justify-between gap-3 px-5 py-4 text-white rounded-t-2xl" style={{ background: 'linear-gradient(135deg,#ff1e4b,#8f0d2a)' }}>
        <div className="flex items-center gap-3"><Settings className="w-5 h-5" /><h2 className="text-lg font-extrabold">API Settings</h2></div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-[11px] font-extrabold">
          <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-[#2bf29a] animate-pulse' : 'bg-amber-400'}`} />
          {isLive ? 'LIVE' : 'TEST'}
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {/* Mode */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="text-sm font-extrabold text-white">API Mode</div>
            {!apiOrdersEnabled && (
              <button type="button" onClick={() => onViewChange('pricing')} className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/35 inline-flex items-center gap-1 cursor-pointer">
                <Lock className="w-3 h-3" /> Upgrade to {reqApiPlan}
              </button>
            )}
          </div>
          <div className="relative flex rounded-2xl bg-black/35 border border-white/10 p-1">
            <span
              aria-hidden
              className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-xl transition-all duration-300"
              style={{
                left: isLive ? 'calc(50% + 0px)' : '4px',
                background: isLive ? 'linear-gradient(135deg,rgba(43,242,154,.28),rgba(43,242,154,.1))' : 'linear-gradient(135deg,rgba(255,193,7,.28),rgba(255,193,7,.1))',
                border: `1px solid ${isLive ? 'rgba(43,242,154,.55)' : 'rgba(255,193,7,.55)'}`,
              }}
            />
            {seg('test')}
            {seg('live')}
          </div>
        </div>

        {/* Payment route */}
        <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-white"><CreditCard className="w-4.5 h-4.5" /> Payment Mode</div>
            <span className="px-3 py-1 rounded-full text-[11px] font-extrabold" style={isLive ? { background: 'rgba(43,242,154,.18)', color: '#2bf29a' } : { background: '#ffc107', color: '#1a1203' }}>
              {isLive ? 'Live routing' : 'Test Mode'}
            </span>
          </div>

          {/* route diagram */}
          <div className="flex items-center gap-2 rounded-xl bg-black/30 border border-white/5 p-3 mb-3" aria-label="Payment route">
            <div className="flex flex-col items-center gap-1 w-14 shrink-0 text-[10px] font-bold text-[#b89fa5]"><span className="w-9 h-9 rounded-full bg-white/8 flex items-center justify-center bg-white/10"><Smartphone className="w-4 h-4 text-white" /></span>Customer</div>
            <div className="flex-1 border-t-2 border-dashed border-white/20 relative"><Zap className="w-3.5 h-3.5 text-[#ff6b86] absolute -top-2 left-1/2 -translate-x-1/2 bg-[#120b0e]" /></div>
            <div className="flex flex-col items-center gap-1 w-14 shrink-0 text-[10px] font-bold text-[#b89fa5]"><span className="w-9 h-9 rounded-full bg-gradient-to-br from-[#ff1e4b] to-[#8f0d2a] text-white text-xs font-black flex items-center justify-center">H</span>HamroPay</div>
            <div className="flex-1 border-t-2 border-dashed border-white/20" />
            <div className="flex flex-col items-center gap-1 min-w-[64px] shrink-0 text-[10px] font-bold text-[#b89fa5]">
              {isLive && active ? <BrandBadge type={typeOf(active)} size={36} /> : <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center"><FlaskConical className="w-4 h-4 text-amber-300" /></span>}
              <span className="truncate max-w-[84px]">{isLive ? (active ? label(active) : 'No account') : 'Simulator'}</span>
            </div>
          </div>

          {/* all connected accounts, one active */}
          {loading ? (
            <div className="space-y-2">{[1, 2].map(i => <div key={i} className="h-16 rounded-xl bg-white/[0.04] animate-pulse" />)}</div>
          ) : accounts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-4 text-xs text-[#b89fa5]">
              No payment account connected yet. Connect <strong className="text-white">FamPay</strong>, <strong className="text-white">Amazon Pay</strong> or <strong className="text-white">Paytm</strong> to accept payments.
            </div>
          ) : (
            <div role="radiogroup" aria-label="Connected payment accounts" className="space-y-2">
              {accounts.map(a => {
                const id = idOf(a);
                const legacy = typeOf(a) === 'paytm';
                const locked = a.allowed_by_plan === false;
                const on = isActiveAcc(a);
                const busy = switchingId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={!isLive || legacy || Boolean(switchingId)}
                    onClick={() => choose(a)}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                      on ? 'border-[#2bf29a]/55 bg-[rgba(43,242,154,.08)] shadow-[0_6px_22px_rgba(43,242,154,.1)]' : 'border-white/10 bg-black/30 hover:border-white/25'
                    } ${!isLive ? 'opacity-55 cursor-not-allowed' : legacy ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${on ? 'border-[#2bf29a]' : 'border-[#83686e]'}`}>
                        {busy ? <RefreshCw className="w-3 h-3 animate-spin text-[#ff4d6d]" /> : on ? <span className="w-2.5 h-2.5 rounded-full bg-[#2bf29a]" /> : null}
                      </span>
                      <BrandBadge type={typeOf(a)} />
                      <span className="min-w-0">
                        <span className="block text-sm font-extrabold text-white truncate">{label(a)}</span>
                        <span className="block text-[11px] font-mono text-[#b89fa5] truncate">{legacy ? `${maskUpiId(upiOf(a))} · Reconnect with MID` : maskUpiId(upiOf(a))}</span>
                      </span>
                    </span>
                    {on ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#2bf29a]/15 text-[#2bf29a] border border-[#2bf29a]/35 shrink-0"><Check className="w-3 h-3" /> Receiving payments</span>
                    ) : locked ? (
                      <span role="link" onClick={e => { e.stopPropagation(); onViewChange('pricing'); }} className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 shrink-0"><Lock className="w-3 h-3" /> Upgrade</span>
                    ) : (
                      <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-white/5 text-[#83686e] border border-white/10 shrink-0">{legacy ? 'Unsupported' : 'Standby'}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* connect missing providers */}
          <div className="flex flex-wrap gap-2 mt-3">
            {([['fampay', 'FamPay', has('fampay')], ['paytm', 'Paytm', has('paytm', 'paytm_mid')], ['amazon', 'Amazon Pay', has('amazon')]] as const).filter(x => !x[2]).map(([view, name]) => (
              <button key={view} type="button" onClick={() => onViewChange(view)} className="px-3 py-1.5 rounded-lg border border-dashed border-white/20 text-[11px] font-bold text-[#ff8aa0] hover:bg-white/5 inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-3 h-3" /> Connect {name}
              </button>
            ))}
          </div>

          <p className="mt-3 flex items-start gap-2 text-[12px] text-[#b89fa5]">
            {isLive ? <ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-400" /> : <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-sky-400" />}
            <span>
              {!isLive
                ? 'Payment mode is only available in Live mode. Switch to Live to choose your account.'
                : 'Only one account is active at a time. Every new API payment goes to the selected account, and it takes effect immediately.'}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
};

export default React.memo(ApiSettingsCard);
