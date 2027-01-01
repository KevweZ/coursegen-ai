/**
 * Visual Mockup: compile consecutive PPT frames into NexCourse screens.
 * Photos and developer instructions map onto existing interactions.
 * Not a freeform canvas.
 */

export type VisualMockupFrame = {
  slideIndex: number;
  title: string;
  body: string;
  notes: string;
};

export type VisualMockupBehavior = {
  visitAll: boolean;
  attempts: number;
  scored: boolean;
};

export type VisualMockupItem = {
  label: string;
  body: string;
};

export type CompiledMockupScreen = {
  title: string;
  type: string;
  learnerOst: string;
  narration: string;
  developerNotes: string;
  sourceSlideIndexes: number[];
  items: VisualMockupItem[];
  behavior: VisualMockupBehavior;
};

export type MockupSourceImage = {
  dataUrl: string;
  width?: number;
  height?: number;
  sourceSlideIndex?: number;
  contentScore?: number;
};

const SKIP_TITLE =
  /^(table of contents|conventions?|developer(?: notes?)?|asset manifest|qa(?: checklist)?|photo (?:ids?|library)|storyboard notes?)$/i;

const DEV_LINE =
  /^\s*(?:learner\s+clicks?|learners?\s+(?:click|select|drag|drop)|photo\s*id\s*:|suggested\s+graphic|\[dev[:\]]|dev(?:eloper)?\s*(?:note|instruction|copy)|object\s+states?|timeline\s*:|two\s+attempts|continue\s+after\s+all|after\s+all\s+(?:are\s+)?(?:clicked|visited|selected)|hover\s+(?:state|glow|over)|asset\s+(?:id|filename)|123rf|click\s+the\s+continue\s+button|build\s+logic|layer\s*:|popup\s*:)/i;

function hasInlineDev(line: string): boolean {
  return /\bphoto\s*id\s*:\s*\S+/i.test(line);
}

const CHROME_SLIDE_TYPES = new Set([
  'title', 'cover', 'module-cover', 'module-overview', 'course-objectives',
  'learning-objectives', 'objectives', 'player-tour', 'mastery-exam',
  'exam-intro', 'exam-results', 'closing', 'hub', 'hub-menu',
]);

export function isDeveloperLine(line: string): boolean {
  const t = String(line || '').replace(/^[-*•]\s+/, '').trim();
  if (!t) return false;
  return DEV_LINE.test(t);
}

