import React, { useState, useEffect } from 'react';
import {
  Gift,
  ArrowRight,
  RefreshCw,
  Loader2,
  Coins,
  X,
  AlertCircle,
} from 'lucide-react';
import { applyPromo, getBonusBalance, convertBonusToCredit } from '../services/promo.service';

interface PromoViewProps {
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshWallet?: () => void;
}

const MAX_TWO_DECIMALS_REGEX = /^\d+(\.\d{1,2})?$/;

export default function PromoView({ showToast, onRefreshWallet }: PromoViewProps) {
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  // Bonus balance state
  const [bonusBalance, setBonusBalance] = useState<number>(0);
  const [isLoadingBonus, setIsLoadingBonus] = useState(true);

  // Convert Bonus state
  const [convertAmount, setConvertAmount] = useState('100');
  const [convertError, setConvertError] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);

  const notify = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (showToast) showToast(msg, type);
  };

  // Fetch bonus balance
  const loadBonus = async () => {
    setIsLoadingBonus(true);
    try {
      const res = await getBonusBalance();
      if (typeof res === 'number') {
        setBonusBalance(res);
      } else if (res && typeof res.balance === 'number') {
        setBonusBalance(res.balance);
      } else if (res && typeof res.bonus === 'number') {
        setBonusBalance(res.bonus);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoadingBonus(false);
    }
  };

  useEffect(() => {
    loadBonus();
  }, []);

  // Submit Promo Code
  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isApplying) return;
    setPromoError(null);
    const code = promoCode.trim().toUpperCase();
    if (!code || code.length < 1 || code.length > 40) {
      setPromoError('Enter a valid promo code (1–40 characters).');
      return;
    }

    setIsApplying(true);
    try {
      const res = await applyPromo(code);
      const bonusAdded = res?.amount || res?.bonus || res?.reward || 100;
      notify(res?.message || `Promo code "${code}" applied! +₹${bonusAdded} Bonus`, 'success');
      setPromoCode('');
      loadBonus();
      if (onRefreshWallet) onRefreshWallet();
    } catch (err: any) {
      const msg = err?.message || 'Invalid or expired promo code';
      setPromoError(msg);
      notify(msg, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  // Convert Bonus to Credit
  const handleConvertBonusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isConverting) return;
    setConvertError(null);
    const trimmed = convertAmount.trim();
    if (!trimmed || !MAX_TWO_DECIMALS_REGEX.test(trimmed)) {
      setConvertError('Enter a valid number with up to 2 decimal places.');
      return;
    }
    const amt = Number(trimmed);
    if (!Number.isFinite(amt) || amt <= 0) {
      setConvertError('Conversion amount must be greater than 0.');
      return;
    }
    if (amt > bonusBalance) {
      setConvertError('Entered amount exceeds your current Hamro Bonus balance.');
      return;
    }

    setIsConverting(true);
    try {
      const res = await convertBonusToCredit(amt);
      notify(res?.message || `Successfully converted ₹${amt} Bonus to Hamro Credits!`, 'success');
      setIsConvertModalOpen(false);
      loadBonus();
      if (onRefreshWallet) onRefreshWallet();
    } catch (err: any) {
      const msg = err?.message || 'Failed to convert bonus to credits.';
      setConvertError(msg);
      notify(msg, 'error');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="promo-container">
      {/* Page Header */}
      <div className="promo-page-header">
        <div className="promo-page-head-left">
          <div className="promo-page-icon">
            <Gift />
          </div>
          <div className="promo-page-info">
            <h1>Apply Promo Code</h1>
            <p>Redeem promotional vouchers and manage your active Hamro Bonus wallet.</p>
          </div>
        </div>

        <button
          onClick={loadBonus}
          disabled={isLoadingBonus}
          className="promo-refresh-btn"
        >
          <RefreshCw className={isLoadingBonus ? 'animate-spin' : ''} />
          <span>{isLoadingBonus ? 'Refreshing…' : 'Refresh Balance'}</span>
        </button>
      </div>

      {/* Grid: 2 Columns */}
      <div className="promo-grid">
        {/* Redeem Voucher Code */}
        <div className="redeem-card">
          <div className="redeem-head">
            <div className="redeem-icon">
              <Gift />
            </div>
            <div className="redeem-head-text">
              <div className="redeem-title">Redeem Voucher Code</div>
              <div className="redeem-sub">Instant credit to your Hamro Bonus balance</div>
            </div>
          </div>

          <form onSubmit={handleApplyPromo} noValidate>
            <div className="promo-field-label">Promo Code</div>

            <div className="code-input-wrap">
              <input
                type="text"
                value={promoCode}
                disabled={isApplying}
                onChange={(e) => {
                  setPromoCode(e.target.value.toUpperCase().slice(0, 40));
                  if (promoError) setPromoError(null);
                }}
                className="code-input"
                placeholder="E.G. HAMRO100"
                autoComplete="off"
                spellCheck="false"
                maxLength={40}
              />
            </div>

            {promoError && (
              <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#ff8ca3', fontSize: '12px', fontWeight: 700, marginBottom: '12px' }}>
                <AlertCircle style={{ width: 14, height: 14, flexShrink: 0 }} />
                <span>{promoError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isApplying}
              className="apply-btn"
            >
              {isApplying ? (
                <>
                  <Loader2 className="animate-spin" />
                  <span>Applying…</span>
                </>
              ) : (
                <>
                  <span>Apply Promo Code</span>
                  <ArrowRight />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Hamro Bonus Balance */}
        <div className="bonus-card">
          <div className="bonus-head">
            <div className="bonus-label">
              <Coins />
              <span>Hamro Bonus Balance</span>
            </div>
            <span className="bonus-tag">Live Wallet</span>
          </div>

          <div className="bonus-amount">
            {isLoadingBonus ? (
              <span style={{ fontSize: '20px', color: 'rgba(255,255,255,0.6)', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Loader2 className="animate-spin" style={{ width: 18, height: 18 }} /> Loading...
              </span>
            ) : (
              `₹ ${bonusBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            )}
          </div>

          <div className="bonus-desc">
            Bonus funds accumulated from promo codes and vouchers.
          </div>

          <button
            type="button"
            onClick={() => {
              if (bonusBalance > 0) {
                setConvertError(null);
                setConvertAmount(String(Math.min(100, bonusBalance)));
                setIsConvertModalOpen(true);
              }
            }}
            disabled={bonusBalance <= 0}
            className={`convert-btn ${bonusBalance > 0 ? 'enabled' : ''}`}
          >
            <Coins />
            <span>Convert to Credit</span>
          </button>
        </div>
      </div>

      {/* Convert Bonus Modal */}
      {isConvertModalOpen && (
        <div className="hp-w-modal-scrim" onClick={() => !isConverting && setIsConvertModalOpen(false)}>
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
                disabled={isConverting}
                onClick={() => setIsConvertModalOpen(false)}
                className="hp-w-modal-close"
              >
                <X />
              </button>
            </div>

            <div className="hp-w-credit-body">
              <p style={{ fontSize: '12.5px', color: 'var(--hp-w-muted, #b89fa5)', marginBottom: '14px' }}>
                Available Bonus: <strong style={{ color: '#fff' }}>₹{bonusBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>. Converted credits can be used for API transactions and fees.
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
                      value={convertAmount}
                      disabled={isConverting}
                      onChange={(e) => {
                        setConvertAmount(e.target.value);
                        if (convertError) setConvertError(null);
                      }}
                      className="hp-w-input-field"
                    />
                  </div>
                </div>

                {convertError && (
                  <div role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(255, 30, 75, 0.14)', border: '1px solid rgba(255, 45, 85, 0.45)', color: '#ffb3c1', fontSize: '12px', marginBottom: '12px' }}>
                    <AlertCircle style={{ width: 15, height: 15, flexShrink: 0, marginTop: '1px' }} />
                    <span>{convertError}</span>
                  </div>
                )}

                <div className="hp-w-modal-foot" style={{ borderTop: 'none', padding: '12px 0 0' }}>
                  <button
                    type="button"
                    disabled={isConverting}
                    onClick={() => setIsConvertModalOpen(false)}
                    className="hp-w-modal-btn hp-w-btn-cancel"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isConverting}
                    className="hp-w-modal-btn hp-w-btn-proceed"
                  >
                    {isConverting ? <Loader2 className="animate-spin" /> : <span>Confirm Conversion</span>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

