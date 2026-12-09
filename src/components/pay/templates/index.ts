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
};

export function isValidTemplateId(id: string | null | undefined): boolean {
  if (!id || id === 'default') return true;
  return Boolean(TEMPLATE_COMPONENTS[id]);
}
