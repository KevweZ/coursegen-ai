import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { resolvePreviewDraftNav } from './previewDraftNav.ts';
import {
  collectPreviewDraftLayout,
  draftCoverPanelHidden,
  resolvePreviewDraftLayout,
  stampPreviewLayoutOnCourse,
} from './previewDraftLayout.ts';

test('a saved draft keeps its own navigation, even if the account default is restricted', () => {
  const fromDraft = resolvePreviewDraftNav({
    navigationMode: 'free',
    requireInteractionsComplete: false,
    playerConfig: { navigationMode: 'free' },
  });
  assert.equal(fromDraft.navigationMode, 'free');
  assert.equal(fromDraft.requireInteractionsComplete, false);

  const restrictedDraft = resolvePreviewDraftNav({
    playerConfig: { navigationMode: 'restricted' },
    requireInteractionsComplete: true,
  });
  assert.equal(restrictedDraft.navigationMode, 'restricted');
  assert.equal(restrictedDraft.requireInteractionsComplete, true);
});

test('older preview drafts without top-level nav fall back to playerConfig, then free', () => {
  const fromPlayer = resolvePreviewDraftNav({
    course: { navigationMode: 'linear' },
    playerConfig: { navigationMode: 'hub' },
  });
  assert.equal(fromPlayer.navigationMode, 'hub');

  const legacy = resolvePreviewDraftNav({ course: {} });
  assert.equal(legacy.navigationMode, 'free');
  assert.equal(legacy.requireInteractionsComplete, false);
});

test('opening a preview draft restores saved nav and is not overwritten by account prefs', () => {
  const app = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.match(app, /resolvePreviewDraftNav/);
  assert.match(app, /resolvePreviewDraftLayout/);
  assert.match(app, /previewDraftOpenIdRef/);
  assert.doesNotMatch(
    app,
    /Authoring preview: always allow free navigation/,
  );
  assert.match(app, /if \(previewDraftOpenIdRef\.current\)/);
  assert.match(app, /if \(isLearnerPlayer \|\| previewDraftOpenIdRef\.current\) return/);
  assert.match(app, /draftCoverPanelHidden/);
  assert.match(app, /stampPreviewLayoutOnCourse/);
});

test('a saved draft keeps its own image mode and chrome, not later Course Settings', () => {
  const layout = resolvePreviewDraftLayout({
    navigationMode: 'free',
    imageMode: 'ai',
    includeModuleTitleSlides: true,
    includeModuleOverviewSlides: true,
    course: {
      coverImage: 'data:image/png;base64,cover',
      navigationMode: 'free',
    },
  });
  assert.equal(layout.imageMode, 'ai');
  assert.equal(layout.includeModuleTitleSlides, true);
  assert.equal(draftCoverPanelHidden({ coverImage: 'data:image/png;base64,cover' }, 'none'), false);

  const noAi = resolvePreviewDraftLayout({
    imageMode: 'none',
    includeModuleTitleSlides: false,
    course: { imageMode: 'none', coverPanelHidden: true },
  });
  assert.equal(noAi.imageMode, 'none');
  assert.equal(noAi.includeModuleTitleSlides, false);
  assert.equal(draftCoverPanelHidden({ coverPanelHidden: true }, 'none'), true);
});

test('legacy drafts without stamped imageMode still show an existing cover', () => {
  const withCover = resolvePreviewDraftLayout({
    course: { coverImage: 'https://cdn.example/cover.png', navigationMode: 'linear' },
  });
  assert.equal(withCover.imageMode, 'ai');
  assert.equal(withCover.navigationMode, 'linear');
  assert.equal(draftCoverPanelHidden({ coverImage: 'https://cdn.example/cover.png' }, undefined), false);

  const noCover = resolvePreviewDraftLayout({ course: { navigationMode: 'free' } });
  assert.equal(noCover.includeModuleTitleSlides, true);
  assert.equal(draftCoverPanelHidden({}, undefined), true);
});

test('stamping layout on the course survives a later account settings change', () => {
  const layout = collectPreviewDraftLayout({
    navigationMode: 'hub',
    requireInteractionsComplete: true,
    imageMode: 'source',
    includeModuleTitleSlides: false,
    includeModuleOverviewSlides: false,
    includeSummarySlides: true,
    includeDiagrams: true,
  });
  const stamped = stampPreviewLayoutOnCourse({ title: 'Steam Cracker' }, layout);
  // Open path reads the course JSON only — live account prefs are never passed in.
  const fromCourse = resolvePreviewDraftLayout({ course: stamped });
  assert.equal(fromCourse.navigationMode, 'hub');
  assert.equal(fromCourse.imageMode, 'source');
  assert.equal(fromCourse.imagePlaceholders, false);
  assert.equal(fromCourse.includeModuleTitleSlides, false);
  assert.equal(fromCourse.includeModuleOverviewSlides, false);
  assert.equal(stamped.previewLayout.imageMode, 'source');

  const withWells = collectPreviewDraftLayout({ imagePlaceholders: true });
  const stampedWells = stampPreviewLayoutOnCourse({ title: 'Steam Cracker' }, withWells);
  assert.equal(resolvePreviewDraftLayout({ course: stampedWells }).imagePlaceholders, true);
});
