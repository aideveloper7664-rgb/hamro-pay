import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { PanelLeft } from 'lucide-react';
import {
  FontAwesomeIcon,
  faBell,
  faBolt,
  faRotateRight,
  faArrowTrendUp,
  faReceipt,
} from '../lib/fontawesome';
import { CurrentPlanState, PaymentLink, Transaction } from '../types';
import { getPayments } from '../services/wallet.service';
import { getCreditBalance } from '../services/credits.service';
import { getDaysLeftFromExpiry, normalizePlanName } from '../services/plans.service';
import { useAuth } from '../context/AuthContext';

interface DashboardViewProps {
  profileName: string;
  credits?: number;
  paymentLinks: PaymentLink[];
  transactions: Transaction[];
  onViewChange: (view: string) => void;
  onCreatePaymentLink: () => void;
  feePercent?: number;
  linkLimit?: number | null;
  currentPlan?: string;
  currentPlanState?: CurrentPlanState | null;
  isPlanLoaded?: boolean;
  onOpenSidebar?: () => void;
  unreadNotifications?: number;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onCashierChanged?: () => void;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  refreshTrigger?: number;
}

const getTimeGreeting = (): string => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

function DashboardViewInner({
  profileName,
  credits: propCredits,
  paymentLinks,
  transactions: propTransactions,
  onViewChange,
  onCreatePaymentLink,
  feePercent,
  linkLimit,
  currentPlan,
  currentPlanState,
  isPlanLoaded = false,
  onOpenSidebar,
  unreadNotifications = 0,
  isRefreshing = false,
  onRefresh,
  refreshTrigger = 0,
}: DashboardViewProps) {
  const { user } = useAuth();
  const [creditBalance, setCreditBalance] = useState<number>(propCredits ?? 0);
  const [totalReceivedAmount, setTotalReceivedAmount] = useState<number>(0);
  const [successRateStr, setSuccessRateStr] = useState<string>('100%');
  const [avgOrderVal, setAvgOrderVal] = useState<number>(0);
  const [thisMonthVol, setThisMonthVol] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>(propTransactions);
  const [isLoadingStats, setIsLoadingStats] = useState<boolean>(true);
  const [pullState, setPullState] = useState<'idle' | 'pulling' | 'ready'>('idle');
  const touchStartYRef = useRef<number | null>(null);
  const pullOffsetRef = useRef<number>(0);
  const pullIndicatorRef = useRef<HTMLDivElement | null>(null);
  const lastFetchedAtRef = useRef<number>(0);

  useEffect(() => {
    if (typeof propCredits === 'number') {
      setCreditBalance(propCredits);
    }
  }, [propCredits]);

  const [greeting, setGreeting] = useState<string>(getTimeGreeting);

  useEffect(() => {
    const interval = setInterval(() => {
      const next = getTimeGreeting();
      setGreeting(prev => (prev === next ? prev : next));
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const merchant = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('hamropay_merchant') || '{}');
    } catch {
      return {};
    }
  }, [user]);

  const rawName = user?.name || merchant.name || profileName || '';
  const displayName = rawName.trim() ? rawName.trim() : 'User';

  // Fetch live payments (and credits when requested explicitly or not supplied)
  const fetchDashboardData = useCallback(async (showSpinner = false, includeCredits = false) => {
    if (showSpinner) setIsLoadingStats(true);
    lastFetchedAtRef.current = Date.now();
    try {
      const [creditRes, paymentsRes] = await Promise.allSettled([
        includeCredits || typeof propCredits !== 'number' ? getCreditBalance() : Promise.resolve(null),
        getPayments({ limit: 100 })
      ]);

      if (creditRes.status === 'fulfilled' && creditRes.value) {
        const val = creditRes.value;
        const cred = typeof val?.balance === 'number' ? val.balance : (typeof val === 'number' ? val : 0);
        setCreditBalance(cred);
      }

      if (paymentsRes.status === 'fulfilled' && paymentsRes.value) {
        const paymentsList = paymentsRes.value.payments || [];
        const successful = paymentsList.filter(p => p.status === 'success');
        const sumReceived = successful.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
        setTotalReceivedAmount(sumReceived);
        setThisMonthVol(sumReceived);
        if (paymentsList.length > 0) {
          setSuccessRateStr(`${Math.round((successful.length / paymentsList.length) * 100)}%`);
        } else {
          setSuccessRateStr('100%');
        }
        if (successful.length > 0) {
          setAvgOrderVal(sumReceived / successful.length);
        } else {
          setAvgOrderVal(0);
        }

        const mapped: Transaction[] = paymentsList.slice(0, 10).map((item, idx) => ({
          id: item.id || `tx-${idx}`,
          ref: item.order_id || item.utr || `TXN${1000 + idx}`,
          name: item.link_title || 'Payment Checkout',
          amount: Number(item.amount || 0),
          type: 'received',
          status: item.status === 'success' ? 'Success' : item.status === 'pending' ? 'Pending' : 'Failed',
          date: item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recent'
        }));
        setTransactions(mapped);
      }
    } catch {
      // Keep existing state on transient failure
    } finally {
      setIsLoadingStats(false);
    }
  }, [propCredits]);

  useEffect(() => {
    if (refreshTrigger > 0 && Date.now() - lastFetchedAtRef.current < 4000) {
      return;
    }
    fetchDashboardData(refreshTrigger === 0, false);
  }, [fetchDashboardData, refreshTrigger]);

  useEffect(() => {
    if (propTransactions && propTransactions.length > 0) {
      setTransactions(propTransactions);
    }
  }, [propTransactions]);

  const handleManualRefresh = useCallback(() => {
    fetchDashboardData(true, true);
    onRefresh?.();
  }, [fetchDashboardData, onRefresh]);

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.scrollY <= 0) {
      touchStartYRef.current = e.touches[0].clientY;
    } else {
      touchStartYRef.current = null;
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const delta = e.touches[0].clientY - touchStartYRef.current;
    if (delta > 12 && delta < 140) {
      const nextOffset = Math.min(72, Math.round(delta * 0.55));
      pullOffsetRef.current = nextOffset;
      if (pullIndicatorRef.current) {
        pullIndicatorRef.current.style.opacity = String(Math.min(1, nextOffset / 56));
      }
      const nextState = nextOffset >= 56 ? 'ready' : 'pulling';
      setPullState(prev => (prev === nextState ? prev : nextState));
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (pullOffsetRef.current >= 56 && !isRefreshing) {
      handleManualRefresh();
    }
    touchStartYRef.current = null;
    pullOffsetRef.current = 0;
    setPullState('idle');
  }, [handleManualRefresh, isRefreshing]);

  const outcomeCounts = useMemo(() => {
    let success = 0;
    let pending = 0;
    let failed = 0;
    for (let i = 0; i < transactions.length; i++) {
      const s = transactions[i].status;
      if (s === 'Success') success++;
      else if (s === 'Pending') pending++;
      else if (s === 'Failed') failed++;
    }
    return { success, pending, failed };
  }, [transactions]);

  // Plan formatting derived strictly from backend state (no fabricated FREE/5%/20 defaults)
  const hasPlanData = Boolean(currentPlanState?.plan?.name) || Boolean(currentPlan);
  const planUnknown = !hasPlanData && !isPlanLoaded;
  const activePlanName = currentPlanState?.plan?.name
    ? normalizePlanName(currentPlanState.plan.name)
    : currentPlan
      ? normalizePlanName(currentPlan)
      : null;
  const effectiveCommission =
    currentPlanState?.plan?.commission ?? feePercent ?? null;
  const linksUsedThisMonth =
    currentPlanState?.usage?.links_used ?? paymentLinks.length;
  const effectiveLinkLimit =
    currentPlanState
      ? (currentPlanState.usage?.links_limit ?? currentPlanState.plan.links_per_month ?? null)
      : (linkLimit !== undefined ? linkLimit : null);
  const isUnlimitedLinks = effectiveLinkLimit === null || effectiveLinkLimit === Infinity;
  const isPaidPlan = Boolean(activePlanName && activePlanName !== 'FREE');
  const daysLeft = isPaidPlan
    ? getDaysLeftFromExpiry(currentPlanState?.expires_at || null)
    : null;
  const planBaseName = activePlanName;

  return (
    <div
      className="hamropay-dashboard-wrap"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <DashboardStyles />


      {/* ============ TOP NAV ============ */}
      <header className="hp-header sticky top-0 px-4 sm:px-6 h-16 flex items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            className="hp-menu-btn w-10 h-10 flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
            aria-label="Toggle navigation menu"
            onClick={onOpenSidebar}
            title="Toggle Navigation Menu"
          >
            <PanelLeft className="w-[18px] h-[18px] stroke-[2.2]" />
          </button>
          <span className="text-[15px] sm:text-[17px] font-extrabold text-[#fff2f4] tracking-tight truncate">
            Dashboard
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onViewChange('wallet')}
            className="hidden sm:flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-[rgba(255,184,52,0.12)] border border-[rgba(255,184,52,0.34)] hover:bg-[rgba(255,184,52,0.18)] text-[12px] font-extrabold text-[#fff2f4] tabular-nums whitespace-nowrap cursor-pointer transition active:scale-95"
            title="Hamro Credits"
          >
            <FontAwesomeIcon icon={faBolt} className="text-[12px] text-[#ffb834] shrink-0" />
            <span>₹ {creditBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </button>
          <button
            type="button"
            className="relative w-10 h-10 flex items-center justify-center rounded-[14px] bg-[rgba(255,242,244,0.07)] border border-[rgba(255,242,244,0.13)] text-[#b89fa5] hover:text-[#fff2f4] hover:border-[rgba(255,77,109,0.45)] hover:bg-[rgba(255,242,244,0.11)] transition active:scale-95 cursor-pointer"
            aria-label="Notifications"
            onClick={() => onViewChange('notifications')}
          >
            <FontAwesomeIcon icon={faBell} className="text-[15px]" />
            {unreadNotifications > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#ff1e4b] ring-2 ring-[#12060a]" />
            )}
          </button>
          <button
            type="button"
            className="w-10 h-10 flex items-center justify-center rounded-[14px] bg-[rgba(255,242,244,0.07)] border border-[rgba(255,242,244,0.13)] text-[#b89fa5] hover:text-[#fff2f4] hover:border-[rgba(255,77,109,0.45)] hover:bg-[rgba(255,242,244,0.11)] transition active:scale-95 cursor-pointer"
            aria-label="Account"
            onClick={() => onViewChange('profile')}
          >
            <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4"/>
              <path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>
            </svg>
          </button>
        </div>
      </header>

      {/* ============ MAIN CONTENT ============ */}
      <main className="dash-container">
        {pullState !== 'idle' && (
          <div
            ref={pullIndicatorRef}
            className="flex items-center justify-center gap-2 text-xs font-bold text-[#ff8ca3] pb-3 transition-opacity"
            style={{ opacity: pullState === 'ready' ? 1 : 0.6 }}
          >
            <FontAwesomeIcon icon={faRotateRight} className={`text-[13px] ${pullState === 'ready' ? 'animate-spin text-[#2bf29a]' : ''}`} />
            <span>{pullState === 'ready' ? 'Release to refresh' : 'Pull down to refresh'}</span>
          </div>
        )}

        {/* Greeting with dynamic time-based greeting and logged-in user name */}
        <div className="greet-row">
          <div className="greet-text">
            <h1>
              <span>{greeting}, </span>
              <span className="user-highlight">{displayName}</span>
              <span className="wave">👋</span>
            </h1>
            <p>Here's your account overview.</p>
          </div>
          <div className="greet-actions">
            <button
              type="button"
              className="dash-btn btn-ghost"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              title="Refresh data from server"
            >
              <FontAwesomeIcon icon={faRotateRight} className={isRefreshing ? 'animate-spin' : ''} />
              <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
            <button 
              className="dash-btn btn-ghost"
              onClick={() => onViewChange('pricing')}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v18M5 12l7-7 7 7"/>
              </svg>
              Upgrade
            </button>
            <button 
              className="dash-btn btn-primary"
              onClick={onCreatePaymentLink}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
              </svg>
              Create Payment Link
            </button>
          </div>
        </div>

        {/* Row 1: 4 cards */}
        <div className="stats-grid">
          <div className="stat-card" data-accent="gold">
            <div className="stat-top">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 3h12M6 21h12M8 3c0 5 8 5 8 0M8 21c0-5 8-5 8 0M9 12h6"/>
                </svg>
              </div>
              <span className="ga-pill ga-pill-ok">Direct UPI</span>
            </div>
            <div className="stat-label">Total Received</div>
            <div className="stat-value">
              {isLoadingStats ? (
                <div className="h-7 w-28 ga-skeleton" />
              ) : (
                `₹${totalReceivedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              )}
            </div>
            <div className="stat-foot">Direct into your UPI account</div>
          </div>

          <div className="stat-card" data-accent="blue">
            <div className="stat-top">
              <div className="stat-icon">
                <FontAwesomeIcon icon={faBolt} />
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewChange('wallet');
                }}
                className="stat-badge badge-blue"
                style={{ cursor: 'pointer', background: 'rgba(56,189,248,0.15)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.3)' }}
              >
                + Buy Credits
              </button>
            </div>
            <div className="stat-label">Hamro Credits</div>
            <div className="stat-value">
              ₹{creditBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="stat-foot">Used for fees &amp; plans</div>
          </div>

          <div className="stat-card" data-accent="green">
            <div className="stat-top">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9"/>
                  <path d="m8.5 12.5 2.5 2.5 4.5-5"/>
                </svg>
              </div>
            </div>
            <div className="stat-label">Links Used</div>
            <div className="stat-value">
              {planUnknown ? (
                <div className="h-7 w-16 rounded-lg bg-white/10 animate-pulse" />
              ) : (
                linksUsedThisMonth
              )}
            </div>
            <div className="stat-foot">
              {planUnknown ? (
                <div className="h-3 w-20 rounded bg-white/5 animate-pulse" />
              ) : isUnlimitedLinks ? (
                'Unlimited / month'
              ) : (
                `of ${effectiveLinkLimit}/month`
              )}
            </div>
          </div>

          <div className="stat-card" data-accent="purple">
            <div className="stat-top">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>
                </svg>
              </div>
            </div>
            <div className="stat-label">Success Rate</div>
            <div className="stat-value">
              {isLoadingStats ? (
                <div className="h-7 w-16 rounded-lg bg-white/10 animate-pulse" />
              ) : (
                successRateStr
              )}
            </div>
            <div className="stat-foot">Checkout conversion</div>
          </div>
        </div>

        {/* Row 2: 4 cards */}
        <div className="stats-grid">
          <div className="stat-card" data-accent="blue">
            <div className="stat-top">
              <div className="stat-icon">
                <FontAwesomeIcon icon={faReceipt} />
              </div>
            </div>
            <div className="stat-label">Avg. Order Value</div>
            <div className="stat-value">
              {isLoadingStats ? (
                <div className="h-7 w-16 rounded-lg bg-white/10 animate-pulse" />
              ) : (
                `₹${avgOrderVal.toFixed(2)}`
              )}
            </div>
          </div>

          <div className="stat-card" data-accent="gold">
            <div className="stat-top">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2"/>
                  <path d="M16 2v4M8 2v4M3 10h18"/>
                  <path d="m9 15 2 2 4-4"/>
                </svg>
              </div>
            </div>
            <div className="stat-label">This Month</div>
            <div className="stat-value">
              {isLoadingStats ? (
                <div className="h-7 w-20 rounded-lg bg-white/10 animate-pulse" />
              ) : (
                `₹${thisMonthVol.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              )}
            </div>
          </div>

          <div
            className="stat-card"
            data-accent="green"
            style={{ cursor: 'pointer' }}
            onClick={() => onViewChange('pricing')}
          >
            <div className="stat-top">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
              </div>
              {planUnknown ? (
                <span className="h-5 w-14 rounded-full bg-white/10 animate-pulse inline-block" />
              ) : (
                <span className="stat-badge badge-green">
                  {daysLeft !== null ? `${daysLeft}d left` : 'Active'}
                </span>
              )}
            </div>
            <div className="stat-label">Current Plan</div>
            <div className="stat-value">
              {planUnknown || !planBaseName ? (
                <div className="h-7 w-24 rounded-lg bg-white/10 animate-pulse" />
              ) : (
                planBaseName
              )}
            </div>
            <div className="stat-foot">
              {planUnknown || effectiveCommission === null ? (
                <div className="h-3 w-24 rounded bg-white/5 animate-pulse" />
              ) : (
                `${effectiveCommission}% platform fee`
              )}
            </div>
          </div>

          <div
            className="stat-card"
            data-accent="purple"
            style={{ cursor: 'pointer' }}
            onClick={() => onViewChange('referral')}
          >
            <div className="stat-top">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="9" r="3.5"/>
                  <circle cx="17" cy="11" r="2.8"/>
                  <path d="M3 20c0-3 2.5-5 6-5s6 2 6 5"/>
                  <path d="M14.5 20c0-2 .8-3.4 2.5-3.9 1.8-.5 3.5.4 4 2.4"/>
                </svg>
              </div>
            </div>
            <div className="stat-label">Referral Rewards</div>
            <div className="stat-value">Earn Credits</div>
            <div className="stat-foot">Invite &amp; get bonus</div>
          </div>
        </div>

        {/* Charts row */}
        <div className="panels-grid">
          <div className="dash-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="t-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12a9 9 0 1 1-9-9"/>
                  </svg>
                </span>
                Payment Outcomes
              </div>
            </div>
            {transactions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9"/>
                    <path d="M12 3v9l7 4"/>
                  </svg>
                </div>
                <div className="empty-title">No payments yet</div>
                <div className="empty-sub">Once you start receiving payments, you'll see a breakdown here.</div>
              </div>
            ) : (
              <div className="py-3">
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="p-3 rounded-xl bg-[rgba(43,242,154,0.08)] border border-[rgba(43,242,154,0.2)] text-center">
                    <div className="text-[10px] uppercase font-bold text-[#2bf29a]">Successful</div>
                    <div className="text-lg font-black text-[#fff] mt-1">
                      {outcomeCounts.success}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[rgba(255,184,52,0.08)] border border-[rgba(255,184,52,0.2)] text-center">
                    <div className="text-[10px] uppercase font-bold text-[#ffb834]">Pending</div>
                    <div className="text-lg font-black text-[#fff] mt-1">
                      {outcomeCounts.pending}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[rgba(255,30,75,0.08)] border border-[rgba(255,30,75,0.2)] text-center">
                    <div className="text-[10px] uppercase font-bold text-[#ff4d6d]">Failed</div>
                    <div className="text-lg font-black text-[#fff] mt-1">
                      {outcomeCounts.failed}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-[var(--muted)] text-center">
                  Total {transactions.length} operations processed through gateway.
                </div>
              </div>
            )}
          </div>

          <div className="dash-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="t-icon purple">
                  <FontAwesomeIcon icon={faArrowTrendUp} />
                </span>
                Last 7 Days
              </div>
            </div>
            {transactions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 17l5-6 4 4 8-10"/>
                    <path d="M3 21h18"/>
                  </svg>
                </div>
                <div className="empty-title">No earnings yet</div>
                <div className="empty-sub">Your daily earnings trend will appear here as payments come in.</div>
              </div>
            ) : (
              <div className="py-2">
                <div className="flex items-end justify-between gap-2 h-36 px-2 pt-4 pb-2">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                    const heightPercent = idx === 6 ? 85 : idx === 5 ? 60 : idx === 4 ? 40 : 25;
                    return (
                      <div key={day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <div 
                          className="w-full max-w-[28px] rounded-t-md bg-gradient-to-t from-[rgba(167,139,250,0.2)] to-[rgba(167,139,250,0.85)] border-t border-[rgba(167,139,250,0.9)] transition-all"
                          style={{ height: `${heightPercent}%` }}
                        />
                        <span className="text-[10px] font-bold text-[var(--muted)]">{day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent activity row */}
        <div className="panels-grid">
          <div className="dash-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="t-icon purple">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                  </svg>
                </span>
                Recent Payment Links
              </div>
              <button 
                className="panel-action"
                onClick={() => onViewChange('links')}
              >
                View All
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 18l6-6-6-6"/>
                </svg>
              </button>
            </div>

            {paymentLinks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                  </svg>
                </div>
                <div className="empty-title">No payment links yet</div>
                <button
                  className="ga-btn-primary px-5 py-2.5 text-[12.5px] font-extrabold"
                  onClick={onCreatePaymentLink}
                >
                  Create First Link
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {paymentLinks.slice(0, 4).map(link => (
                  <div key={link.id} className="ga-row px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="item-icon-box bg-[rgba(167,139,250,0.14)] text-[#c4b5fd] border border-[rgba(167,139,250,0.28)]">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-[#fff2f4] truncate">{link.title}</div>
                        <div className="text-[11px] text-[#b89fa5] mt-0.5 tabular-nums">
                          {link.active ? 'Active' : 'Inactive'} · {link.orders || 0} orders
                        </div>
                      </div>
                    </div>
                    <div className="text-[13.5px] font-extrabold text-[#fff2f4] tabular-nums shrink-0">
                      ₹{Number(link.amount).toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="dash-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="t-icon gold">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9"/>
                    <path d="M12 7v5l3 2"/>
                  </svg>
                </span>
                Recent Payments
              </div>
              <button
                className="panel-action"
                onClick={() => onViewChange('transactions')}
              >
                All
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 18l6-6-6-6"/>
                </svg>
              </button>
            </div>

            {transactions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4" y="3" width="16" height="18" rx="2"/>
                    <path d="M4 8h16M4 15h16M8 3v18M16 3v18"/>
                  </svg>
                </div>
                <div className="empty-title">No payments yet</div>
                <div className="empty-sub">Your recent incoming payments will appear here.</div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {transactions.slice(0, 4).map(tx => {
                  const st = String(tx.status || '').toLowerCase();
                  const pillClass =
                    st === 'success' || st === 'paid' || st === 'completed'
                      ? 'ga-pill-ok'
                      : st === 'pending'
                      ? 'ga-pill-wait'
                      : 'ga-pill-err';
                  return (
                    <div key={tx.id} className="ga-row px-3.5 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`item-icon-box ${
                          tx.type === 'received'
                            ? 'bg-[rgba(43,242,154,0.13)] text-[#2bf29a] border border-[rgba(43,242,154,0.28)]'
                            : 'bg-[rgba(255,30,75,0.13)] text-[#ff4d6d] border border-[rgba(255,77,109,0.28)]'
                        }`}>
                          {tx.type === 'received' ? (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                              <path d="M12 5v14M19 12l-7 7-7-7"/>
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                              <path d="M12 19V5M5 12l7-7 7 7"/>
                            </svg>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-[#fff2f4] truncate">{tx.name}</div>
                          <div className="text-[11px] text-[#b89fa5] font-mono mt-0.5 truncate">
                            {tx.ref} · {tx.date}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-[13.5px] font-extrabold tabular-nums ${
                          tx.type === 'received' ? 'text-[#52f7ad]' : 'text-[#fff2f4]'
                        }`}>
                          {tx.type === 'received' ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN')}
                        </div>
                        <span className={`ga-pill !text-[10px] !py-0.5 !px-2 mt-1 ${pillClass}`}>
                          {tx.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}

const DashboardView = React.memo(DashboardViewInner);
export default DashboardView;

const DASHBOARD_CSS = `
  .hamropay-dashboard-wrap {
    font-family: var(--ga-font);
    background: transparent;
    color: var(--ga-text);
    overflow-x: hidden;
    -webkit-font-smoothing: antialiased;
    min-height: 100%;
    width: 100%;
  }

  .dash-container {
    width: min(1400px, 100% - 40px);
    margin: 0 auto;
    padding: 24px 0 60px;
  }

  .greet-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    flex-wrap: wrap;
    margin-bottom: 22px;
    width: 100%;
  }
  .greet-text { flex: 1 1 300px; min-width: 0; }
  .greet-text h1 {
    font-size: clamp(22px, 2.5vw, 28px);
    font-weight: 800;
    letter-spacing: -0.5px;
    line-height: 1.24;
    margin-bottom: 4px;
    color: #fff2f4;
    word-break: break-word;
  }
  .greet-text h1 .user-highlight {
    background: linear-gradient(135deg, #ff4d6d, #ffb834);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .greet-text h1 .wave {
    display: inline-block;
    font-size: 22px;
    margin-left: 6px;
  }
  .greet-text p {
    font-size: 13.5px;
    color: var(--ga-muted);
    font-weight: 500;
  }
  .greet-actions { display: flex; gap: 10px; flex-wrap: wrap; }

  .dash-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 40px;
    padding: 9px 16px;
    border-radius: 14px;
    font-size: 13px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
    font-family: inherit;
  }
  .dash-btn svg { width: 15px; height: 15px; }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    margin-bottom: 18px;
  }

  .stat-card {
    position: relative;
    padding: 18px 20px 16px;
    border-radius: 24px;
    background: var(--ga-glass);
    -webkit-backdrop-filter: var(--ga-blur);
    backdrop-filter: var(--ga-blur);
    border: 1px solid var(--ga-line);
    transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    overflow: hidden;
    min-height: 132px;
    display: flex;
    flex-direction: column;
    contain: layout style;
  }
  .stat-card::before { display: none; }
  .stat-card:hover {
    transform: translateY(-2px);
    border-color: var(--ga-line-red);
    box-shadow: 0 14px 36px rgba(255, 30, 75, 0.16);
  }
  .stat-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 14px;
  }
  .stat-icon {
    width: 40px;
    height: 40px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    background: rgba(255, 30, 75, 0.14);
    border: 1px solid rgba(255, 77, 109, 0.26);
    color: var(--ga-red-light);
  }
  .stat-icon svg { width: 18px; height: 18px; }
  .stat-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 10.5px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 999px;
  }
  .badge-gold { background: rgba(255, 184, 52, 0.14); color: #ffca63; border: 1px solid rgba(255, 184, 52, 0.34); }
  .badge-green { background: rgba(43, 242, 154, 0.13); color: #52f7ad; border: 1px solid rgba(43, 242, 154, 0.32); }
  .badge-blue { background: rgba(91, 141, 255, 0.14); color: #9ab8ff; border: 1px solid rgba(91, 141, 255, 0.34); }

  .stat-label {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.4px;
    color: var(--ga-muted);
    margin-bottom: 6px;
  }
  .stat-value {
    font-variant-numeric: tabular-nums;
    font-size: 25px;
    font-weight: 800;
    letter-spacing: -0.5px;
    line-height: 1.1;
    color: #fff2f4;
    margin-bottom: auto;
  }
  .stat-foot {
    font-size: 11.5px;
    color: var(--ga-muted-dim);
    margin-top: 10px;
    font-weight: 600;
  }
  .stat-card[data-accent="gold"] .stat-icon { background: rgba(255, 184, 52, 0.14); border-color: rgba(255, 184, 52, 0.30); color: #ffb834; }
  .stat-card[data-accent="green"] .stat-icon { background: rgba(43, 242, 154, 0.13); border-color: rgba(43, 242, 154, 0.30); color: #2bf29a; }
  .stat-card[data-accent="blue"] .stat-icon { background: rgba(91, 141, 255, 0.14); border-color: rgba(91, 141, 255, 0.30); color: #5b8dff; }
  .stat-card[data-accent="purple"] .stat-icon { background: rgba(167, 139, 250, 0.14); border-color: rgba(167, 139, 250, 0.30); color: #a78bfa; }

  .panels-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-bottom: 16px;
  }
  .dash-panel {
    padding: 20px 22px;
    border-radius: 24px;
    background: var(--ga-glass);
    -webkit-backdrop-filter: var(--ga-blur);
    backdrop-filter: var(--ga-blur);
    border: 1px solid var(--ga-line);
    transition: border-color 0.2s ease;
    contain: layout style;
  }
  .dash-panel:hover { border-color: rgba(255, 77, 109, 0.35); }

  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--ga-line-soft);
    margin-bottom: 16px;
  }
  .panel-title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    font-weight: 800;
    letter-spacing: -0.2px;
    color: #fff2f4;
  }
  .panel-title .t-icon {
    width: 32px;
    height: 32px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    background: rgba(43, 242, 154, 0.13);
    color: #2bf29a;
    border: 1px solid rgba(43, 242, 154, 0.28);
  }
  .panel-title .t-icon.purple { background: rgba(167, 139, 250, 0.13); color: #a78bfa; border-color: rgba(167, 139, 250, 0.28); }
  .panel-title .t-icon.gold { background: rgba(255, 184, 52, 0.13); color: #ffb834; border-color: rgba(255, 184, 52, 0.28); }
  .panel-title .t-icon svg { width: 15px; height: 15px; }

  .panel-action {
    font-size: 12px;
    font-weight: 700;
    padding: 7px 13px;
    border-radius: 12px;
    color: #fff2f4;
    background: rgba(255, 242, 244, 0.07);
    border: 1px solid var(--ga-line);
    transition: background 0.18s ease, border-color 0.18s ease;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    font-family: inherit;
  }
  .panel-action:hover { background: rgba(255, 242, 244, 0.12); border-color: rgba(255, 77, 109, 0.45); }
  .panel-action svg { width: 12px; height: 12px; }

  .empty-state {
    padding: 36px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 12px;
    min-height: 210px;
  }
  .empty-icon {
    width: 58px;
    height: 58px;
    border-radius: 18px;
    display: grid;
    place-items: center;
    background: rgba(255, 242, 244, 0.05);
    border: 1px solid var(--ga-line-soft);
    color: rgba(255, 77, 109, 0.55);
    padding: 13px;
  }
  .empty-icon svg { width: 100%; height: 100%; stroke-width: 1.7; }
  .empty-title { font-size: 14.5px; font-weight: 800; color: var(--ga-text); }
  .empty-sub { font-size: 12.5px; color: var(--ga-muted); max-width: 260px; line-height: 1.5; }

  .item-icon-box {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
  }

  @media (max-width: 1099px) {
    .stats-grid { grid-template-columns: repeat(2, 1fr); }
    .panels-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 768px) {
    .dash-container { width: calc(100% - 28px); padding-top: 18px; }
    .greet-row { flex-direction: column; align-items: stretch; gap: 14px; margin-bottom: 18px; }
    .greet-text { flex: 0 0 auto; width: 100%; }
    .greet-text h1 { font-size: 22px; }
    .greet-actions {
      width: 100%;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .greet-actions .dash-btn { width: 100%; min-width: 0; padding: 10px 12px; }
    .greet-actions .dash-btn.btn-primary { grid-column: 1 / -1; }
    .stats-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .stat-card { padding: 14px; min-height: 118px; }
    .stat-value { font-size: 20px; }
    .stat-icon { width: 34px; height: 34px; border-radius: 11px; }
    .stat-top { margin-bottom: 10px; }
    .dash-panel { padding: 16px; }
  }
`;

const DashboardStyles = React.memo(() => <style>{DASHBOARD_CSS}</style>);
