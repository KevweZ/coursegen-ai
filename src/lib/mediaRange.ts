/** Byte-range helpers for marketing video on Cloudflare Workers Assets.
 *
 * Static Assets ignore Range and return 200 + the whole file (no Accept-Ranges).
 * The Worker slices the buffer and returns 206 so the homepage seekbar works.
 */

export type ByteRange = { start: number; end: number };

export function isMarketingMediaPath(pathname: string): boolean {
  return /^\/marketing\/[^/]+\.(mp4|webm|mp3)$/i.test(pathname);
}

/** Direct URLs that must 404 even if a leftover Cloudflare asset still exists. */
export const RETIRED_MARKETING_MEDIA = new Set([
  '/marketing/nexcourse-walkthrough.mp4',
]);

export function isRetiredMarketingMediaPath(pathname: string): boolean {
  return RETIRED_MARKETING_MEDIA.has(pathname);
}

/**
 * Parse a single `bytes=` Range. Multipart ranges return null (send the full file).
 * Unsatisfiable ranges return `'unsatisfiable'` (416).
 */
export function parseByteRange(header: string | null | undefined, size: number): ByteRange | 'unsatisfiable' | null {
  const raw = String(header || '').trim();
  if (!raw || size <= 0) return null;
  const m = /^bytes=(\d*)-(\d*)$/i.exec(raw);
  if (!m) return null;

  let start: number;
  let end: number;
  if (m[1] === '' && m[2] !== '') {
    const suffix = Number(m[2]);
    if (!Number.isFinite(suffix) || suffix <= 0) return 'unsatisfiable';
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = m[1] === '' ? 0 : Number(m[1]);
    end = m[2] === '' ? size - 1 : Number(m[2]);
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || end < start) {
    return 'unsatisfiable';
  }
  return { start, end: Math.min(end, size - 1) };
}
