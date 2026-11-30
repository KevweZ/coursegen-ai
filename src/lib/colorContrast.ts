/** WCAG-style relative luminance for hex colors (sRGB). */
export function relativeLuminance(hex: string): number {
  const raw = String(hex || '').replace('#', '').trim();
  if (!raw) return 0;
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return 0;
  const n = parseInt(full, 16);
  const toLin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin((n >> 16) & 255) + 0.7152 * toLin((n >> 8) & 255) + 0.0722 * toLin(n & 255);
}

/** White on dark fills, near-black on light fills. */
export function contrastTextOn(hex: string): '#ffffff' | '#0f172a' {
  return relativeLuminance(hex) > 0.46 ? '#0f172a' : '#ffffff';
}

/**
 * Default carousel fill: cool white-gray so cards read as cards on a white
 * stage, with black type via contrastTextOn.
 */
export const CAROUSEL_DEFAULT_HEX = '#e8edf3';

/** Optional author presets in Edit Slide (dark fills). Generation uses the default gray. */
export const CAROUSEL_CARD_HEX = [
  '#4f46e5',
  '#0f766e',
  '#9f1239',
  '#1d4ed8',
  '#b45309',
  '#6d28d9',
  '#166534',
  '#0f172a',
] as const;

export const CAROUSEL_COLOR_PRESETS = [CAROUSEL_DEFAULT_HEX, ...CAROUSEL_CARD_HEX] as const;

/** `#rrggbb` or null when the value is not a hex color. */
export function normalizeCarouselHex(hex: unknown): string | null {
  const raw = String(hex || '').trim().replace(/^#/, '');
  if (!raw) return null;
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return `#${full.toLowerCase()}`;
}

export function carouselCardHex(card: { color?: string } | undefined, _index?: number): string {
  return normalizeCarouselHex(card?.color) || CAROUSEL_DEFAULT_HEX;
}

/**
 * Keep any valid author/AI hex (including light custom picks). Missing or
 * invalid values become the default gray — do not remap light fills onto the
 * dark preset rainbow (that made the custom color input look dead).
 */
export function coerceCarouselColor(hex: unknown, _index?: number): string {
  return normalizeCarouselHex(hex) || CAROUSEL_DEFAULT_HEX;
}

/** Paint one card, or every card when applyToAll is set. */
export function paintCarouselCards<T extends { color?: string }>(
  cards: T[],
  index: number,
  color: string,
  applyToAll = false,
): T[] {
  const hex = coerceCarouselColor(color);
  return cards.map((card, i) => (applyToAll || i === index ? { ...card, color: hex } : card));
}
