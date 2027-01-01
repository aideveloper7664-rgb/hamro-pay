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
      case 'fampay': return 'Cashier Connect';
      case 'amazon': return 'Cashier Connect';
      case 'paytm': return 'Cashier Connect';
      case 'support': return 'Support Desk';
      case 'referral': return 'Refer & Earn';
      case 'promo': return 'Promo Code';
      case 'backup': return 'Data Backup';
      default: return null;
    }
  };

  const pageTitle = getViewTitle();

  return (
    <header className="hp-header sticky top-0 px-4 sm:px-6 h-16 flex items-center justify-between gap-3 z-30">
      {/* Menu Trigger & Section Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="hp-menu-btn w-10 h-10 flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
          aria-label="Toggle navigation menu"
          title="Toggle Navigation Menu"
        >
          <PanelLeft className="w-[18px] h-[18px] stroke-[2.2]" />
        </button>
        {pageTitle && (
          <span className="text-[15px] sm:text-[17px] font-extrabold text-[#fff2f4] tracking-tight truncate">
            {pageTitle}
          </span>
        )}
      </div>

      {/* Right-aligned Credits Pill & Notification Bell */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => onViewChange('wallet')}
          className="flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-[rgba(255,184,52,0.12)] border border-[rgba(255,184,52,0.34)] hover:bg-[rgba(255,184,52,0.18)] hover:border-[rgba(255,184,52,0.52)] text-[12px] font-extrabold text-[#fff2f4] tabular-nums whitespace-nowrap cursor-pointer transition active:scale-95"
          title="Hamro Credits"
        >
          <FontAwesomeIcon icon={faBolt} className="text-[12px] text-[#ffb834] shrink-0" />
          <span>₹ {displayCredits.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </button>

        <button
          type="button"
          onClick={() => onViewChange('notifications')}
          className="relative w-10 h-10 flex items-center justify-center rounded-[14px] bg-[rgba(255,242,244,0.07)] border border-[rgba(255,242,244,0.13)] text-[#b89fa5] hover:text-[#fff2f4] hover:border-[rgba(255,77,109,0.45)] hover:bg-[rgba(255,242,244,0.11)] transition active:scale-95 cursor-pointer shrink-0"
          aria-label="View notifications"
        >
          <FontAwesomeIcon icon={faBell} className="text-[15px]" />
          {unreadNotifications > 0 && (
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#ff1e4b] ring-2 ring-[#12060a]" />
          )}
        </button>
      </div>
    </header>
  );
}

const Header = React.memo(HeaderInner);
export default Header;
