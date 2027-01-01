import React from 'react';
import { PanelLeft } from 'lucide-react';
import { FontAwesomeIcon, faBolt, faBell } from '../lib/fontawesome';

interface HeaderProps {
  onOpenSidebar: () => void;
  onViewChange: (view: string) => void;
  unreadNotifications: number;
  credits?: number;
  apiBaseUrl: string;
  apiEnabled: boolean;
  isSimulated: boolean;
  onOpenApiSettings: () => void;
  currentView?: string;
}

function HeaderInner({
  onOpenSidebar,
  onViewChange,
  unreadNotifications,
  credits = 0,
  currentView
}: HeaderProps) {
  const displayCredits = credits ?? 0;

  const getViewTitle = () => {
    switch (currentView) {
      case 'customize': return 'Customize Page';
      case 'customize-templates': return 'Templates';
      case 'customize-themes': return 'Themes';
      case 'wallet': return 'Credits & Bonus';
      case 'transactions': return 'Payment History';
      case 'notifications': return 'Notifications';
      case 'profile': return 'Account Profile';
      case 'pricing': return 'Upgrade Plan';
      case 'store': return 'My Store';
      case 'store-customize': return 'Store Customization';
      case 'fampay': return 'FamPay Connect';
      case 'amazon': return 'Amazon Pay';
      case 'paytm': return 'Paytm Connect';
      case 'support': return 'Support Desk';
      case 'referral': return 'Refer & Earn';
      case 'promo': return 'Promo Code';
      default: return null;
    }
  };

  const pageTitle = getViewTitle();

  return (
    <header className="hp-header sticky top-0 bg-[#0b0204]/96 border-b border-[rgba(255,45,85,0.18)] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 z-20 shadow-lg">
      {/* Menu Trigger & Section Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenSidebar}
          className="hp-menu-btn w-9 h-9 rounded-[11px] bg-[#1a050a] border border-[#831f33] flex items-center justify-center text-[#ff8ca3] hover:text-white hover:border-[#ff2d55] hover:bg-[#280810] transition-all cursor-pointer shadow-[0_2px_10px_rgba(255,30,75,0.15)] active:scale-95 shrink-0"
          aria-label="Open navigation menu"
          title="Toggle Navigation Menu"
        >
          <PanelLeft className="w-4.5 h-4.5 stroke-[2.2]" />
        </button>
        {pageTitle && (
          <span className="font-display text-sm sm:text-base font-bold text-white tracking-tight truncate">
            {pageTitle}
          </span>
        )}
      </div>

      {/* Right-aligned Stats and Quick controls */}
      <div className="flex items-center gap-2 md:gap-3 shrink-0">
        {/* Mobile quick-credits pill */}
        <button
          type="button"
          onClick={() => onViewChange('wallet')}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-black/45 border border-[rgba(255,45,85,0.22)] hover:border-[rgba(255,45,85,0.45)] hover:bg-[rgba(255,30,75,0.08)] rounded-xl text-[11px] font-extrabold text-[#fff2f4] tabular-nums whitespace-nowrap cursor-pointer transition active:scale-95"
          title="Hamro Credits"
        >
          <FontAwesomeIcon icon={faBolt} className="text-[12px] text-amber-400 shrink-0" />
          <span>₹ {displayCredits.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </button>

        {/* Notifications Icon (Clickable to change view) */}
        <button
          onClick={() => onViewChange('notifications')}
          className="relative p-2 rounded-xl text-[#b89fa5] hover:text-[#ff94a7] hover:bg-[rgba(255,30,75,0.08)] border border-[rgba(255,45,85,0.2)] transition-colors active:scale-95 cursor-pointer"
          aria-label="View notifications"
        >
          <FontAwesomeIcon icon={faBell} className="text-[15px]" />
          {unreadNotifications > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#ff1e4b] shadow-[0_0_8px_#ff1e4b] ring-2 ring-[#0b0204]" />
          )}
        </button>
      </div>
    </header>
  );
}

const Header = React.memo(HeaderInner);
export default Header;
