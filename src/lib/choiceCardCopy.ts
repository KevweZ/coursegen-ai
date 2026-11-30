/**
 * Choice-card faces stay short. Spec-table rows (Reaction conditions:, Key product:)
 * belong in the after-click reveal, not stacked on the tile.
 */
import { coerceOstText } from './formatTabIntroOst';

const FACE_WORD_MAX = 28;

function bodyLines(raw: string): string[] {
  return coerceOstText(raw)
    .split(/\n/)
    .map(l => l.replace(/^[-*•]\s+/, '').trim())
    .filter(Boolean);
}

function isSpecRow(line: string): boolean {
  if (!/^.+?:\s+\S/.test(line)) return false;
  const label = line.split(':')[0] || '';
  if (label.split(/\s+/).length > 8) return false;
  return line.split(/\s+/).filter(Boolean).length >= 3;
}

function wordCount(text: string): number {
  return String(text || '').split(/\s+/).filter(Boolean).length;
}

/** Move labeled fact rows (and overflow) off the card face into reveal. */
export function compactChoiceCardCopy<T extends { body?: string; description?: string; reveal?: string }>(card: T): T {
  if (!card || typeof card !== 'object') return card;
  const body = coerceOstText(card.body || card.description || '');
  const reveal = coerceOstText(card.reveal || '');
  const lines = bodyLines(body);
  const spec = lines.filter(isSpecRow);
  const overflow = spec.length >= 2 || lines.length >= 4 || wordCount(body) > FACE_WORD_MAX;
  if (!overflow) {
    return { ...card, body, reveal };
  }
  const teaser = lines.filter(l => !spec.includes(l))[0] || '';
  const moved = (spec.length ? spec : lines.slice(teaser ? 1 : 0))
    .map(l => `- ${l}`)
    .join('\n');
  const nextReveal = [moved, reveal].filter(Boolean).join('\n\n');
  return { ...card, body: teaser, reveal: nextReveal };
}

export function compactChoiceCardsList<T extends { body?: string; description?: string; reveal?: string }>(cards: T[] | undefined | null): T[] {
  return (Array.isArray(cards) ? cards : []).map(c => compactChoiceCardCopy(c));
}

export type ChoiceCardsMode = 'explore' | 'select';

export function choiceCardIsAccepted(card: { isCorrect?: boolean; accepted?: boolean } | null | undefined): boolean {
  return card?.isCorrect === true || card?.accepted === true;
}

/**
 * Teaching tiles, not a fake matching quiz.
 * 5+ cards, or every tile marked correct, is explore (click-to-reveal) — Check would
 * green-check the whole board.
 */
function cardText(card: { label?: string; body?: string; description?: string } | null | undefined): string {
  return `${card?.label || ''} ${card?.body || ''} ${card?.description || ''}`.replace(/\s+/g, ' ').trim();
}

/** Tiles describe incidents/scenarios, not parallel answers to one Check prompt. */
export function choiceCardsAreSituationTiles(data: {
  prompt?: string;
  mode?: string;
  cards?: Array<{ label?: string; body?: string; description?: string; isCorrect?: boolean; accepted?: boolean }>;
  items?: Array<{ label?: string; body?: string; description?: string; isCorrect?: boolean; accepted?: boolean }>;
} | null | undefined): boolean {
  if (!data) return false;
  const cards = (Array.isArray(data.cards) && data.cards.length ? data.cards : data.items) || [];
  if (cards.length < 2) return false;
  const prompt = String(data.prompt || '');
  const situationCue = /\b(response|react|respond)\b[\s\S]{0,40}\beach\b|\beach\b[\s\S]{0,40}\b(scenario|situation|case)\b/i.test(prompt);
  const looksSituation = cards.filter((c) => {
    const body = String(c?.body || c?.description || '').replace(/\s+/g, ' ').trim();
    if (/^(another driver|a driver|the other driver|another vehicle|someone)\b/i.test(body)) return true;
    if (/^(you (are|see|encounter|notice|slow down)|while driving)\b/i.test(body)) return true;
    if (/\b(tailgate|honk|rude gesture|cuts? you off|road rage|blocks? traffic)\b/i.test(cardText(c))
      && !/^(let |create |avoid |do not |stay |report |maintain )/i.test(body)) return true;
    return false;
  }).length;
  if (looksSituation >= 2 && (situationCue || looksSituation >= Math.ceil(cards.length / 2))) return true;
  if (situationCue && looksSituation >= 1) return true;
  return false;
}

export function inferChoiceCardsMode(data: {
  mode?: string;
  prompt?: string;
  cards?: Array<{ isCorrect?: boolean; accepted?: boolean; reveal?: string }>;
  items?: Array<{ isCorrect?: boolean; accepted?: boolean; reveal?: string }>;
  selectMode?: string;
} | null | undefined): ChoiceCardsMode {
  if (!data) return 'select';
  const cards = (Array.isArray(data.cards) && data.cards.length ? data.cards : data.items) || [];
  if (cards.length > 4) return 'explore';
  const acceptedCount = cards.filter(choiceCardIsAccepted).length;
  if (cards.length >= 2 && acceptedCount === cards.length) return 'explore';
  if (choiceCardsAreSituationTiles(data)) return 'explore';
  if (data.mode === 'explore' || data.mode === 'select') return data.mode;
  if (acceptedCount > 0) return 'select';
  const hasReveal = cards.some(c => String(c?.reveal || '').trim());
  if (hasReveal) return 'explore';
  const prompt = String(data.prompt || '');
  if (/select each|click each|explore|visit|reveal|callout|pairs?/i.test(prompt)) return 'explore';
  return 'explore';
}

