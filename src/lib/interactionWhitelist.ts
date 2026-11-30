/** Content interaction types that may appear as slide.type (not quiz/KC). */
export const CONTENT_INTERACTION_TYPES = new Set([
  'content', 'diagram', 'key-takeaways', 'summary', 'title',
  'flashcards', 'timeline', 'hotspot', 'scenario',
  'tabbed-horizontal', 'tabbed-vertical', 'folder-explorer',
  'carousel-panel', 'click-reveal', 'accordion', 'choice-cards',
]);

export const QUIZ_SLIDE_TYPES = new Set([
  'quiz', 'sorting', 'matching', 'drop-targets',
  'multiple-choice', 'multiple-answers', 'true-false', 'knowledge-check',
]);

/**
 * Hard-enforce Course Settings interaction whitelist on outline/hydrated slides.
 * Disallowed content interactions become click-reveal / tabs / content.
 * Quiz/KC types are left for the knowledge-check budget.
 */
export function coerceInteractionTypes(
  modules: Array<{ slides?: Array<{ type?: string; [k: string]: any }> }>,
  allowed: string[],
  opts?: { includeDiagrams?: boolean },
): typeof modules {
  const allow = new Set(
    (allowed || [])
      .filter(t => !QUIZ_SLIDE_TYPES.has(t))
      .map(t => (t === 'accordion' ? 'click-reveal' : t))
  );
  allow.add('content');
  if (opts?.includeDiagrams !== false) allow.add('diagram');
  allow.add('key-takeaways');
  allow.add('summary');
  allow.add('title');

  const fallback =
    [...allow].find(t => t === 'click-reveal')
    || [...allow].find(t => t.startsWith('tabbed'))
    || 'content';

  return (modules || []).map(mod => ({
    ...mod,
    slides: (mod.slides || []).map(s => {
      const raw = s.type === 'accordion' ? 'click-reveal' : (s.type || 'content');
      if (QUIZ_SLIDE_TYPES.has(raw)) return s.type === 'accordion' ? { ...s, type: 'click-reveal' } : s;
      if (raw === 'diagram' && !allow.has('diagram')) {
        return { ...s, type: 'content' };
      }
      if (!CONTENT_INTERACTION_TYPES.has(raw) || allow.has(raw)) {
        return raw === s.type ? s : { ...s, type: raw };
      }
      return { ...s, type: fallback };
    }),
  }));
}
