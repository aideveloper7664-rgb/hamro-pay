import React from 'react';
import { AlertTriangle, ShieldAlert, ArrowRight, X } from 'lucide-react';
import { FamPayIcon, PaytmIcon, AmazonPayIcon } from './BrandIcons';

interface NoCashierWarningModalProps {
  isOpen: boolean;
  onSelectProvider?: (view: 'fampay' | 'amazon' | 'paytm') => void;
  onConnectFamPay?: () => void;
  onClose: () => void;
}

export default function NoCashierWarningModal({
  isOpen,
  onSelectProvider,
  onConnectFamPay,
  onClose
}: NoCashierWarningModalProps) {
  if (!isOpen) return null;

  const handlePick = (provider: 'fampay' | 'amazon' | 'paytm') => {
    if (onSelectProvider) {
      onSelectProvider(provider);
    } else if (onConnectFamPay) {
      onConnectFamPay();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040102]/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[460px] rounded-[16px] bg-[#110508] border border-[rgba(255,23,68,0.25)] shadow-[0_32px_80px_rgba(0,0,0,0.85)] text-[#f5eef0] overflow-hidden p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Icon */}
        <div className="flex items-start justify-between">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/20 to-rose-500/20 border border-amber-500/40 grid place-items-center text-amber-400 shadow-lg shadow-amber-500/10">
            <AlertTriangle className="w-6 h-6 stroke-[2.3]" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[10px] bg-white/5 border border-white/10 flex items-center justify-center text-[#a08b92] hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Title & Body */}
        <div className="space-y-2">
          <h3 className="font-display text-lg font-bold text-[#f5eef0] tracking-tight flex items-center gap-2">
            <span>No Payment Account Connected</span>
          </h3>
          <p className="text-xs text-[#a08b92] leading-relaxed">
            Please connect a FamPay, Amazon Pay, or Paytm account first to create payment links. Without an active cashier, customer payments cannot be processed.
          </p>
        </div>

        {/* Notice Card */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11.5px] text-amber-200 font-medium flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Connecting your UPI cashier account gives you instant direct settlements.</span>
        </div>

        {/* Actions: Connect FamPay, Amazon Pay, Paytm, or Cancel */}
        <div className="flex flex-col gap-2 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handlePick('fampay')}
              className="py-2.5 px-3 rounded-[10px] bg-gradient-to-br from-[#ff1744] to-[#c8102e] text-white text-xs font-semibold shadow-md shadow-rose-600/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <FamPayIcon className="w-3.5 h-3.5 shrink-0" variant="mono" />
              <span>FamPay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => handlePick('paytm')}
              className="py-2.5 px-3 rounded-[10px] bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 text-xs font-semibold active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span className="w-4 h-4 rounded bg-white inline-flex items-center justify-center shrink-0">
                <PaytmIcon className="w-3 h-3" />
              </span>
              <span>Paytm</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => handlePick('amazon')}
              className="py-2.5 px-3 rounded-[10px] bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-xs font-semibold active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <AmazonPayIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Amazon Pay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-[10px] bg-white/5 hover:bg-white/10 border border-white/10 text-[#a08b92] hover:text-white text-xs font-semibold transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
