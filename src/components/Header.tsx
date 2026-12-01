import { PanelLeft, Bell, Zap } from 'lucide-react';
import { PlanType } from '../types';

interface HeaderProps {
  onOpenSidebar: () => void;
  onViewChange: (view: string) => void;
  unreadNotifications: number;
  credits?: number;
  balance?: number;
  apiBaseUrl: string;
  apiEnabled: boolean;
  isSimulated: boolean;
  onOpenApiSettings: () => void;
  currentView?: string;
}

export default function Header({
  onOpenSidebar,
  onViewChange,
  unreadNotifications,
  credits = 0,
  balance = 0,
  apiBaseUrl,
  apiEnabled,
  isSimulated,
  onOpenApiSettings,
  currentView
}: HeaderProps) {
  // Extract simple hostname for visual display
  let displayHost = 'Local Sandbox';
  try {
    if (apiEnabled && apiBaseUrl) {
      displayHost = apiBaseUrl.replace(/^https?:\/\//, '').split('/')[0];
    }
  } catch (e) {
    displayHost = 'API Offline';
  }

  const displayCredits = credits !== undefined ? credits : balance;

  const getViewTitle = () => {
    switch (currentView) {
      case 'customize': return 'Customize Page';
      case 'wallet': return 'Hamro Credits';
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
    <header className="sticky top-0 h-[58px] bg-[#0a0204]/85 backdrop-blur-xl border-b border-[rgba(255,23,68,0.22)] px-6 flex items-center justify-between gap-4 z-20">
      {/* Menu Trigger & Logo */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="w-9 h-9 rounded-[10px] bg-[#16050a] border border-[rgba(255,23,68,0.28)] flex items-center justify-center text-[#ff8ca3] hover:text-white hover:border-[#ff1744] hover:bg-[#22070f] transition-all cursor-pointer active:scale-95"
          aria-label="Open navigation menu"
        >
          <PanelLeft className="w-4.5 h-4.5 stroke-[2.1]" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#ff1744] to-[#c8102e] flex items-center justify-center shadow-[0_2px_10px_rgba(255,23,68,0.35)]">
            <Zap className="w-4 h-4 text-white stroke-[2.3]" />
          </div>
          <span className="font-display text-sm font-bold text-[#f5eef0] tracking-tight">HamroPay</span>
          {pageTitle && (
            <>
              <span className="text-xs text-[#736067] font-medium">/</span>
              <span className="font-display text-xs sm:text-sm font-semibold text-[#f5eef0] truncate max-w-[150px] sm:max-w-none">
                {pageTitle}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right-aligned Stats and Quick controls */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Mobile quick-credits pill */}
        <div 
          onClick={() => onViewChange('wallet')}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#110508] border border-[rgba(255,23,68,0.22)] hover:border-[rgba(255,23,68,0.45)] rounded-[10px] text-[11px] font-display font-semibold tabular-nums text-[#f5eef0] cursor-pointer transition"
          title="Hamro Credits"
        >
          <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0 fill-amber-400" />
          <span>₹ {displayCredits.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>

        {/* Notifications Icon (Clickable to change view) */}
        <button
          onClick={() => onViewChange('notifications')}
          className="relative p-2 rounded-xl text-[#b89fa5] hover:text-[#ff94a7] hover:bg-[rgba(255,30,75,0.08)] border border-[rgba(255,45,85,0.2)] transition-all active:scale-95 cursor-pointer"
          aria-label="View notifications"
        >
          <Bell className="w-4.5 h-4.5" />
          {unreadNotifications > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#ff1e4b] shadow-[0_0_8px_#ff1e4b] ring-2 ring-[#0b0204]" />
          )}
        </button>
      </div>
    </header>
  );
}