export function stripDeveloperCopy(text: string): string {
  const src = String(text || '');
  if (!src.trim()) return '';
  const lines = src.split(/\n/);
  const kept = lines
    .map(line => line.replace(/\bphoto\s*id\s*:\s*\S+/gi, '').trimEnd())
    .filter(line => !isDeveloperLine(line))
    .filter(line => line.trim() || line === '');
  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function normalizeMockupTitle(title: string): string {
  return String(title || '')
    .toLowerCase()
    .replace(/\b(?:state|clicked|hover|layer|popup|selected)\s*\d*\b/g, '')
    .replace(/\(\s*(?:clicked|hover|selected|state\s*\d+)\s*\)/gi, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function displayTitle(title: string): string {
  return String(title || '')
    .replace(/\s*\(\s*(?:clicked|hover|selected|state\s*\d+)\s*\)\s*$/i, '')
    .replace(/\s+[–—-]\s*(?:state|clicked|hover)\s*\d*\s*$/i, '')
    .trim();
}

export function parsePptExtractFrames(markdown: string): VisualMockupFrame[] {
  const src = String(markdown || '').trim();
  if (!src) return [];
  const chunks = src.split(/\n---\n/);
  const frames: VisualMockupFrame[] = [];
  for (const chunk of chunks) {
    const heading = chunk.match(/^##\s+Slide\s+(\d+)\s*(?::\s*(.*))?$/im);
    if (!heading) continue;
    const slideIndex = parseInt(heading[1], 10);
    const title = String(heading[2] || '').trim();
    let rest = chunk.slice(heading.index! + heading[0].length).trim();
    let notes = '';
    const notesMatch = rest.match(/>\s*\*\*Speaker Notes:\*\*\s*([\s\S]*)$/i);
    if (notesMatch) {
      notes = notesMatch[1].trim();
      rest = rest.slice(0, notesMatch.index).trim();
    }
    frames.push({ slideIndex, title, body: rest, notes });
  }
  return frames;
}

function learnerLines(text: string): string[] {
  return stripDeveloperCopy(text)
    .split(/\n/)
    .map(l => l.replace(/^[-*•]\s+/, '').trim())
    .filter(Boolean);
}

function compactItemLabel(raw: string): VisualMockupItem {
  const t = String(raw || '').replace(/^[-*•]\s+/, '').trim();
  const m = t.match(/^(.{2,40}?)\s*:\s+(.+)$/);
  if (m && m[1].split(/\s+/).length <= 6) {
    return { label: m[1].trim(), body: m[2].trim() };
  }
  return { label: t, body: '' };
}

function collectItems(frames: VisualMockupFrame[]): VisualMockupItem[] {
  const seen = new Set<string>();
  const items: VisualMockupItem[] = [];
  for (const frame of frames) {
    for (const line of learnerLines(frame.body)) {
      if (line.length > 80) continue;
      const item = compactItemLabel(line);
      const key = item.label.toLowerCase();
      if (seen.has(key)) {
        const existing = items.find(i => i.label.toLowerCase() === key);
        if (existing && item.body && !existing.body) existing.body = item.body;
        continue;
      }
      seen.add(key);
      items.push(item);
    }
  }
  return items;
}

function combinedDev(frames: VisualMockupFrame[]): string {
  const lines: string[] = [];
  for (const frame of frames) {
    for (const blob of [frame.body, frame.notes]) {
      for (const line of String(blob || '').split(/\n/)) {
        if (isDeveloperLine(line) || hasInlineDev(line)) lines.push(line.trim());
      }
    }
  }
  return lines.join('\n');
}

function combinedLearnerOst(frames: VisualMockupFrame[]): string {
  const first = frames[0];
  if (!first) return '';
  const bullets = learnerLines(first.body);
  if (!bullets.length) return stripDeveloperCopy(first.body);
  return bullets.map(b => `- ${b}`).join('\n');
}

function combinedNarration(frames: VisualMockupFrame[]): string {
  for (const frame of frames) {
    const notes = stripDeveloperCopy(frame.notes);
    if (notes) return notes;
  }
  return '';
}

export function inferMockupInteraction(devAndLearner: string, itemCount: number): string {
  const t = String(devAndLearner || '').toLowerCase();
  const scored =
    /\b(?:knowledge\s*check|which of the following|select the correct|two attempts|exit check|keys\s*:|pass score)\b/.test(t);
  if (scored) {
    if (/\bselect\s+(?:two|all that apply)\b/.test(t)) return 'multiple-answers';
    return 'quiz';
  }
  if (/\b(?:drag|drop[\s-]?target|bin|categor)/.test(t)) {
    if (/\b(?:order|sequence|arrange|step)\b/.test(t)) return 'sorting';
    if (/\b(?:pair|match)\b/.test(t)) return 'matching';
    return 'drop-targets';
  }
  if (/\b(?:match(?:ing)?|pair each)\b/.test(t)) return 'matching';
  if (/\bhotspot|click (?:on )?(?:the )?(?:diagram|map|photo|image)\b/.test(t) && /\bhotspot|diagram|map\b/.test(t)) {
    return 'hotspot';
  }
  if (/\b(?:tabbed|tabs?|process steps?|step 0?1)\b/.test(t)) {
    return itemCount >= 5 ? 'tabbed-vertical' : 'tabbed-horizontal';
  }
  const clickExplore =
    /\b(?:click each|click the (?:images?|photos?|signs?)|visit all|continue after all|select each)\b/.test(t);
  if (clickExplore || itemCount >= 2) {
    return itemCount > 0 && itemCount <= 4 ? 'choice-cards' : 'click-reveal';
  }
  return 'content';
}

function shouldSkipGroup(
  frames: VisualMockupFrame[],
  title: string,
  learnerOst: string,
  type: string,
): boolean {
  if (SKIP_TITLE.test(normalizeMockupTitle(title) || title)) return true;
  if (type !== 'content') return false;
  return !learnerOst.trim();
}

export function compileVisualMockupScreens(frames: VisualMockupFrame[]): CompiledMockupScreen[] {
  if (!frames.length) return [];
  const groups: VisualMockupFrame[][] = [];
  let current: VisualMockupFrame[] = [];
  let currentKey = '';
  for (const frame of frames) {
    const key = normalizeMockupTitle(frame.title) || `__empty_${frame.slideIndex}`;
    const same =
      current.length > 0 &&
      (key === currentKey ||
        (!normalizeMockupTitle(frame.title) &&
          !normalizeMockupTitle(current[current.length - 1].title) &&
          frame.slideIndex === current[current.length - 1].slideIndex + 1));
    if (same) {
      current.push(frame);
    } else {
      if (current.length) groups.push(current);
      current = [frame];
      currentKey = key;
    }
  }
  if (current.length) groups.push(current);

  const screens: CompiledMockupScreen[] = [];
  for (const group of groups) {
    const rawTitle = group.map(f => f.title).find(Boolean) || `Slide ${group[0].slideIndex}`;
    const title = displayTitle(rawTitle) || rawTitle;
    const learnerOst = combinedLearnerOst(group);
    const developerNotes = combinedDev(group);
    const items = collectItems(group);
    const narration = combinedNarration(group);
    const blob = `${developerNotes}\n${learnerOst}\n${narration}`;
    const type = inferMockupInteraction(blob, items.length);
    if (shouldSkipGroup(group, title, learnerOst, type)) continue;
    const visitAll = /\b(?:continue after all|visit all|after all (?:are )?(?:clicked|visited|selected)|select each)\b/i.test(blob);
    const scored = type === 'quiz' || type === 'multiple-answers';
    const attempts = /\btwo attempts\b/i.test(blob) ? 2 : scored ? 1 : 0;
    screens.push({
      title,
      type,
      learnerOst,
      narration,
      developerNotes,
      sourceSlideIndexes: group.map(f => f.slideIndex),
      items: type === 'content' ? [] : items,
      behavior: { visitAll, attempts, scored },
    });
  }
  return screens;
}

export function formatCompiledMockupSpec(screens: CompiledMockupScreen[]): string {
  const lines: string[] = [
    `VISUAL MOCKUP — ${screens.length} learner screen(s) compiled from consecutive PPT frames.`,
    'One NexCourse slide per screen below. Do not emit extra frames for object states.',
    'Developer notes are behavior only — never on-screen text.',
    '',
  ];
  screens.forEach((screen, i) => {
    lines.push(`## Screen ${i + 1}: ${screen.title}`);
    lines.push(`Type: ${screen.type}`);
    lines.push(`Source PPT slides: ${screen.sourceSlideIndexes.join(', ')}`);
    const bits: string[] = [];
    if (screen.behavior.visitAll) bits.push('visit-all before Continue');
    if (screen.behavior.attempts >= 2) bits.push(`${screen.behavior.attempts} attempts`);
    if (screen.behavior.scored) bits.push('scored knowledge check');
    if (bits.length) lines.push(`Behavior: ${bits.join('; ')}`);
    if (screen.learnerOst) lines.push(`OST:\n${screen.learnerOst}`);
    if (screen.narration) lines.push(`Narration: ${screen.narration}`);
    if (screen.items.length) {
      lines.push('Items:');
      for (const item of screen.items) {
        lines.push(item.body ? `- ${item.label}: ${item.body}` : `- ${item.label}`);
      }
    }
    if (screen.developerNotes) lines.push(`Developer (do not show): ${screen.developerNotes.replace(/\n/g, ' | ')}`);
    lines.push('');
  });
  return lines.join('\n').trim();
}

export const VISUAL_MOCKUP_SOURCE_CHARS = 36000;

export function visualMockupSourceWindow(text: string, maxChars = VISUAL_MOCKUP_SOURCE_CHARS): string {
  const frames = parsePptExtractFrames(text);
  const screens = compileVisualMockupScreens(frames);
  const spec = screens.length
    ? formatCompiledMockupSpec(screens)
    : stripDeveloperCopy(String(text || ''));
  if (spec.length <= maxChars) return spec;
  return spec.slice(0, maxChars);
}

export function visualMockupNeedsVisitAll(screens: CompiledMockupScreen[]): boolean {
  return (screens || []).some(s => s.behavior.visitAll);
}

export function visualMockupAnalyzeInstructions(): string {
  return `VISUAL MOCKUP MODE — this PowerPoint is a FRAME-BY-FRAME mockup of the finished course, not a lecture and not an OST table spec.
- Consecutive PPT slides that share a title (or are object-state / clicked / hover variants) are ONE learner screen. Do not treat each PPT slide as a course slide.
- Developer copy (Learner clicks…, Photo ID:, Suggested graphic, Continue after all clicked, [DEV], hover/timeline notes) is BEHAVIOR, never learner on-screen text.
- The COURSE TOPIC is the subject on the mockup (e.g. emergency response), NEVER "storyboarding" or "PowerPoint".
- Copy listed learner objectives VERBATIM when present. objectivesInferred MUST be false when the mockup already lists them.
- Skip conventions, photo-library index, developer handoff, and QA checklist screens.
- detectedStructure should name the compiled learner screens (not the raw PPT slide count).
- Map instructions onto NexCourse types:
  click each / visit-all / click the photos → choice-cards (1–4) or click-reveal (5+)
  drag to bins → drop-targets or matching; sequence → sorting
  knowledge check / which of the following / two attempts → quiz or multiple-answers
  tabs / process steps → tabbed-horizontal (3–4) or tabbed-vertical (5+)
  hotspot / click the diagram → hotspot
- Photos already in the PPT become the visuals. Do not ask for AI images in the analysis.`;
}

export function visualMockupOutlineInstructions(allowedContentTypes: string[]): string {
  const allowed = allowedContentTypes.join(', ') || 'content, click-reveal, tabbed-horizontal, hotspot, choice-cards';
  return `VISUAL MOCKUP MODE — follow the COMPILED learner screens (consecutive PPT frames already grouped). Do not redesign into a new course and do not emit one slide per PPT frame.
HARD RULES:
- One NexCourse teaching/interaction slide per compiled Screen N below. Keep that screen's title.
- Do NOT add extra teaching slides for enabling coverage. Do NOT add extra Knowledge Checks beyond screens marked as a check.
- Do NOT generate module title, overview, or objectives slides (the player injects chrome).
- Honor the interaction named on each screen when NexCourse has that type (${allowed}).
  click each / visit-all / click the photos on a TEACHING screen → choice-cards (1–4 tiles) or click-reveal (5+)
  drag / bins → drop-targets (categorize) or matching (pairs) or sorting (order) as Knowledge Check types when scored
  knowledge check / which of the following / two attempts → quiz (one correct) or multiple-answers (select two / all that apply)
  tabs / process → tabbed-horizontal (3–4 steps) or tabbed-vertical (5+)
  hotspot / click the diagram → hotspot
- A situation box plus one question is a knowledge check with scenarioText. Multi-node decision trees may use type "scenario" only when that type is allowed.
- Developer notes must not appear as slide titles or OST.
- Module count: one module unless the mockup clearly labels multiple modules.
- If the mockup already has a Key Takeaways / summary screen, that is the ONE module summary.`;
}

export function visualMockupHydrateInstructions(): string {
  return `VISUAL MOCKUP MODE — compiled Screen OST and narration are the source of truth. These rules OVERRIDE the short-bullet rewrite and CEAP formula.
- OST → slide content / interaction item text. Keep wording close; do not invent extra bullets or paste developer instructions.
- NARRATION → voiceOverText from Speaker Notes after stripping developer lines. Knowledge checks still use voiceOverText "".
- Never put Photo ID, Suggested graphic, Learner clicks, [DEV], hover/timeline, or asset filenames on the learner slide.
- Interaction items (tabs, click-reveal terms, cards, quiz options) come from the compiled Items list.
- Click-to-explore / visit-all / no Keys → choice-cards data.mode = "explore" (1–4) or click-reveal (5+). No Check button.
- Scored checks → quiz / multiple-answers. Two attempts is a quiz behavior note, not on-screen text.
- Drag-to-bins → drop-targets or matching as specified. Do not invent extra bins.
- Visuals come from the PPT photos on those source slides (applied after hydrate). Do not write "missing image" or Photo ID numbers on screen.`;
}

function titlesRoughlyMatch(a: string, b: string): boolean {
  const norm = (s: string) => normalizeMockupTitle(s).replace(/knowledge\s*check\s*/g, '').trim();
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

function isBackdropCandidate(img: MockupSourceImage): boolean {
  const w = img.width || 0;
  const h = img.height || 0;
  if (w < 640 || h < 360) return false;
  const ar = w / Math.max(1, h);
  return ar >= 1.25 && ar <= 2.2;
}

function imagesForScreen(screen: CompiledMockupScreen, images: MockupSourceImage[]): MockupSourceImage[] {
  const set = new Set(screen.sourceSlideIndexes);
  return (images || []).filter(img => {
    const idx = img.sourceSlideIndex;
    return typeof idx === 'number' && set.has(idx) && img.dataUrl;
  });
}

function takeUnused(list: MockupSourceImage[], used: Set<string>): MockupSourceImage | undefined {
  return list.find(img => !used.has(img.dataUrl));
}

function stampDevStripped(value: string): string {
  return stripDeveloperCopy(value);
}

function matchScreen(
  slide: { title?: string; type?: string },
  screens: CompiledMockupScreen[],
  used: Set<number>,
  fallbackIndex: number,
): CompiledMockupScreen | undefined {
  const hit = screens.find((s, i) => !used.has(i) && titlesRoughlyMatch(slide.title || '', s.title));
  if (hit) {
    used.add(screens.indexOf(hit));
    return hit;
  }
  const teaching = !CHROME_SLIDE_TYPES.has(String(slide.type || ''));
  if (!teaching) return undefined;
  const next = screens.find((_, i) => !used.has(i));
  if (next && fallbackIndex >= 0) {
    used.add(screens.indexOf(next));
    return next;
  }
  return undefined;
}

/** Strip leftover developer copy from a hydrated course using compiled screens. */
export function applyVisualMockupCopy<T extends { modules?: Array<{ slides?: any[] }> }>(
  course: T,
  screens: CompiledMockupScreen[],
): T {
  if (!course?.modules?.length) return course;
  const used = new Set<number>();
  let teachingIndex = 0;
  return {
    ...course,
    modules: course.modules.map(mod => ({
      ...mod,
      slides: (mod.slides || []).map((slide: any) => {
        if (CHROME_SLIDE_TYPES.has(String(slide.type || ''))) return slide;
        const screen = matchScreen(slide, screens, used, teachingIndex++);
        const content = stampDevStripped(slide.content || '');
        const voice = stampDevStripped(slide.voiceOverText || slide.narration || '');
        let data = slide.data ? { ...slide.data } : undefined;
        if (data) {
          if (typeof data.caption === 'string') data.caption = stampDevStripped(data.caption);
          for (const key of ['tabs', 'items', 'cards'] as const) {
            if (!Array.isArray(data[key])) continue;
            data[key] = data[key].map((row: any) => ({
              ...row,
              content: typeof row.content === 'string' ? stampDevStripped(row.content) : row.content,
              definition: typeof row.definition === 'string' ? stampDevStripped(row.definition) : row.definition,
              body: typeof row.body === 'string' ? stampDevStripped(row.body) : row.body,
              reveal: typeof row.reveal === 'string' ? stampDevStripped(row.reveal) : row.reveal,
              label: typeof row.label === 'string' ? stampDevStripped(row.label) : row.label,
              term: typeof row.term === 'string' ? stampDevStripped(row.term) : row.term,
            }));
          }
        }
        const next: any = {
          ...slide,
          content: content || screen?.learnerOst || slide.content,
          voiceOverText: voice || screen?.narration || slide.voiceOverText,
          data,
        };
        if (screen?.behavior.visitAll) {
          next.data = { ...(next.data || {}), visitAll: true };
        }
        return next;
      }),
    })),
  };
}

/** Place PPT photos onto compiled screens: backdrop + in-flow / item images. Never stamps hubImage. */
export function applyVisualMockupMedia<T extends { coverImage?: string; modules?: Array<{ slides?: any[] }>; hubImage?: string }>(
  course: T,
  screens: CompiledMockupScreen[],
  images: MockupSourceImage[],
): T {
  if (!course?.modules?.length || !images?.length) return course;
  const usedUrls = new Set<string>();
  const usedScreens = new Set<number>();
  let teachingIndex = 0;
  let coverUrl = course.coverImage;

  const next = {
    ...course,
    modules: course.modules.map(mod => ({
      ...mod,
      slides: (mod.slides || []).map((slide: any) => {
        if (CHROME_SLIDE_TYPES.has(String(slide.type || ''))) return slide;
        const screen = matchScreen(slide, screens, usedScreens, teachingIndex++);
        if (!screen) return slide;
        const pool = imagesForScreen(screen, images);
        if (!pool.length) return slide;
        const ranked = [...pool].sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0));
        const backdrop = ranked.find(img => isBackdropCandidate(img) && !usedUrls.has(img.dataUrl));
        let out = { ...slide };
        if (backdrop && slide.type !== 'quiz' && slide.type !== 'multiple-answers' && slide.type !== 'knowledge-check') {
          usedUrls.add(backdrop.dataUrl);
          out = {
            ...out,
            backgroundImage: out.backgroundImage || backdrop.dataUrl,
            backgroundDim: out.backgroundDim !== false,
            backgroundPanel: out.backgroundPanel !== false,
          };
          if (!coverUrl) coverUrl = backdrop.dataUrl;
        }
        const rest = ranked.filter(img => img.dataUrl !== backdrop?.dataUrl);

        if (out.type === 'hotspot') {
          const img = takeUnused(rest, usedUrls) || (!out.imageUrl && backdrop ? backdrop : undefined);
          if (img && !out.imageUrl && !out.coverImage && !out.data?.imageUrl) {
            usedUrls.add(img.dataUrl);
            out = { ...out, imageUrl: img.dataUrl, data: { ...(out.data || {}), imageUrl: img.dataUrl } };
          }
          return out;
        }

        if (out.type === 'tabbed-horizontal' || out.type === 'tabbed-vertical') {
          const key = Array.isArray(out.data?.tabs) ? 'tabs' : (Array.isArray(out.data?.items) ? 'items' : 'tabs');
          const list = [...(out.data?.[key] || [])];
          const nextList = list.map((tab: any) => {
            if (tab?.imageUrl) return tab;
            const img = takeUnused(rest, usedUrls);
            if (!img) return tab;
            usedUrls.add(img.dataUrl);
            return { ...tab, imageUrl: img.dataUrl };
          });
          let data = { ...(out.data || {}), [key]: nextList };
          if (!data.introImageUrl) {
            const intro = takeUnused(rest, usedUrls);
            if (intro) {
              usedUrls.add(intro.dataUrl);
              data = { ...data, introImageUrl: intro.dataUrl };
            }
          }
          return { ...out, data };
        }

        if (out.type === 'click-reveal' || out.type === 'accordion') {
          const list = [...(out.data?.items || [])];
          const nextList = list.map((item: any) => {
            if (item?.imageUrl) return item;
            const img = takeUnused(rest, usedUrls);
            if (!img) return item;
            usedUrls.add(img.dataUrl);
            return { ...item, imageUrl: img.dataUrl };
          });
          return { ...out, data: { ...(out.data || {}), items: nextList } };
        }

        if (out.type === 'content' || out.type === 'summary' || out.type === 'key-takeaways') {
          if (!out.imageUrl) {
            const img = takeUnused(rest, usedUrls);
            if (img) {
              usedUrls.add(img.dataUrl);
              out = { ...out, imageUrl: img.dataUrl };
            }
          }
        }
        return out;
      }),
    })),
  };

  if (!next.coverImage && coverUrl) {
    return { ...next, coverImage: coverUrl };
  }
  return next;
}
