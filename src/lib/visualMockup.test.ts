import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'path';
import {
  parsePptExtractFrames,
  stripDeveloperCopy,
  compileVisualMockupScreens,
  visualMockupSourceWindow,
  applyVisualMockupCopy,
  applyVisualMockupMedia,
  visualMockupNeedsVisitAll,
} from './visualMockup.ts';
import {
  defaultSourceModeFromFileName,
  fileSourceConfigFromExtract,
  followsSpecifiedScreens,
} from './storyboardSource.ts';

const MOCK_EXTRACT = `
## Slide 1: Emergency Support

Photo ID: 155164036
Suggested graphic: plant overview

---

## Slide 12: Hazard signs

Learner clicks each sign. Continue after all clicked.
- Red signs
- Yellow signs
- Blue signs
Photo ID: 8811

> **Speaker Notes:** Let's look at the three hazard signs you will use on site.

---

## Slide 13: Hazard signs

Learner clicks the yellow sign. State: yellow selected.
- Red signs
- Yellow signs: WARNING
- Blue signs

---

## Slide 14: Hazard signs

Continue after all clicked.

---

## Slide 20: Knowledge Check

Which of the following is a complete stop? Two attempts.
- Red signs
- Yellow signs
- Blue signs

> **Speaker Notes:** Learner has two attempts.

---

## Slide 24: Sort the tools

Learner drags each tool into the correct bin.

---

## Slide 30: Conventions

Developer notes and photo library IDs only.
Photo ID: 1
`.trim();

test('PPT files named storyboard default to visual-mockup; Word storyboards stay storyboard', () => {
  assert.equal(defaultSourceModeFromFileName('EMD Storyboard.pptx'), 'visual-mockup');
  assert.equal(defaultSourceModeFromFileName('visual mockup.pptx'), 'visual-mockup');
  assert.equal(defaultSourceModeFromFileName('Supply_Chain_Storyboard.docx'), 'storyboard');
  assert.equal(defaultSourceModeFromFileName('polymers.pptx'), 'raw');
});

test('followsSpecifiedScreens is storyboard or visual-mockup', () => {
  assert.equal(followsSpecifiedScreens('visual-mockup'), true);
  assert.equal(followsSpecifiedScreens('storyboard'), true);
  assert.equal(followsSpecifiedScreens('raw'), false);
});

test('fileSourceConfigFromExtract compiles visual mockup instead of dumping every PPT frame', () => {
  const cfg = fileSourceConfigFromExtract('visual-mockup', MOCK_EXTRACT);
  assert.equal(cfg.sourceMode, 'visual-mockup');
  const src = String(cfg.sourceContent);
  assert.match(src, /VISUAL MOCKUP/);
  assert.match(src, /Hazard signs/);
  assert.doesNotMatch(src, /Photo ID: 155164036/);
  assert.ok(!src.includes('## Slide 13: Hazard signs'), 'state frames are compiled, not listed as screens');
});

test('parse + compile collapses consecutive state slides and skips conventions', () => {
  const frames = parsePptExtractFrames(MOCK_EXTRACT);
  assert.equal(frames.length, 7);
  const screens = compileVisualMockupScreens(frames);
  const hazard = screens.find(s => /hazard signs/i.test(s.title));
  assert.ok(hazard);
  assert.deepEqual(hazard.sourceSlideIndexes, [12, 13, 14]);
  assert.equal(hazard.type, 'choice-cards');
  assert.equal(hazard.behavior.visitAll, true);
  assert.equal(hazard.items.length, 3);
  assert.equal(hazard.items.find(i => i.label === 'Yellow signs')?.body, 'WARNING');
  assert.match(hazard.narration, /three hazard signs/i);
  assert.doesNotMatch(hazard.learnerOst, /Learner clicks/i);
  assert.doesNotMatch(hazard.learnerOst, /Photo ID/i);

  const kc = screens.find(s => /knowledge check/i.test(s.title));
  assert.ok(kc);
  assert.equal(kc.type, 'quiz');

  const bins = screens.find(s => /sort the tools/i.test(s.title));
  assert.ok(bins);
  assert.equal(bins.type, 'drop-targets');

  assert.equal(screens.some(s => /conventions/i.test(s.title)), false);
  assert.equal(visualMockupNeedsVisitAll(screens), true);
});

