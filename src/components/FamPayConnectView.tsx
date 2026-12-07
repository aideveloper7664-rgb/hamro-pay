import React, { useState, useEffect } from 'react';
import {
  Plus, Trash2, ShieldCheck, ArrowRight, ArrowLeft,
  X, Check, Play, RefreshCw, Eye, EyeOff, Info, Lock,
  AtSign, Smartphone, Mail, KeyRound
} from 'lucide-react';
import { FamPayIcon } from './BrandIcons';
import { CurrentPlanState, PlanDefinition } from '../types';
import {
  ShowToastFn,
  getRequiredPlanName,
  notifyApiOrPlanError
} from '../services/plans.service';
import {
  CashierAccount,
  getCashierList,
  addFamPayAccount,
  toggleCashier,
  deleteCashier,
  getCashierProviderMeta
} from '../services/cashier.service';
import CashierHistoryPanel from './CashierHistoryPanel';

interface FamPayConnectViewProps {
  showToast: ShowToastFn;
  onOpenSidebar?: () => void;
  onViewChange?: (view: string) => void;
  unreadNotifications?: number;
  onCashierChanged?: () => void;
  planState?: CurrentPlanState | null;
  plansCatalog?: PlanDefinition[];
}

const isValidUpiId = (val: string): boolean => {
  const parts = val.trim().split('@');
  return parts.length === 2 && parts[0].length > 0 && parts[1].length > 0 && !/\s/.test(val);
};

