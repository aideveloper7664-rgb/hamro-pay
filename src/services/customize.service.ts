import { apiCall, API_URL, getApiAuthHeaders } from './api';

export interface ThemePreview {
  bg: string;
  base: string;
  surface: string;
  text: string;
  accent: string;
  accent2: string;
  on_accent: string;
}

export interface ThemeItem {
  id: string;
  name: string;
  group: 'Dark' | 'Gradient' | 'Light';
  mode: 'dark' | 'light';
  preview: ThemePreview;
}

export interface ShapeItem {
  id: 'sharp' | 'round' | 'pill';
  name: string;
}

export interface FontItem {
  id: 'modern' | 'classic' | 'mono' | 'rounded';
  name: string;
  stack: string;
}

export interface TemplateItem {
  id: string;
  no: string;
  name: string;
  layout: string;
  style: string;
  is_new: boolean;
  free: boolean;
}

export type CustomizeScope = 'order' | 'link';

export const TEMPLATE_FALLBACK_ORDER: TemplateItem[] = [
  { id: 'default', no: '—', name: 'Hamro Classic', layout: 'Classic', style: 'Custom Theme', is_new: false, free: true },
  { id: 'ticket-live-status', no: '97', name: 'Ticket · Live Status', layout: 'Ticket', style: 'Live Status', is_new: true, free: true },
  { id: 'vault-obsidian-gold', no: '00', name: 'Vault · Obsidian Gold', layout: 'Vault', style: 'Obsidian Gold', is_new: true, free: true },
  { id: 'classic-card-midnight-violet', no: '01', name: 'Classic Card · Midnight Violet', layout: 'Classic Card', style: 'Midnight Violet', is_new: false, free: true },
  { id: 'bottom-sheet-neo-brutal', no: '03', name: 'Bottom Sheet · Neo Brutal', layout: 'Bottom Sheet', style: 'Neo Brutal', is_new: false, free: true },
  { id: 'bento-grid-editorial-ink', no: '07', name: 'Bento Grid · Editorial Ink', layout: 'Bento Grid', style: 'Editorial Ink', is_new: false, free: true },
  { id: 'hero-overlap-editorial-ink', no: '16', name: 'Hero Overlap · Editorial Ink', layout: 'Hero Overlap', style: 'Editorial Ink', is_new: false, free: true },
  { id: 'classic-card-neo-brutal', no: '21', name: 'Classic Card · Neo Brutal', layout: 'Classic Card', style: 'Neo Brutal', is_new: false, free: true },
  { id: 'tabbed-steps-editorial-ink', no: '25', name: 'Tabbed Steps · Editorial Ink', layout: 'Tabbed Steps', style: 'Editorial Ink', is_new: false, free: true },
  { id: 'hero-overlap-cyber-neon', no: '26', name: 'Hero Overlap · Cyber Neon', layout: 'Hero Overlap', style: 'Cyber Neon', is_new: false, free: true },
  { id: 'classic-card-aurora-glass', no: '31', name: 'Classic Card · Aurora Glass', layout: 'Classic Card', style: 'Aurora Glass', is_new: false, free: true },
  { id: 'tabbed-steps-cyber-neon', no: '35', name: 'Tabbed Steps · Cyber Neon', layout: 'Tabbed Steps', style: 'Cyber Neon', is_new: false, free: true },
  { id: 'wallet-card-neo-brutal', no: '40', name: 'Wallet Card · Neo Brutal', layout: 'Wallet Card', style: 'Neo Brutal', is_new: false, free: true },
  { id: 'bottom-sheet-editorial-ink', no: '43', name: 'Bottom Sheet · Editorial Ink', layout: 'Bottom Sheet', style: 'Editorial Ink', is_new: false, free: true },
  { id: 'classic-card-editorial-ink', no: '61', name: 'Classic Card · Editorial Ink', layout: 'Classic Card', style: 'Editorial Ink', is_new: false, free: true },
  { id: 'bento-grid-neo-brutal', no: '67', name: 'Bento Grid · Neo Brutal', layout: 'Bento Grid', style: 'Neo Brutal', is_new: false, free: true },
  { id: 'hero-overlap-neo-brutal', no: '76', name: 'Hero Overlap · Neo Brutal', layout: 'Hero Overlap', style: 'Neo Brutal', is_new: false, free: true },
  { id: 'wallet-card-editorial-ink', no: '80', name: 'Wallet Card · Editorial Ink', layout: 'Wallet Card', style: 'Editorial Ink', is_new: false, free: true },
  { id: 'tabbed-steps-neo-brutal', no: '85', name: 'Tabbed Steps · Neo Brutal', layout: 'Tabbed Steps', style: 'Neo Brutal', is_new: false, free: true },
  { id: 'orbit-ring-editorial-ink', no: '89', name: 'Orbit Ring · Editorial Ink', layout: 'Orbit Ring', style: 'Editorial Ink', is_new: false, free: true },
  { id: 'wallet-card-cyber-neon', no: '90', name: 'Wallet Card · Cyber Neon', layout: 'Wallet Card', style: 'Cyber Neon', is_new: false, free: true },
  { id: 'hero-overlap-sunset-pop', no: '96', name: 'Hero Overlap · Sunset Pop', layout: 'Hero Overlap', style: 'Sunset Pop', is_new: false, free: true },
];

