import { apiCall, API_URL, getApiAuthHeaders } from './api';

export interface ThemePreview {
  bg: string;
  base: string;
  surface: string;
  text: string;
  accent: string;
  accent2: string;
  on_accent: string;
  muted?: string;
  border?: string;
}

export interface ThemeItem {
  id: string;
  name: string;
  group: string;
  mode: 'dark' | 'light';
  base?: string;
  bg?: string;
  surface?: string;
  text?: string;
  accent?: string;
  accent2?: string;
  on_accent?: string;
  preview: ThemePreview;
}

export interface ShapeItem {
  id: 'sharp' | 'round' | 'pill' | string;
  name: string;
}

export interface FontItem {
  id: 'modern' | 'classic' | 'mono' | 'rounded' | string;
  name: string;
  stack: string;
}

export interface LayoutItem {
  id: 'classic' | 'split' | 'minimal' | string;
  name: string;
  hint?: string;
  description?: string;
}

export interface PatternItem {
  id: 'none' | 'dots' | 'grid' | 'diagonal' | 'glow' | string;
  name: string;
}

export interface ButtonStyleItem {
  id: 'gradient' | 'solid' | 'outline' | 'glow' | string;
  name: string;
}

export interface CustomizeAccess {
  custom_pages: boolean;
  qr_theme: boolean;
  branding: boolean;
  plan?: string;
}

export interface CustomizeThemesCatalog {
  themes: ThemeItem[];
  shapes: ShapeItem[];
  fonts: FontItem[];
  layouts: LayoutItem[];
  patterns: PatternItem[];
  buttons: ButtonStyleItem[];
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
    shape: string;
    font: string;
    layout?: string;
    pattern?: string;
    button?: string;
  };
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
  '--hp-pattern'?: string;
  '--hp-pattern-size'?: string;
  '--hp-btn-bg'?: string;
  '--hp-btn-color'?: string;
  '--hp-btn-border'?: string;
  '--hp-btn-shadow'?: string;
  [key: string]: string | undefined;
}

export interface BrandingObject {
  theme_id?: string;
  theme_name?: string;
  mode: 'dark' | 'light';
  custom_color: string | null;
  brand_name: string;
  logo_url: string | null;
  footer: string | null;
  title?: string | null;
  success_msg?: string | null;
  support?: string | null;
  shape?: string;
  font?: string;
  layout?: 'classic' | 'split' | 'minimal' | string;
  pattern?: 'none' | 'dots' | 'grid' | 'diagonal' | 'glow' | string;
  button?: 'gradient' | 'solid' | 'outline' | 'glow' | string;
  powered_by: string;
  hide_branding?: boolean;
  vars: BrandingVars;
}

export interface CustomizeSettings {
  theme: string;
  color: string | null;
  brand_name: string | null;
  logo_url: string | null;
  footer: string | null;
  title: string | null;
  success_msg: string | null;
  support: string | null;
  shape: 'sharp' | 'round' | 'pill' | string;
  font: 'modern' | 'classic' | 'mono' | 'rounded' | string;
  layout: 'classic' | 'split' | 'minimal' | string;
  pattern: 'none' | 'dots' | 'grid' | 'diagonal' | 'glow' | string;
  button: 'gradient' | 'solid' | 'outline' | 'glow' | string;
  hide_branding?: boolean;
}

export const FALLBACK_LAYOUTS: LayoutItem[] = [
  { id: 'classic', name: 'Classic', hint: 'Header hero with stacked QR & UTR cards' },
  { id: 'split', name: 'Split', hint: 'Two columns on desktop: QR left, timer & UTR right' },
  { id: 'minimal', name: 'Minimal', hint: 'Clean focused card with amount & QR only' },
];

export const FALLBACK_PATTERNS: PatternItem[] = [
  { id: 'none', name: 'None' },
  { id: 'dots', name: 'Dots' },
  { id: 'grid', name: 'Grid' },
  { id: 'diagonal', name: 'Diagonal' },
  { id: 'glow', name: 'Glow' },
];

export const FALLBACK_BUTTONS: ButtonStyleItem[] = [
  { id: 'gradient', name: 'Gradient' },
  { id: 'solid', name: 'Solid' },
  { id: 'outline', name: 'Outline' },
  { id: 'glow', name: 'Glow' },
];

export const FALLBACK_SHAPES: ShapeItem[] = [
  { id: 'sharp', name: 'Sharp' },
  { id: 'round', name: 'Rounded' },
  { id: 'pill', name: 'Pill' },
];

