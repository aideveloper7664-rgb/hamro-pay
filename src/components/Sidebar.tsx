import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { CurrentPlanState, PlanType } from '../types';
import { hasDeveloperPortalAccess, hasApiDocsAccess } from '../services/plans.service';
import { X, User, LogOut, Wallet, Lock, Palette, DatabaseBackup, LayoutDashboard, Link2, ShoppingBag, Landmark, History, Code2, Users, Crown, Bell, LifeBuoy, ChevronDown, Settings } from 'lucide-react';
import { FontAwesomeIcon, faBolt, faBagShopping, faBell, faGift } from '../lib/fontawesome';
import { FamPayIcon, PaytmIcon, AmazonPayIcon } from './BrandIcons';


type NavChild = { id: string; label: string; views: string[] };
type NavItem = { id?: string; key?: string; label: string; icon: React.ComponentType<{ className?: string }>; children?: NavChild[] };
const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'paylink', label: 'Pay by Link', icon: Link2, children: [
    { id: 'links', label: 'Instant / Static PayLink', views: ['links'] },
    { id: 'form-paylink', label: 'Form PayLink', views: ['form-paylink'] },
    { id: 'live-logs', label: 'Live Logs', views: ['live-logs'] },
  ] },
  { key: 'store', label: 'Store Portal', icon: ShoppingBag, children: [
    { id: 'store', label: 'My Store', views: ['store'] },
    { id: 'store-customize', label: 'Store Customization', views: ['store-customize'] },
  ] },
  { key: 'cashier', label: 'Cashier Settings', icon: Landmark, children: [
    { id: 'fampay', label: 'All Cashiers / FamPay', views: ['fampay'] },
    { id: 'paytm', label: 'Paytm', views: ['paytm'] },
    { id: 'amazon', label: 'Amazon Pay', views: ['amazon'] },
    { id: 'rep-collections', label: 'Collections Report', views: ['rep-collections'] },
  ] },
  { key: 'txn', label: 'Transaction History', icon: History, children: [
    { id: 'transactions', label: 'Payment History', views: ['transactions'] },
    { id: 'rep-cashier', label: 'Cashier History', views: ['rep-cashier'] },
    { id: 'rep-summary', label: 'Summary History', views: ['rep-summary'] },
    { id: 'rep-test', label: 'Test History', views: ['rep-test'] },
  ] },
  { key: 'dev', label: 'Developers', icon: Code2, children: [
    { id: 'developer', label: 'Hamro API', views: ['developer'] },
    { id: 'api-integration', label: 'API Integration', views: ['api-integration'] },
    { id: 'api-docs', label: 'API Documentation', views: ['api-docs'] },
  ] },
  { key: 'wallet', label: 'Credits & Bonus', icon: Wallet, children: [
    { id: 'wallet', label: 'Wallet', views: ['wallet'] },
    { id: 'promo', label: 'Apply Promo', views: ['promo'] },
  ] },
  { key: 'customize', label: 'Customize Page', icon: Palette, children: [
    { id: 'customize-templates', label: 'Templates', views: ['customize', 'customize-templates'] },
    { id: 'customize-themes', label: 'Themes', views: ['customize-themes'] },
  ] },
  { id: 'referral', label: 'Refer & Earn', icon: Users },
  { id: 'pricing', label: 'Subscription', icon: Crown },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'support', label: 'Support', icon: LifeBuoy },
  { key: 'sys', label: 'System Settings', icon: Settings, children: [
    { id: 'profile', label: 'My Profile', views: ['profile'] },
    { id: 'security', label: 'Password & Security', views: ['security'] },
    { id: 'backup', label: 'Data Backup', views: ['backup'] },
  ] },
];

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
  credits?: number;
  profileName: string;
  profileEmail: string;
  unreadNotifications?: number;
  currentPlan?: PlanType;
  planState?: CurrentPlanState | null;
  onSignOut: () => void;
  isOpen: boolean;
  onClose: () => void;
}