export const TEMPLATE_FALLBACK_LINK: TemplateItem[] = [
  { id: 'default', no: '—', name: 'Hamro Classic', layout: 'Classic', style: 'Custom Theme', is_new: false, free: true },
  { id: 'ticket-stub-arctic-white', no: '101', name: 'Ticket Stub · Arctic White', layout: 'Ticket Stub', style: 'Arctic White', is_new: true, free: true },
  { id: 'ticket-stub-obsidian-gold', no: '102', name: 'Ticket Stub · Obsidian Gold', layout: 'Ticket Stub', style: 'Obsidian Gold', is_new: true, free: true },
  { id: 'split-panel-ocean-navy', no: '103', name: 'Split Panel · Ocean Navy', layout: 'Split Panel', style: 'Ocean Navy', is_new: true, free: true },
  { id: 'split-panel-mint-fresh', no: '104', name: 'Split Panel · Mint Fresh', layout: 'Split Panel', style: 'Mint Fresh', is_new: true, free: true },
  { id: 'terminal-cyber-neon', no: '105', name: 'Terminal · Cyber Neon', layout: 'Terminal', style: 'Cyber Neon', is_new: true, free: true },
  { id: 'terminal-forest-moss', no: '106', name: 'Terminal · Forest Moss', layout: 'Terminal', style: 'Forest Moss', is_new: true, free: true },
  { id: 'receipt-editorial-ink', no: '107', name: 'Receipt · Editorial Ink', layout: 'Receipt', style: 'Editorial Ink', is_new: true, free: true },
  { id: 'receipt-desert-sand', no: '108', name: 'Receipt · Desert Sand', layout: 'Receipt', style: 'Desert Sand', is_new: true, free: true },
  { id: 'island-aurora-glass', no: '109', name: 'Island · Aurora Glass', layout: 'Island', style: 'Aurora Glass', is_new: true, free: true },
  { id: 'island-lavender-cloud', no: '110', name: 'Island · Lavender Cloud', layout: 'Island', style: 'Lavender Cloud', is_new: true, free: true },
  { id: 'timeline-midnight-violet', no: '111', name: 'Timeline · Midnight Violet', layout: 'Timeline', style: 'Midnight Violet', is_new: true, free: true },
  { id: 'timeline-rose-quartz', no: '112', name: 'Timeline · Rose Quartz', layout: 'Timeline', style: 'Rose Quartz', is_new: true, free: true },
  { id: 'poster-neo-brutal', no: '113', name: 'Poster · Neo Brutal', layout: 'Poster', style: 'Neo Brutal', is_new: true, free: true },
  { id: 'poster-lime-punch', no: '114', name: 'Poster · Lime Punch', layout: 'Poster', style: 'Lime Punch', is_new: true, free: true },
  { id: 'dock-sunset-pop', no: '115', name: 'Dock · Sunset Pop', layout: 'Dock', style: 'Sunset Pop', is_new: true, free: true },
  { id: 'dock-plum-wine', no: '116', name: 'Dock · Plum Wine', layout: 'Dock', style: 'Plum Wine', is_new: true, free: true },
  { id: 'card-stack-candy-pop', no: '117', name: 'Card Stack · Candy Pop', layout: 'Card Stack', style: 'Candy Pop', is_new: true, free: true },
  { id: 'card-stack-coffee-cream', no: '118', name: 'Card Stack · Coffee Cream', layout: 'Card Stack', style: 'Coffee Cream', is_new: true, free: true },
  { id: 'ledger-slate-mono', no: '119', name: 'Ledger · Slate Mono', layout: 'Ledger', style: 'Slate Mono', is_new: true, free: true },
  { id: 'ledger-ice-blue', no: '120', name: 'Ledger · Ice Blue', layout: 'Ledger', style: 'Ice Blue', is_new: true, free: true },
];

export const getFallbackTemplatesForScope = (scope: CustomizeScope = 'order'): TemplateItem[] =>
  scope === 'link' ? TEMPLATE_FALLBACK_LINK : TEMPLATE_FALLBACK_ORDER;

export const TEMPLATE_FALLBACK: TemplateItem[] = TEMPLATE_FALLBACK_ORDER;

