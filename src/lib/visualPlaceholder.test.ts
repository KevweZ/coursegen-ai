import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  resolveImagePlaceholders,
  slideGetsImagePlaceholder,
  reserveInFlowImageColumn,
} from './visualPlaceholder.ts';

test('visual placeholders default off and skip quizzes', () => {
  assert.equal(resolveImagePlaceholders(undefined), false);
  assert.equal(resolveImagePlaceholders(false), false);
  assert.equal(resolveImagePlaceholders(true), true);
  assert.equal(slideGetsImagePlaceholder('content'), true);
  assert.equal(slideGetsImagePlaceholder('tabbed-vertical'), true);
  assert.equal(slideGetsImagePlaceholder('click-reveal'), true);
  assert.equal(slideGetsImagePlaceholder('quiz'), false);
  assert.equal(slideGetsImagePlaceholder('mastery-exam'), false);
  assert.equal(slideGetsImagePlaceholder('hub'), false);
});

test('in-flow column stays when placeholders are on even without an imageUrl', () => {
  assert.equal(reserveInFlowImageColumn({ imageUrl: null, imagePlaceholders: true }), true);
  assert.equal(reserveInFlowImageColumn({ imageUrl: 'data:img', imagePlaceholders: false }), true);
  assert.equal(reserveInFlowImageColumn({ imageUrl: null, imagePlaceholders: false }), false);
});

test('Course Settings multimedia offers Visual placeholders, default off, stamped on drafts', () => {
  const settings = readFileSync(resolve(process.cwd(), 'src/components/builder/CourseSettingsPage.tsx'), 'utf8');
  assert.match(settings, /Visual placeholders/);
  assert.match(settings, /imagePlaceholders/);

  const storage = readFileSync(resolve(process.cwd(), 'src/lib/courseSettingsStorage.ts'), 'utf8');
  assert.match(storage, /imagePlaceholders:\s*false/);

  const app = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.match(app, /imagePlaceholders/);
  assert.match(app, /VisualPlaceholderWell|reserveInFlowImageColumn/);
  assert.match(app, /collectCurrentSettings[\s\S]*imagePlaceholders/);

  const layout = readFileSync(resolve(process.cwd(), 'src/lib/previewDraftLayout.ts'), 'utf8');
  assert.match(layout, /imagePlaceholders/);

  const lock = readFileSync(resolve(process.cwd(), '.cursor/rules/visual-placeholder-lock.mdc'), 'utf8');
  assert.match(lock, /Visual Placeholder/);
});
