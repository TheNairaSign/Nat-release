/**
 * Per-material marker colour and icon, as web's materialVisualRegistry + materialVisualDefaults
 * (client/src/utils). URS supplies each primary material's own `iconUrl` and `colorHex`
 * through GET /materials/primary-types (`categories`); anything URS doesn't give falls back
 * to these defaults, then to the marker engine's own profile.
 */

export type MaterialVisual = {
  iconUrl?: string | null;
  colorHex?: string | null;
};

const HEX_RE = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export function normalizeColorHex(value?: string | null): string | null {
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  const withHash = raw.startsWith('#') ? raw : `#${raw}`;
  if (!HEX_RE.test(withHash)) return null;
  if (withHash.length === 4) {
    const r = withHash[1];
    const g = withHash[2];
    const b = withHash[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return withHash.toUpperCase();
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = normalizeColorHex(hex);
  if (!normalized) return null;
  const full = normalized.slice(1);
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

/** 0 (black) to 1 (white); above 0.62 a white glyph would be hard to see. */
export function hexLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
}

export const MATERIAL_VISUAL_DEFAULTS: Record<string, MaterialVisual> = {
  plastic: { colorHex: '#3B82F6' },
  'paper-and-cardboards': { colorHex: '#F59E0B' },
  paper: { colorHex: '#F59E0B' },
  cardboard: { colorHex: '#F59E0B' },
  fabrics: { colorHex: '#8B5CF6' },
  fabric: { colorHex: '#8B5CF6' },
  glass: { colorHex: '#14B8A6' },
  aluminium: { colorHex: '#94A3B8' },
  aluminum: { colorHex: '#94A3B8' },
  organics: { colorHex: '#65A30D' },
  organic: { colorHex: '#65A30D' },
  books: { colorHex: '#F59E0B' },
  clothes: { colorHex: '#8B5CF6' },
  electronics: { colorHex: '#EF4444' },
  ewaste: { colorHex: '#EF4444' },
  'e-waste': { colorHex: '#EF4444' },
  phone: { colorHex: '#EF4444' },
  metal: { colorHex: '#64748B' },
  food: { colorHex: '#65A30D' },
  furnitures: { colorHex: '#B45309' },
  furniture: { colorHex: '#B45309' },
  shoes: { colorHex: '#8B5CF6' },
  tire: { colorHex: '#92400E' },
  tires: { colorHex: '#92400E' },
  paint: { colorHex: '#6366F1' },
  drug: { colorHex: '#FF9A9A' },
  drugs: { colorHex: '#FF9A9A' },
  hazardous: { colorHex: '#F5D74D' },
  hazard: { colorHex: '#F5D74D' },
  others: { colorHex: '#16A34A' },
  other: { colorHex: '#16A34A' },
};

/**
 * URS's material icons are SVG files on Cloudinary. React Native's Image can't draw SVG, so a
 * pin got only its coloured body with nothing inside it. Cloudinary turns the same file into a
 * PNG when asked (`f_png`), padded to a square on a clear background. An SVG from anywhere else
 * gives null, so the pin uses its own glyph instead.
 */
export function drawableIconUrl(url?: string | null): string | null {
  const raw = url == null ? '' : String(url).trim();
  if (!raw) return null;
  const path = raw.split(/[?#]/)[0] ?? '';
  if (!/\.svg$/i.test(path)) return raw;
  const marker = '/image/upload/';
  const at = raw.indexOf(marker);
  if (!/res\.cloudinary\.com/i.test(raw) || at < 0) return null;
  const head = raw.slice(0, at + marker.length);
  const tail = raw.slice(at + marker.length).replace(/\.svg(?=$|[?#])/i, '.png');
  return `${head}f_png,w_96,h_96,c_pad,b_transparent/${tail}`;
}

const ursVisuals = new Map<string, MaterialVisual>();
const failedIconUrls = new Set<string>();

const keyOf = (value: string) => String(value || '').toLowerCase().trim();

/** Remembers URS's icon and colour per material, from the chips response. */
export function registerMaterialVisuals(
  entries: {
    category?: string | null;
    name?: string | null;
    iconUrl?: string | null;
    colorHex?: string | null;
  }[],
): void {
  for (const entry of entries) {
    const category = keyOf(entry.category || entry.name || '');
    if (!category) continue;
    const drawable = drawableIconUrl(entry.iconUrl);
    const iconUrl = drawable && !failedIconUrls.has(drawable) ? drawable : null;
    const colorHex = normalizeColorHex(entry.colorHex);
    const prev = ursVisuals.get(category) ?? {};
    ursVisuals.set(category, {
      iconUrl: iconUrl ?? prev.iconUrl ?? null,
      colorHex: colorHex ?? prev.colorHex ?? null,
    });
  }
}

/** Every URS icon known so far, so the screen can load them before the pins need them. */
export function registeredIconUrls(): string[] {
  const urls = new Set<string>();
  for (const visual of ursVisuals.values()) if (visual.iconUrl) urls.add(visual.iconUrl);
  return [...urls];
}

export function forgetIconUrl(url: string): void {
  failedIconUrls.add(url);
  for (const [key, visual] of ursVisuals) {
    if (visual.iconUrl === url) ursVisuals.set(key, { ...visual, iconUrl: null });
  }
}

export function clearMaterialVisuals(): void {
  ursVisuals.clear();
  failedIconUrls.clear();
}

export function resolveMaterialVisual(materialType?: string | null): MaterialVisual | null {
  const key = keyOf(materialType || '');
  if (!key) return null;
  const fromUrs = ursVisuals.get(key);
  const fromDefaults =
    MATERIAL_VISUAL_DEFAULTS[key] ??
    Object.entries(MATERIAL_VISUAL_DEFAULTS).find(
      ([defaultKey]) => key.includes(defaultKey) || defaultKey.includes(key),
    )?.[1] ??
    null;
  if (!fromUrs && !fromDefaults) return null;
  return {
    iconUrl: fromUrs?.iconUrl ?? null,
    colorHex: fromUrs?.colorHex ?? fromDefaults?.colorHex ?? null,
  };
}
