import { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export default function Modal({ isOpen, onClose, title, children, footer }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="ga-modal fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      aria-modal="true"
      role="dialog"
    >
      {/* Frosted Aurora Backdrop */}
      <div
        className="fixed inset-0 bg-[#070102]/72 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Glass Modal Card (bottom sheet on mobile) */}
      <div
        className="relative w-full sm:max-w-lg rounded-t-[24px] sm:rounded-[24px] border border-[rgba(255,242,244,0.14)] overflow-hidden z-10 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        style={{
          background: 'linear-gradient(165deg, rgba(28, 12, 18, 0.94), rgba(12, 4, 7, 0.96))',
          backdropFilter: 'blur(22px) saturate(140%)',
          WebkitBackdropFilter: 'blur(22px) saturate(140%)',
          fontFamily: 'var(--ga-font)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[rgba(255,242,244,0.10)]">
          <h2 className="text-[16px] font-extrabold text-[#fff2f4] tracking-tight flex items-center gap-2.5 min-w-0">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-[12px] flex items-center justify-center bg-[rgba(255,242,244,0.06)] border border-[rgba(255,242,244,0.12)] text-[#b89fa5] hover:text-white hover:border-[rgba(255,77,109,0.45)] transition cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 sm:px-6 py-5 max-h-[68vh] overflow-y-auto text-[13.5px] text-[#e6d6da]">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 sm:px-6 py-4 bg-[rgba(7,1,2,0.42)] border-t border-[rgba(255,242,244,0.10)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
