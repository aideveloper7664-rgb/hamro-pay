import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';

export const TEMPLATE_COMPONENTS: Record<
  string,
  React.LazyExoticComponent<React.FC<PaymentFlowShellProps>>
> = {
  'vault-obsidian-gold': React.lazy(() => import('./VaultObsidianGold')),
  'classic-card-midnight-violet': React.lazy(() => import('./ClassicCardMidnightViolet')),
  'bottom-sheet-neo-brutal': React.lazy(() => import('./BottomSheetNeoBrutal')),
  'bento-grid-editorial-ink': React.lazy(() => import('./BentoGridEditorialInk')),
  'hero-overlap-editorial-ink': React.lazy(() => import('./HeroOverlapEditorialInk')),
  'classic-card-neo-brutal': React.lazy(() => import('./ClassicCardNeoBrutal')),
  'tabbed-steps-editorial-ink': React.lazy(() => import('./TabbedStepsEditorialInk')),
  'hero-overlap-cyber-neon': React.lazy(() => import('./HeroOverlapCyberNeon')),
  'classic-card-aurora-glass': React.lazy(() => import('./ClassicCardAuroraGlass')),
  'tabbed-steps-cyber-neon': React.lazy(() => import('./TabbedStepsCyberNeon')),
  'wallet-card-neo-brutal': React.lazy(() => import('./WalletCardNeoBrutal')),
  'bottom-sheet-editorial-ink': React.lazy(() => import('./BottomSheetEditorialInk')),
  'classic-card-editorial-ink': React.lazy(() => import('./ClassicCardEditorialInk')),
  'bento-grid-neo-brutal': React.lazy(() => import('./BentoGridNeoBrutal')),
  'hero-overlap-neo-brutal': React.lazy(() => import('./HeroOverlapNeoBrutal')),
  'wallet-card-editorial-ink': React.lazy(() => import('./WalletCardEditorialInk')),
  'tabbed-steps-neo-brutal': React.lazy(() => import('./TabbedStepsNeoBrutal')),
  'orbit-ring-editorial-ink': React.lazy(() => import('./OrbitRingEditorialInk')),
  'wallet-card-cyber-neon': React.lazy(() => import('./WalletCardCyberNeon')),
  'hero-overlap-sunset-pop': React.lazy(() => import('./HeroOverlapSunsetPop')),
  'ticket-live-status': React.lazy(() => import('./TicketLiveStatus')),
  'ticket-stub-arctic-white': React.lazy(() => import('./TicketStubArcticWhite')),
  'ticket-stub-obsidian-gold': React.lazy(() => import('./TicketStubObsidianGold')),
  'split-panel-ocean-navy': React.lazy(() => import('./SplitPanelOceanNavy')),
  'split-panel-mint-fresh': React.lazy(() => import('./SplitPanelMintFresh')),
  'terminal-cyber-neon': React.lazy(() => import('./TerminalCyberNeon')),
  'terminal-forest-moss': React.lazy(() => import('./TerminalForestMoss')),
  'receipt-editorial-ink': React.lazy(() => import('./ReceiptEditorialInk')),
  'receipt-desert-sand': React.lazy(() => import('./ReceiptDesertSand')),
  'island-aurora-glass': React.lazy(() => import('./IslandAuroraGlass')),
  'island-lavender-cloud': React.lazy(() => import('./IslandLavenderCloud')),
  'timeline-midnight-violet': React.lazy(() => import('./TimelineMidnightViolet')),
  'timeline-rose-quartz': React.lazy(() => import('./TimelineRoseQuartz')),
  'poster-neo-brutal': React.lazy(() => import('./PosterNeoBrutal')),
  'poster-lime-punch': React.lazy(() => import('./PosterLimePunch')),
  'dock-sunset-pop': React.lazy(() => import('./DockSunsetPop')),
  'dock-plum-wine': React.lazy(() => import('./DockPlumWine')),
  'card-stack-candy-pop': React.lazy(() => import('./CardStackCandyPop')),
  'card-stack-coffee-cream': React.lazy(() => import('./CardStackCoffeeCream')),
  'ledger-slate-mono': React.lazy(() => import('./LedgerSlateMono')),
  'ledger-ice-blue': React.lazy(() => import('./LedgerIceBlue')),
};

export function isValidTemplateId(id: string | null | undefined): boolean {
  if (!id || id === 'default') return true;
  return Boolean(TEMPLATE_COMPONENTS[id]);
}