export function choiceCardsPromptForMode(prompt: unknown, mode: ChoiceCardsMode): string {
  const p = String(prompt || '').replace(/\s+/g, ' ').trim();
  if (mode === 'explore' && /\bcheck\b|correct (card )?pairs/i.test(p)) {
    return 'Select each card to explore this topic.';
  }
  return p;
}

const CHECK_CHROME =
  /\bthen click check\b|\bclick check to verify\b|\bselect the correct\b[\s\S]{0,120}\bcheck\b/i;

function stripChoicePlain(text: unknown): string {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*_`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isChoiceCheckChromeLine(line: unknown): boolean {
  const t = stripChoicePlain(line).replace(/^[-*•]\s+/, '').replace(/^\d+[.)]\s+/, '');
  return /^(select|choose|pick|then click|click check)\b/i.test(t) || CHECK_CHROME.test(t);
}

/** Learner copy that promised a Check / choice-card stage. */
export function contentPromisesChoiceCheck(slide: any): boolean {
  const text = `${slide?.content || ''} ${slide?.data?.prompt || ''}`;
  return CHECK_CHROME.test(text);
}

function usableChoiceCard(card: unknown): boolean {
  if (!card || typeof card !== 'object') return false;
  const c = card as { label?: string; body?: string; description?: string; term?: string };
  const text = stripChoicePlain(`${c.label || c.term || ''} ${c.body || c.description || ''}`);
  if (text.length < 4) return false;
  if (isChoiceCheckChromeLine(text)) return false;
  return true;
}

export function listChoiceCards(slide: any): any[] {
  const data = slide?.data && typeof slide.data === 'object' ? slide.data : {};
  const ix = Array.isArray(slide?.interactions) ? slide.interactions[0] : null;
  const raw = data.cards ?? data.items ?? ix?.cards ?? ix?.items;
  const list = Array.isArray(raw) ? raw : [];
  return list.filter(usableChoiceCard).map((c: any, i: number) => ({
    ...c,
    id: String(c.id || `cc${i + 1}`),
    label: stripChoicePlain(c.label || c.term || c.title || `Option ${i + 1}`),
    body: stripChoicePlain(c.body || c.description || ''),
    reveal: stripChoicePlain(c.reveal || ''),
  }));
}

function fallbackChoiceCards(slide: any, moduleTitle = ''): any[] {
  const title = stripChoicePlain(slide?.title).replace(/^knowledge check:\s*/i, '').trim() || 'this topic';
  const place = moduleTitle || 'this module';
  return [
    {
      id: 'cc1',
      label: title,
      body: `A typical case of ${title}.`,
      reveal: `Review how ${title} shows up in ${place}.`,
    },
    {
      id: 'cc2',
      label: 'When it applies',
      body: `Conditions that change ${title}.`,
      reveal: `Compare the conditions that call for a different choice in ${place}.`,
    },
    {
      id: 'cc3',
      label: 'What to do',
      body: 'The adjustment you make in that situation.',
      reveal: `Use those cues to pick the right action from ${place}.`,
    },
  ];
}

function stampChoiceCards(slide: any, cards: any[], prompt: string, mode: ChoiceCardsMode): any {
  const list = compactChoiceCardsList(cards);
  const nextData = {
    ...(slide.data && typeof slide.data === 'object' ? slide.data : {}),
    cards: list,
    mode,
    prompt,
  };
  const next: any = { ...slide, type: 'choice-cards', data: nextData, content: '' };
  if (Array.isArray(slide.interactions) && slide.interactions[0] && typeof slide.interactions[0] === 'object') {
    next.interactions = [
      { ...slide.interactions[0], cards: list, mode, prompt },
      ...slide.interactions.slice(1),
    ];
  }
  return next;
}

/**
 * Empty choice-cards (or content that only says "click Check") get real tiles.
 * Synthesized tiles are explore so we do not invent scored answers.
 */
export function ensureChoiceCards(slide: any, moduleTitle = ''): any {
  if (!slide || typeof slide !== 'object') return slide;
  const type = String(slide.type || '');
  const promised = type === 'content' && contentPromisesChoiceCheck(slide);
  if (type !== 'choice-cards' && !promised) return slide;
  const existing = listChoiceCards(slide);
  if (existing.length >= 2) {
    if (type === 'choice-cards') return slide;
    const inferred = inferChoiceCardsMode({
      mode: slide.data?.mode,
      prompt: slide.data?.prompt || slide.content,
      cards: existing,
      selectMode: slide.data?.selectMode,
    });
    const prompt = inferred === 'explore'
      ? choiceCardsPromptForMode(slide.data?.prompt || slide.content, 'explore')
      : String(slide.data?.prompt || '').trim();
    return stampChoiceCards(slide, existing, prompt || 'Select each card to explore this topic.', inferred);
  }
  const cards = existing.length ? existing : fallbackChoiceCards(slide, moduleTitle);
  return stampChoiceCards(
    slide,
    cards,
    'Select each card to explore this topic.',
    'explore',
  );
}