test('stripDeveloperCopy keeps learner bullets', () => {
  const out = stripDeveloperCopy('Learner clicks each sign.\n- Red signs\nPhoto ID: 9\n- Blue signs');
  assert.match(out, /Red signs/);
  assert.match(out, /Blue signs/);
  assert.doesNotMatch(out, /Learner clicks/);
  assert.doesNotMatch(out, /Photo ID/);
});

test('applyVisualMockupCopy strips leftover DEV text and stamps visit-all', () => {
  const screens = compileVisualMockupScreens(parsePptExtractFrames(MOCK_EXTRACT));
  const course = {
    modules: [{
      slides: [
        {
          id: 's1',
          type: 'choice-cards',
          title: 'Hazard signs',
          content: 'Learner clicks each sign.\n- Red signs',
          data: { cards: [{ id: 'c1', label: 'Red signs', body: 'Photo ID: 12 stop' }] },
        },
      ],
    }],
  };
  const next = applyVisualMockupCopy(course, screens);
  assert.doesNotMatch(next.modules[0].slides[0].content, /Learner clicks/);
  assert.doesNotMatch(next.modules[0].slides[0].data.cards[0].body, /Photo ID/);
  assert.equal(next.modules[0].slides[0].data.visitAll, true);
});

test('applyVisualMockupMedia uses PPT photos as backdrop and item images; never hubImage', () => {
  const screens = compileVisualMockupScreens(parsePptExtractFrames(MOCK_EXTRACT));
  const course = {
    hubImage: undefined,
    modules: [{
      slides: [
        {
          id: 's1',
          type: 'click-reveal',
          title: 'Hazard signs',
          data: {
            items: [
              { id: 'i1', term: 'Red signs', definition: 'Stop' },
              { id: 'i2', term: 'Yellow signs', definition: 'Warning' },
              { id: 'i3', term: 'Blue signs', definition: 'Info' },
            ],
          },
        },
      ],
    }],
  };
  const next = applyVisualMockupMedia(course as any, screens, [
    { dataUrl: 'data:bg', width: 1920, height: 1080, sourceSlideIndex: 12 },
    { dataUrl: 'data:red', width: 400, height: 400, sourceSlideIndex: 12 },
    { dataUrl: 'data:yellow', width: 400, height: 400, sourceSlideIndex: 13 },
    { dataUrl: 'data:blue', width: 400, height: 400, sourceSlideIndex: 14 },
  ]);
  const slide = next.modules[0].slides[0];
  assert.equal(slide.backgroundImage, 'data:bg');
  assert.equal(slide.backgroundPanel, true);
  assert.equal(slide.data.items[0].imageUrl, 'data:red');
  assert.equal(slide.data.items[1].imageUrl, 'data:yellow');
  assert.equal(slide.data.items[2].imageUrl, 'data:blue');
  assert.equal(next.coverImage, 'data:bg');
  assert.equal(next.hubImage, undefined);
});

test('visual mockup source window is the compiled spec', () => {
  const windowed = visualMockupSourceWindow(MOCK_EXTRACT);
  assert.match(windowed, /compiled from consecutive PPT frames/i);
  assert.match(windowed, /visit-all/);
});

test('upload chooser offers Visual mockup as a third source mode', () => {
  const modal = readFileSync(resolve(process.cwd(), 'src/components/builder/UploadPathModal.tsx'), 'utf8');
  assert.match(modal, /visual-mockup/);
  assert.match(modal, /Visual mockup/);
  assert.match(modal, /Content file/);
  assert.match(modal, /Storyboard/);

  const app = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.match(app, /applyVisualMockupMedia/);
  assert.match(app, /visual-mockup/);

  const ai = readFileSync(resolve(process.cwd(), 'src/services/aiService.ts'), 'utf8');
  assert.match(ai, /followsSpecifiedScreens/);
  assert.match(ai, /visualMockupOutlineInstructions/);
  assert.match(ai, /visualMockupHydrateInstructions/);
  assert.doesNotMatch(ai, /configParams\.sourceMode === 'storyboard' \? 'storyboard' : 'raw'/);
});
