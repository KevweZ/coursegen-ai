import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finalizeHydratedSlide } from './hydrateGuards.ts';
import {
  compactInteractionLabel,
  frameInteractionIntro,
  introRestatesItems,
  normalizeClickRevealSlide,
} from './interactionIntro.ts';
import { resolveClickRevealSlide } from './parseHeadingSections.ts';

const items = [
  { id: 'r1', term: 'Yellow signs: WARNING', definition: '- Caution or hazard ahead\n- Reduce speed and stay alert\n- Prepare to react' },
  { id: 'r2', term: 'Red signs: STOP', definition: '- Complete stop required\n- Proceed only when clear' },
  { id: 'r3', term: 'White signs: REGULATORY', definition: '- Rules you must obey' },
];

const inventoryOst = [
  '- Red signs: Complete stop required',
  '- Yellow signs: Caution and warning ahead',
  '- White signs: Regulatory rules you must obey',
  '- Green signs: Route and destination information',
  '- Blue signs: Services and facility locations',
].join('\n');

test('click-reveal labels drop the colon punchline', () => {
  assert.equal(compactInteractionLabel('Yellow signs: WARNING', items[0].definition), 'Yellow signs');
  assert.equal(compactInteractionLabel('Red signs: STOP'), 'Red signs');
  assert.equal(compactInteractionLabel('Initiation'), 'Initiation');
  assert.equal(
    compactInteractionLabel('Steam Cracker: the heart of the olefins complex'),
    'Steam Cracker: the heart of the olefins complex',
  );
});

test('overview that restates each reveal item is replaced with narration framing', () => {
  assert.equal(introRestatesItems(inventoryOst, items.map(i => i.term)), true);
  const framed = frameInteractionIntro({
    content: inventoryOst,
    voiceOverText:
      'In this module, you will recognize the meaning of each traffic sign color category so you can respond correctly and safely at every intersection and along every route.',
    title: 'Traffic Sign Color Categories',
    itemLabels: items.map(i => i.term),
  });
  assert.doesNotMatch(framed, /complete stop required/i);
  assert.doesNotMatch(framed, /yellow signs:/i);
  assert.match(framed, /traffic sign color/i);
  assert.match(framed, /respond correctly/i);
});

test('authored framing overview is left alone', () => {
  const framing = '- Color is the first cue at an intersection\n- Matching color to meaning keeps traffic moving';
  assert.equal(introRestatesItems(framing, items.map(i => i.term)), false);
  const kept = frameInteractionIntro({
    content: framing,
    voiceOverText: 'Color is the first cue.',
    title: 'Traffic Sign Color Categories',
    itemLabels: items.map(i => i.term),
  });
  assert.match(kept, /first cue/i);
});

test('hydrate and player compact labels and lift narration into Overview', () => {
  const slide = {
    type: 'click-reveal',
    title: 'Traffic Sign Color Categories',
    content: inventoryOst,
    voiceOverText:
      'In this module, you will recognize the meaning of each traffic sign color category so you can respond correctly and safely at every intersection and along every route.',
    data: { items },
  };
  const next = finalizeHydratedSlide(slide, 'Traffic Laws and Signs');
  assert.equal(next.data.items[0].term, 'Yellow signs');
  assert.equal(next.data.items[1].term, 'Red signs');
  assert.match(next.data.items[0].definition, /Caution or hazard ahead/i);
  assert.doesNotMatch(String(next.content || ''), /complete stop required/i);
  assert.match(String(next.content || ''), /traffic sign color/i);

  const resolved = resolveClickRevealSlide(slide);
  assert.equal(resolved.items[0].term, 'Yellow signs');
  assert.match(resolved.content, /respond correctly/i);
});

test('instruction-only click-reveal intro without narration stays empty', () => {
  const next = normalizeClickRevealSlide({
    type: 'click-reveal',
    title: 'PE Grades',
    content: 'Select each grade to explore density and melting point.',
    data: {
      items: [
        { id: 'i1', term: 'LDPE', definition: '- Low density\n- Flexible film' },
        { id: 'i2', term: 'HDPE', definition: '- High density\n- Rigid bottles' },
      ],
    },
  });
  assert.equal(String(next.content || '').trim(), '');
});
