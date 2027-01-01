import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string | number;
  message: string;
  type: 'success' | 'error' | 'info';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toasts: ToastItem[];
  onRemove: (id: string | number) => void;
}

export default function Toast({ toasts, onRemove }: ToastProps) {
  return (
    <div className="fixed bottom-4 right-4 z-[120] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map(toast => (
        <ToastCard
          key={toast.id}
          toast={toast}
          onRemove={onRemove}
        />
      ))}
    </div>
  );
}

interface ToastCardProps {
  key?: string | number;
  toast: ToastItem;
  onRemove: (id: string | number) => void;
}

function ToastCard({ toast, onRemove }: ToastCardProps) {
  useEffect(() => {
    const duration = toast.actionLabel ? 6500 : 4000;
    const timer = setTimeout(() => {
      onRemove(toast.id);
    }, duration);
    return () => clearTimeout(timer);
  }, [toast.id, toast.actionLabel, onRemove]);

  const meta = {
    success: {
      icon: <CheckCircle2 className="w-[18px] h-[18px] text-[#2bf29a]" />,
      chip: 'bg-[rgba(43,242,154,0.14)] border-[rgba(43,242,154,0.32)]',
      accent: 'border-[rgba(43,242,154,0.35)]',
      btn: 'bg-[rgba(43,242,154,0.18)] text-[#52f7ad] border-[rgba(43,242,154,0.35)] hover:bg-[rgba(43,242,154,0.28)]',
    },
    error: {
      icon: <AlertCircle className="w-[18px] h-[18px] text-[#ff4d6d]" />,
      chip: 'bg-[rgba(255,30,75,0.16)] border-[rgba(255,77,109,0.34)]',
      accent: 'border-[rgba(255,77,109,0.38)]',
      btn: 'bg-[rgba(255,30,75,0.20)] text-[#ff8fa5] border-[rgba(255,77,109,0.38)] hover:bg-[rgba(255,30,75,0.30)]',
    },
    info: {
      icon: <Info className="w-[18px] h-[18px] text-[#5b8dff]" />,
      chip: 'bg-[rgba(91,141,255,0.15)] border-[rgba(91,141,255,0.32)]',
      accent: 'border-[rgba(91,141,255,0.35)]',
      btn: 'bg-[rgba(91,141,255,0.18)] text-[#99baff] border-[rgba(91,141,255,0.35)] hover:bg-[rgba(91,141,255,0.28)]',
    },
  }[toast.type];

  return (
    <div
      className={`pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-[18px] border text-[#fff2f4] shadow-[0_16px_44px_rgba(0,0,0,0.5)] transition-all ${meta.accent}`}
      style={{
        background: 'rgba(20, 8, 13, 0.88)',
        backdropFilter: 'blur(18px) saturate(140%)',
        WebkitBackdropFilter: 'blur(18px) saturate(140%)',
        fontFamily: 'var(--ga-font)',
      }}
      role="alert"
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <span className={`w-8 h-8 rounded-[11px] border flex items-center justify-center shrink-0 ${meta.chip}`}>
          {meta.icon}
        </span>
        <span className="text-[12.5px] font-semibold leading-snug break-words whitespace-normal text-[#fff2f4]">
          {toast.message}
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.();
              onRemove(toast.id);
            }}
            className={`px-2.5 py-1 rounded-[10px] border text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${meta.btn}`}
          >
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={() => onRemove(toast.id)}
          className="w-7 h-7 rounded-[9px] flex items-center justify-center text-[#b89fa5] hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="Dismiss toast"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
