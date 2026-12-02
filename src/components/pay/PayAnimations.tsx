import React from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Lock,
} from 'lucide-react';

export function PayAnimStyles() {
  return (
    <style>{`
      @keyframes hpaPop {
        0% { opacity: 0; transform: scale(0.96) translateY(8px); }
        100% { opacity: 1; transform: scale(1) translateY(0); }
      }
      @keyframes hpaFadeUp {
        0% { opacity: 0; transform: translateY(6px); }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes hpaScan {
        0%, 100% { transform: translateY(0); opacity: 0.55; }
        50% { transform: translateY(156px); opacity: 0.95; }
      }
      .hpa-pop {
        animation: hpaPop 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .hpa-stagger > * {
        animation: hpaFadeUp 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .hpa-press {
        transition: transform 0.14s ease, filter 0.14s ease;
      }
      .hpa-press:active {
        transform: scale(0.98);
      }
      .hpa-scan-beam {
        animation: hpaScan 2.6s ease-in-out infinite;
      }
    `}</style>
  );
}

export function AnimatedAmount({ value }: { value: string }) {
  return (
    <span className="inline-block tabular-nums">
      ₹{value}
    </span>
  );
}

export function QrScanFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative inline-flex items-center justify-center p-2 rounded-[22px] bg-gradient-to-br from-[rgba(255,23,68,0.28)] via-white/5 to-[rgba(255,23,68,0.18)] border border-[rgba(255,45,85,0.35)] shadow-[0_12px_36px_rgba(255,23,68,0.18)] overflow-hidden">
      <div className="pointer-events-none absolute inset-x-4 top-3 h-0.5 bg-gradient-to-r from-transparent via-[#ff1e4b] to-transparent hpa-scan-beam z-10" />
      {children}
    </div>
  );
}

export function TrustRow() {
  return (
    <div className="flex items-center justify-center gap-3 pt-1 text-[10.5px] font-semibold text-[#a08b92]">
      <span className="inline-flex items-center gap-1">
        <Lock className="w-3 h-3 text-[#22c55e]" />
        256-bit Encrypted
      </span>
      <span className="text-white/20">•</span>
      <span className="inline-flex items-center gap-1">
        <ShieldCheck className="w-3 h-3 text-[#ff8ca3]" />
        Instant UPI Verification
      </span>
    </div>
  );
}

export function ProcessingSheet({ mode }: { mode: 'verify' | 'cancel' }) {
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-xs rounded-2xl bg-[#14060a] border border-[rgba(255,45,85,0.3)] p-6 text-center shadow-2xl space-y-3 hpa-pop">
        <div className="w-12 h-12 mx-auto rounded-full bg-[rgba(255,23,68,0.14)] border border-[rgba(255,45,85,0.35)] flex items-center justify-center text-[#ff4d6d]">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <div className="text-sm font-bold text-[#fff2f4]">
          {mode === 'verify' ? 'Verifying Payment...' : 'Cancelling Order...'}
        </div>
        <p className="text-xs text-[#b89fa5]">
          {mode === 'verify'
            ? 'Checking your UTR reference against UPI settlement records.'
            : 'Closing your checkout session safely.'}
        </p>
      </div>
    </div>
  );
}

export function ConfirmCancelModal({
  onNo,
  onYes,
}: {
  onNo: () => void;
  onYes: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onNo}
    >
      <div
        className="w-full max-w-xs rounded-2xl bg-[#14060a] border border-[rgba(255,45,85,0.3)] p-5 shadow-2xl space-y-4 hpa-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
            <AlertCircle className="w-4.5 h-4.5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#fff2f4]">Cancel Payment?</h4>
            <p className="text-xs text-[#b89fa5] mt-1 leading-relaxed">
              If you have already paid via UPI, please wait or verify your UTR instead of cancelling.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onNo}
            className="flex-1 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-[#fff2f4] cursor-pointer"
          >
            Keep Paying
          </button>
          <button
            type="button"
            onClick={onYes}
            className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer"
          >
            Yes, Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export function InvalidUtrModal({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onRetry}
    >
      <div
        className="w-full max-w-xs rounded-2xl bg-[#14060a] border border-rose-500/35 p-5 shadow-2xl space-y-4 text-center hpa-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-11 h-11 mx-auto rounded-full bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400">
          <XCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-[#fff2f4]">Verification Failed</h4>
          <p className="text-xs text-[#b89fa5] leading-relaxed">{message}</p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#ff1744] to-[#c8102e] text-xs font-bold text-white cursor-pointer hover:brightness-110"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}

interface ResultRow {
  label: string;
  value: string;
  mono?: boolean;
  accent?: boolean;
}

export function ResultPanel({
  bare,
  kind,
  title,
  merchant,
  amount,
  chipText,
  subtitle,
  rows,
  children,
}: {
  bare?: boolean;
  kind: 'success' | 'failed';
  title: string;
  merchant: string;
  amount: string;
  chipText: string;
  subtitle: string;
  rows: ResultRow[];
  children?: React.ReactNode;
}) {
  const isSuccess = kind === 'success';
  return (
    <div
      className={
        bare
          ? 'space-y-4 hpa-pop'
          : 'rounded-2xl bg-[#110508] border border-[rgba(255,45,85,0.24)] p-5 space-y-4 hpa-pop'
      }
    >
      <div className="flex flex-col items-center text-center space-y-2 pt-1">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center border ${
            isSuccess
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
              : 'bg-rose-500/15 border-rose-500/35 text-rose-400'
          }`}
        >
          {isSuccess ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
        </div>
        <span
          className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full border ${
            isSuccess
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
          }`}
        >
          {chipText}
        </span>
        <h4 className="font-display text-lg font-bold text-[#fff2f4]">{title}</h4>
        <div className="text-2xl font-extrabold tabular-nums text-white">{amount}</div>
        <div className="text-[11px] font-semibold text-[#a08b92]">{merchant}</div>
        <p className="text-xs text-[#d4c2c7] leading-relaxed max-w-xs">{subtitle}</p>
      </div>

      {rows.length > 0 && (
        <div className="rounded-xl bg-[#0a0204] border border-white/10 divide-y divide-white/10">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between px-3 py-2 text-xs gap-3">
              <span className="text-[#a08b92] font-medium shrink-0">{row.label}</span>
              <span
                className={`truncate ${row.mono ? 'font-mono' : 'font-semibold'} ${
                  row.accent ? 'text-[#ff8ca3]' : 'text-[#fff2f4]'
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {children}
    </div>
  );
}