export interface CustomizeThemesCatalog {
  themes: ThemeItem[];
  templates: TemplateItem[];
  shapes: ShapeItem[];
  fonts: FontItem[];
  layouts: { id: string; name: string; hint?: string }[];
  patterns: { id: string; name: string }[];
  buttons: { id: string; name: string }[];
  accent_presets: string[];
  limits: {
    brand_name: number;
    logo_url: number;
    footer: number;
    title: number;
    success_msg: number;
    support: number;
  };
  defaults: {
    theme: string;
    template?: string;
    shape: string;
    font: string;
    layout: string;
    pattern: string;
    button: string;
  };
}

export interface CustomizeAccessInfo {
  custom_pages: boolean;
  qr_theme: boolean;
  branding: boolean;
  templates: boolean;
  plan?: string;
}

export interface BrandingVars {
  '--hp-bg': string;
  '--hp-bg-base': string;
  '--hp-surface': string;
  '--hp-surface-2': string;
  '--hp-border': string;
  '--hp-text': string;
  '--hp-muted': string;
  '--hp-accent': string;
  '--hp-accent-2': string;
  '--hp-on-accent': string;
  '--hp-grad': string;
  '--hp-glow': string;
  '--hp-accent-soft': string;
  '--hp-ok': string;
  '--hp-warn': string;
  '--hp-bad': string;
  '--hp-radius': string;
  '--hp-radius-sm': string;
  '--hp-radius-btn': string;
  '--hp-font': string;
  [key: string]: string;
}

export interface BrandingObject {
  template?: string;
  template_name?: string;
  template_layout?: string;
  template_style?: string;
  theme_id?: string;
  theme_name?: string;
  mode: 'dark' | 'light';
  custom_color: string | null;
  brand_name: string;
  logo_url: string | null;
  footer: string | null;
  shape?: string;
  font?: string;
  layout?: string;
  pattern?: string;
  button?: string;
  title?: string | null;
  success_msg?: string | null;
  support?: string | null;
  powered_by: string;
  hide_branding?: boolean;
  vars: BrandingVars;
}

export interface CustomizeSettings {
  template: string;
  theme: string;
  color: string | null;
  brand_name: string | null;
  logo_url: string | null;
  footer: string | null;
  shape: 'sharp' | 'round' | 'pill' | string;
  font: 'modern' | 'classic' | 'mono' | 'rounded' | string;
  layout: 'classic' | 'split' | 'minimal' | string;
  pattern: 'none' | 'dots' | 'grid' | 'diagonal' | 'glow' | string;
  button: 'gradient' | 'solid' | 'outline' | 'glow' | string;
  title: string | null;
  success_msg: string | null;
  support: string | null;
}

export const DEFAULT_SETTINGS: CustomizeSettings = {
  template: 'default',
  theme: 'default', color: null, brand_name: null, logo_url: null, footer: null,
  shape: 'round', font: 'modern', layout: 'classic', pattern: 'none', button: 'gradient',
  title: null, success_msg: null, support: null
};

// Fills new fields for older backend responses (before migration 004 / 005)
export const normalizeSettings = (s: Partial<CustomizeSettings> | null | undefined): CustomizeSettings => ({
  ...DEFAULT_SETTINGS,
  ...(s || {}),
  template: s?.template || 'default',
  color: s?.color || null, brand_name: s?.brand_name || null, logo_url: s?.logo_url || null, footer: s?.footer || null,
  title: s?.title || null, success_msg: s?.success_msg || null, support: s?.support || null
});

export const DEFAULT_BRANDING: BrandingObject = {
  template: 'default',
  template_name: 'Hamro Classic',
  template_layout: 'Classic',
  template_style: 'Custom Theme',
  theme_id: 'default',
  theme_name: 'Crimson Night',
  mode: 'dark',
  custom_color: null,
  brand_name: '',
  logo_url: null,
  footer: null,
  shape: 'round',
  font: 'modern',
  powered_by: 'Hamro Pay',
  vars: {
    '--hp-bg': 'radial-gradient(ellipse at top, #2a0a14 0%, #0b0508 62%)',
    '--hp-bg-base': '#0b0508',
    '--hp-surface': '#150a0e',
    '--hp-surface-2': '#1e0f15',
    '--hp-border': '#3a1522',
    '--hp-text': '#fff4f6',
    '--hp-muted': '#c9a3ae',
    '--hp-accent': '#ff2d55',
    '--hp-accent-2': '#be123c',
    '--hp-on-accent': '#ffffff',
    '--hp-grad': 'linear-gradient(135deg, #ff2d55, #be123c)',
    '--hp-glow': 'rgba(255, 45, 85, 0.35)',
    '--hp-accent-soft': 'rgba(255, 45, 85, 0.14)',
    '--hp-ok': '#34d399',
    '--hp-warn': '#fbbf24',
    '--hp-bad': '#fb7185',
    '--hp-radius': '20px',
    '--hp-radius-sm': '12px',
    '--hp-radius-btn': '12px',
    '--hp-font': "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
  }
};

