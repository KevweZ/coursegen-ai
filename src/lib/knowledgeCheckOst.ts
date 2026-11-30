import { coerceOstText } from './formatTabIntroOst';
import { compactLeakingQuizQuestion } from './scoredChoiceQuality';

/** Player-chrome hint for sorting (and drop-targets rendered as sorting). Never a learning bullet. */
export const SORTING_REORDER_HINT = 'Drag items or use ↑ ↓ arrows to reorder.';

const INTERACTION_HINT_RE = [
  /^drag items or use [↑^]\s*[↓v] arrows to reorder\.?$/i,
];

function stripListMarker(line: string): string {
  return line.replace(/^\s*[-*•]\s+/, '').replace(/^\d+[.)]\s+/, '').trim();
}

function isInteractionHint(line: string): boolean {
  const body = stripListMarker(line.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  return INTERACTION_HINT_RE.some(re => re.test(body));
}

function normalizeHint(line: string): string {
  const body = stripListMarker(line.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  if (/^drag items or use [↑^]\s*[↓v] arrows to reorder\.?$/i.test(body)) {
    return SORTING_REORDER_HINT;
  }
  return /[.!?]$/.test(body) ? body : `${body}.`;
}

/**
 * Pull player-chrome interaction hints out of OST so they are never mixed
 * into the synopsis list (and never rendered with a bullet disc).
 */
export function extractInteractionHint(text: string): { body: string; instruction: string } {
  const rawLines = String(text || '').split('\n');
  const bodyLines: string[] = [];
  let instruction = '';
  for (const line of rawLines) {
    if (!line.trim()) {
      bodyLines.push(line);
      continue;
    }
    if (isInteractionHint(line)) {
      if (!instruction) instruction = normalizeHint(line);
      continue;
    }
    bodyLines.push(line);
  }
  return {
    body: bodyLines.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    instruction,
  };
}

/** One list item → plain paragraph text (keep inner markdown/HTML). */
export function unwrapSingletonList(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';

  const mdLines = trimmed.split('\n').map(l => l.trim()).filter(Boolean);
  if (mdLines.length === 1 && /^[-*•]\s+\S/.test(mdLines[0])) {
    return stripListMarker(mdLines[0]);
  }
  if (mdLines.length === 1 && /^\d+[.)]\s+\S/.test(mdLines[0])) {
    return stripListMarker(mdLines[0]);
  }

  const htmlSingle = trimmed.match(
    /^<(?:ul|ol)[^>]*>\s*<li[^>]*>([\s\S]*?)<\/li>\s*<\/(?:ul|ol)>$/i
  );
  if (htmlSingle) return htmlSingle[1].trim();

  return trimmed;
}

function sameHint(a: string, b: string): boolean {
  return a.trim().toLowerCase().replace(/\.+$/, '') === b.trim().toLowerCase().replace(/\.+$/, '');
}

/**
 * Split knowledge-check OST into course-content synopsis vs player-chrome instruction.
 * One framing sentence is a paragraph; two or more points stay bullets.
 */
export function splitKnowledgeCheckOst(
  content: unknown,
  extraHint?: string
): { synopsis: string; instruction: string } {
  const text = coerceOstText(content).trim();
  const extra = (extraHint || '').trim();
  if (!text) {
    return { synopsis: '', instruction: extra };
  }

  const { body, instruction: fromContent } = extractInteractionHint(text);
  const instruction =
    fromContent && extra && sameHint(fromContent, extra)
      ? fromContent
      : fromContent || extra;

  if (!body) return { synopsis: '', instruction };

  const lines = body
    .split('\n')
    .map(l => l.replace(/^\s*[-*•]\s*/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (!lines.length) return { synopsis: '', instruction };

  const colonTeaching = lines.filter(l => /:\s+\S/.test(l)).length >= 2;
  const longProse = lines.filter(l => l.split(/\s+/).length > 14).length >= 2;
  if (colonTeaching || longProse) return { synopsis: '', instruction };

  if (lines.length === 1) {
    return { synopsis: unwrapSingletonList(body), instruction };
  }

  const display = body
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(l => stripListMarker(l))
    .filter(Boolean)
    .slice(0, 2)
    .map(l => `- ${l}`)
    .join('\n');

  return { synopsis: display, instruction };
}

/**
 * Knowledge-check on-screen text should frame the TASK, not teach the answers.
 * Colon-heavy "term: meaning" lists and long prose are treated as cheat sheets
 * and dropped in the player (teaching belongs in feedback after submit).
 */
export function knowledgeCheckFramingOst(content: unknown): string {
  return splitKnowledgeCheckOst(content).synopsis;
}

export function knowledgeCheckInstruction(content: unknown, extraHint?: string): string {
  return splitKnowledgeCheckOst(content, extraHint).instruction;
}

/** Short story / situation the learner reads before a quiz question (not the question itself). */
export function quizScenarioText(source: any): string {
  if (!source || typeof source !== 'object') return '';
  const d = source.data && typeof source.data === 'object' ? source.data : source;
  return String(d.scenarioText || d.stem || d.preamble || d.situation || '').trim();
}

const COUNT_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

function optionIsCorrect(opt: any): boolean {
  return opt?.isCorrect === true || opt?.correct === true;
}

function statedSelectCount(text: string): number | null {
  const selectMatch = String(text || '').match(
    /\b(?:select|choose|pick)\s+(?:the\s+)?(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\b/i
  );
  const whichMatch = String(text || '').match(
    /\bwhich\s+(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\b/i
  );
  const token = selectMatch?.[1] || whichMatch?.[1];
  if (!token) return null;
  const fromWord = COUNT_WORDS[token.toLowerCase()];
  if (fromWord) return fromWord;
  const n = parseInt(token, 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * When a stem says "select two" but the key marks a different number correct
 * (including all-of-the-above), drop the false count so learners are not
 * boxed into picking only N answers.
 */
export function alignQuizSelectPrompt(questionText: string, options?: any[]): string {
  const q = String(questionText || '');
  if (!q.trim() || !Array.isArray(options) || options.length < 2) return q;
  const stated = statedSelectCount(q);
  if (stated == null) return q;
  const correctCount = options.filter(optionIsCorrect).length;
  if (correctCount === stated) return q;
  let next = q.replace(
    /\b((?:select|choose|pick)\s+)(?:the\s+)?(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+/i,
    (_m, verb: string) => `${String(verb).replace(/\s+$/, '')} the `
  );
  next = next.replace(
    /\bwhich\s+(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+/i,
    'which '
  );
  return next;
}

export function applyAlignedQuizPrompt(target: any): any {
  if (!target || typeof target !== 'object') return target;
  const options = Array.isArray(target.options) ? target.options : [];
  const key = target.questionText != null ? 'questionText'
    : target.prompt != null ? 'prompt'
    : target.question != null ? 'question'
    : null;
  if (!key) return target;
  const aligned = alignQuizSelectPrompt(String(target[key] || ''), options);
  if (aligned === target[key]) return target;
  return { ...target, [key]: aligned };
}

export type QuizQuestionItem = {
  questionText: string;
  options: any[];
  feedback?: string;
  scenarioText?: string;
};

/** Drop a leading "Correct." / "Correct!" verdict. The player already shows Incorrect / Correct answer. */
export function stripLeadingQuizVerdict(text: string | null | undefined): string {
  const raw = String(text || '').trim();
  if (!raw) return '';
  return raw.replace(/^(that's\s+)?correct(?!\s+answer)[.!:]\s*/i, '').trim();
}

export function quizFeedbackText(...candidates: Array<string | null | undefined>): string {
  for (const c of candidates) {
    const raw = String(c || '').trim();
    if (!raw) continue;
    const next = stripLeadingQuizVerdict(raw);
    if (next) return next;
  }
  return '';
}

/** Keep the keyed answer on the option object so player shuffle can move it. */
export function optionsWithCorrectFlags(options: any[] | undefined, correctAnswer?: unknown): any[] {
  if (!Array.isArray(options) || !options.length) return options ? options.slice() : [];
  if (options.some(o => o && typeof o === 'object' && (o.isCorrect === true || o.correct === true))) {
    return options;
  }
  const indices = Array.isArray(correctAnswer)
    ? correctAnswer.map(n => Number(n)).filter(n => Number.isFinite(n))
    : (typeof correctAnswer === 'number' && Number.isFinite(correctAnswer) ? [correctAnswer] : []);
  if (!indices.length) return options;
  return options.map((o, i) => {
    if (!o || typeof o !== 'object') return o;
    return { ...o, isCorrect: indices.includes(i) };
  });
}

function packQuizQuestion(q: any, fallbackScenario?: string): QuizQuestionItem | null {
  if (!q || typeof q !== 'object') return null;
  const options = optionsWithCorrectFlags(Array.isArray(q.options) ? q.options : [], q.correctAnswer);
  const questionText = String(q.questionText || q.prompt || q.question || '').trim();
  if (!questionText || options.length < 2) return null;
  const scenarioText = quizScenarioText(q) || fallbackScenario || '';
  const packed = compactLeakingQuizQuestion({
    questionText: alignQuizSelectPrompt(questionText, options),
    options,
    feedback: q.feedback != null ? String(q.feedback) : undefined,
    scenarioText: scenarioText || undefined,
  });
  const feedback = packed.feedback != null ? stripLeadingQuizVerdict(packed.feedback) : '';
  return {
    ...packed,
    feedback: feedback || undefined,
  };
}

/** One or more scored questions on a quiz / multiple-answers slide. */
export function quizQuestionList(source: any): QuizQuestionItem[] {
  if (!source || typeof source !== 'object') return [];
  const d = source.data && typeof source.data === 'object' ? source.data : source;
  const nested = Array.isArray(d.questions)
    ? d.questions
    : (Array.isArray(source.questions) ? source.questions : null);
  if (nested && nested.length) {
    return nested
      .map((q: any) => packQuizQuestion(q, quizScenarioText(source)))
      .filter(Boolean) as QuizQuestionItem[];
  }
  const one = packQuizQuestion(d, quizScenarioText(source));
  return one ? [one] : [];
}

export const QUIZ_EDIT_TYPES = new Set([
  'quiz',
  'multiple-choice',
  'multiple-answers',
  'multiple-answer',
  'true-false',
  'knowledge-check',
]);

export function isQuizKnowledgeCheckType(type?: string): boolean {
  return QUIZ_EDIT_TYPES.has(String(type || ''));
}

function asEditOptions(options: any[] | undefined): any[] {
  return (options || []).map((o, i) => {
    if (typeof o === 'string') {
      return { id: String.fromCharCode(97 + i), text: o, isCorrect: false };
    }
    const text = String(o?.text || o?.label || '').trim();
    return {
      ...o,
      id: o?.id || String.fromCharCode(97 + i),
      text,
      isCorrect: !!(o?.isCorrect || o?.correct),
    };
  });
}

const EMPTY_KC_OPTIONS = [
  { id: 'a', text: '', isCorrect: true },
  { id: 'b', text: '', isCorrect: false },
  { id: 'c', text: '', isCorrect: false },
  { id: 'd', text: '', isCorrect: false },
];

/** Question + choices for Edit Slide — prefers interactions[0] (player source) over data. */
export function knowledgeCheckEditQuestions(slide: any): QuizQuestionItem[] {
  const listed = quizQuestionList(slide?.interactions?.[0] || slide?.data || slide);
  if (listed.length) {
    return listed.map(q => ({
      ...q,
      options: asEditOptions(q.options),
    }));
  }
  const raw = slide?.interactions?.[0] || slide?.data || {};
  const questionText = String(raw.questionText || raw.prompt || raw.question || '').trim();
  const options = asEditOptions(raw.options);
  if (questionText || options.length) {
    return [{
      questionText,
      options: options.length >= 2 ? options : EMPTY_KC_OPTIONS.map(o => ({ ...o })),
      feedback: raw.feedback != null ? String(raw.feedback) : undefined,
      scenarioText: quizScenarioText(slide) || undefined,
    }];
  }
  return [{
    questionText: '',
    options: EMPTY_KC_OPTIONS.map(o => ({ ...o })),
    scenarioText: quizScenarioText(slide) || undefined,
  }];
}

function quizPayloadFromQuestions(
  questions: QuizQuestionItem[],
  extra?: { scenarioText?: string; feedback?: string },
): Record<string, unknown> {
  const first = questions[0] || { questionText: '', options: [] as any[] };
  const scenarioText = extra?.scenarioText ?? first.scenarioText ?? '';
  const feedback = extra?.feedback ?? first.feedback ?? '';
  const payload: Record<string, unknown> = {
    questionText: first.questionText,
    prompt: first.questionText,
    options: first.options,
    scenarioText,
    feedback,
    questions: questions.length > 1 ? questions : undefined,
  };
  return payload;
}

/**
 * Write edited KC questions to both `data` and `interactions[0]` so the player
 * (which prefers interactions[0]) and QC/review (which read data) stay in sync.
 */
export function applyKnowledgeCheckEdits(
  slide: any,
  questions: QuizQuestionItem[],
  extra?: { scenarioText?: string; feedback?: string },
): any {
  const payload = quizPayloadFromQuestions(questions, extra);
  const next: any = {
    ...slide,
    data: { ...(slide?.data || {}), ...payload },
  };
  if (Array.isArray(slide?.interactions) && slide.interactions[0] && typeof slide.interactions[0] === 'object') {
    next.interactions = [
      { ...slide.interactions[0], ...payload },
      ...slide.interactions.slice(1),
    ];
  } else if (Array.isArray(slide?.interactions) && slide.interactions.length === 0) {
    next.interactions = [{ ...payload }];
  }
  return next;
}

export function setKnowledgeCheckCorrect(
  questions: QuizQuestionItem[],
  questionIndex: number,
  optionIndex: number,
  multi: boolean,
): QuizQuestionItem[] {
  return questions.map((q, qi) => {
    if (qi !== questionIndex) return q;
    const options = (q.options || []).map((o, oi) => {
      if (multi) {
        if (oi !== optionIndex) return o;
        const nextCorrect = !(o.isCorrect || o.correct);
        return { ...o, isCorrect: nextCorrect, correct: nextCorrect };
      }
      return { ...o, isCorrect: oi === optionIndex, correct: oi === optionIndex };
    });
    return { ...q, options };
  });
}

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Stable permutation so KC option order does not change across re-renders. */
export function shuffleKnowledgeCheckOptions<T>(options: T[] | undefined, seed: string): T[] {
  if (!Array.isArray(options) || options.length < 2) return options ? options.slice() : [];
  const next = options.slice();
  let h = hashSeed(seed);
  for (let i = next.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const j = h % (i + 1);
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/** Previous / Next on a multi-question KC so revisit and Edit review are not stuck on the last item. */
export function knowledgeCheckSeqNav(opts: {
  questionCount: number;
  qIndex: number;
  currentSubmitted: boolean;
}): { showPrev: boolean; showNext: boolean } {
  const count = Math.max(0, Number(opts.questionCount) || 0);
  const qIndex = Math.min(Math.max(0, Number(opts.qIndex) || 0), Math.max(0, count - 1));
  if (count <= 1) return { showPrev: false, showNext: false };
  return {
    showPrev: qIndex > 0,
    showNext: qIndex < count - 1 && !!opts.currentSubmitted,
  };
}

/** Shuffle each knowledge-check question's choices. Mastery exam is a separate renderer. */
export function shuffleQuizQuestionOptions(questions: QuizQuestionItem[], seed: string): QuizQuestionItem[] {
  if (!Array.isArray(questions) || !questions.length) return questions || [];
  return questions.map((q, i) => ({
    ...q,
    options: shuffleKnowledgeCheckOptions(q.options, `${seed}:${i}:${q.questionText || ''}`),
  }));
}

/**
 * Empty branching-scenario payloads with quiz options should play as a KC.
 * Used when a storyboard "Scenario:" screen was typed as ScenarioEngine.
 */
export function emptyScenarioQuizKind(slide: any): 'quiz' | 'multiple-answers' | null {
  if (!slide || slide.type !== 'scenario') return null;
  const d = slide.data || {};
  if (Array.isArray(d.nodes) && d.nodes.length > 0 && d.startNodeId) return null;
  const opts = d.options || slide.interactions?.[0]?.options;
  if (!Array.isArray(opts) || opts.length < 2) return null;
  const correct = opts.filter((o: any) => o?.isCorrect === true || o?.correct === true).length;
  return correct >= 2 ? 'multiple-answers' : 'quiz';
}
