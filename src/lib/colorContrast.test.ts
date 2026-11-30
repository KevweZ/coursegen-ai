import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAROUSEL_DEFAULT_HEX,
  carouselCardHex,
  coerceCarouselColor,
  contrastTextOn,
  normalizeCarouselHex,
  paintCarouselCards,
} from './colorContrast.ts';

test('carousel default is a light gray with black type', () => {
  assert.equal(CAROUSEL_DEFAULT_HEX, '#e8edf3');
  assert.equal(contrastTextOn(CAROUSEL_DEFAULT_HEX), '#0f172a');
  assert.equal(carouselCardHex({}, 0), CAROUSEL_DEFAULT_HEX);
  assert.equal(coerceCarouselColor(undefined, 3), CAROUSEL_DEFAULT_HEX);
  assert.equal(coerceCarouselColor('not-a-color', 0), CAROUSEL_DEFAULT_HEX);
});

test('author-picked light and custom hex colors are kept', () => {
  assert.equal(coerceCarouselColor('#ffffff', 0), '#ffffff');
  assert.equal(coerceCarouselColor('#e8edf3', 1), '#e8edf3');
  assert.equal(coerceCarouselColor('#F8FAFC', 2), '#f8fafc');
  assert.equal(coerceCarouselColor('#c2410c', 0), '#c2410c');
  assert.equal(carouselCardHex({ color: '#aabbcc' }, 4), '#aabbcc');
  assert.equal(normalizeCarouselHex('#fff'), '#ffffff');
});

test('paintCarouselCards can recolor one card or all cards', () => {
  const cards = [
    { id: 'a', color: '#e8edf3' },
    { id: 'b', color: '#e8edf3' },
    { id: 'c', color: '#e8edf3' },
  ];
  const one = paintCarouselCards(cards, 1, '#4f46e5', false);
  assert.deepEqual(one.map(c => c.color), ['#e8edf3', '#4f46e5', '#e8edf3']);
  const all = paintCarouselCards(cards, 0, '#0f766e', true);
  assert.deepEqual(all.map(c => c.color), ['#0f766e', '#0f766e', '#0f766e']);
  const custom = paintCarouselCards(cards, 2, '#88aa22', false);
  assert.equal(custom[2].color, '#88aa22');
});
