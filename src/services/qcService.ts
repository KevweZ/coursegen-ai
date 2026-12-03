/**
 * QC Service — AI-powered content scan layer.
 * Sends slide text to the AI in batches and returns spelling/grammar/clarity issues.
 * Works alongside structuralValidator.ts which handles non-AI structural checks.
 */

import { QCIssue, QCReport, IssueSeverity, IssueType, FixAction, validateCourse, applyFixes } from './structuralValidator';
import { coerceOstText, toShortOstBullets } from '../lib/formatTabIntroOst';
import { cleanQcSuggestion, qcFieldTouchesNarration } from '../lib/qcTextFix';
import { parseHeadingBulletSections, resolveClickRevealSlide } from '../lib/parseHeadingSections';
import { coerceCarouselColor } from '../lib/colorContrast';
import { slideSkipsNarration, stripSlideNarration } from '../lib/enablingCoverage';
import { applyAlignedQuizPrompt } from '../lib/knowledgeCheckOst';
import { finalizeHydratedSlide } from '../lib/hydrateGuards';
import { getSupabaseAccessTokenAsync } from '../lib/supabaseAccessToken';
import { contentFileHydrateExcerpt, storyboardSourceWindow } from '../lib/storyboardSource';

const BATCH_SIZE = 5;
/** Always use same-origin /api/* (Cloudflare Worker → Render). Never localhost in production. */
const API_BASE = '';

function lockRegenResult(
  slide: any,
  result: { type: string; data?: any; content?: string; voiceOverText?: string },
  courseTopic: string,
): { type: string; data: any; content?: string; voiceOverText?: string } {
  const locked = finalizeHydratedSlide({ ...slide, ...result }, courseTopic);
  const cleaned = slideSkipsNarration(locked) ? stripSlideNarration(locked) : locked;
  return {
    type: cleaned.type,
    data: cleaned.data,
    content: cleaned.content,
    voiceOverText: cleaned.voiceOverText,
  };
}

// ── Types re-exported for consumers ─────────────────────────────────────────
export type { QCIssue, QCReport, IssueSeverity, IssueType, FixAction };
export { validateCourse, applyFixes };


// ── Slide text extractor ─────────────────────────────────────────────────────
function extractSlideText(slide: any): Record<string, string> {
  const fields: Record<string, string> = {};
  if (slide.title)       fields.title       = slide.title;
  if (slide.content)     fields.content     = slide.content;
  if (slide.voiceOverText) fields.voiceOverText = slide.voiceOverText;

  const data = slide.data ?? {};

  // Quiz
  if (data.questionText) fields['data.questionText'] = data.questionText;
  if (data.feedback)     fields['data.feedback']     = data.feedback;
  (data.options ?? []).forEach((opt: any, i: number) => {
    if (opt.text) fields[`data.options.${i}.text`] = opt.text;
  });

  // Accordion
  (data.items ?? []).forEach((item: any, i: number) => {
    if (item.title)   fields[`data.items.${i}.title`]   = item.title;
    if (item.content) fields[`data.items.${i}.content`] = item.content;
  });

  // Flashcards
  (data.cards ?? []).forEach((card: any, i: number) => {
    if (card.front) fields[`data.cards.${i}.front`] = card.front;
    if (card.back)  fields[`data.cards.${i}.back`]  = card.back;
  });

  // Timeline
  (data.events ?? []).forEach((ev: any, i: number) => {
    if (ev.title)   fields[`data.events.${i}.title`]   = ev.title;
    if (ev.content) fields[`data.events.${i}.content`] = ev.content;
  });

    (data.nodes ?? []).forEach((node: any, ni: number) => {
    if (node.title)   fields[`data.nodes.${ni}.title`]   = node.title;
    if (node.content) fields[`data.nodes.${ni}.content`] = node.content;
    (node.choices ?? []).forEach((ch: any, ci: number) => {
      if (ch.text) fields[`data.nodes.${ni}.choices.${ci}.text`] = ch.text;
    });
  });

  return fields;
}