export const FALLBACK_FONTS: FontItem[] = [
  { id: 'modern', name: 'Modern', stack: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  { id: 'classic', name: 'Classic', stack: "Georgia, 'Times New Roman', serif" },
  { id: 'mono', name: 'Mono', stack: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace" },
  { id: 'rounded', name: 'Rounded', stack: "ui-rounded, 'Nunito', 'Varela Round', system-ui, sans-serif" },
];

export const DEFAULT_BRANDING: BrandingObject = {
  theme_id: 'default',
  theme_name: 'Crimson Night',
  mode: 'dark',
  custom_color: null,
  brand_name: '',
  logo_url: null,
  footer: null,
  title: null,
  success_msg: null,
  support: null,
  shape: 'round',
  font: 'modern',
  layout: 'classic',
  pattern: 'none',
  button: 'gradient',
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
    '--hp-font': "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    '--hp-pattern': 'none',
    '--hp-pattern-size': 'auto',
    '--hp-btn-bg': 'linear-gradient(135deg, #ff2d55, #be123c)',
    '--hp-btn-color': '#ffffff',
    '--hp-btn-border': 'none',
    '--hp-btn-shadow': '0 6px 18px rgba(255, 45, 85, 0.35)',
  },
};

const normalizeThemeItem = (raw: any): ThemeItem => {
  const p = raw?.preview || {};
  const bg = p.bg || raw?.bg || raw?.base || '#0b0508';
  const base = p.base || raw?.base || '#0b0508';
  const surface = p.surface || raw?.surface || '#150a0e';
  const text = p.text || raw?.text || (raw?.mode === 'light' ? '#0f172a' : '#fff4f6');
  const accent = p.accent || raw?.accent || '#ff2d55';
  const accent2 = p.accent2 || raw?.accent2 || accent;
  const on_accent = p.on_accent || raw?.on_accent || '#ffffff';

  return {
    id: String(raw?.id || 'default'),
    name: String(raw?.name || raw?.id || 'Theme'),
    group: String(raw?.group || (raw?.mode === 'light' ? 'Light' : 'Dark')),
    mode: raw?.mode === 'light' ? 'light' : 'dark',
    base,
    bg,
    surface,
    text,
    accent,
    accent2,
    on_accent,
    preview: {
      bg,
      base,
      surface,
      text,
      accent,
      accent2,
      on_accent,
      muted: p.muted || raw?.muted,
      border: p.border || raw?.border,
    },
  };
};

export const normalizeSettings = (raw: any, defaults?: CustomizeThemesCatalog['defaults']): CustomizeSettings => ({
  theme: raw?.theme || defaults?.theme || 'default',
  color: raw?.color || null,
  brand_name: raw?.brand_name ?? null,
  logo_url: raw?.logo_url ?? null,
  footer: raw?.footer ?? null,
  title: raw?.title ?? null,
  success_msg: raw?.success_msg ?? null,
  support: raw?.support ?? null,
  shape: raw?.shape || defaults?.shape || 'round',
  font: raw?.font || defaults?.font || 'modern',
  layout: raw?.layout || defaults?.layout || 'classic',
  pattern: raw?.pattern || defaults?.pattern || 'none',
  button: raw?.button || defaults?.button || 'gradient',
  hide_branding: Boolean(raw?.hide_branding),
});

const parseHex = (hex: string): [number, number, number] | null => {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
};

const darkenHex = (hex: string, factor = 0.72): string => {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(rgb[0] * factor)}${toHex(rgb[1] * factor)}${toHex(rgb[2] * factor)}`;
};

const getContrastColor = (hex: string): string => {
  const rgb = parseHex(hex);
  if (!rgb) return '#ffffff';
  const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return lum > 0.62 ? '#0f172a' : '#ffffff';
};

const hexAlpha = (hex: string, alpha: number): string => {
  const rgb = parseHex(hex);
  if (!rgb) return `rgba(255, 45, 85, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
};

export const buildLocalBrandingPreview = (
  draft: CustomizeSettings,
  catalog: CustomizeThemesCatalog | null,
  baseBranding?: BrandingObject
): BrandingObject => {
  const matchedTheme = catalog?.themes?.find((t) => t.id === draft.theme);
  const p = matchedTheme?.preview;

  const mode: 'dark' | 'light' = matchedTheme?.mode || baseBranding?.mode || 'dark';
  const validCustomColor =
    draft.color && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(draft.color.trim())
      ? draft.color.trim()
      : null;

  const accent = validCustomColor || p?.accent || baseBranding?.vars?.['--hp-accent'] || '#ff2d55';
  const accent2 = validCustomColor
    ? darkenHex(validCustomColor, 0.74)
    : p?.accent2 || baseBranding?.vars?.['--hp-accent-2'] || '#be123c';
  const onAccent = validCustomColor
    ? getContrastColor(validCustomColor)
    : p?.on_accent || baseBranding?.vars?.['--hp-on-accent'] || '#ffffff';

  const bg = p?.bg || baseBranding?.vars?.['--hp-bg'] || '#0b0508';
  const bgBase = p?.base || baseBranding?.vars?.['--hp-bg-base'] || '#0b0508';
  const surface = p?.surface || baseBranding?.vars?.['--hp-surface'] || '#150a0e';
  const text = p?.text || baseBranding?.vars?.['--hp-text'] || (mode === 'light' ? '#0f172a' : '#fff4f6');
  const muted =
    p?.muted ||
    (mode === 'light' ? 'rgba(15, 23, 42, 0.62)' : 'rgba(255, 244, 246, 0.65)');
  const surface2 =
    mode === 'light' ? 'rgba(15, 23, 42, 0.04)' : 'rgba(255, 255, 255, 0.05)';
  const border =
    p?.border ||
    (mode === 'light' ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.12)');

  const grad = `linear-gradient(135deg, ${accent}, ${accent2})`;
  const glow = hexAlpha(accent, 0.38);
  const accentSoft = hexAlpha(accent, 0.14);

  const shapeMap: Record<string, { r: string; sm: string; btn: string }> = {
    sharp: { r: '4px', sm: '2px', btn: '4px' },
    round: { r: '18px', sm: '12px', btn: '12px' },
    pill: { r: '24px', sm: '14px', btn: '999px' },
  };
  const radii = shapeMap[draft.shape] || shapeMap.round;

  const fontStack =
    catalog?.fonts?.find((f) => f.id === draft.font)?.stack ||
    FALLBACK_FONTS.find((f) => f.id === draft.font)?.stack ||
    DEFAULT_BRANDING.vars['--hp-font'];

  const patternColor = mode === 'light' ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';
  let patternBg = 'none';
  let patternSize = 'auto';
  switch (draft.pattern) {
    case 'dots':
      patternBg = `radial-gradient(${patternColor} 1.25px, transparent 1.25px)`;
      patternSize = '18px 18px';
      break;
    case 'grid':
      patternBg = `linear-gradient(${patternColor} 1px, transparent 1px), linear-gradient(90deg, ${patternColor} 1px, transparent 1px)`;
      patternSize = '24px 24px';
      break;
    case 'diagonal':
      patternBg = `repeating-linear-gradient(135deg, ${patternColor} 0, ${patternColor} 1px, transparent 1px, transparent 14px)`;
      patternSize = 'auto';
      break;
    case 'glow':
      patternBg = `radial-gradient(circle at 20% 20%, ${hexAlpha(accent, 0.22)}, transparent 45%), radial-gradient(circle at 80% 80%, ${hexAlpha(accent2, 0.18)}, transparent 45%)`;
      patternSize = '100% 100%';
      break;
    default:
      patternBg = 'none';
      patternSize = 'auto';
      break;
  }

  let btnBg = grad;
  let btnColor = onAccent;
  let btnBorder = 'none';
  let btnShadow = `0 6px 18px ${glow}`;
  switch (draft.button) {
    case 'solid':
      btnBg = accent;
      btnColor = onAccent;
      btnBorder = 'none';
      btnShadow = `0 4px 12px ${hexAlpha(accent, 0.25)}`;
      break;
    case 'outline':
      btnBg = 'transparent';
      btnColor = accent;
      btnBorder = `1.5px solid ${accent}`;
      btnShadow = 'none';
      break;
    case 'glow':
      btnBg = grad;
      btnColor = onAccent;
      btnBorder = `1px solid ${hexAlpha('#ffffff', 0.22)}`;
      btnShadow = `0 0 22px ${hexAlpha(accent, 0.62)}, 0 6px 16px ${glow}`;
      break;
    default:
      break;
  }

  return {
    theme_id: draft.theme,
    theme_name: matchedTheme?.name || baseBranding?.theme_name || draft.theme,
    mode,
    custom_color: validCustomColor,
    brand_name: draft.brand_name || '',
    logo_url: draft.logo_url || null,
    footer: draft.footer || null,
    title: draft.title || null,
    success_msg: draft.success_msg || null,
    support: draft.support || null,
    shape: draft.shape,
    font: draft.font,
    layout: draft.layout,
    pattern: draft.pattern,
    button: draft.button,
    powered_by: baseBranding?.powered_by || 'Hamro Pay',
    hide_branding: Boolean(draft.hide_branding),
    vars: {
      ...(baseBranding?.vars || DEFAULT_BRANDING.vars),
      '--hp-bg': bg,
      '--hp-bg-base': bgBase,
      '--hp-surface': surface,
      '--hp-surface-2': surface2,
      '--hp-border': border,
      '--hp-text': text,
      '--hp-muted': muted,
      '--hp-accent': accent,
      '--hp-accent-2': accent2,
      '--hp-on-accent': onAccent,
      '--hp-grad': grad,
      '--hp-glow': glow,
      '--hp-accent-soft': accentSoft,
      '--hp-radius': radii.r,
      '--hp-radius-sm': radii.sm,
      '--hp-radius-btn': radii.btn,
      '--hp-font': fontStack,
      '--hp-pattern': patternBg,
      '--hp-pattern-size': patternSize,
      '--hp-btn-bg': btnBg,
      '--hp-btn-color': btnColor,
      '--hp-btn-border': btnBorder,
      '--hp-btn-shadow': btnShadow,
    },
  };
};

let cachedCatalog: CustomizeThemesCatalog | null = null;
let catalogPromise: Promise<CustomizeThemesCatalog> | null = null;

export const getCustomizeThemes = async (): Promise<CustomizeThemesCatalog> => {
  if (cachedCatalog) return cachedCatalog;
  if (catalogPromise) return catalogPromise;

  catalogPromise = (async () => {
    try {
      const res = await fetch(`${API_URL}/api/customize/themes`, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Failed to load themes (HTTP ${res.status})`);
      }
      const json = await res.json();
      const raw = json?.data || json || {};

      const catalogData: CustomizeThemesCatalog = {
        themes: Array.isArray(raw.themes) ? raw.themes.map(normalizeThemeItem) : [],
        shapes: Array.isArray(raw.shapes) && raw.shapes.length > 0 ? raw.shapes : FALLBACK_SHAPES,
        fonts: Array.isArray(raw.fonts) && raw.fonts.length > 0 ? raw.fonts : FALLBACK_FONTS,
        layouts: Array.isArray(raw.layouts) && raw.layouts.length > 0 ? raw.layouts : FALLBACK_LAYOUTS,
        patterns: Array.isArray(raw.patterns) && raw.patterns.length > 0 ? raw.patterns : FALLBACK_PATTERNS,
        buttons: Array.isArray(raw.buttons) && raw.buttons.length > 0 ? raw.buttons : FALLBACK_BUTTONS,
        accent_presets: Array.isArray(raw.accent_presets) && raw.accent_presets.length > 0
          ? raw.accent_presets
          : ['#ff2d55', '#f97316', '#fbbf24', '#84cc16', '#10b981', '#14b8a6', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#ec4899'],
        limits: {
          brand_name: Number(raw?.limits?.brand_name) || 40,
          logo_url: Number(raw?.limits?.logo_url) || 500,
          footer: Number(raw?.limits?.footer) || 120,
          title: Number(raw?.limits?.title) || 40,
          success_msg: Number(raw?.limits?.success_msg) || 80,
          support: Number(raw?.limits?.support) || 60,
        },
        defaults: {
          theme: raw?.defaults?.theme || 'default',
          shape: raw?.defaults?.shape || 'round',
          font: raw?.defaults?.font || 'modern',
          layout: raw?.defaults?.layout || 'classic',
          pattern: raw?.defaults?.pattern || 'none',
          button: raw?.defaults?.button || 'gradient',
        },
      };

      cachedCatalog = catalogData;
      return catalogData;
    } finally {
      catalogPromise = null;
    }
  })();

  return catalogPromise;
};

export const getCustomizeConfig = async (): Promise<{
  settings: CustomizeSettings;
  branding: BrandingObject;
  access?: CustomizeAccess;
}> => {
  const data = await apiCall('/api/customize');
  return {
    settings: normalizeSettings(data.settings),
    branding: data.branding,
    access: data.access,
  };
};

export const updateCustomizeConfig = async (
  draft: Partial<CustomizeSettings>
): Promise<{ settings: CustomizeSettings; branding: BrandingObject; access?: CustomizeAccess }> => {
  const data = await apiCall('/api/customize', 'PUT', draft);
  return {
    settings: normalizeSettings(data.settings),
    branding: data.branding,
    access: data.access,
  };
};

let activePreviewAbort: AbortController | null = null;

export const previewCustomizeConfig = async (
  draft: Partial<CustomizeSettings>
): Promise<BrandingObject> => {
  if (activePreviewAbort) {
    activePreviewAbort.abort();
  }
  const controller = new AbortController();
  activePreviewAbort = controller;

  try {
    const authHeaders = getApiAuthHeaders();
    const res = await fetch(`${API_URL}/api/customize/preview`, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify(draft),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Preview failed (HTTP ${res.status})`);
    }

    const json = await res.json();
    return json?.data?.branding || json?.branding || json;
  } finally {
    if (activePreviewAbort === controller) {
      activePreviewAbort = null;
    }
  }
};

export const resetCustomizeConfig = async (): Promise<{
  settings: CustomizeSettings;
  branding: BrandingObject;
}> => {
  const data = await apiCall('/api/customize/reset', 'POST');
  return {
    settings: normalizeSettings(data.settings),
    branding: data.branding,
  };
};
