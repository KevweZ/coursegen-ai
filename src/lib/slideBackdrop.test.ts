import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { HUB_SLIDE_ID } from './interactionGate.ts';
import { applySlideBackdrop, resolveSlideBackdrop } from './slideBackdrop.ts';

const course = {
  modules: [
    {
      id: 'm1',
      slides: [
        { id: 's1', title: 'A' },
        { id: 's2', title: 'B' },
      ],
    },
    {
      id: 'm2',
      slides: [{ id: 's3', title: 'C' }],
    },
  ],
};

test('backdrop applies to one slide, a module, or the whole course', () => {
  const one = applySlideBackdrop(course, {
    slideId: 's1',
    backgroundImage: 'data:img-1',
    backgroundDim: true,
    scope: 'slide',
  });
  assert.equal(one.modules[0].slides[0].backgroundImage, 'data:img-1');
  assert.equal(one.modules[0].slides[0].backgroundDim, true);
  assert.equal(one.modules[0].slides[1].backgroundImage, undefined);

  const mod = applySlideBackdrop(course, {
    slideId: 's1',
    backgroundImage: 'data:mod',
    backgroundDim: false,
    scope: 'module',
  });
  assert.equal(mod.modules[0].slides[0].backgroundImage, 'data:mod');
  assert.equal(mod.modules[0].slides[1].backgroundImage, 'data:mod');
  assert.equal(mod.modules[1].slides[0].backgroundImage, undefined);

  const all = applySlideBackdrop(course, {
    slideId: 's3',
    backgroundImage: 'data:all',
    backgroundDim: true,
    scope: 'course',
  });
  assert.equal(all.modules[0].slides[0].backgroundImage, 'data:all');
  assert.equal(all.modules[1].slides[0].backgroundImage, 'data:all');
  assert.equal(all.modules[1].slides[0].backgroundDim, true);
});

test('null backgroundImage clears the field', () => {
  const seeded = applySlideBackdrop(course, {
    slideId: 's1',
    backgroundImage: 'data:x',
    scope: 'course',
  });
  const cleared = applySlideBackdrop(seeded, {
    slideId: 's2',
    backgroundImage: null,
    backgroundDim: false,
    scope: 'module',
  });
  assert.equal(cleared.modules[0].slides[0].backgroundImage, undefined);
  assert.equal(cleared.modules[1].slides[0].backgroundImage, 'data:x');
});

test('content panel stamps onto slides and defaults on when a backdrop is applied', () => {
  const next = applySlideBackdrop(course, {
    slideId: 's1',
    backgroundImage: 'data:bg',
    backgroundDim: true,
    backgroundPanel: true,
    scope: 'slide',
  });
  assert.equal(next.modules[0].slides[0].backgroundPanel, true);
  const off = applySlideBackdrop(next, {
    slideId: 's1',
    backgroundPanel: false,
    scope: 'slide',
  });
  assert.equal(off.modules[0].slides[0].backgroundPanel, false);
  assert.equal(off.modules[0].slides[0].backgroundImage, 'data:bg');
});

test('Main Menu backdrop from Media writes hubImage, not a missing module slide', () => {
  const next = applySlideBackdrop(course, {
    slideId: HUB_SLIDE_ID,
    backgroundImage: 'data:hub',
    scope: 'slide',
  });
  assert.equal(next.hubImage, 'data:hub');
  assert.equal(next.hubPanelHidden, undefined);
  assert.equal(next.modules[0].slides[0].backgroundImage, undefined);
  const resolved = resolveSlideBackdrop(next, HUB_SLIDE_ID);
  assert.equal(resolved.isHub, true);
  assert.equal(resolved.backgroundImage, 'data:hub');

  const cleared = applySlideBackdrop(next, {
    slideId: HUB_SLIDE_ID,
    backgroundImage: null,
    scope: 'slide',
  });
  assert.equal('hubImage' in cleared, false);

  const whole = applySlideBackdrop(course, {
    slideId: HUB_SLIDE_ID,
    backgroundImage: 'data:all',
    backgroundDim: true,
    backgroundPanel: true,
    scope: 'course',
  });
  assert.equal(whole.hubImage, 'data:all');
  assert.equal(whole.modules[0].slides[0].backgroundImage, 'data:all');
  assert.equal(whole.modules[1].slides[0].backgroundImage, 'data:all');
});

test('backdrop chooser is a portal dialog, not a clipped Media submenu', () => {
  const menu = readFileSync(resolve(process.cwd(), 'src/components/builder/SlideBackdropMenu.tsx'), 'utf8');
  const app = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.match(menu, /createPortal/);
  assert.match(menu, /Content panel/);
  assert.match(app, /SlideBackdropDialog/);
  assert.match(app, /backdropDialogRef/);
  assert.match(app, /slide-ost-stage/);
  assert.doesNotMatch(
    app,
    /showMediaMenu && \([\s\S]{0,1800}<SlideBackdrop(Menu|Dialog)/,
  );
});