// ── AI scan for a single batch ───────────────────────────────────────────────
interface RawAIIssue {
  slideId: string;
  field: string;
  type: IssueType;
  severity: IssueSeverity;
  message: string;
  originalText: string;
  suggestion: string;
}

async function scanBatch(slides: any[]): Promise<RawAIIssue[]> {
  const payload = slides.map(slide => ({
    id: slide.id,
    type: slide.type,
    fields: extractSlideText(slide),
  }));

  const token = await getSupabaseAccessTokenAsync();
  const res = await fetch(`${API_BASE}/api/qc/content-scan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ slides: payload }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`QC scan failed: ${err}`);
  }

  const json = await res.json();
  return Array.isArray(json.issues) ? json.issues : [];
}

// ── Merge AI issues into QCReport ────────────────────────────────────────────
function aiIssuesToQCIssues(
  rawIssues: RawAIIssue[],
  course: any
): QCIssue[] {
  const slideMap = new Map<string, { slide: any; modIdx: number; slideIdx: number; modTitle: string }>();
  (course.modules ?? []).forEach((mod: any, modIdx: number) => {
    (mod.slides ?? []).forEach((slide: any, slideIdx: number) => {
      slideMap.set(slide.id, { slide, modIdx, slideIdx, modTitle: mod.title ?? `Module ${modIdx + 1}` });
    });
  });

  let counter = 0;
  return rawIssues
    .filter(raw => slideMap.has(raw.slideId) && raw.originalText !== raw.suggestion)
    .map(raw => {
      const { slide, modIdx, slideIdx, modTitle } = slideMap.get(raw.slideId)!;
      return {
        id: `qc-ai-${Date.now()}-${counter++}`,
        slideId: raw.slideId,
        slideTitle: slide.title ?? '(untitled)',
        moduleTitle: modTitle,
        moduleIndex: modIdx,
        slideIndex: slideIdx,
        slideRef: `${modIdx + 1}.${slideIdx + 1}`,
        field: raw.field,
        type: raw.type,
        severity: raw.severity,
        message: raw.message,
        originalText: raw.originalText,
        suggestion: cleanQcSuggestion(raw.suggestion, raw.originalText),
        autoFixable: raw.severity === 'error' && raw.type === 'spelling',
      };
    });
}

// ── Score recalculate after merging both report layers ───────────────────────
function mergeReports(structural: QCReport, aiIssues: QCIssue[], totalSlides: number): QCReport {
  const allIssues = [...structural.issues, ...aiIssues];
  const penalties = allIssues.reduce((sum, iss) => {
    if (iss.severity === 'error')   return sum + 10;
    if (iss.severity === 'warning') return sum + 4;
    return sum + 1;
  }, 0);
  const score = Math.max(0, Math.round(100 - (penalties / Math.max(totalSlides, 1)) * 10));
  return {
    ...structural,
    issues: allIssues,
    totalIssues: allIssues.length,
    errors:   allIssues.filter(i => i.severity === 'error').length,
    warnings: allIssues.filter(i => i.severity === 'warning').length,
    info:     allIssues.filter(i => i.severity === 'info').length,
    score,
  };
}

// ── Public API ───────────────────────────────────────────────────────────────

/** Full audit: structural + AI scan. For post-generation Auto QC. */
export async function runFullQC(
  course: any,
  narrationEnabled = false,
  onPhase?: (phase: 'structural' | 'ai' | 'done') => void
): Promise<QCReport> {
  onPhase?.('structural');
  const structural = validateCourse(course, narrationEnabled);

  onPhase?.('ai');
  const allSlides: any[] = (course.modules ?? []).flatMap((m: any) => m.slides ?? []);
  const totalSlides = allSlides.length;
  const rawAIIssues: RawAIIssue[] = [];

  // AI scan is best-effort — structural report is always returned even if AI fails
  let aiScanFailed = false;
  try {
    const batches: any[][] = [];
    for (let i = 0; i < allSlides.length; i += BATCH_SIZE) {
      batches.push(allSlides.slice(i, i + BATCH_SIZE));
    }
    const QC_SCAN_CONCURRENCY = 3;
    const workers = Math.min(QC_SCAN_CONCURRENCY, batches.length);
    let cursor = 0;
    let batchFailures = 0;
    const runWorker = async () => {
      while (cursor < batches.length) {
        const idx = cursor++;
        const batchIssues = await scanBatch(batches[idx]).catch((err) => {
          console.warn('[QC] Batch scan failed:', err);
          batchFailures += 1;
          return [] as RawAIIssue[];
        });
        rawAIIssues.push(...batchIssues);
      }
    };
    await Promise.all(Array.from({ length: Math.max(workers, 0) }, () => runWorker()));
    if (batchFailures > 0 && rawAIIssues.length === 0) aiScanFailed = true;
  } catch {
    aiScanFailed = true;
    console.warn('[QC] AI scan unavailable — returning structural results only.');
  }

  const aiIssues = aiIssuesToQCIssues(rawAIIssues, course).filter(i => {
    const t = String(i.slideTitle || '');
    if (/module\s+\d+\s*[—\-:]?\s*overview/i.test(t) || /^(learning\s+)?objectives?$/i.test(t.trim())) {
      return false;
    }
    return true;
  });
  onPhase?.('done');
  let report = mergeReports(structural, aiIssues, totalSlides);
  if (aiScanFailed) {
    const scanIssue: QCIssue = {
      id: 'qc-ai-scan-unavailable',
      slideId: '',
      slideTitle: 'Course QC',
      moduleTitle: 'Quality Check',
      moduleIndex: -1,
      slideIndex: -1,
      field: 'ai_scan',
      type: 'consistency',
      severity: 'warning',
      message: 'AI content scan unavailable — score reflects structural checks only (incomplete QC).',
      originalText: '',
      suggestion: 'Re-run QC when the API is reachable for a full review.',
      autoFixable: false,
    };
    const issues = [...report.issues, scanIssue];
    // Cap score so a failed AI scan never looks like a perfect 100
    const capped = Math.min(report.score, 85);
    report = {
      ...report,
      issues,
      totalIssues: issues.length,
      warnings: issues.filter(i => i.severity === 'warning').length,
      score: capped,
    };
  }
  // Attach a flag so the UI can show a note when AI scan was skipped
  return { ...report, aiScanFailed } as QCReport;
}


/** Structural-only audit — instant, no network. For quick checks. */
export function runStructuralQC(course: any, narrationEnabled = false): QCReport {
  return validateCourse(course, narrationEnabled);
}

/** Auto-fix pass: applies all autoFixable issues and returns the cleaned course. */
export function autoFixCourse(course: any, report: QCReport): { course: any; fixedCount: number } {
  const autoFixable = report.issues.filter(i => i.autoFixable && !qcFieldTouchesNarration(i.field));
  if (autoFixable.length === 0) return { course, fixedCount: 0 };
  return { course: applyFixes(course, autoFixable), fixedCount: autoFixable.length };
}

/** Manual fix pass: applies only the user-confirmed issues. */
export function applyConfirmedFixes(course: any, confirmedIssueIds: string[], report: QCReport): any {
  const confirmed = report.issues.filter(i => confirmedIssueIds.includes(i.id));
  return applyFixes(course, confirmed);
}

// ── Single-Slide Regeneration ─────────────────────────────────────────────────

const SCHEMA_HINTS: Record<string, string> = {
  accordion:       '{ "items": [{ "id": "string", "title": "string", "content": "string" }] }',
  flashcards:      '{ "cards": [{ "id": "string", "front": "string", "back": "string" }] }',
  timeline:        '{ "events": [{ "id": "string", "year": "string", "title": "string", "content": "string" }] }',
  quiz:            '{ "questionText": "string", "scenarioText": "optional short situation the learner reads first", "options": [{ "id": "string", "text": "string", "isCorrect": boolean }], "feedback": "string" }',
  'multiple-answer':'{ "questionText": "string", "scenarioText": "optional short situation", "options": [{ "id": "string", "text": "string", "isCorrect": boolean }] }',
  jeopardy:        '{ "categories": [{ "id": "string", "title": "string", "questions": [{ "id": "string", "points": number, "question": "string", "answer": "string" }] }] }',
  matching:        '{ "items": [{ "id": "i1", "content": "left term" }], "targets": [{ "id": "t1", "content": "right definition" }], "correctAnswers": { "i1": "t1" } }',
  sorting:         '{ "items": [{ "id": "string", "content": "string" }], "correctOrder": ["id1", "id2"] }',
  'drop-targets':  '{ "items": [{ "id": "string", "content": "string", "category": "string" }], "categories": ["Cat A", "Cat B"] }',
  'multiple-choice':'{ "questionText": "string", "scenarioText": "optional short situation the learner reads first", "options": [{ "id": "string", "text": "string", "isCorrect": boolean }], "feedback": "string" }',
  'multiple-answers':'{ "questionText": "string", "scenarioText": "optional short situation", "options": [{ "id": "string", "text": "string", "isCorrect": boolean }], "feedback": "string" }',
  'true-false':    '{ "questionText": "string", "options": [{ "id": "a", "text": "True", "isCorrect": true }, { "id": "b", "text": "False", "isCorrect": false }], "feedback": "string" }',
  content:         '{ "bullets": ["5-8 word phrase", "5-8 word phrase", "5-8 word phrase"], "voiceOverText": "3-4 spoken sentences that expand the bullets without reading them verbatim" }',
  diagram:         '{ "mermaidCode": "flowchart TD\\n  A[Start] --> B[Step]\\n  B --> C[End]", "caption": "optional short caption" }',
  'carousel-panel':'{ "cards": [{ "id": "string", "label": "string", "color": "#4f46e5", "description": "string", "expandedContent": "string" }] }',
  'click-reveal': '{ "items": [{ "id": "string", "term": "string", "definition": "- short bullet\\n- short bullet" }] }',
  'choice-cards': '{ "prompt": "string", "mode": "explore|select", "selectMode": "multi", "feedback": "explanatory paragraph", "cards": [{ "id": "string", "label": "string", "body": "string", "reveal": "unique callout for explore mode", "isCorrect": true }] }',
  'tabbed-horizontal': '{ "introContent": "- short 5-8 word bullet\\n- another complete bullet\\n- another complete bullet", "voiceOverText": "spoken intro that expands ONLY the intro bullets, not the topic tabs", "tabs": [{ "id": "string", "label": "string", "content": "- short bullet\\n- another bullet", "voiceOverText": "spoken elaboration for this tab only" }] }',
  'tabbed-vertical':   '{ "introContent": "- short 5-8 word bullet\\n- another complete bullet\\n- another complete bullet", "voiceOverText": "spoken intro that expands ONLY the intro bullets, not the topic tabs", "tabs": [{ "id": "string", "label": "string", "content": "- short bullet\\n- another bullet", "voiceOverText": "spoken elaboration for this tab only" }] }',
  hotspot:         '{ "hotspots": [{ "id": "string", "x": 30, "y": 40, "label": "string", "content": "string" }], "imageUrl": "" }',
};

/** Normalize slide type aliases used by outline/hydrate into canonical regen types. */
export function normalizeRegenSlideType(slide: any, preferred?: string): string {
  const raw = String(preferred || slide?.type || 'content').toLowerCase();
  if (raw === 'drag-drop' || raw === 'drag-drop-activity') return 'drop-targets';
  if (raw === 'multiple-choice') return 'quiz';
  if (raw === 'multiple-answer') return 'multiple-answers';
  if (raw === 'scenario') {
    const d = slide?.data || {};
    const hasNodes = Array.isArray(d.nodes) && d.nodes.length > 0 && d.startNodeId;
    if (!hasNodes) return 'quiz';
    return 'scenario';
  }
  if (raw === 'knowledge-check') {
    const d = slide?.data || {};
    if (Array.isArray(d.targets) || Array.isArray(d.pairs) || d.correctAnswers) return 'matching';
    if (Array.isArray(d.correctOrder)) return 'sorting';
    if (Array.isArray(d.categories) || (Array.isArray(d.items) && d.items.some((it: any) => it?.category))) return 'drop-targets';
    return 'quiz';
  }
  if (SCHEMA_HINTS[raw]) return raw;
  if (/^knowledge\s*check/i.test(String(slide?.title || ''))) return 'quiz';
  return raw || 'content';
}

const TABBED_TYPES = new Set(['tabbed-horizontal', 'tabbed-vertical']);

/** Vertical tabs ↔ Process (tabbed-horizontal) share the same payload — no AI rewrite needed. */
export function isTabOrientationSwap(slide: any, targetType?: string): boolean {
  const from = normalizeRegenSlideType(slide);
  const to = normalizeRegenSlideType(slide, targetType);
  if (!TABBED_TYPES.has(from) || !TABBED_TYPES.has(to) || from === to) return false;
  const list = slide?.data?.tabs || slide?.data?.items;
  return Array.isArray(list) && list.length > 0;
}

function tryContentToClickReveal(slide: any): { type: string; data: any; content: string; voiceOverText?: string } | null {
  const sections = parseHeadingBulletSections(slide?.content);
  if (sections.length < 2) return null;
  const converted = resolveClickRevealSlide(slide);
  return {
    type: 'click-reveal',
    data: { items: converted.items },
    content: '',
    voiceOverText: slide.voiceOverText || slide.narration,
  };
}

function normalizeTabRecord(tab: any, index: number) {
  if (!tab || typeof tab !== 'object') {
    return { id: `tab-${index}`, label: `Tab ${index + 1}`, content: coerceOstText(tab) };
  }
  const content = coerceOstText(tab.content)
    || coerceOstText(tab.body)
    || coerceOstText(tab.text)
    || coerceOstText(tab.bullets)
    || coerceOstText(tab.voiceOverText);
  return {
    ...tab,
    id: (tab.id != null && String(tab.id).trim()) ? String(tab.id) : `tab-${index}`,
    label: coerceOstText(tab.label) || `Tab ${index + 1}`,
    content,
    expandedContent: tab.expandedContent != null ? coerceOstText(tab.expandedContent) : tab.expandedContent,
  };
}

/**
 * Regenerates a single slide's interaction data by sending a focused prompt to
 * the AI. Returns `{ type, data, content? }` to merge into the course.
 * Pass `targetType` to change the interaction kind (or `"content"` for plain bullets).
 */
function existingItemLock(slide: any, _type: string): string {
  const d = slide?.data || {};
  const labels: string[] = [];
  const seen = new Set<string>();
  const push = (v: unknown) => {
    const t = String(v || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return;
    const key = t.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    labels.push(t);
  };
  (d.cards || []).forEach((c: any) => push(c.front || c.label || c.term));
  (d.items || []).forEach((it: any) => push(it.term || it.label || it.title || it.content || it.text));
  (d.hotspots || d.points || []).forEach((p: any) => push(p.label));
  (d.tabs || []).forEach((t: any) => push(t.label));
  (d.options || []).forEach((o: any) => push(o.text || o.label));
  if (!labels.length) return '';
  return `
LOCK TO EXISTING TOPICS — do not invent extra items:
- Keep exactly ${labels.length} item(s). Do not add or drop topics.
- Use these labels (you may tighten wording, not replace the subject): ${labels.map(l => `"${l}"`).join('; ')}`;
}

export async function regenerateSlideData(
  slide: any,
  courseTopic: string,
  targetType?: string,
  opts?: { sourceMode?: 'raw' | 'storyboard' | 'visual-mockup'; sourceContent?: string }
): Promise<{ type: string; data: any; content?: string; voiceOverText?: string }> {
  const type = normalizeRegenSlideType(slide, targetType);

  // Same content, different tab orientation — keep existing tabs (instant).
  if (isTabOrientationSwap(slide, type)) {
    const listKey = Array.isArray(slide?.data?.tabs) ? 'tabs' : 'items';
    const tabs = (slide.data?.[listKey] || []).map((t: any, i: number) => normalizeTabRecord(t, i));
    return {
      type,
      data: { ...(slide.data || {}), [listKey]: tabs },
      content: slide.content,
      voiceOverText: slide.voiceOverText || slide.narration,
    };
  }

  if (type === 'click-reveal') {
    const converted = tryContentToClickReveal(slide);
    if (converted) return converted;
  }

  const schema = SCHEMA_HINTS[type] ?? SCHEMA_HINTS.content;
  const isTabbed = type === 'tabbed-horizontal' || type === 'tabbed-vertical';
  const isKc = ['quiz', 'matching', 'sorting', 'drop-targets', 'multiple-choice', 'multiple-answers', 'true-false'].includes(type);
  const storyboardLock = opts?.sourceMode === 'storyboard' || opts?.sourceMode === 'visual-mockup';
  const sourceClip = storyboardLock && opts?.sourceContent
    ? `\nThis course was built from a ${opts.sourceMode === 'visual-mockup' ? 'visual mockup' : 'storyboard'}. Follow that screen's OST, narration, and listed items — do not redesign the teaching.\nSOURCE (excerpt):\n${storyboardSourceWindow(opts.sourceContent).slice(0, 8000)}\n`
    : opts?.sourceContent
    ? `\nThis course was converted from an uploaded source document. Ground the slide in this excerpt.\nSOURCE (excerpt):\n${contentFileHydrateExcerpt(opts.sourceContent, { slideTitles: [slide?.title] }, 8000)}\n`
    : '';
  const itemLock = existingItemLock(slide, type);
  const prompt = `Regenerate rich, educational content for this "${type}" slide.

Slide title: "${slide.title}"
Course topic: "${courseTopic}"
${slide.content ? `Existing slide text (for context): "${String(slide.content).slice(0, 400)}"` : ''}
${sourceClip}${itemLock}

Return ONLY a valid JSON object matching this exact schema for the "${type}" type:
${schema}

Rules:
- ${itemLock ? 'Use the locked item count and labels above. Do not invent extra cards/tabs/options.' : 'Use 3–6 items/events/cards/options unless the schema implies otherwise'}
- Write in clear, professional English
- For matching: every item id must appear as a key in correctAnswers mapping to a target id
- For drop-targets: every item must have a category that exactly matches one entry in categories[]
- For sorting: correctOrder must list every item id in the intended sequence; items should NOT already be in correctOrder
- For content with bullets: return { "bullets": ["5-8 word complete phrase", "..."], "voiceOverText": "spoken expansion of those bullets" }. NEVER write full paragraph OST. NEVER end bullets with "..."
- For diagram: return valid mermaidCode (flowchart/sequence) that illustrates the slide title
${isTabbed ? '- For tabbed slides: introContent MUST be 3–5 SHORT complete bullets (5–8 words each), same density as Overview slides. Do NOT write intro paragraphs and do NOT truncate with ellipses. voiceOverText is the Introduction narration only (do not recap tab content). Each tab "content" MUST be markdown short bullets; each tab "voiceOverText" elaborates that tab only.' : ''}
${type === 'click-reveal' ? '- For click-reveal: term is the short label only ("Yellow signs", not "Yellow signs: WARNING"). definition is 3–5 SHORT BULLETS. Slide-level content is 1–3 framing bullets from the narration (why these terms matter) — do NOT restock each item and its meaning, and do NOT use only a "Select each…" instruction.' : ''}
${type === 'carousel-panel' ? '- For carousel: keep each card color as authored. If a color is missing, use #e8edf3. Do not recolor cards to match the topic.' : ''}
${isKc ? '- For knowledge checks: introContent/content is 1–2 framing bullets about WHAT is being tested (e.g. "Match each traffic sign to its function"). Put any situation/story in scenarioText. Do NOT list answers, meanings, or categories that give away the match. voiceOverText MUST be "" — knowledge checks have no spoken narration. Teaching detail belongs in feedback after submit. If the stem says "select N" but a different number of options are marked correct (including all of them), rewrite the stem to "Select the … that …". A "Scenario:" title with one question is a quiz with scenarioText, not a branching tree. Keep this as ONE question on this slide — do not pack additional numbered questions onto it.' : ''}
${type === 'choice-cards' ? '- This is a teaching slide, not a knowledge check. Keep voiceOverText as the narration. cards are the tappable tiles. Do not title Knowledge Check. If the spec is click-to-explore / reveal callouts / visit-all, set mode to "explore" and give each card a unique "reveal". If it is decision-sort / Check, set mode to "select", mark isCorrect on the accepted tiles, and write a prompt that says to select the CORRECT card(s) then click Check (not "Select the process conditions…" without "correct").' : ''}
- Do NOT include markdown, backticks, or any explanation — pure JSON only`;

  let lastErr: any = null;
  let parsed: any = null;
  for (let attempt = 0; attempt < 3 && !parsed; attempt++) {
    try {
      if (attempt > 0) await new Promise(r => setTimeout(r, 1500 * attempt));
      const token = await getSupabaseAccessTokenAsync();
      const res = await fetch(`${API_BASE}/api/ai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          model: 'bulk',
          system: 'You are an expert eLearning content author. Return ONLY valid JSON matching the requested schema. No markdown fences, no explanation.',
          user: prompt,
          maxTokens: 4096,
        }),
      });
      if (!res.ok) throw new Error(`Regeneration API error: ${res.status}`);
      const aiRes = await res.json();
      const text: string = aiRes.text ?? aiRes.content?.[0]?.text ?? '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('AI did not return valid JSON');
      parsed = JSON.parse(jsonMatch[0]);
    } catch (err: any) {
      lastErr = err;
      const msg = String(err?.message || '');
      if (!/failed to fetch|networkerror|load failed|timeout|API error: [45]/i.test(msg) && attempt === 0) {
        break;
      }
    }
  }
  if (!parsed) {
    const msg = String(lastErr?.message || 'Regeneration failed');
    if (/failed to fetch/i.test(msg)) {
      throw new Error('Failed to fetch — API may be cold-starting. Wait ~20s and try again.');
    }
    throw lastErr || new Error(msg);
  }

  if (type === 'content') {
    const bullets: string[] = Array.isArray(parsed.bullets)
      ? parsed.bullets
      : Array.isArray(parsed.items)
        ? parsed.items.map((it: any) => (typeof it === 'string' ? it : it.content || it.title || '')).filter(Boolean)
        : [];
    const rawOst = bullets.length
      ? bullets.map(b => `- ${String(b).replace(/^[-*•]\s+/, '')}`).join('\n')
      : (parsed.content || slide.content || `Key points for: ${slide.title}`);
    const content = toShortOstBullets(rawOst) || coerceOstText(rawOst);
    return lockRegenResult(slide, {
      type: 'content',
      data: undefined,
      content,
      voiceOverText: parsed.voiceOverText || parsed.narration || slide.voiceOverText,
    }, courseTopic);
  }

  // Normalize matching pairs → items/targets if model returns pairs
  if (type === 'matching' && Array.isArray(parsed.pairs) && !parsed.items) {
    const items = parsed.pairs.map((p: any, i: number) => ({
      id: p.id ? `${p.id}_item` : `i${i + 1}`,
      content: p.term || p.left || p.content || '',
    }));
    const targets = parsed.pairs.map((p: any, i: number) => ({
      id: p.id ? `${p.id}_target` : `t${i + 1}`,
      content: p.definition || p.right || '',
    }));
    const correctAnswers = Object.fromEntries(
      items.map((it: any, i: number) => [it.id, targets[i].id])
    );
    return { type, data: { items, targets, correctAnswers }, voiceOverText: '' };
  }

  if (type === 'diagram') {
    return {
      type: 'diagram',
      data: {
        mermaidCode: parsed.mermaidCode || parsed.code || '',
        caption: parsed.caption || '',
      },
      content: parsed.content || slide.content,
      voiceOverText: parsed.voiceOverText,
    };
  }

  if (isTabbed) {
    const rawTabs = parsed.tabs || parsed.items || [];
    const listKey = Array.isArray(parsed.tabs) ? 'tabs' : 'items';
    const tabs = (Array.isArray(rawTabs) ? rawTabs : []).map((t: any, i: number) => normalizeTabRecord(t, i));
    const introContent = toShortOstBullets(parsed.introContent || parsed.content)
      || coerceOstText(parsed.introContent || parsed.content);
    return {
      type,
      data: { [listKey]: tabs },
      content: introContent || toShortOstBullets(slide.content) || slide.content,
      voiceOverText: parsed.voiceOverText || parsed.narration || slide.voiceOverText,
    };
  }

  if (type === 'carousel-panel') {
    const rawCards = parsed.cards || parsed.items || [];
    const cards = (Array.isArray(rawCards) ? rawCards : []).map((c: any, i: number) => ({
      ...c,
      color: coerceCarouselColor(c?.color, i),
    }));
    return { type, data: { cards }, content: parsed.content, voiceOverText: parsed.voiceOverText };
  }

  if (type === 'click-reveal') {
    const items = (parsed.items || []).map((it: any, i: number) => ({
      ...it,
      id: it.id || `cr-${i + 1}`,
      term: coerceOstText(it.term || it.label || it.title) || `Item ${i + 1}`,
      definition: coerceOstText(it.definition || it.content || it.bullets),
    }));
    return {
      type,
      data: { items },
      content: coerceOstText(parsed.introContent) || '',
      voiceOverText: parsed.voiceOverText,
    };
  }

  if (type === 'choice-cards') {
    const cards = (parsed.cards || parsed.items || []).map((c: any, i: number) => ({
      id: c.id || `cc-${i + 1}`,
      label: coerceOstText(c.label || c.term || c.title) || `Card ${i + 1}`,
      body: coerceOstText(c.body || c.description || c.content),
      reveal: coerceOstText(c.reveal || c.callout),
      isCorrect: !!(c.isCorrect || c.accepted),
    }));
    const hasAccepted = cards.some((c: any) => c.isCorrect);
    const mode = parsed.mode === 'explore' || parsed.mode === 'select'
      ? parsed.mode
      : (hasAccepted ? 'select' : 'explore');
    return lockRegenResult(slide, {
      type,
      data: {
        prompt: parsed.prompt || '',
        mode,
        selectMode: parsed.selectMode === 'single' ? 'single' : 'multi',
        feedback: parsed.feedback || '',
        cards,
      },
      content: parsed.content || slide.content,
      voiceOverText: parsed.voiceOverText,
    }, courseTopic);
  }

  if (isKc && parsed.introContent) {
    return lockRegenResult(slide, {
      type,
      data: applyAlignedQuizPrompt(parsed),
      content: coerceOstText(parsed.introContent),
      voiceOverText: '',
    }, courseTopic);
  }

  const out = {
    type,
    data: isKc ? applyAlignedQuizPrompt(parsed) : parsed,
    content: parsed.content,
    voiceOverText: parsed.voiceOverText,
  };
  return lockRegenResult(slide, out, courseTopic);
}

/**
 * Converts a broken/empty interaction slide to a simple content slide,
 * preserving the title and any available narration text.
 */
export function simplifySlide(course: any, moduleIndex: number, slideIndex: number): any {
  const cloned = JSON.parse(JSON.stringify(course));
  const slide = cloned.modules[moduleIndex]?.slides[slideIndex];
  if (!slide) return cloned;

  // Gather any available text to use as content
  const fallbackContent =
    slide.content ||
    slide.voiceOverText ||
    `This slide covers: ${slide.title}`;

  slide.type    = 'content';
  slide.content = fallbackContent;
  slide.data    = undefined;

  return cloned;
}