function SidebarInner({
  currentView,
  onViewChange,
  credits = 0,
  profileName,
  profileEmail,
  planState,
  unreadNotifications = 0,
  onSignOut,
  isOpen,
  onClose,
}: SidebarProps) {
  const { user } = useAuth();
  const displayCredits = credits ?? 0;
  const apiOrdersLocked = !planState || !hasDeveloperPortalAccess(planState.plan);
  const apiDocsLocked = !planState || !hasApiDocsAccess(planState.plan);

  // Collapsible groups state - default collapsed so subsections do not open automatically
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    store: currentView === 'store' || currentView === 'store-customize',
    cashier: currentView === 'fampay' || currentView === 'paytm' || currentView === 'amazon',
    dev: currentView === 'developer' || currentView === 'api-docs' || currentView === 'api-integration',
    wallet: currentView === 'wallet' || currentView === 'promo',
    sys: ['profile','security','backup'].includes(currentView),
    paylink: ['links','form-paylink','live-logs'].includes(currentView),
    txn: ['transactions','rep-cashier','rep-summary','rep-test'].includes(currentView),
    customize: currentView === 'customize' || currentView === 'customize-templates' || currentView === 'customize-themes',
  });

  const isStoreActive = currentView === 'store' || currentView === 'store-customize';
  const isCustomizeActive = currentView === 'customize' || currentView === 'customize-templates' || currentView === 'customize-themes';

  useEffect(() => {
    if (currentView === 'store' || currentView === 'store-customize') {
      setExpandedGroups(prev => (prev.store ? prev : { ...prev, store: true }));
    }
    if (currentView === 'fampay' || currentView === 'paytm' || currentView === 'amazon') {
      setExpandedGroups(prev => (prev.cashier ? prev : { ...prev, cashier: true }));
    }
    if (currentView === 'developer' || currentView === 'api-docs' || currentView === 'api-integration') {
      setExpandedGroups(prev => (prev.dev ? prev : { ...prev, dev: true }));
    }
    if (currentView === 'customize' || currentView === 'customize-templates' || currentView === 'customize-themes') {
      setExpandedGroups(prev => (prev.customize ? prev : { ...prev, customize: true }));
    }
  }, [currentView]);

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [group]: !prev[group],
    }));
  };

  const handleNavClick = (viewId: string) => {
    if ((viewId === 'api-docs' || viewId === 'api-integration') && !apiDocsLocked) {
      if (typeof window !== 'undefined') {
        window.open('/docs.html', '_blank', 'noopener,noreferrer');
      }
      onClose();
      return;
    }
    onViewChange(viewId);
    onClose();
  };

  // Determine dynamic user info according to logged-in user
  const displayName = user?.name?.trim() || profileName?.trim() || 'Merchant';
  const displayEmail = user?.email?.trim() || profileEmail?.trim() || '';
  const avatarLetter = (displayName[0] || 'M').toUpperCase();

  return (
    <>
      {/* Backdrop Overlay */}
      {isOpen && (
        <div
          className="hp-backdrop fixed inset-0 bg-black/75 z-50 transition-opacity duration-200"
          onClick={onClose}
        />
      )}

      {/* Main Sidebar */}
      <aside
        className={`
          sidebar ${isOpen ? 'open' : ''} hp-sidebar fixed top-0 left-0 z-50
          transform ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          will-change-transform transition-transform duration-200 ease-out
          flex-shrink-0 select-none shadow-[10px_0_40px_rgba(0,0,0,0.85)]
        `}
      >
        <div className="hp-sidebar-inner flex flex-col h-full">
          {/* Close button header */}
          <div className="hp-side-head flex items-center justify-between pb-3 mb-2 border-b border-[rgba(255,45,85,0.18)] shrink-0">
            <div className="text-xs font-bold uppercase tracking-wider text-[rgba(255,242,244,0.7)]">
              Navigation
            </div>
            <button
              onClick={onClose}
              className="hp-close-btn p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Close Sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Card */}
          <div
            className="hp-user-card cursor-pointer group shrink-0"
            onClick={() => handleNavClick('profile')}
            title="View Account Profile"
          >
            <div className="hp-user-avatar group-hover:scale-105 transition-transform">
              {avatarLetter}
            </div>
            <div className="hp-user-info">
              <div className="hp-user-name group-hover:text-[#ff4d6d] transition-colors">
                {displayName}
              </div>
              <div className="hp-user-email">
                {displayEmail}
              </div>
            </div>
          </div>

          {/* Balance Pill */}
          <div
            className="hp-balance-pill shrink-0"
            onClick={() => handleNavClick('wallet')}
            title="Open Hamro Credits"
          >
            <span className="hp-wallet-icon">
              <FontAwesomeIcon icon={faBolt} className="text-[11px]" />
            </span>
            <span className="hp-balance-amount">
              ₹ {displayCredits.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          {/* Nav List (ZapUPI-style grouped navigation) */}
          <nav className="hp-znav flex flex-col gap-1 overflow-y-auto pr-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              if (!item.children) {
                const active = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`hp-znav-item ${active ? 'active' : ''}`}
                    onClick={() => handleNavClick(item.id!)}
                  >
                    <Icon className="hp-znav-ico" />
                    <span className="flex-1 min-w-0 truncate text-left">{item.label}</span>
                    {item.id === 'notifications' && unreadNotifications > 0 && (
                      <span className="hp-znav-badge">{unreadNotifications > 99 ? '99+' : unreadNotifications}</span>
                    )}
                  </button>
                );
              }
              const childActive = item.children.some((c) => c.views.includes(currentView));
              const open = !!expandedGroups[item.key!];
              const groupLocked = item.key === 'dev' && apiOrdersLocked;
              return (
                <div key={item.key} className={`hp-znav-group ${open ? 'open' : ''}`}>
                  <button
                    type="button"
                    className={`hp-znav-item ${childActive ? 'has-active' : ''}`}
                    onClick={() => toggleGroup(item.key!)}
                  >
                    <Icon className="hp-znav-ico" />
                    <span className="flex-1 min-w-0 truncate text-left">{item.label}</span>
                    {groupLocked && <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                    <ChevronDown className={`hp-znav-chev ${open ? 'rot' : ''}`} />
                  </button>
                  {open && (
                    <div className="hp-znav-sub">
                      {item.children.map((c) => {
                        const active = c.views.includes(currentView);
                        const locked = c.id === 'api-docs' || c.id === 'api-integration' ? apiDocsLocked : false;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            className={`hp-znav-subitem ${active ? 'active' : ''}`}
                            onClick={() => handleNavClick(c.id)}
                          >
                            <span className="hp-znav-dot" />
                            <span className="flex-1 min-w-0 truncate text-left">{c.label}</span>
                            {locked && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              className="hp-znav-item hp-znav-signout"
              onClick={() => { onClose(); onSignOut(); }}
            >
              <LogOut className="hp-znav-ico" />
              <span className="flex-1 min-w-0 truncate text-left">Sign Out</span>
            </button>
          </nav>
        </div>
      </aside>
    </>
  );
}

const Sidebar = React.memo(SidebarInner);
export default Sidebar;