export default function FamPayConnectView({
  showToast,
  onViewChange,
  onCashierChanged,
  planState,
  plansCatalog,
}: FamPayConnectViewProps) {
  const [accounts, setAccounts] = useState<CashierAccount[]>([]);
  const [otherActiveAccount, setOtherActiveAccount] = useState<CashierAccount | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isTogglingId, setIsTogglingId] = useState<string | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deleteModalAcc, setDeleteModalAcc] = useState<CashierAccount | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 2-Step Add Form state
  const [step, setStep] = useState<1 | 2>(1);
  const [upiId, setUpiId] = useState('');
  const [phone, setPhone] = useState('');
  const [gmailEmail, setGmailEmail] = useState('');
  const [gmailAppPassword, setGmailAppPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAccounts = async () => {
    setIsLoading(true);
    try {
      const rawList = await getCashierList();
      const activeOther = rawList.find(acc => {
        const isAct = Boolean(acc.is_active ?? acc.isActive);
        const typ = (acc.type || '').toLowerCase();
        return isAct && typ !== 'fampay' && typ !== '';
      }) || null;
      setOtherActiveAccount(activeOther);

      const fampayAccounts = rawList.filter(acc => {
        if (acc.type) return acc.type.toLowerCase() === 'fampay';
        const upi = (acc.upi_id || acc.upiId || '').toLowerCase();
        return upi.includes('@fam');
      });

      setAccounts(fampayAccounts);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to load accounts';
      showToast(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const activeAccount = accounts.find(acc => Boolean(acc.is_active ?? acc.isActive)) || null;
  const maxAccounts: number | null = planState?.plan?.accounts
    ? planState.plan.accounts.fampay
    : 1;
  const isAtLimit = maxAccounts !== null && accounts.length >= maxAccounts;
  const nextPlanName = getRequiredPlanName(
    plansCatalog || [],
    (p) => p.accounts?.fampay === null || Number(p.accounts?.fampay || 0) > (maxAccounts ?? 0),
    'BASIC'
  );

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    setGmailAppPassword('');
    setShowPassword(false);
  };

  const openAddModal = () => {
    if (isAtLimit) {
      showToast(
        `Your ${planState?.plan?.name || 'FREE'} plan allows ${maxAccounts} FamPay account${maxAccounts === 1 ? '' : 's'}.`,
        'error',
        onViewChange ? { label: 'Upgrade', onClick: () => onViewChange('pricing') } : undefined
      );
      return;
    }
    setStep(1);
    setUpiId('');
    setPhone('');
    setGmailEmail('');
    setGmailAppPassword('');
    setShowPassword(false);
    setIsAddModalOpen(true);
  };

  const handleReconnect = () => {
    if (activeAccount) {
      setUpiId(activeAccount.upi_id || activeAccount.upiId || '');
      setPhone(activeAccount.phone || '');
      setGmailEmail(activeAccount.gmail_email || activeAccount.gmail || activeAccount.email || '');
      setGmailAppPassword('');
      setShowPassword(false);
      setStep(2);
      setIsAddModalOpen(true);
    } else {
      openAddModal();
    }
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    let finalUpi = upiId.trim();
    if (finalUpi && !finalUpi.includes('@')) {
      finalUpi = `${finalUpi}@fam`;
      setUpiId(finalUpi);
    }
    const phoneClean = phone.trim().replace(/\D/g, '');

    if (!isValidUpiId(finalUpi)) {
      showToast('Please enter a valid FamPay UPI ID', 'error');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phoneClean)) {
      showToast('Enter a valid 10-digit Indian mobile number starting with 6–9', 'error');
      return;
    }
    setStep(2);
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailClean = gmailEmail.trim();
    const passClean = gmailAppPassword.trim();
    const passNoSpaces = passClean.replace(/\s+/g, '');

    if (!emailClean || !emailClean.includes('@')) {
      showToast('Please enter a valid Gmail address', 'error');
      return;
    }
    if (passNoSpaces.length !== 16) {
      showToast('Google App Password must be 16 characters', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      let finalUpi = upiId.trim();
      if (!finalUpi.includes('@')) {
        finalUpi = `${finalUpi}@fam`;
      }

      await addFamPayAccount({
        upi_id: finalUpi,
        phone: phone.trim().replace(/\D/g, ''),
        gmail_email: emailClean,
        gmail_app_password: passClean,
      });

      setGmailAppPassword('');
      showToast('FamPay account verified & connected successfully!', 'success');
      closeAddModal();
      setStep(1);
      await loadAccounts();
      setHistoryRefreshKey(k => k + 1);
      onCashierChanged?.();
    } catch (err: unknown) {
      notifyApiOrPlanError(
        err,
        'Failed to verify & save FamPay account',
        showToast,
        onViewChange ? () => onViewChange('pricing') : undefined
      );
    } finally {
      setGmailAppPassword('');
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (account: CashierAccount) => {
    const accId = account.id || account._id;
    if (!accId) return;

    setIsTogglingId(accId);
    try {
      await toggleCashier(accId);
      showToast('Active payment account updated', 'success');
      await loadAccounts();
      setHistoryRefreshKey(k => k + 1);
      onCashierChanged?.();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to update account status';
      showToast(msg, 'error');
    } finally {
      setIsTogglingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModalAcc) return;
    const accId = deleteModalAcc.id || deleteModalAcc._id;
    if (!accId) return;

    setIsDeleting(true);
    try {
      await deleteCashier(accId);
      showToast('FamPay account removed successfully', 'success');
      setDeleteModalAcc(null);
      await loadAccounts();
      setHistoryRefreshKey(k => k + 1);
      onCashierChanged?.();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to delete account';
      showToast(msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const otherLabel = otherActiveAccount
    ? getCashierProviderMeta(otherActiveAccount.type).label
    : 'another provider';

  return (
    <div className="min-h-screen bg-[#050003] text-[#f5eef0] font-sans antialiased selection:bg-rose-500 selection:text-white">
      <main className="max-w-[1300px] mx-auto px-4 sm:px-6 py-6 pb-20">
        {/* PAGE HEADER */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-[46px] h-[46px] rounded-[13px] bg-gradient-to-br from-[#17171c] to-[#0c0c10] border border-[#ff8a00]/45 flex items-center justify-center shrink-0 shadow-[0_0_22px_rgba(255,122,0,0.3)]">
              <FamPayIcon className="w-[24px] h-[24px]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f5eef0]">
                  FamPay Connect
                </h1>
                <span className="text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#ff7a00]/15 text-[#ff9933] border border-[#ff7a00]/30 tracking-wider">
                  Cashier Gateway
                </span>
              </div>
              <p className="text-xs text-[#a08b92] leading-relaxed mt-0.5">
                Connect your FamPay UPI account for automated transaction tracking and customer settlements.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[rgba(255,45,85,0.08)] border border-[rgba(255,45,85,0.25)] text-xs font-bold text-[#ff8ca3]">
              <span>
                {maxAccounts === null
                  ? 'Unlimited Accounts'
                  : `${accounts.length} of ${maxAccounts} account${maxAccounts === 1 ? '' : 's'}`}
              </span>
              {maxAccounts === null && (
                <>
                  <span className="text-white/40">•</span>
                  <span className="text-white font-mono">{accounts.length}</span>
                </>
              )}
            </div>

            {isAtLimit && onViewChange ? (
              <button
                onClick={() => onViewChange('pricing')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[11px] text-[13.5px] font-extrabold text-amber-200 bg-amber-500/15 border border-amber-500/35 hover:bg-amber-500/25 transition-all duration-200 whitespace-nowrap tracking-tight cursor-pointer"
              >
                <Lock className="w-[14px] h-[14px]" />
                Upgrade to {nextPlanName}
              </button>
            ) : (
              <button
                onClick={openAddModal}
                disabled={isAtLimit}
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[11px] text-[13.5px] font-extrabold text-white transition-all duration-200 whitespace-nowrap tracking-tight ${
                  isAtLimit
                    ? 'opacity-50 cursor-not-allowed bg-slate-800'
                    : 'bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] shadow-[0_8px_24px_rgba(255,30,75,0.4),inset_0_1px_0_rgba(255,255,255,0.18)] hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(255,30,75,0.55)] active:translate-y-0 cursor-pointer'
                }`}
              >
                <Plus className="w-[15px] h-[15px] stroke-[2.8]" />
                Add FamPay Account
              </button>
            )}
          </div>
        </div>

        {/* ACTIVE OTHER PROVIDER BANNER */}
        {otherActiveAccount && (
          <div className="mb-5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2.5 text-xs text-amber-200">
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong className="text-white">{otherLabel}</strong> is currently active — switching will route customers to this account.
            </span>
          </div>
        )}

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-5 items-start">
          {/* LEFT PANEL: ACCOUNTS */}
          <div className="p-4 sm:p-6 rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)] transition-colors hover:border-[rgba(255,23,68,0.45)]">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[rgba(255,23,68,0.12)] mb-4">
              <div className="flex items-center gap-2">
                <span className="font-display text-[14.5px] font-bold tracking-tight text-[#f5eef0]">
                  Connected FamPay Accounts
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#ff1744]/15 text-[#ff8ca3] border border-[#ff1744]/30">
                  {accounts.length}
                </span>
              </div>
              <span className="text-[11.5px] font-semibold px-3 py-1 rounded-full bg-[rgba(255,23,68,0.08)] border border-[rgba(255,23,68,0.25)] text-[#a08b92] tracking-wide">
                {maxAccounts === null ? 'Unlimited accounts' : `${accounts.length} of ${maxAccounts} account${maxAccounts === 1 ? '' : 's'}`}
              </span>
            </div>

            {isLoading ? (
              <div className="py-16 text-center text-[#b89fa5] flex flex-col items-center gap-3">
                <RefreshCw className="w-8 h-8 animate-spin text-[#ff1e4b]" />
                <span className="text-xs font-semibold">Loading connected accounts...</span>
              </div>
            ) : accounts.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-14 px-4 gap-3.5">
                <div className="w-[60px] h-[60px] rounded-2xl bg-[#141418] border border-[#ff8a00]/30 flex items-center justify-center mb-1">
                  <FamPayIcon className="w-8 h-8" />
                </div>
                <p className="text-[13.5px] font-bold text-[#b89fa5] leading-relaxed max-w-[340px]">
                  No FamPay accounts connected yet — add one to start receiving UPI customer payments.
                </p>
                <button
                  onClick={openAddModal}
                  className="mt-2 text-xs font-bold text-[#ff4d6d] hover:text-[#ff1e4b] flex items-center gap-1.5 underline decoration-[rgba(255,45,85,0.4)] underline-offset-4 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Connect FamPay account now
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {accounts.map(acc => {
                  const accId = acc.id || acc._id || '';
                  const isActive = Boolean(acc.is_active ?? acc.isActive);
                  const upi = acc.upi_id || acc.upiId || 'FamPay UPI';
                  const email = acc.gmail_email || acc.gmail || acc.email || 'Not configured';
                  const isToggling = isTogglingId === accId;

                  return (
                    <div
                      key={accId}
                      className={`p-4 rounded-xl border transition-all duration-200 flex flex-col gap-3 ${
                        isActive
                          ? 'bg-[rgba(255,30,75,0.08)] border-[rgba(255,45,85,0.45)] shadow-[0_4px_20px_rgba(255,30,75,0.15)]'
                          : 'bg-black/40 border-[rgba(255,45,85,0.12)] hover:border-[rgba(255,45,85,0.25)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                            isActive
                              ? 'bg-[#17171c] border-[#2bf29a]/45'
                              : 'bg-[#141418] border-[#ff8a00]/25'
                          }`}>
                            <FamPayIcon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-sm font-extrabold text-[#fff2f4] font-mono block truncate">
                              {upi}
                            </span>
                            <span className="text-[11px] font-mono text-[#b89fa5] block">
                              Phone: {acc.phone}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleToggle(acc)}
                            disabled={isToggling}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold transition-all active:scale-95 cursor-pointer ${
                              isActive
                                ? 'bg-[#2bf29a]/15 text-[#2bf29a] border border-[#2bf29a]/40 shadow-[0_0_12px_rgba(43,242,154,0.25)]'
                                : 'bg-slate-800/80 text-[#b89fa5] border border-slate-700/60 hover:text-white'
                            }`}
                            title={isActive ? 'Currently Active' : 'Set as Active'}
                          >
                            {isToggling ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : isActive ? (
                              <>
                                <span className="w-2 h-2 rounded-full bg-[#2bf29a] animate-pulse" />
                                <span>Active</span>
                              </>
                            ) : (
                              <>
                                <span className="w-2 h-2 rounded-full bg-slate-500" />
                                <span>Set active</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={() => setDeleteModalAcc(acc)}
                            className="p-1.5 rounded-lg text-[#83686e] hover:text-[#ff1e4b] hover:bg-rose-500/10 transition-all ml-1 cursor-pointer"
                            title="Remove Account"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] bg-black/35 p-2.5 rounded-lg border border-white/5">
                        <div>
                          <span className="text-[#83686e] text-[9.5px] uppercase font-bold tracking-wider block">Connected Email</span>
                          <span className="font-mono text-[#fff2f4] truncate block">{email}</span>
                        </div>
                        <div>
                          <span className="text-[#83686e] text-[9.5px] uppercase font-bold tracking-wider block">Checkout Status</span>
                          <span className={`font-semibold ${isActive ? 'text-[#2bf29a]' : 'text-[#83686e]'}`}>
                            {isActive ? 'Routing Active' : 'Standby'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT SIDE INSTRUCTIONS */}
          <div className="space-y-4">
            <div className="p-5 sm:p-6 rounded-[14px] bg-[#110508] border border-[rgba(255,23,68,0.22)]">
              <div className="flex items-center gap-2.5 pb-3.5 border-b border-[rgba(255,122,0,0.15)] mb-4">
                <div className="w-[30px] h-[30px] rounded-[9px] bg-[rgba(255,122,0,0.14)] border border-[rgba(255,122,0,0.35)] text-[#ff7a00] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-[16px] h-[16px] stroke-[2.2]" />
                </div>
                <div className="font-display text-[14.5px] font-bold text-[#ff7a00] tracking-tight">
                  FamPay Cashier Guide
                </div>
              </div>

              <div className="space-y-3.5 text-xs text-[#a08b92]">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#ff7a00]/15 text-[#ff9933] flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</span>
                  <span>Enter your <strong className="text-white">FamPay UPI ID</strong> and registered mobile number.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#ff7a00]/15 text-[#ff9933] flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</span>
                  <span>Provide your <strong className="text-white">Gmail</strong> &amp; <strong className="text-white">App Password</strong> for automated settlement tracking.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#ff7a00]/15 text-[#ff9933] flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</span>
                  <span>Toggle <strong className="text-[#22c55e]">Active</strong> to route customer checkouts directly to this cashier account.</span>
                </div>
              </div>
            </div>

            <a
              href="https://play.google.com/store/apps/details?id=com.fampay.in"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-[10px] text-[13.5px] font-semibold text-white bg-gradient-to-r from-[#ff7a00] to-[#d85600] shadow-[0_8px_22px_rgba(255,122,0,0.3)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(255,122,0,0.42)] active:translate-y-0 transition-all duration-200 text-center tracking-tight"
            >
              <Play className="w-4 h-4 fill-current stroke-none shrink-0" />
              Download FamPay from Playstore
            </a>
          </div>
        </div>

        {/* LIVE EMAIL HISTORY SECTION */}
        <CashierHistoryPanel
          activeAccount={activeAccount}
          providerLabel="FamPay"
          csvFilename="hamropay-fampay-emails.csv"
          hasOtherActiveAccount={Boolean(otherActiveAccount)}
          otherActiveProviderLabel={otherLabel}
          showToast={showToast}
          onReconnect={handleReconnect}
          refreshTrigger={historyRefreshKey}
        />
      </main>

      {/* 2-STEP ADD FAMPAY ACCOUNT MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-gradient-to-b from-[#17060a] to-[#0d0205] border border-[rgba(255,45,85,0.28)] w-full max-w-lg rounded-3xl p-6 sm:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.85)] relative space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#17171c] border border-[#ff8a00]/40 flex items-center justify-center shadow-[0_0_20px_rgba(255,138,0,0.2)]">
                  <FamPayIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-[#fff2f4] tracking-tight">Connect FamPay</h3>
                  <span className="text-xs text-[#ff8ca3] font-semibold">Step {step} of 2</span>
                </div>
              </div>
              <button
                type="button"
                onClick={closeAddModal}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-[#b89fa5] hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center text-xs font-bold">
              <div className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                step === 1
                  ? 'bg-[#ff1e4b]/15 border-[#ff1e4b]/60 text-white shadow-[0_0_18px_rgba(255,30,75,0.18)]'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-[#2bf29a]'
              }`}>
                <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-extrabold ${
                  step === 1 ? 'bg-[#ff1e4b] text-white' : 'bg-[#2bf29a] text-[#07150e]'
                }`}>
                  {step > 1 ? <Check className="w-3 h-3 stroke-[3]" /> : '1'}
                </span>
                <span>Account Details</span>
              </div>
              <div className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                step === 2
                  ? 'bg-[#ff1e4b]/15 border-[#ff1e4b]/60 text-white shadow-[0_0_18px_rgba(255,30,75,0.18)]'
                  : 'bg-white/[0.03] border-white/10 text-[#83686e]'
              }`}>
                <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-extrabold ${
                  step === 2 ? 'bg-[#ff1e4b] text-white' : 'bg-white/10 text-[#83686e]'
                }`}>
                  2
                </span>
                <span>Gmail Verification</span>
              </div>
            </div>

            {step === 1 && (
              <form onSubmit={handleStep1Next} className="space-y-5">
                <div>
                  <label className="block text-[13px] text-[#e6d5d9] font-semibold mb-2">
                    FamPay UPI ID <span className="text-[#ff4d6d]">*</span>
                  </label>
                  <div className="flex items-center h-[54px] bg-white/[0.04] border border-white/12 rounded-2xl px-4 gap-3 focus-within:border-[#ff1e4b] focus-within:bg-white/[0.06] focus-within:ring-4 focus-within:ring-[#ff1e4b]/15 transition-all">
                    <AtSign className="w-5 h-5 text-[#ff8a00] shrink-0" />
                    <input
                      type="text"
                      required
                      placeholder="Enter your FamPay UPI ID"
                      value={upiId}
                      onChange={e => setUpiId(e.target.value)}
                      className="w-full h-full bg-transparent text-[15px] text-[#fff2f4] placeholder-[#7f666c] font-mono focus:outline-none"
                    />
                  </div>
                  <p className="text-[11.5px] text-[#8f777d] mt-1.5">
                    Virtual payment address ending with @fam.
                  </p>
                </div>

                <div>
                  <label className="block text-[13px] text-[#e6d5d9] font-semibold mb-2">
                    Registered Mobile Number <span className="text-[#ff4d6d]">*</span>
                  </label>
                  <div className="flex items-center h-[54px] bg-white/[0.04] border border-white/12 rounded-2xl px-4 gap-3 focus-within:border-[#ff1e4b] focus-within:bg-white/[0.06] focus-within:ring-4 focus-within:ring-[#ff1e4b]/15 transition-all">
                    <Smartphone className="w-5 h-5 text-[#ff8ca3] shrink-0" />
                    <span className="text-sm font-mono font-bold text-[#a08b92] pr-2.5 border-r border-white/10 select-none">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="10-digit mobile number"
                      value={phone}
                      onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                      className="w-full h-full bg-transparent text-[15px] text-[#fff2f4] placeholder-[#7f666c] font-mono tracking-wider focus:outline-none"
                    />
                  </div>
                  <p className="text-[11.5px] text-[#8f777d] mt-1.5">
                    10-digit mobile number linked with your FamPay account.
                  </p>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={closeAddModal}
                    className="flex-1 h-[50px] rounded-2xl border border-white/12 bg-white/[0.03] text-sm text-[#c7b1b7] font-bold hover:bg-white/[0.08] transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-[50px] rounded-2xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-sm text-white font-extrabold shadow-[0_10px_28px_rgba(255,30,75,0.35)] hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleStep2Submit} className="space-y-5">
                <div>
                  <label className="block text-[13px] text-[#e6d5d9] font-semibold mb-2">
                    FamPay Gmail Address <span className="text-[#ff4d6d]">*</span>
                  </label>
                  <div className="flex items-center h-[54px] bg-white/[0.04] border border-white/12 rounded-2xl px-4 gap-3 focus-within:border-[#ff1e4b] focus-within:bg-white/[0.06] focus-within:ring-4 focus-within:ring-[#ff1e4b]/15 transition-all">
                    <Mail className="w-5 h-5 text-[#ff8ca3] shrink-0" />
                    <input
                      type="email"
                      required
                      placeholder="Enter your Gmail address"
                      value={gmailEmail}
                      onChange={e => setGmailEmail(e.target.value)}
                      className="w-full h-full bg-transparent text-[15px] text-[#fff2f4] placeholder-[#7f666c] focus:outline-none"
                    />
                  </div>
                  <p className="text-[11.5px] text-[#8f777d] mt-1.5">
                    Gmail receiving FamPay payment alert notifications.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[13px] text-[#e6d5d9] font-semibold">
                      Google App Password <span className="text-[#ff4d6d]">*</span>
                    </label>
                    <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md ${
                      gmailAppPassword.replace(/\s+/g, '').length === 16
                        ? 'bg-emerald-500/15 text-[#2bf29a]'
                        : 'bg-white/5 text-[#8f777d]'
                    }`}>
                      {gmailAppPassword.replace(/\s+/g, '').length}/16
                    </span>
                  </div>
                  <div className="flex items-center h-[54px] bg-white/[0.04] border border-white/12 rounded-2xl pl-4 pr-2 gap-3 focus-within:border-[#ff1e4b] focus-within:bg-white/[0.06] focus-within:ring-4 focus-within:ring-[#ff1e4b]/15 transition-all">
                    <KeyRound className="w-5 h-5 text-[#ff8a00] shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="off"
                      placeholder="Enter 16-character App Password"
                      value={gmailAppPassword}
                      onChange={e => setGmailAppPassword(e.target.value)}
                      className="w-full h-full bg-transparent text-[15px] text-[#fff2f4] placeholder-[#7f666c] font-mono tracking-wider focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-[#8f777d] hover:text-white hover:bg-white/5 transition cursor-pointer shrink-0"
                    >
                      {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                    </button>
                  </div>
                  <p className="text-[11.5px] text-[#8f777d] mt-1.5 leading-relaxed">
                    Google Account → Security → 2-Step Verification → App Passwords.
                  </p>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={isSubmitting}
                    className="flex-1 h-[50px] rounded-2xl border border-white/12 bg-white/[0.03] text-sm text-[#c7b1b7] font-bold hover:bg-white/[0.08] flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 h-[50px] rounded-2xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] text-sm text-white font-extrabold shadow-[0_10px_28px_rgba(255,30,75,0.35)] hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <RefreshCw className="w-4.5 h-4.5 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4.5 h-4.5" />
                        <span>Verify &amp; Save</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteModalAcc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#120306] border border-rose-500/30 w-full max-w-sm rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center shrink-0 border border-rose-500/20">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#fff2f4]">Delete Account?</h3>
                <p className="text-[11px] text-[#b89fa5]">This will disconnect the FamPay cashier.</p>
              </div>
            </div>

            <p className="text-xs text-[#b89fa5] leading-relaxed">
              Are you sure you want to remove <strong className="text-white">{deleteModalAcc.upi_id || deleteModalAcc.upiId}</strong> ({deleteModalAcc.phone})?
            </p>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setDeleteModalAcc(null)}
                disabled={isDeleting}
                className="flex-1 py-2 rounded-xl border border-white/10 text-xs font-bold text-[#b89fa5] hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-extrabold text-white shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isDeleting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
