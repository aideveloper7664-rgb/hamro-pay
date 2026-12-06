import { useState, useEffect } from 'react';
import { X, Link as LinkIcon, DollarSign, Settings, ChevronDown, Lock } from 'lucide-react';
import { ShowToastFn } from '../services/plans.service';

interface CreatePaymentLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    amount: number;
    note: string;
    is_test?: boolean;
    redirectUrl: string;
    expiry: string;
    usageLimit: number | null;
  }) => Promise<void> | void;
  initialData?: {
    title: string;
    amount: number;
    note?: string;
    is_test?: boolean;
    redirectUrl?: string;
    expiry?: string;
    usageLimit?: number;
  } | null;
  isEditing: boolean;
  linkLimit: number | null;
  linksUsed?: number;
  commission?: number | null;
  maxAmount?: number | null;
  linkExpiryDays?: number | null;
  planName?: string;
  onUpgradeClick?: () => void;
  showToast: ShowToastFn;
}

const isValidHttpUrl = (raw: string): boolean => {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export default function CreatePaymentLinkModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isEditing,
  linkLimit,
  linksUsed = 0,
  commission,
  maxAmount = null,
  linkExpiryDays = null,
  planName = '',
  onUpgradeClick,
  showToast
}: CreatePaymentLinkModalProps) {
  const [amount, setAmount] = useState(initialData ? String(initialData.amount) : '');
  const [title, setTitle] = useState(initialData ? initialData.title : '');
  const [note, setNote] = useState(initialData ? initialData.note || '' : '');
  const [isTestMode, setIsTestMode] = useState(initialData?.is_test || false);
  const [redirectUrl, setRedirectUrl] = useState(initialData ? initialData.redirectUrl || '' : '');
  const [expiry, setExpiry] = useState(initialData ? initialData.expiry || '7d' : '7d');
  const [usageLimit, setUsageLimit] = useState(initialData?.usageLimit ? String(initialData.usageLimit) : '');
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaultAllowedExpiry =
    linkExpiryDays !== null && linkExpiryDays !== undefined && linkExpiryDays < 7
      ? `${linkExpiryDays}d`
      : '7d';

  useEffect(() => {
    if (isOpen) {
      setAmount(initialData ? String(initialData.amount) : '');
      setTitle(initialData ? initialData.title : '');
      setNote(initialData ? initialData.note || '' : '');
      setIsTestMode(Boolean(initialData?.is_test));
      setRedirectUrl(initialData ? initialData.redirectUrl || '' : '');
      setExpiry(initialData?.expiry || defaultAllowedExpiry);
      setUsageLimit(initialData?.usageLimit ? String(initialData.usageLimit) : '');
      setIsAdvancedOpen(
        Boolean(
          initialData?.redirectUrl ||
            initialData?.usageLimit ||
            (initialData?.expiry && initialData.expiry !== defaultAllowedExpiry)
        )
      );
      setIsSubmitting(false);
    }
  }, [isOpen, initialData, defaultAllowedExpiry]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleQuickAmount = (val: number) => {
    setAmount(String(val));
  };

  const handleSubmit = async () => {
    const num = parseFloat(amount);
    if (!title.trim() || isNaN(num) || num <= 0) {
      showToast('Please specify a valid title and amount.', 'error');
      return;
    }

    if (maxAmount !== null && maxAmount !== undefined && num > maxAmount) {
      showToast(
        `${planName ? `${planName} plan` : 'Your current plan'} max amount is ₹${maxAmount.toLocaleString('en-IN')} per link.`,
        'error',
        onUpgradeClick ? { label: 'Upgrade', onClick: onUpgradeClick } : undefined
      );
      return;
    }

    const trimmedRedirect = redirectUrl.trim();
    if (trimmedRedirect) {
      if (trimmedRedirect.length > 500 || !isValidHttpUrl(trimmedRedirect)) {
        setIsAdvancedOpen(true);
        showToast('Redirect URL must be a valid http:// or https:// link (max 500 characters).', 'error');
        return;
      }
    }

    const trimmedUsage = usageLimit.trim();
    let parsedUsageLimit: number | null = null;
    if (trimmedUsage !== '') {
      const parsed = Number(trimmedUsage);
      if (!Number.isInteger(parsed) || parsed < 1) {
        setIsAdvancedOpen(true);
        showToast('Usage limit must be a whole number of 1 or higher.', 'error');
        return;
      }
      parsedUsageLimit = parsed;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        amount: num,
        note: note.trim(),
        is_test: isTestMode,
        redirectUrl: trimmedRedirect,
        expiry,
        usageLimit: parsedUsageLimit
      });
    } catch (err: any) {
      if (err?.status === 503 && String(err?.code || '').toUpperCase() === 'MIGRATION_NEEDED') {
        setExpiry(defaultAllowedExpiry);
      }
      // Error is surfaced via showToast in parent onSubmit; modal stays open
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040102]/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Modal Box */}
      <div 
        className="relative w-full max-w-[560px] max-h-[calc(100vh-48px)] flex flex-col rounded-[16px] bg-[#110508] border border-[rgba(255,23,68,0.22)] shadow-[0_32px_80px_rgba(0,0,0,0.78)] text-[#fff2f4] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="relative flex items-center gap-3.5 px-6 py-5 bg-[#17060b] border-b border-[rgba(255,23,68,0.2)]">
          <div className="w-10 h-10 rounded-[10px] bg-gradient-to-br from-[#ff1744] to-[#c8102e] grid place-items-center text-white shrink-0 shadow-[0_6px_16px_rgba(255,23,68,0.3)]">
            <LinkIcon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-base font-bold tracking-tight text-white leading-tight">
              {isEditing ? 'Edit Payment Link' : 'Create Payment Link'}
            </h2>
            <p className="text-[11.5px] text-[#b89fa5] font-medium mt-0.5">
              Create a secure payment request in seconds
            </p>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-[10px] bg-white/[0.05] border border-white/10 flex items-center justify-center text-[#ffdcfe]/80 hover:text-white hover:bg-[#ff1744]/20 hover:border-[rgba(255,23,68,0.4)] transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Section Head */}
          <div className="flex items-center gap-3 pb-3.5 border-b border-[rgba(255,23,68,0.12)]">
            <div className="w-8 h-8 rounded-[10px] bg-[#ff1744]/15 border border-[rgba(255,23,68,0.25)] grid place-items-center text-[#ff4d6d]">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <strong className="font-display block text-sm font-bold text-white tracking-tight">Payment Details</strong>
              <span className="block text-[11.5px] text-[#b89fa5] font-medium">Enter the basic details of your payment link</span>
            </div>
          </div>

          {/* Amount Field */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-[#fce4e8] tracking-wide">
                Amount (₹) <span className="text-[#ff1744]">*</span>
              </label>
              <span className="text-[11px] font-semibold text-[#b89fa5]">
                {maxAmount === null || maxAmount === undefined
                  ? 'Unlimited amount'
                  : `Max ₹${maxAmount.toLocaleString('en-IN')}${planName ? ` (${planName})` : ''}`}
              </span>
            </div>
            <div className="relative flex items-center">
              <span className="font-display absolute left-3.5 text-[15px] font-bold text-[#ff4d6d]">₹</span>
              <input
                type="number"
                min="1"
                max={maxAmount ?? undefined}
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 rounded-[10px] bg-[#0a0204] border border-[rgba(255,23,68,0.22)] text-white text-sm font-semibold tabular-nums focus:border-[#ff1744] focus:outline-none focus:ring-2 focus:ring-[#ff1744]/20 transition-all placeholder:text-[rgba(184,159,165,0.5)]"
                required
              />
            </div>
          </div>

          {/* Quick Amount Chips */}
          <div>
            <div className="text-[11px] font-semibold text-[#b89fa5] uppercase tracking-wider mb-2">Quick Amount</div>
            <div className="grid grid-cols-4 gap-2">
              {[99, 199, 499, 999].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAmount(val)}
                  className={`py-2.5 rounded-[10px] border text-xs font-semibold tabular-nums transition-all cursor-pointer ${
                    amount === String(val)
                      ? 'bg-[#ff1744]/20 border-[#ff1744]/60 text-white shadow-[0_4px_14px_rgba(255,23,68,0.2)]'
                      : 'bg-[#0a0204] border-[rgba(255,23,68,0.18)] text-[#ffd6dc] hover:border-[rgba(255,23,68,0.45)] hover:text-white'
                  }`}
                >
                  ₹{val}
                </button>
              ))}
            </div>
          </div>

          {/* Title Field */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#fce4e8] tracking-wide">
              Title <span className="text-[#ff1744]">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Website Design, Product Order"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-[10px] bg-[#0a0204] border border-[rgba(255,23,68,0.22)] text-white text-sm font-medium focus:border-[#ff1744] focus:outline-none focus:ring-2 focus:ring-[#ff1744]/20 transition-all placeholder:text-[rgba(184,159,165,0.5)]"
              required
            />
          </div>

          {/* Description Field */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#fce4e8] tracking-wide">
              Description <span className="text-[#83686e] font-normal text-[11px]">(Optional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="Additional details..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-4 py-2.5 rounded-[10px] bg-[#0a0204] border border-[rgba(255,23,68,0.22)] text-white text-sm font-medium focus:border-[#ff1744] focus:outline-none focus:ring-2 focus:ring-[#ff1744]/20 transition-all placeholder:text-[rgba(184,159,165,0.5)] resize-none"
            />
          </div>

          {/* Test Mode Toggle */}
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-[rgba(255,184,52,0.08)] to-[rgba(255,184,52,0.02)] border border-amber-500/25 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-200">Test mode</span>
                <span className="px-1.5 py-0.5 rounded text-[9.5px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wider">
                  Sandbox
                </span>
              </div>
              <p className="text-[11px] text-amber-200/80 leading-relaxed">
                Test links par koi asli paisa nahi lagta. Success ke liye UTR 000000000000 use karo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsTestMode(!isTestMode)}
              className={`w-11 h-6 rounded-full p-0.5 transition-all outline-none relative cursor-pointer shrink-0 mt-0.5 ${
                isTestMode ? 'bg-amber-500' : 'bg-white/15'
              }`}
              aria-label="Toggle Test Mode"
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow-xs transition-all transform ${
                isTestMode ? 'translate-x-5' : 'translate-x-0'
              }`} />
            </button>
          </div>

          {/* Advanced Options Card */}
          <div className="rounded-[12px] bg-[#0a0204] border border-[rgba(255,23,68,0.18)] overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
              className="w-full flex items-center gap-3 p-3.5 text-left cursor-pointer hover:bg-[#ff1744]/[0.04] transition-colors"
            >
              <div className="w-8 h-8 rounded-[10px] bg-[rgba(167,139,250,0.14)] border border-[rgba(167,139,250,0.28)] grid place-items-center text-[#a78bfa] shrink-0">
                <Settings className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <strong className="block text-xs font-semibold text-white">Advanced Options</strong>
                <span className="block text-[11px] text-[#b89fa5]">Redirect, expiry and more settings</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-[#b89fa5] transition-transform duration-300 ${isAdvancedOpen ? 'rotate-180' : ''}`} />
            </button>

            {isAdvancedOpen && (
              <div className="p-4 pt-1 space-y-4 border-t border-[rgba(255,23,68,0.12)] bg-[#080103]">
                {/* Redirect URL */}
                <div className="space-y-1.5 pt-3">
                  <label className="block text-[11.5px] font-semibold text-[#fce4e8]">
                    Redirect URL <span className="text-[#83686e] font-normal">(Optional)</span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://yourwebsite.com/thank-you"
                    value={redirectUrl}
                    onChange={(e) => setRedirectUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-[#110508] border border-[rgba(255,23,68,0.22)] text-white text-xs font-medium focus:border-[#ff1744] focus:outline-none"
                  />
                  <p className="text-[10.5px] text-[#83686e]">Customer will be redirected here after a successful payment.</p>
                </div>

                {/* Expiry */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-[11.5px] font-semibold text-[#fce4e8]">Link Expiry</label>
                    <div className="flex items-center gap-2">
                      <span className="text-[10.5px] font-semibold text-[#22c55e]">
                        {linkExpiryDays === null || linkExpiryDays === undefined
                          ? 'Never expires'
                          : `Link valid for ${linkExpiryDays} days`}
                      </span>
                      {linkExpiryDays !== null && linkExpiryDays !== undefined && onUpgradeClick && (
                        <button
                          type="button"
                          onClick={onUpgradeClick}
                          className="text-[10px] font-extrabold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                        >
                          Upgrade
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: '7d', label: '7 Days', days: 7 },
                      { id: '30d', label: '30 Days', days: 30 },
                      { id: '90d', label: '90 Days', days: 90 },
                      { id: 'never', label: 'Never Expire', days: Infinity }
                    ].map(item => {
                      const isLockedByPlan =
                        linkExpiryDays !== null &&
                        linkExpiryDays !== undefined &&
                        item.days > linkExpiryDays;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (isLockedByPlan) {
                              onUpgradeClick?.();
                            } else {
                              setExpiry(item.id);
                            }
                          }}
                          title={isLockedByPlan ? `Upgrade plan for ${item.label} expiry` : undefined}
                          className={`py-2.5 px-3 rounded-[10px] border text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                            isLockedByPlan
                              ? 'bg-black/40 border-amber-500/20 text-[#9c8187] hover:border-amber-500/40 cursor-pointer'
                              : expiry === item.id
                                ? 'bg-[#ff1744]/20 border-[#ff1744]/60 text-white shadow-sm cursor-pointer'
                                : 'bg-[#110508] border-[rgba(255,23,68,0.18)] text-[#d4c2c7] hover:border-[rgba(255,23,68,0.45)] hover:text-white cursor-pointer'
                          }`}
                        >
                          {isLockedByPlan && <Lock className="w-3 h-3 text-[#ffb020]" />}
                          <span>{item.label}</span>
                          {isLockedByPlan && (
                            <span className="text-[9px] uppercase font-extrabold text-amber-300 ml-0.5">
                              Upgrade
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Usage Limit */}
                <div className="space-y-1.5">
                  <label className="block text-[11.5px] font-semibold text-[#fce4e8]">
                    Usage Limit (Max Payments) <span className="text-[#83686e] font-normal">(Optional)</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 50 (Leave blank for unlimited)"
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-[#110508] border border-[rgba(255,23,68,0.22)] text-white text-xs font-medium focus:border-[#ff1744] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#0a0204] border-t border-[rgba(255,23,68,0.16)] space-y-3">
          <div className="flex items-center justify-between px-3 py-2.5 rounded-[10px] bg-[#110508] border border-[rgba(255,23,68,0.18)] text-xs">
            <div>
              <span className="block text-[10px] font-semibold text-[#83686e] uppercase">Commission</span>
              <span className="font-display font-bold tabular-nums text-[#ff4d6d]">
                {typeof commission === 'number' ? `${commission}%` : '—'}
              </span>
            </div>
            <div className="text-center">
              <span className="block text-[10px] font-semibold text-[#83686e] uppercase">Validity</span>
              <span className="font-display font-bold text-white">
                {linkExpiryDays === null || linkExpiryDays === undefined ? 'Never expires' : `${linkExpiryDays} days`}
              </span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] font-semibold text-[#83686e] uppercase">Links Remaining</span>
              <span className="font-display font-bold tabular-nums text-[#22c55e]">
                {linkLimit === null || linkLimit === Infinity
                  ? 'Unlimited'
                  : `${Math.max(0, linkLimit - linksUsed)} of ${linkLimit}`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-[10px] bg-white/[0.06] border border-[rgba(255,23,68,0.22)] text-[#d4c2c7] text-xs font-semibold hover:bg-white/[0.1] hover:border-[rgba(255,23,68,0.45)] hover:text-white transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="py-2.5 px-4 rounded-[10px] bg-gradient-to-br from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold shadow-[0_8px_22px_rgba(255,23,68,0.3)] hover:brightness-110 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LinkIcon className="w-4 h-4" />
              {isSubmitting ? (isEditing ? 'Saving...' : 'Creating Link...') : isEditing ? 'Save Changes' : 'Generate Payment Link'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
