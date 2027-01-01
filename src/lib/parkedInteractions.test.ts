import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  PARKED_INTERACTION_TYPES,
  stripParkedInteractionTypes,
} from './parkedInteractions.ts';
import { STORYBOARD_CONTENT_TYPES, remapStoryboardScenarioSlide } from './storyboardSource.ts';

function src(rel: string): string {
  return readFileSync(resolve(process.cwd(), rel), 'utf8');
}

test('scenario is author-selectable and is not stripped from saved interaction types', () => {
  assert.equal((PARKED_INTERACTION_TYPES as readonly string[]).includes('scenario'), false);
  assert.deepEqual(
    stripParkedInteractionTypes(['click-reveal', 'scenario', 'hotspot', 'tabbed-horizontal']),
    ['click-reveal', 'scenario', 'hotspot', 'tabbed-horizontal'],
  );
});

test('author pickers offer Scenario; Game Modes stay parked; marketing carousel stays filtered', () => {
  const settings = src('src/components/builder/CourseSettingsPage.tsx');
  const gridStart = settings.indexOf('CLICK TO SELECT');
  const gridEnd = settings.indexOf("props.interactionTypes.includes('scenario')");
  assert.ok(gridStart >= 0 && gridEnd > gridStart, 'Course Settings grid markers missing');
  const grid = settings.slice(gridStart, gridEnd);
  assert.match(grid, /id:\s*'scenario'/);
  assert.match(settings, /props\.interactionTypes\.includes\('scenario'\) && \(/);
  assert.doesNotMatch(settings, /false && props\.interactionTypes\.includes\('scenario'\)/);
  assert.match(settings, /\{false && activeTab === 'games'/);

  const outline = src('src/components/builder/OutlinePreview.tsx');
  const pickStart = outline.indexOf('const PICKABLE_CONTENT_TYPES');
  const pickEnd = outline.indexOf('] as const;', pickStart);
  const pickable = outline.slice(pickStart, pickEnd);
  assert.match(pickable, /['"]scenario['"]/);

  const app = src('src/App.tsx');
  const idsStart = app.indexOf('const GRID_INTERACTION_IDS');
  const idsEnd = app.indexOf('];', idsStart);
  const gridIds = app.slice(idsStart, idsEnd);
  assert.match(gridIds, /['"]scenario['"]/);

  assert.equal(STORYBOARD_CONTENT_TYPES.includes('scenario'), true);

  const examples = src('src/components/marketing/ExamplesPage.tsx');
  assert.match(examples, /SLIDES = ALL_SLIDES\.filter\(s => s\.id !== 'branching'\)/);

  const storage = src('src/lib/courseSettingsStorage.ts');
  const defaults = storage.slice(
    storage.indexOf('export const DEFAULT_COURSE_SETTINGS'),
    storage.indexOf('gameTemplateIds: []'),
  );
  assert.doesNotMatch(defaults, /['"]scenario['"]/);
});

test('hydrate generates branching scenario data when the author selected the type', () => {
  const ai = src('src/services/aiService.ts');
  assert.doesNotMatch(ai, /filter\(t => !QUIZ_ONLY\.has\(t\) && t !== 'scenario'\)/);
  assert.doesNotMatch(ai, /filter\(t => t !== 'scenario'\)/);
  assert.match(ai, /if \(configParams\.scenarioConfig\)/);
  assert.match(ai, /generateScenarioData/);
  assert.doesNotMatch(ai, /if \(false && configParams\.scenarioConfig\)/);
});

test('a branching scenario payload with object nodes is not remapped to a quiz', () => {
  const tree = remapStoryboardScenarioSlide({
    type: 'scenario',
    data: {
      startNodeId: 'n1',
      nodes: { n1: { id: 'n1', question: 'What do you say to the SME?', options: [] } },
      endings: [{ id: 'e1' }],
    },
  });
  assert.equal(tree.type, 'scenario');

  const oneQuestion = remapStoryboardScenarioSlide({
    type: 'scenario',
    data: {
      questionText: 'What is the first step with a defiant SME?',
      scenarioText: 'The SME will not release the source files.',
      options: [
        { id: 'a', text: 'Escalate immediately', isCorrect: false },
        { id: 'b', text: 'Restate the charter and the benefit', isCorrect: true },
      ],
    },
  });
  assert.equal(oneQuestion.type, 'quiz');
  assert.equal(oneQuestion.data.scenarioText, 'The SME will not release the source files.');
});