const cachedCatalog: Partial<Record<CustomizeScope, CustomizeThemesCatalog>> = {};
const catalogPromise: Partial<Record<CustomizeScope, Promise<CustomizeThemesCatalog>>> = {};

export const getCustomizeThemes = async (
  scope: CustomizeScope = 'order'
): Promise<CustomizeThemesCatalog> => {
  const existingCache = cachedCatalog[scope];
  if (existingCache) return existingCache;
  const existingPromise = catalogPromise[scope];
  if (existingPromise) return existingPromise;

  const fallbackTemplates = getFallbackTemplatesForScope(scope);

  const promise = (async () => {
    try {
      const res = await fetch(`${API_URL}/api/customize/themes?scope=${encodeURIComponent(scope)}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`Failed to load themes (HTTP ${res.status})`);
      }
      const json = await res.json();
      const raw = json?.data || json;
      const catalogData: CustomizeThemesCatalog = {
        ...raw,
        templates:
          Array.isArray(raw?.templates) && raw.templates.length > 0
            ? raw.templates
            : fallbackTemplates,
        defaults: {
          template: 'default',
          ...(raw?.defaults || {}),
        },
      };
      cachedCatalog[scope] = catalogData;
      return catalogData;
    } finally {
      delete catalogPromise[scope];
    }
  })();

  catalogPromise[scope] = promise;
  return promise;
};

export const getCustomizeConfig = async (
  scope: CustomizeScope = 'order'
): Promise<{
  scope: CustomizeScope;
  settings: CustomizeSettings;
  branding: BrandingObject;
  access?: CustomizeAccessInfo;
}> => {
  const data = await apiCall(`/api/customize?scope=${encodeURIComponent(scope)}`);
  const settings = normalizeSettings(data.settings);
  const branding: BrandingObject = {
    ...(data.branding || DEFAULT_BRANDING),
    template: data.branding?.template || settings.template || 'default',
  };
  const access: CustomizeAccessInfo | undefined = data.access
    ? {
        custom_pages: Boolean(data.access.custom_pages),
        qr_theme: Boolean(data.access.qr_theme),
        branding: Boolean(data.access.branding),
        templates: data.access.templates ?? true,
        plan: data.access.plan,
      }
    : undefined;
  return { scope, settings, branding, access };
};

export const updateCustomizeConfig = async (
  draft: Partial<CustomizeSettings>,
  scope: CustomizeScope = 'order'
): Promise<{
  scope: CustomizeScope;
  settings: CustomizeSettings;
  branding: BrandingObject;
  access?: CustomizeAccessInfo;
}> => {
  const data = await apiCall(`/api/customize?scope=${encodeURIComponent(scope)}`, 'PUT', draft);
  const settings = normalizeSettings(data.settings);
  const branding: BrandingObject = {
    ...(data.branding || DEFAULT_BRANDING),
    template: data.branding?.template || settings.template || 'default',
  };
  return {
    scope,
    settings,
    branding,
    access: data.access
      ? {
          custom_pages: Boolean(data.access.custom_pages),
          qr_theme: Boolean(data.access.qr_theme),
          branding: Boolean(data.access.branding),
          templates: data.access.templates ?? true,
          plan: data.access.plan,
        }
      : undefined,
  };
};

const activePreviewAbort: Partial<Record<CustomizeScope, AbortController>> = {};

export const previewCustomizeConfig = async (
  draft: CustomizeSettings,
  scope: CustomizeScope = 'order'
): Promise<BrandingObject> => {
  const prevAbort = activePreviewAbort[scope];
  if (prevAbort) {
    prevAbort.abort();
  }
  const controller = new AbortController();
  activePreviewAbort[scope] = controller;

  try {
    const res = await fetch(`${API_URL}/api/customize/preview?scope=${encodeURIComponent(scope)}`, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...getApiAuthHeaders() },
      body: JSON.stringify(draft),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Preview failed (HTTP ${res.status})`);
    }

    const json = await res.json();
    const b = json?.data?.branding || json?.branding || json;
    return {
      ...b,
      template: b?.template || draft.template || 'default',
    };
  } finally {
    if (activePreviewAbort[scope] === controller) {
      delete activePreviewAbort[scope];
    }
  }
};

export const resetCustomizeConfig = async (
  scope: CustomizeScope = 'order'
): Promise<{ scope: CustomizeScope; settings: CustomizeSettings; branding: BrandingObject }> => {
  const data = await apiCall(`/api/customize/reset?scope=${encodeURIComponent(scope)}`, 'POST');
  const settings = normalizeSettings(data.settings);
  return {
    scope,
    settings,
    branding: {
      ...(data.branding || DEFAULT_BRANDING),
      template: data.branding?.template || settings.template || 'default',
    },
  };
};
