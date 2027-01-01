import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Download,
  ArrowDownLeft,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  Hourglass,
  Loader2,
  Search,
  Clock,
  ReceiptText,
  CheckCircle2,
  IndianRupee,
  XCircle,
} from 'lucide-react';
import { Transaction, PaymentRow } from '../types';
import { getPayments } from '../services/wallet.service';

interface TransactionsViewProps {
  transactions?: Transaction[];
  onExportCSV?: () => void;
}

type StatusFilterValue = 'all' | 'success' | 'pending' | 'timeout' | 'cancelled' | 'failed';

const STATUS_CHIPS: { value: StatusFilterValue; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'success', label: 'Success' },
  { value: 'pending', label: 'Pending' },
  { value: 'timeout', label: 'Timeout' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'failed', label: 'Failed' },
];

export default function TransactionsView({
  onExportCSV,
}: TransactionsViewProps) {
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [isLoadingFirst, setIsLoadingFirst] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all');
  const [hideTimeoutAndCancelled, setHideTimeoutAndCancelled] = useState<boolean>(false);

  // UI state
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const searchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isFetchingRef = useRef<boolean>(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 2400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  // Merge and deduplicate by ID, newest first
  const mergePaymentRows = (existing: PaymentRow[], incoming: PaymentRow[]): PaymentRow[] => {
    const map = new Map<string, PaymentRow>();
    for (const item of existing) {
      if (item && item.id) map.set(item.id, item);
    }
    for (const item of incoming) {
      if (item && item.id) map.set(item.id, item);
    }
    const merged = Array.from(map.values());
    merged.sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
    });
    return merged;
  };

  // Initial / Manual fetch
  const fetchInitial = useCallback(async (isManualRefresh: boolean = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (isManualRefresh) {
      setIsRefreshing(true);
    } else if (rows.length === 0) {
      setIsLoadingFirst(true);
    }

    try {
      const res = await getPayments({ limit: 100 });
      const incoming = Array.isArray(res.payments) ? res.payments : [];
      setRows(prev => (isManualRefresh ? mergePaymentRows(prev, incoming) : incoming));
      setHasMore(Boolean(res.has_more));
      setNextBefore(res.next_before || null);
      setFetchError(null);
      if (isManualRefresh) {
        showToast('Payment history refreshed');
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to load payments';
      setFetchError(msg);
      if (isManualRefresh) {
        showToast(msg);
      }
    } finally {
      setIsLoadingFirst(false);
      setIsRefreshing(false);
      isFetchingRef.current = false;
    }
  }, [rows.length]);

  useEffect(() => {
    fetchInitial(false);
  }, []);

  // Silent background refresh
  const silentRefresh = useCallback(async () => {
    if (isFetchingRef.current) return;
    if (document.visibilityState !== 'visible') return;

    isFetchingRef.current = true;
    try {
      const res = await getPayments({ limit: 100 });
      if (res && Array.isArray(res.payments)) {
        setRows(prev => mergePaymentRows(prev, res.payments));
      }
    } catch {
      // Silently skip background refresh errors
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  // Dynamic auto-refresh: 10s if any pending row, otherwise 60s
  useEffect(() => {
    const hasPending = rows.some(r => (r.status || '').toLowerCase() === 'pending');
    const intervalMs = hasPending ? 10000 : 60000;

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        silentRefresh();
      }
    }, intervalMs);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        silentRefresh();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [rows, silentRefresh]);

  // Load more payments pagination
  const handleLoadMore = async () => {
    if (!hasMore || !nextBefore || isLoadingMore || isLoadingFirst || isFetchingRef.current) return;
    setIsLoadingMore(true);
    isFetchingRef.current = true;
    try {
      const res = await getPayments({ before: nextBefore, limit: 100 });
      const incoming = Array.isArray(res.payments) ? res.payments : [];
      setRows(prev => mergePaymentRows(prev, incoming));
      setHasMore(Boolean(res.has_more));
      setNextBefore(res.next_before || null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load more payments');
    } finally {
      setIsLoadingMore(false);
      isFetchingRef.current = false;
    }
  };

  const handleStatusSelect = (val: StatusFilterValue, label: string) => {
    setStatusFilter(val);
    showToast(`Filter: ${label}`);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setSearchTerm(v);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    const trimmed = v.trim();
    if (trimmed) {
      searchTimerRef.current = setTimeout(() => {
        showToast(`Searching for "${trimmed}"…`);
      }, 600);
    }
  };

  const handleCopy = (text: string, label: string) => {
    if (!text || text === '—') return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(text);
    showToast(`Copied ${label}: ${text}`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setHideTimeoutAndCancelled(false);
    showToast('Filters cleared');
  };

  // Helper date formatter: "18 Oct 2026, 03:35 pm"
  const formatPaymentDate = (isoStr?: string | null): string => {
    if (!isoStr) return '—';
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return isoStr;
      const day = String(d.getDate()).padStart(2, '0');
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[d.getMonth()];
      const year = d.getFullYear();
      const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
      return `${day} ${month} ${year}, ${timeStr}`;
    } catch {
      return isoStr || '—';
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (rows.length === 0) {
      if (onExportCSV) {
        onExportCSV();
      } else {
        showToast('No payments to export');
      }
      return;
    }

    const headers = '#,Type,Order ID,Link Title,Amount,UTR,Status,Date & Time\n';
    const csvLines = rows.map((r, idx) => {
      const orderId = r.order_id ? `"${r.order_id.replace(/"/g, '""')}"` : '""';
      const linkTitle = r.link_title ? `"${r.link_title.replace(/"/g, '""')}"` : '""';
      const amt = Number(r.amount || 0).toFixed(2);
      const utr = r.utr ? `"${r.utr.replace(/"/g, '""')}"` : '""';
      const status = `"${(r.status || '').toUpperCase()}"`;
      const dt = `"${formatPaymentDate(r.created_at)}"`;
      return `${idx + 1},"Received",${orderId},${linkTitle},${amt},${utr},${status},${dt}`;
    }).join('\n');

    const blob = new Blob([headers + csvLines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hamropay-payments.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported hamropay-payments.csv');
  };

  // Status Badge Component using Glass Aurora semantic pills
  const renderStatusBadge = (statusStr?: string | null) => {
    const s = (statusStr || '').toLowerCase();
    if (s === 'success' || s === 'completed') {
      return <span className="ga-pill ga-pill-ok">Success</span>;
    }
    if (s === 'pending') {
      return <span className="ga-pill ga-pill-wait">Pending</span>;
    }
    if (s === 'timeout') {
      return (
        <span className="ga-pill ga-pill-info">
          <Hourglass className="w-3 h-3 stroke-[2.2]" />
          Timeout
        </span>
      );
    }
    if (s === 'cancelled') {
      return (
        <span className="ga-pill bg-white/[0.06] text-[#b89fa5] border border-white/15">
          Cancelled
        </span>
      );
    }
    return <span className="ga-pill ga-pill-err">Failed</span>;
  };

  // Stats calculation based on loaded rows
  const totalOrders = rows.length;
  const successfulOrders = rows.filter(r => (r.status || '').toLowerCase() === 'success').length;
  const totalAmount = rows
    .filter(r => (r.status || '').toLowerCase() === 'success')
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const failedOrders = rows.filter(r => (r.status || '').toLowerCase() === 'failed').length;

  // Filtered rows
  const filteredRows = rows.filter(tx => {
    const s = (tx.status || '').toLowerCase();

    if (hideTimeoutAndCancelled && (s === 'timeout' || s === 'cancelled')) {
      return false;
    }

    if (statusFilter !== 'all') {
      if (statusFilter === 'success' && s !== 'success' && s !== 'completed') return false;
      if (statusFilter === 'pending' && s !== 'pending') return false;
      if (statusFilter === 'timeout' && s !== 'timeout') return false;
      if (statusFilter === 'cancelled' && s !== 'cancelled') return false;
      if (statusFilter === 'failed' && s !== 'failed') return false;
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      const orderIdMatch = (tx.order_id || '').toLowerCase().includes(q);
      const utrMatch = (tx.utr || '').toLowerCase().includes(q);
      const amountMatch = String(tx.amount || '').includes(q);
      const titleMatch = (tx.link_title || '').toLowerCase().includes(q);
      if (!orderIdMatch && !utrMatch && !amountMatch && !titleMatch) {
        return false;
      }
    }

    return true;
  });

  const statItems = [
    {
      label: 'Total Orders',
      value: totalOrders.toLocaleString('en-IN'),
      icon: ReceiptText,
      chipClass: 'bg-[#5b8dff]/15 text-[#8eb2ff] border-[#5b8dff]/30',
    },
    {
      label: 'Successful',
      value: successfulOrders.toLocaleString('en-IN'),
      icon: CheckCircle2,
      chipClass: 'bg-[#2bf29a]/15 text-[#52f7ad] border-[#2bf29a]/30',
    },
    {
      label: 'Total Amount',
      value: `₹${totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: IndianRupee,
      chipClass: 'bg-[#ffb834]/15 text-[#ffca63] border-[#ffb834]/30',
    },
    {
      label: 'Failed',
      value: failedOrders.toLocaleString('en-IN'),
      icon: XCircle,
      chipClass: 'bg-[#ff1e4b]/15 text-[#ff7a93] border-[#ff4d6d]/35',
    },
  ];

  return (
    <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-[16px] bg-gradient-to-br from-[#ff4d6d]/25 to-[#ff1e4b]/10 border border-[#ff4d6d]/35 flex items-center justify-center text-[#ff8ca3] shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#fff2f4] leading-tight">
              Payment History
            </h1>
            <p className="text-[13px] text-[#b89fa5] mt-0.5 truncate">
              All checkout sessions, received payments, and UTR logs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fetchInitial(true)}
            disabled={isRefreshing || isLoadingFirst}
            className="ga-btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-bold disabled:opacity-60"
            title="Refresh payments"
          >
            <RefreshCw className={`w-4 h-4 text-[#ff7a93] ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="ga-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-[13px]"
            title="Export payments as CSV"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Stats Grid (2x2 mobile, 4-col desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="ga-card ga-card-interactive p-4 sm:p-5 flex flex-col gap-3 min-w-0">
              <div className={`w-10 h-10 rounded-[14px] border flex items-center justify-center shrink-0 ${item.chipClass}`}>
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="text-[12px] font-semibold text-[#b89fa5] truncate">{item.label}</div>
                <div className="text-[20px] sm:text-[24px] font-extrabold text-[#fff2f4] tracking-tight tabular-nums mt-0.5 truncate">
                  {item.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="ga-card p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Interactive Status Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 no-scrollbar">
            {STATUS_CHIPS.map((chip) => {
              const active = statusFilter === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => handleStatusSelect(chip.value, chip.label)}
                  className={`px-3.5 py-2 rounded-xl text-[12.5px] font-bold whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'bg-gradient-to-br from-[#ff4d6d]/30 to-[#ff1e4b]/15 border-[#ff4d6d]/55 text-white shadow-[0_4px_16px_rgba(255,30,75,0.2)]'
                      : 'bg-white/[0.04] border-white/[0.09] text-[#b89fa5] hover:bg-white/[0.09] hover:text-[#fff2f4]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Search & Hide Toggle */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 lg:min-w-[440px]">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#b89fa5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                id="searchInput"
                placeholder="Search order ID, UTR, or amount..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="ga-input w-full pl-10 pr-3.5 py-2.5 text-[13px]"
              />
            </div>

            <label className="ga-surface-inset inline-flex items-center gap-2 text-[12px] font-semibold text-[#b89fa5] cursor-pointer select-none hover:text-[#fff2f4] hover:border-[#ff4d6d]/30 transition-colors py-2.5 px-3.5 shrink-0 !rounded-[14px]">
              <input
                type="checkbox"
                checked={hideTimeoutAndCancelled}
                onChange={e => setHideTimeoutAndCancelled(e.target.checked)}
                className="w-3.5 h-3.5 rounded accent-[#ff4d6d] cursor-pointer"
              />
              <span>Hide timeout &amp; cancelled</span>
            </label>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {fetchError && (
        <div
          role="alert"
          className="p-4 rounded-[18px] bg-[#ff1e4b]/12 border border-[#ff4d6d]/35 text-[#ffc2ce] text-[13px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#ff7a93] shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchInitial(true)}
            disabled={isRefreshing || isLoadingFirst}
            className="ga-btn-ghost px-3.5 py-1.5 text-[12px] font-bold shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Ledger Panel */}
      <div className="ga-card p-3 sm:p-4 overflow-hidden">
        {/* SKELETON LOADER */}
        {isLoadingFirst && rows.length === 0 ? (
          <div className="space-y-2.5 p-1">
            {[1, 2, 3, 4, 5].map(idx => (
              <div key={idx} className="ga-row p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="ga-skeleton w-9 h-9 rounded-xl shrink-0" />
                  <div className="space-y-2 flex-1 max-w-xs">
                    <div className="ga-skeleton h-3.5 w-3/4" />
                    <div className="ga-skeleton h-2.5 w-1/2" />
                  </div>
                </div>
                <div className="ga-skeleton h-4 w-20 shrink-0" />
                <div className="ga-skeleton h-6 w-20 rounded-full hidden sm:block shrink-0" />
              </div>
            ))}
          </div>
        ) : filteredRows.length > 0 ? (
          <>
            {/* DESKTOP ROWS (>=768px) */}
            <div className="hidden md:block overflow-x-auto">
              <div className="min-w-[820px] space-y-2">
                <div className="grid grid-cols-[44px_118px_minmax(170px,1.5fr)_130px_minmax(140px,1.2fr)_110px_165px] gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[#8f747b]">
                  <div>#</div>
                  <div>Type</div>
                  <div>Order ID</div>
                  <div>Amount</div>
                  <div>UTR</div>
                  <div>Status</div>
                  <div className="text-right">Date &amp; Time</div>
                </div>

                {filteredRows.map((tx, idx) => {
                  const orderId = tx.order_id;
                  const utr = tx.utr;

                  return (
                    <div
                      key={tx.id || idx}
                      className="ga-row grid grid-cols-[44px_118px_minmax(170px,1.5fr)_130px_minmax(140px,1.2fr)_110px_165px] gap-3 items-center px-4 py-3 text-[13px]"
                    >
                      <div className="font-mono text-[#8f747b] font-semibold text-[12px] tabular-nums">
                        {idx + 1}
                      </div>

                      <div className="inline-flex items-center gap-2 font-bold text-[#fff2f4]">
                        <div className="w-7 h-7 rounded-[10px] flex items-center justify-center shrink-0 bg-[#2bf29a]/12 text-[#52f7ad] border border-[#2bf29a]/25">
                          <ArrowDownLeft className="w-3.5 h-3.5 stroke-[2.4]" />
                        </div>
                        <span className="text-[12.5px]">Received</span>
                      </div>

                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-semibold text-[#fff2f4] text-[12px] truncate">
                            {orderId || '—'}
                          </span>
                          {orderId && (
                            <button
                              type="button"
                              onClick={() => handleCopy(orderId, 'Order ID')}
                              className="text-[#8f747b] hover:text-white transition-colors shrink-0 p-1 rounded-lg hover:bg-white/[0.08] cursor-pointer"
                              title="Copy Order ID"
                            >
                              {copiedId === orderId ? (
                                <Check className="w-3.5 h-3.5 text-[#52f7ad]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                        {tx.link_title && (
                          <span className="text-[11px] text-[#b89fa5] truncate" title={tx.link_title}>
                            {tx.link_title}
                          </span>
                        )}
                      </div>

                      <div className="font-extrabold text-[14px] font-mono text-[#52f7ad] tabular-nums">
                        +₹{Number(tx.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>

                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[#d6c2c7] text-[12px] truncate">
                          {utr || '—'}
                        </span>
                        {utr && (
                          <button
                            type="button"
                            onClick={() => handleCopy(utr, 'UTR')}
                            className="text-[#8f747b] hover:text-white transition-colors shrink-0 p-1 rounded-lg hover:bg-white/[0.08] cursor-pointer"
                            title="Copy UTR"
                          >
                            {copiedId === utr ? (
                              <Check className="w-3.5 h-3.5 text-[#52f7ad]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>

                      <div>{renderStatusBadge(tx.status)}</div>

                      <div className="text-[12px] text-[#b89fa5] font-medium whitespace-nowrap text-right tabular-nums">
                        {formatPaymentDate(tx.created_at)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* MOBILE STACKED CARDS (<768px) */}
            <div className="md:hidden space-y-2.5">
              {filteredRows.map((tx, idx) => {
                const orderId = tx.order_id;
                const utr = tx.utr;

                return (
                  <div key={tx.id || idx} className="ga-row p-4 space-y-3 min-w-0">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[12.5px] font-bold text-[#fff2f4] truncate">
                          {orderId || '—'}
                        </span>
                        {orderId && (
                          <button
                            type="button"
                            onClick={() => handleCopy(orderId, 'Order ID')}
                            className="text-[#8f747b] hover:text-white p-1 rounded-lg cursor-pointer shrink-0"
                            title="Copy Order ID"
                          >
                            {copiedId === orderId ? (
                              <Check className="w-3.5 h-3.5 text-[#52f7ad]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                      <div className="shrink-0">{renderStatusBadge(tx.status)}</div>
                    </div>

                    {tx.link_title && (
                      <div className="text-[11.5px] text-[#b89fa5] truncate" title={tx.link_title}>
                        {tx.link_title}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
                      <div className="font-extrabold text-[15px] font-mono text-[#52f7ad] tabular-nums">
                        +₹{Number(tx.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#d6c2c7]">
                        <div className="w-5 h-5 rounded-md flex items-center justify-center bg-[#2bf29a]/12 text-[#52f7ad] border border-[#2bf29a]/25">
                          <ArrowDownLeft className="w-3 h-3 stroke-[2.4]" />
                        </div>
                        <span>Received</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#8f747b]">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="shrink-0">UTR:</span>
                        <span className="font-mono text-[#d6c2c7] truncate">
                          {utr || '—'}
                        </span>
                        {utr && (
                          <button
                            type="button"
                            onClick={() => handleCopy(utr, 'UTR')}
                            className="text-[#8f747b] hover:text-white p-0.5 cursor-pointer shrink-0"
                            title="Copy UTR"
                          >
                            {copiedId === utr ? (
                              <Check className="w-3.5 h-3.5 text-[#52f7ad]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                      <span className="font-medium text-[#b89fa5] shrink-0 tabular-nums">
                        {formatPaymentDate(tx.created_at)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* LOAD MORE BUTTON */}
            {hasMore && (
              <div className="pt-4 mt-3 text-center border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="ga-btn-ghost inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-bold disabled:opacity-50"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#ff7a93]" />
                      <span>Loading more payments...</span>
                    </>
                  ) : (
                    <span>Load more</span>
                  )}
                </button>
              </div>
            )}
          </>
        ) : rows.length === 0 ? (
          /* EMPTY STATE (Initial) */
          <div className="py-16 px-6 text-center flex flex-col items-center">
            <div className="w-14 h-14 rounded-[18px] bg-white/[0.06] border border-white/[0.12] flex items-center justify-center text-[#ff8ca3] mb-4">
              <Clock className="w-6 h-6" />
            </div>
            <div className="text-[16px] font-extrabold text-[#fff2f4]">No payments yet</div>
            <p className="text-[13px] text-[#b89fa5] mt-1.5 max-w-sm">
              Every checkout from your payment links shows up here, including pending and timed-out ones.
            </p>
          </div>
        ) : (
          /* EMPTY STATE (Filtered) */
          <div className="py-16 px-6 text-center flex flex-col items-center">
            <div className="w-14 h-14 rounded-[18px] bg-white/[0.06] border border-white/[0.12] flex items-center justify-center text-[#ff8ca3] mb-4">
              <Search className="w-6 h-6" />
            </div>
            <div className="text-[16px] font-extrabold text-[#fff2f4]">No payments match your filters</div>
            <p className="text-[13px] text-[#b89fa5] mt-1.5 max-w-sm">
              Try adjusting your search query, status filter, or timeout toggle.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="ga-btn-primary mt-5 px-4 py-2.5 text-[13px]"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Floating Glass Aurora Toast */}
      {toastMsg && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-2.5 px-4 py-3 rounded-[16px] border border-white/[0.16] text-[13px] font-bold text-[#fff2f4] max-w-[calc(100%-24px)] shadow-[0_18px_48px_rgba(0,0,0,0.55)]"
          style={{
            background: 'rgba(20, 8, 13, 0.88)',
            WebkitBackdropFilter: 'blur(18px) saturate(140%)',
            backdropFilter: 'blur(18px) saturate(140%)',
          }}
        >
          <span className="w-6 h-6 rounded-[8px] flex items-center justify-center bg-[#2bf29a]/15 text-[#52f7ad] border border-[#2bf29a]/30 shrink-0">
            <Check className="w-3.5 h-3.5 stroke-[2.8]" />
          </span>
          <span className="truncate">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
