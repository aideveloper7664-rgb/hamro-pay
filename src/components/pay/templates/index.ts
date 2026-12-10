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

export const ORDER_TEMPLATE_IDS = new Set([
  'vault-obsidian-gold',
  'classic-card-midnight-violet',
  'bottom-sheet-neo-brutal',
  'bento-grid-editorial-ink',
  'hero-overlap-editorial-ink',
  'classic-card-neo-brutal',
  'tabbed-steps-editorial-ink',
  'hero-overlap-cyber-neon',
  'classic-card-aurora-glass',
  'tabbed-steps-cyber-neon',
  'wallet-card-neo-brutal',
  'bottom-sheet-editorial-ink',
  'classic-card-editorial-ink',
  'bento-grid-neo-brutal',
  'hero-overlap-neo-brutal',
  'wallet-card-editorial-ink',
  'tabbed-steps-neo-brutal',
  'orbit-ring-editorial-ink',
  'wallet-card-cyber-neon',
  'hero-overlap-sunset-pop',
  'ticket-live-status',
]);

export const LINK_TEMPLATE_IDS = new Set([
  'ticket-stub-arctic-white',
  'ticket-stub-obsidian-gold',
  'split-panel-ocean-navy',
  'split-panel-mint-fresh',
  'terminal-cyber-neon',
  'terminal-forest-moss',
  'receipt-editorial-ink',
  'receipt-desert-sand',
  'island-aurora-glass',
  'island-lavender-cloud',
  'timeline-midnight-violet',
  'timeline-rose-quartz',
  'poster-neo-brutal',
  'poster-lime-punch',
  'dock-sunset-pop',
  'dock-plum-wine',
  'card-stack-candy-pop',
  'card-stack-coffee-cream',
  'ledger-slate-mono',
  'ledger-ice-blue',
]);

export function isValidTemplateId(
  id: string | null | undefined,
  scope?: 'order' | 'link'
): boolean {
  if (!id || id === 'default') return true;
  if (scope === 'order') return ORDER_TEMPLATE_IDS.has(id);
  if (scope === 'link') return LINK_TEMPLATE_IDS.has(id);
  return Boolean(TEMPLATE_COMPONENTS[id]);
}
