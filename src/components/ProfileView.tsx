import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Smartphone, 
  ShieldCheck, 
  Edit, 
  Key, 
  Copy, 
  Eye, 
  EyeOff, 
  Check, 
  Bell, 
  Lock, 
  ExternalLink,
  Code,
  CreditCard,
  Save,
  Zap,
  RefreshCw,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { CurrentPlanState, MerchantProfile, PlanDefinition } from '../types';
import { CashierAccount, getCashierProviderMeta } from '../services/cashier.service';
import { getTokenInfo, generateKey, regenerateKey } from '../services/developer.service';
import {
  getRequiredPlanName,
  hasDeveloperPortalAccess,
  isApiDisabledError,
  normalizePlanName,
  notifyApiOrPlanError,
  ShowToastFn,
} from '../services/plans.service';

interface ProfileViewProps {
  profile: MerchantProfile;
  onProfileSave: (updated: MerchantProfile) => void;
  showToast: ShowToastFn;
  onOpenSidebar?: () => void;
  onViewChange?: (view: string) => void;
  activeCashier?: CashierAccount | null;
  planState?: CurrentPlanState | null;
  plansCatalog?: PlanDefinition[];
  onApiKeyChanged?: () => void;
}

export default function ProfileView({
  profile,
  onProfileSave,
  showToast,
  onViewChange,
  activeCashier,
  planState,
  plansCatalog = [],
  onApiKeyChanged,
}: ProfileViewProps) {
  const providerMeta = activeCashier ? getCashierProviderMeta(activeCashier.type) : null;
  const connectTargetView = (() => {
    const t = (activeCashier?.type || '').toLowerCase();
    if (t === 'amazon') return 'amazon';
    if (t === 'paytm' || t === 'paytm_mid') return 'paytm';
    return 'fampay';
  })();
  const getStoredMerchant = () => {
    try {
      return JSON.parse(localStorage.getItem('hamropay_merchant') || '{}');
    } catch {
      return {};
    }
  };

  const stored = getStoredMerchant();
  const [name, setName] = useState(profile.name || stored.name || 'Merchant');
  const [email, setEmail] = useState(profile.email || stored.email || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [emailReceipts, setEmailReceipts] = useState(profile.emailReceipts ?? true);
  const [withdrawalAlerts, setWithdrawalAlerts] = useState(profile.withdrawalAlerts ?? true);

  useEffect(() => {
    if (profile.name) setName(profile.name);
    if (profile.email) setEmail(profile.email);
    setPhone(profile.phone || '');
    setEmailReceipts(profile.emailReceipts ?? true);
    setWithdrawalAlerts(profile.withdrawalAlerts ?? true);
  }, [profile]);

  const portalAllowed = Boolean(planState && hasDeveloperPortalAccess(planState.plan));
  const reqApiPlan = getRequiredPlanName(plansCatalog, (p) => hasDeveloperPortalAccess(p), 'BASIC');
  const rawPlanName = planState?.plan?.name || stored.plan_name;
  const activePlanName = rawPlanName ? normalizePlanName(rawPlanName) : null;
  const planExpiresAt = planState?.expires_at ?? stored.plan_expires_at ?? null;

  const [devApiKey, setDevApiKey] = useState<string | null>(null);
  const [isGenerated, setIsGenerated] = useState(false);
  const [isLoadingKey, setIsLoadingKey] = useState(false);
  const [isWorkingKey, setIsWorkingKey] = useState(false);
  const [apiDisabledLocked, setApiDisabledLocked] = useState(false);
  const [confirmRegenOpen, setConfirmRegenOpen] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    if (!portalAllowed) {
      setIsLoadingKey(false);
      setDevApiKey(null);
      setIsGenerated(false);
      return;
    }

    let cancelled = false;
    setIsLoadingKey(true);
    setApiDisabledLocked(false);

    getTokenInfo()
      .then((info: any) => {
        if (cancelled) return;
        const data = info?.data !== undefined ? info.data : info;
        const hasKey = Boolean(data?.generated && data?.api_key);
        setIsGenerated(hasKey);
        setDevApiKey(hasKey ? String(data.api_key) : null);
      })
      .catch((err: any) => {
        if (cancelled) return;
        if (isApiDisabledError(err)) {
          setApiDisabledLocked(true);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingKey(false);
      });

    return () => {
      cancelled = true;
    };
  }, [portalAllowed]);

  const getInitials = (n: string) => {
    const parts = n.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (n.slice(0, 2) || 'HP').toUpperCase();
  };

  const maskedKey = devApiKey
    ? `${devApiKey.slice(0, 6)}${'•'.repeat(Math.max(16, Math.min(devApiKey.length - 6, 26)))}`
    : '';

  const handleCopyApiKey = () => {
    if (!devApiKey) return;
    navigator.clipboard?.writeText(devApiKey).then(() => {
      setCopiedKey(true);
      showToast('API key copied to clipboard!', 'success');
      setTimeout(() => setCopiedKey(false), 2000);
    }).catch(() => {
      showToast('Failed to copy API key.', 'error');
    });
  };

  const handleGenerateKey = async () => {
    setIsWorkingKey(true);
    try {
      const res: any = await generateKey();
      const data = res?.data !== undefined ? res.data : res;
      if (data?.api_key) {
        setDevApiKey(String(data.api_key));
        setIsGenerated(true);
        showToast('Developer API key generated!', 'success');
        onApiKeyChanged?.();
      } else {
        throw new Error(res?.message || 'Failed to generate API key.');
      }
    } catch (err: any) {
      if (isApiDisabledError(err)) {
        setApiDisabledLocked(true);
        return;
      }
      notifyApiOrPlanError(err, 'Could not generate API key.', showToast, () => onViewChange?.('pricing'));
    } finally {
      setIsWorkingKey(false);
    }
  };

  const handleConfirmRegenerate = async () => {
    setConfirmRegenOpen(false);
    setIsWorkingKey(true);
    try {
      const res: any = await regenerateKey();
      const data = res?.data !== undefined ? res.data : res;
      if (data?.api_key) {
        setDevApiKey(String(data.api_key));
        setIsGenerated(true);
        showToast('API key regenerated successfully!', 'success');
        onApiKeyChanged?.();
      } else {
        throw new Error(res?.message || 'Failed to regenerate API key.');
      }
    } catch (err: any) {
      if (isApiDisabledError(err)) {
        setApiDisabledLocked(true);
        return;
      }
      notifyApiOrPlanError(err, 'Could not regenerate API key.', showToast, () => onViewChange?.('pricing'));
    } finally {
      setIsWorkingKey(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      showToast('Please enter a valid name and email address.', 'error');
      return;
    }

    const updated: MerchantProfile = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      emailReceipts,
      withdrawalAlerts
    };

    try {
      const merchant = JSON.parse(localStorage.getItem('hamropay_merchant') || '{}');
      merchant.name = name.trim();
      merchant.email = email.trim();
      localStorage.setItem('hamropay_merchant', JSON.stringify(merchant));
    } catch {
      // Ignore
    }

    onProfileSave(updated);
    showToast('Merchant profile details updated successfully.', 'success');
  };

  const handleToggleReceipts = () => {
    const newVal = !emailReceipts;
    setEmailReceipts(newVal);
    onProfileSave({
      name,
      email,
      phone,
      emailReceipts: newVal,
      withdrawalAlerts
    });
    showToast(`Email receipts ${newVal ? 'enabled' : 'disabled'}.`, 'info');
  };

  const handleToggleAlerts = () => {
    const newVal = !withdrawalAlerts;
    setWithdrawalAlerts(newVal);
    onProfileSave({
      name,
      email,
      phone,
      emailReceipts,
      withdrawalAlerts: newVal
    });
    showToast(`Settlement alerts ${newVal ? 'enabled' : 'disabled'}.`, 'info');
  };

  return (
    <div className="space-y-6 animate-[fadeInUp_0.3s_cubic-bezier(0.16,1,0.3,1)_both] max-w-6xl mx-auto pb-12 px-4 sm:px-6 pt-2">
      {/* Top Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[rgba(255,23,68,0.18)]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[12px] bg-gradient-to-br from-[#ff1744] to-[#c8102e] text-white flex items-center justify-center shrink-0 shadow-[0_6px_18px_rgba(255,23,68,0.3)]">
            <User className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                Merchant Profile
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#ff1744]/15 text-rose-300 text-[10px] font-semibold border border-[rgba(255,23,68,0.28)] uppercase tracking-wider">
                Account Settings
              </span>
            </div>
            <p className="text-xs text-[#b89fa5] font-medium mt-0.5">
              Manage your merchant identity, API authentication credentials, and notification channels.
            </p>
          </div>
        </div>

        {onViewChange && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onViewChange('developer')}
              className="px-3.5 py-2 rounded-[10px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-200 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Code className="w-4 h-4 text-[#22c55e]" />
              <span>Developer Portal</span>
            </button>
            <button
              type="button"
              onClick={() => onViewChange(connectTargetView)}
              className="px-3.5 py-2 rounded-[10px] bg-[#ff1744]/15 hover:bg-[#ff1744]/25 border border-[rgba(255,23,68,0.3)] text-rose-200 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <CreditCard className="w-4 h-4 text-[#ff4d6d]" />
              <span>{providerMeta ? `${providerMeta.label} Connect` : 'Payment Accounts'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[7fr_5fr] gap-6 items-start">
        {/* Left Column: Form & API Credentials */}
        <div className="space-y-6">
          {/* Account Credentials Card */}
          <div className="rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)] p-6 shadow-[0_14px_34px_rgba(0,0,0,0.45)] relative overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-[rgba(255,23,68,0.14)] mb-6">
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2 tracking-tight">
                <span className="w-6 h-6 rounded-[8px] bg-[#ff1744]/15 border border-[rgba(255,23,68,0.28)] text-[#ff4d6d] flex items-center justify-center">
                  <User className="w-3.5 h-3.5" />
                </span>
                Merchant Identity
              </h2>
              <span className="text-[11px] text-[#b89fa5] font-medium">Public Merchant Info</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Full Name */}
              <div className="space-y-2">
                <label htmlFor="profileName" className="block text-[11px] font-extrabold text-[#d4c2c7] tracking-wider uppercase">
                  Merchant Name
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#83686e]">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    id="profileName"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-xs sm:text-sm pl-10 pr-4 py-2.5 rounded-[10px] bg-[#0a0204] border border-[rgba(255,23,68,0.22)] text-white placeholder:text-slate-500 focus:border-[#ff1744] focus:ring-2 focus:ring-[#ff1744]/20 focus:outline-none transition-all font-medium"
                    placeholder="e.g. Sunny Merchant"
                    required
                  />
                </div>
              </div>

              {/* Email Address */}
              <div className="space-y-2">
                <label htmlFor="profileEmail" className="block text-[11px] font-semibold text-[#d4c2c7] tracking-wider uppercase">
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#83686e]">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    id="profileEmail"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs sm:text-sm pl-10 pr-4 py-2.5 rounded-[10px] bg-[#0a0204] border border-[rgba(255,23,68,0.22)] text-white placeholder:text-slate-500 focus:border-[#ff1744] focus:ring-2 focus:ring-[#ff1744]/20 focus:outline-none transition-all font-medium"
                    placeholder="merchant@example.com"
                    required
                  />
                </div>
              </div>

              {/* Mobile Phone Number */}
              <div className="space-y-2">
                <label htmlFor="profilePhone" className="block text-[11px] font-semibold text-[#d4c2c7] tracking-wider uppercase">
                  Phone / Mobile Number
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#83686e]">
                    <Smartphone className="w-4 h-4" />
                  </span>
                  <input
                    id="profilePhone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full text-xs sm:text-sm pl-10 pr-4 py-2.5 rounded-[10px] bg-[#0a0204] border border-[rgba(255,23,68,0.22)] text-white placeholder:text-slate-500 focus:border-[#ff1744] focus:ring-2 focus:ring-[#ff1744]/20 focus:outline-none transition-all font-medium"
                    placeholder="+91 9876543210"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-[#ff1744] to-[#c8102e] hover:brightness-110 text-white text-xs font-semibold tracking-wide rounded-[10px] shadow-[0_6px_18px_rgba(255,23,68,0.28)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Profile Changes</span>
                </button>
              </div>
            </form>
          </div>

          {/* API Key Card */}
          <div className="rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)] p-6 shadow-[0_14px_34px_rgba(0,0,0,0.45)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[rgba(255,23,68,0.14)]">
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2 tracking-tight">
                <span className="w-6 h-6 rounded-[8px] bg-[#ffb020]/15 border border-[#ffb020]/30 text-[#ffb020] flex items-center justify-center">
                  <Key className="w-3.5 h-3.5" />
                </span>
                API key
              </h2>
              <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-semibold uppercase bg-[#ffb020]/15 text-amber-300 border border-[#ffb020]/30">
                Developer API
              </span>
            </div>

            {!planState && !apiDisabledLocked ? (
              <div className="py-5 flex items-center justify-center gap-2 text-xs text-[#b89fa5]">
                <Loader2 className="w-4 h-4 animate-spin text-[#ff4d6d]" />
                <span>Loading plan access...</span>
              </div>
            ) : !portalAllowed || apiDisabledLocked ? (
              <div className="p-4 rounded-xl bg-black/45 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-[#d4c2c7] leading-relaxed">
                    API access is available from the <strong className="text-white">{reqApiPlan}</strong> plan.
                  </p>
                </div>
                {onViewChange && (
                  <button
                    type="button"
                    onClick={() => onViewChange('pricing')}
                    className="px-4 py-2 rounded-[10px] bg-gradient-to-r from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_6px_16px_rgba(255,23,68,0.28)] hover:brightness-110 cursor-pointer shrink-0"
                  >
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    <span>Upgrade</span>
                  </button>
                )}
              </div>
            ) : isLoadingKey ? (
              <div className="py-5 flex items-center justify-center gap-2 text-xs text-[#b89fa5]">
                <Loader2 className="w-4 h-4 animate-spin text-[#ff4d6d]" />
                <span>Checking Developer API key...</span>
              </div>
            ) : !isGenerated || !devApiKey ? (
              <div className="space-y-4">
                <p className="text-xs text-[#b89fa5] leading-relaxed">
                  Generate a Developer API key to create payment orders from your server via <code className="text-rose-400 font-mono font-semibold">hamro_api</code> (body) or <code className="text-rose-400 font-mono font-semibold">X-HamroAPI-Key</code> header.
                </p>
                <button
                  type="button"
                  onClick={handleGenerateKey}
                  disabled={isWorkingKey}
                  className="px-5 py-2.5 rounded-[10px] bg-gradient-to-r from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(255,23,68,0.28)] hover:brightness-110 active:scale-95 transition cursor-pointer disabled:opacity-50"
                >
                  {isWorkingKey ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
                  <span>{isWorkingKey ? 'Generating...' : 'Generate my API key'}</span>
                </button>
              </div>
            ) : (
              <>
                <p className="text-xs text-[#b89fa5] leading-relaxed">
                  Send this key in Developer API requests as <code className="text-rose-400 font-mono font-semibold">hamro_api</code> (body) or <code className="text-rose-400 font-mono font-semibold">X-HamroAPI-Key</code> header.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch gap-2">
                  <div className="relative flex-1">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#83686e]">
                      <Key className="w-4 h-4 text-[#ffb020]" />
                    </span>
                    <input
                      type="text"
                      readOnly
                      value={showApiKey ? devApiKey : maskedKey}
                      className="w-full text-xs font-mono pl-10 pr-10 py-2.5 rounded-[10px] bg-[#0a0204] border border-[rgba(255,23,68,0.22)] text-white font-semibold focus:outline-none select-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white transition cursor-pointer"
                      title={showApiKey ? 'Hide key' : 'Show key'}
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyApiKey}
                    className="px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white rounded-[10px] text-xs font-semibold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95"
                  >
                    {copiedKey ? <Check className="w-4 h-4 text-[#22c55e]" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmRegenOpen(true)}
                    disabled={isWorkingKey}
                    className="px-4 py-2.5 bg-[#ff1744]/15 hover:bg-[#ff1744]/25 border border-[rgba(255,23,68,0.35)] text-rose-200 rounded-[10px] text-xs font-semibold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    {isWorkingKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    <span>Regenerate</span>
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-[#83686e]">
                  <span className="flex items-center gap-1">
                    <Lock className="w-3 h-3 text-[#ffb020]" />
                    Keep key private. Never expose in public client scripts.
                  </span>
                  {onViewChange && (
                    <button
                      type="button"
                      onClick={() => onViewChange('developer')}
                      className="text-[#ff4d6d] hover:text-rose-300 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Developer Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Avatar, Notifications & Status Cards */}
        <div className="space-y-6">
          {/* Avatar Profile Card */}
          <div className="rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)] p-6 shadow-[0_14px_34px_rgba(0,0,0,0.45)] text-center relative overflow-hidden">
            {/* Glowing Backdrop */}
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-32 h-32 bg-[#ff1744]/15 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10">
              <div className="w-20 h-20 rounded-[20px] bg-gradient-to-br from-[#ff1744] to-[#c8102e] text-white font-display font-bold text-2xl flex items-center justify-center border-2 border-[#ff4d6d]/35 mx-auto mb-4 shadow-[0_8px_24px_rgba(255,23,68,0.28)] shrink-0">
                {getInitials(name)}
              </div>

              <h3 className="font-display text-lg font-bold text-white tracking-tight">
                {name}
              </h3>
              <p className="text-xs text-[#b89fa5] font-medium mt-0.5 truncate max-w-xs mx-auto">
                {email}
              </p>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22c55e]/15 border border-[#22c55e]/30 text-[#22c55e] text-[11px] font-semibold mt-3">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />
                <span>Verified Active Merchant</span>
              </div>

              <div className="pt-4 mt-4 border-t border-[rgba(255,23,68,0.14)] flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => showToast('Avatar updates are saved with profile details.', 'info')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-semibold text-slate-300 hover:text-white transition active:scale-95 cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5 text-[#ff4d6d]" />
                  <span>Update Initials Avatar</span>
                </button>
              </div>
            </div>
          </div>

          {/* Notification Preferences Card */}
          <div className="rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)] p-6 shadow-[0_14px_34px_rgba(0,0,0,0.45)] space-y-4">
            <div className="pb-3 border-b border-[rgba(255,23,68,0.14)]">
              <h4 className="font-display text-xs font-bold text-[#d4c2c7] uppercase tracking-wider flex items-center gap-2">
                <Bell className="w-3.5 h-3.5 text-[#ff4d6d]" />
                <span>Notification Preferences</span>
              </h4>
            </div>

            {/* Email Receipts Toggle */}
            <div className="flex items-start justify-between gap-4 py-1">
              <div className="min-w-0 flex-1 space-y-0.5">
                <b className="text-xs font-extrabold text-white block">Email Invoice Receipts</b>
                <span className="text-[11px] text-[#b89fa5] font-medium block leading-relaxed">
                  Automatically send checkout receipts to your email for each payment received.
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleReceipts}
                className={`
                  w-11 h-6 rounded-full p-0.5 transition-colors outline-none relative shrink-0 cursor-pointer mt-0.5
                  ${emailReceipts ? 'bg-rose-600' : 'bg-white/15'}
                `}
                aria-label="Toggle email receipts"
              >
                <div className={`
                  w-5 h-5 rounded-full bg-white shadow-md transition-transform transform
                  ${emailReceipts ? 'translate-x-5' : 'translate-x-0'}
                `} />
              </button>
            </div>

            {/* Settlement Alerts Toggle */}
            <div className="flex items-start justify-between gap-4 py-1 border-t border-white/5 pt-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <b className="text-xs font-extrabold text-white block">Settlement &amp; Fee Alerts</b>
                <span className="text-[11px] text-[#b89fa5] font-medium block leading-relaxed">
                  Receive instant system notifications for platform fee deductions and credit updates.
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleAlerts}
                className={`
                  w-11 h-6 rounded-full p-0.5 transition-colors outline-none relative shrink-0 cursor-pointer mt-0.5
                  ${withdrawalAlerts ? 'bg-rose-600' : 'bg-white/15'}
                `}
                aria-label="Toggle settlement alerts"
              >
                <div className={`
                  w-5 h-5 rounded-full bg-white shadow-md transition-transform transform
                  ${withdrawalAlerts ? 'translate-x-5' : 'translate-x-0'}
                `} />
              </button>
            </div>
          </div>

          {/* Security & System Info Card */}
          <div className="rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)] p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <ShieldCheck className="w-4 h-4 text-[#22c55e] shrink-0" />
              <span>Security &amp; Account Protection</span>
            </div>

            <div className="text-[11.5px] text-[#b89fa5] space-y-2 leading-relaxed">
              <div className="flex items-center justify-between p-2.5 rounded-[10px] bg-[#0a0204] border border-white/5 font-mono text-[11px]">
                <span className="text-slate-400">Current Plan</span>
                {activePlanName ? (
                  <span className="text-white font-semibold">
                    {activePlanName}
                    {activePlanName !== 'FREE' && planExpiresAt
                      ? ` · Exp ${new Date(planExpiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                      : ''}
                  </span>
                ) : (
                  <span className="h-4 w-20 rounded bg-white/10 animate-pulse inline-block" />
                )}
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-[10px] bg-[#0a0204] border border-white/5 font-mono text-[11px]">
                <span className="text-slate-400">Account Security</span>
                <span className="text-[#22c55e] font-semibold">● Active</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-[10px] bg-[#0a0204] border border-white/5 font-mono text-[11px]">
                <span className="text-slate-400">Direct Settlements</span>
                <span className="text-white font-semibold">
                  {providerMeta ? `${providerMeta.label} Cashier` : 'Not Connected'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirm Regenerate Key Modal */}
      {confirmRegenOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040102]/85 backdrop-blur-md"
          onClick={() => setConfirmRegenOpen(false)}
        >
          <div
            className="relative w-full max-w-[400px] rounded-[16px] bg-[#110508] border border-[rgba(255,23,68,0.28)] p-6 space-y-4 shadow-[0_28px_70px_rgba(0,0,0,0.85)] text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[10px] bg-[#ff1744]/15 border border-[rgba(255,23,68,0.3)] grid place-items-center text-[#ff4d6d] shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-display text-sm font-bold text-white">Regenerate API Key?</h3>
            </div>
            <p className="text-xs text-[#d8c5ca] leading-relaxed">
              Your old key stops working immediately. Update all servers and websites using it.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRegenOpen(false)}
                className="px-4 py-2 rounded-[10px] bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRegenerate}
                className="px-4 py-2 rounded-[10px] bg-gradient-to-br from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold shadow-md shadow-rose-600/30 hover:brightness-110 transition cursor-pointer"
              >
                Regenerate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
