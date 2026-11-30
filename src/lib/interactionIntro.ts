/**
 * Overview vs interaction copy.
 *
 * Left-rail Overview frames why the set exists (usually from narration).
 * Click-reveal / tab labels stay the short name. Meanings live in the reveal.
 */

import { coerceOstText, sanitizeOstText } from './formatTabIntroOst';

function isInstructionOnly(content: unknown): boolean {
  const lines = introLines(content);
  return lines.length > 0 && lines.every(l => /^(select|choose|click|tap|explore|visit each|classify)\b/i.test(l));
}

function plain(text: unknown): string {
  return coerceOstText(text).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function fingerprint(text: unknown): string {
  return plain(text)
    .toLowerCase()
    .replace(/^[-*•]\s+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function introLines(content: unknown): string[] {
  return sanitizeOstText(content)
    .split(/\n/)
    .map(l => l.replace(/^[-*•]\s+/, '').replace(/^\d+[.)]\s+/, '').trim())
    .filter(Boolean);
}

const LESSON_LEAD =
  /^(in this (module|slide|lesson|section|course),?\s*)?(you will |learners? will |we will |we'll |this slide (covers?|will )|let'?s )/i;

function shortenPhrase(sentence: string, maxWords = 18): string {
  const clean = sentence.replace(/[.!?]+$/, '').replace(/…+\s*$/g, '').replace(/\s+/g, ' ').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return clean;
  const clause = clean.split(/[,—–:;]/)[0].trim();
  if (clause.split(/\s+/).filter(Boolean).length >= 4) return clause;
  return words.slice(0, maxWords).join(' ');
}

/** "Yellow signs: WARNING" → "Yellow signs". Long descriptive subtitles stay. */
export function compactInteractionLabel(term: unknown, definition?: unknown): string {
  const raw = plain(term);
  if (!raw) return '';
  const m = raw.match(/^(.{2,48}?)\s*:\s*(.+)$/);
  if (!m) return raw;
  const left = m[1].trim();
  const right = m[2].trim();
  const leftWords = left.split(/\s+/).filter(Boolean).length;
  const rightWords = right.split(/\s+/).filter(Boolean).length;
  if (leftWords < 1 || leftWords > 6) return raw;
  if (rightWords < 1 || rightWords > 5) return raw;
  const rightIsCategory =
    /^[A-Z0-9][A-Z0-9 /&-]{0,28}$/.test(right)
    || rightWords <= 4;
  const defFp = fingerprint(definition);
  const rightInDef = !!defFp && defFp.includes(fingerprint(right));
  if (rightIsCategory || rightInDef) return left;
  return raw;
}

export function introRestatesItems(content: unknown, itemLabels: unknown[]): boolean {
  const labels = (itemLabels || [])
    .map(l => fingerprint(compactInteractionLabel(l)))
    .filter(Boolean);
  const lines = introLines(content).filter(l => !/^(select|choose|click|tap)\b/i.test(l));
  if (lines.length < 2 || labels.length < 2) return false;
  const hits = lines.filter((line) => {
    const fp = fingerprint(line);
    return labels.some(lab => fp === lab || fp.startsWith(`${lab} `));
  }).length;
  return hits >= 2 && hits / lines.length >= 0.5;
}

function voFramingBullets(voiceOverText: unknown, itemLabels: unknown[]): string {
  const cleaned = plain(voiceOverText);
  if (!cleaned) return '';
  const soSplit = cleaned.split(/\s+so (?:that )?you can\s+/i);
  const parts = soSplit.length === 2
    ? soSplit
    : cleaned.split(/(?<=[.!?])\s+/);
  const labels = (itemLabels || []).map(l => compactInteractionLabel(l));
  return parts
    .map(p => p.replace(/[.!?]+$/, '').trim())
    .map(p => p.replace(LESSON_LEAD, ''))
    .map(p => p.trim())
    .filter(p => p.split(/\s+/).filter(Boolean).length >= 4)
    .filter(p => !introRestatesItems(`- ${p}`, labels) && !labels.some(lab => fingerprint(p).startsWith(fingerprint(lab) + ' ')))
    .slice(0, 4)
    .map(p => {
      const phrase = shortenPhrase(p);
      const capped = phrase.charAt(0).toUpperCase() + phrase.slice(1);
      return `- ${capped}`;
    })
    .join('\n');
}

/** Framing Overview from narration when the left rail restates the interaction. */
export function frameInteractionIntro(opts: {
  content?: unknown;
  voiceOverText?: unknown;
  title?: unknown;
  itemLabels?: unknown[];
}): string {
  const labels = opts.itemLabels || [];
  const content = sanitizeOstText(opts.content);
  const restates = introRestatesItems(content, labels);
  const instructionOnly = isInstructionOnly(content);
  if (!restates && !instructionOnly && content) return content;

  const framed = voFramingBullets(opts.voiceOverText, labels);
  if (framed) return framed;
  if (instructionOnly || restates) return '';
  return content;
}

function clickRevealItems(slide: any): any[] {
  const data = slide?.data && typeof slide.data === 'object' ? slide.data : {};
  const ix = Array.isArray(slide?.interactions) ? slide.interactions[0] : null;
  const raw = data.items ?? ix?.items;
  return Array.isArray(raw) ? raw : [];
}

/** Compact labels and replace inventory Overview with narration framing. */
export function normalizeClickRevealSlide(slide: any): any {
  if (!slide || typeof slide !== 'object') return slide;
  const type = String(slide.type || '');
  if (type !== 'click-reveal' && type !== 'accordion') return slide;
  const items = clickRevealItems(slide).map((it: any) => {
    if (!it || typeof it !== 'object') return it;
    const term = compactInteractionLabel(it.term || it.label || it.title, it.definition);
    return { ...it, term };
  });
  const content = frameInteractionIntro({
    content: slide.content,
    voiceOverText: slide.voiceOverText || slide.narration,
    title: slide.title,
    itemLabels: items.map((it: any) => it.term),
  });
  const nextData = { ...(slide.data && typeof slide.data === 'object' ? slide.data : {}), items };
  const next: any = { ...slide, content, data: nextData };
  if (Array.isArray(slide.interactions) && slide.interactions[0] && typeof slide.interactions[0] === 'object') {
    next.interactions = [
      { ...slide.interactions[0], items },
      ...slide.interactions.slice(1),
    ];
  }
  return next;
}
