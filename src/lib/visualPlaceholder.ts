/** Course Settings: reserve in-flow image wells so OST is laid out for a later upload. */

export const IMAGE_PLACEHOLDER_SLIDE_TYPES = new Set([
  'content',
  'summary',
  'tabbed-horizontal',
  'tabbed-vertical',
  'click-reveal',
  'accordion',
]);

export function resolveImagePlaceholders(flag?: boolean | null): boolean {
  return flag === true;
}

export function slideGetsImagePlaceholder(type?: string | null): boolean {
  return IMAGE_PLACEHOLDER_SLIDE_TYPES.has(String(type || ''));
}

/** True when the content column should sit beside an image well (filled or empty). */
export function reserveInFlowImageColumn(opts: {
  imageUrl?: string | null;
  imagePlaceholders?: boolean | null;
}): boolean {
  return !!(opts.imageUrl || resolveImagePlaceholders(opts.imagePlaceholders));
}
