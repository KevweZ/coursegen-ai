import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { coerceInteractionTypes } from './interactionWhitelist.ts';

test('choice-cards are remapped when the author did not enable that type', () => {
  const modules = [{
    slides: [
      { id: 's1', type: 'choice-cards', title: 'Speed Limits Across Driving Environments' },
      { id: 's2', type: 'click-reveal', title: 'Traffic Signs' },
      { id: 's3', type: 'quiz', title: 'Knowledge Check: Speed Limits' },
    ],
  }];
  const next = coerceInteractionTypes(modules, ['tabbed-horizontal', 'tabbed-vertical', 'click-reveal']);
  assert.notEqual(next[0].slides[0].type, 'choice-cards');
  assert.equal(next[0].slides[0].type, 'click-reveal');
  assert.equal(next[0].slides[1].type, 'click-reveal');
  assert.equal(next[0].slides[2].type, 'quiz');
});

test('choice-cards stay when the author enabled them', () => {
  const next = coerceInteractionTypes(
    [{ slides: [{ id: 's1', type: 'choice-cards', title: 'Pick the right tile' }] }],
    ['choice-cards', 'click-reveal'],
  );
  assert.equal(next[0].slides[0].type, 'choice-cards');
});

test('outline and hydrate always coerce against the live interaction whitelist', () => {
  const ai = readFileSync(resolve(process.cwd(), 'src/services/aiService.ts'), 'utf8');
  assert.match(ai, /parsedOutline\.modules = coerceInteractionTypes/);
  assert.match(ai, /fullCourse\.modules = coerceInteractionTypes/);
  assert.doesNotMatch(ai, /if \(hydrateInteractions\.length\) \{/);
  assert.doesNotMatch(
    ai,
    /allowed\.length \? allowed : \['content', 'click-reveal', 'tabbed-horizontal', 'choice-cards'\]/,
  );
  assert.match(ai, /Allowed teaching interaction types \(Course Settings\)/);
});

test('default Course Settings do not enable choice-cards', () => {
  const storage = readFileSync(resolve(process.cwd(), 'src/lib/courseSettingsStorage.ts'), 'utf8');
  const defaults = storage.slice(
    storage.indexOf('export const DEFAULT_COURSE_SETTINGS'),
    storage.indexOf('gameTemplateIds: []'),
  );
  assert.match(defaults, /tabbed-horizontal/);
  assert.doesNotMatch(defaults, /choice-cards/);
});
