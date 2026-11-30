import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  compactChoiceCardCopy,
  inferChoiceCardsMode,
  choiceCardsPromptForMode,
  choiceCardsAreSituationTiles,
  contentIsChoiceCheckChromeOnly,
  contentPromisesChoiceCheck,
  ensureChoiceCards,
  listChoiceCards,
} from './choiceCardCopy.ts';
import { finalizeHydratedSlide, teachingSlideNeedsRetry } from './hydrateGuards.ts';

test('spec-table rows leave the choice-card face and join the reveal', () => {
  const next = compactChoiceCardCopy({
    label: 'High-pressure radical route (LDPE)',
    body: `Reaction conditions: 1000–3000 bar, 150–300 °C
Catalyst/initiator: Organic peroxide or oxygen
Polymer structure: Long-chain branching
Key product: Low-density polyethylene (LDPE)`,
    reveal: 'High pressure forces ethylene monomers close together.',
  });
  assert.equal(String(next.body || '').trim(), '');
  assert.match(String(next.reveal), /Reaction conditions/);
  assert.match(String(next.reveal), /Key product/);
  assert.match(String(next.reveal), /High pressure forces/);
  assert.doesNotMatch(String(next.body), /Reaction conditions/);
});

test('all-correct or oversized choice-cards are explore, not Check-all-green', () => {
  assert.equal(inferChoiceCardsMode({
    mode: 'select',
    prompt: 'Select the correct card pairs, then click Check.',
    cards: [
      { isCorrect: true }, { isCorrect: true }, { isCorrect: true }, { isCorrect: true },
      { isCorrect: true }, { isCorrect: true }, { isCorrect: true }, { isCorrect: true },
    ],
  }), 'explore');
  assert.equal(inferChoiceCardsMode({
    mode: 'select',
    cards: [{ isCorrect: true }, { isCorrect: true }, { isCorrect: true }, { isCorrect: true }],
  }), 'explore');
  assert.equal(inferChoiceCardsMode({
    mode: 'select',
    cards: [{ isCorrect: true }, { isCorrect: false }, { isCorrect: true }, { isCorrect: false }],
  }), 'select');
  assert.equal(
    choiceCardsPromptForMode('Select the correct card pairs, then click Check.', 'explore'),
    'Select each card to explore this topic.',
  );
});

test('incident tiles with a response-to-each prompt are explore, not Check', () => {
  const data = {
    mode: 'select' as const,
    prompt: 'Select the correct response to each aggressive driver scenario, then click Check.',
    cards: [
      { label: 'TAILGATING & HONKING', body: 'Another driver tailgates closely and honks.', isCorrect: false },
      { label: 'RUDE GESTURES', body: 'A driver makes rude gestures at you.', isCorrect: false },
      { label: 'SAFE PASSING', body: 'Let aggressive drivers pass and avoid eye contact.', isCorrect: true },
    ],
  };
  assert.equal(choiceCardsAreSituationTiles(data), true);
  assert.equal(inferChoiceCardsMode(data), 'explore');
});

test('Check-only content does not become choice-cards when that type was never selected', () => {
  const slide = {
    type: 'content',
    title: 'Speed Limits Across Driving Environments',
    content: '- Select the correct speed limit for each environment\n- Then click Check to verify your answers',
  };
  assert.equal(contentPromisesChoiceCheck(slide), true);
  assert.equal(contentIsChoiceCheckChromeOnly(slide), true);
  assert.equal(teachingSlideNeedsRetry(slide), true);
  const next = finalizeHydratedSlide(slide, 'Traffic Laws and Rules');
  assert.equal(next.type, 'content');
  assert.equal(ensureChoiceCards(next, 'Traffic Laws and Rules').type, 'content');
  assert.doesNotMatch(String(next.content), /click Check/i);
});

test('incomplete choice-cards stay typed and get tiles instead of degrading to Overview', () => {
  const next = ensureChoiceCards({
    type: 'choice-cards',
    title: 'Speed Limits Across Driving Environments',
    data: { prompt: 'Select the correct speed limit for each environment, then click Check.', cards: [] },
  }, 'Traffic Laws and Rules');
  assert.equal(next.type, 'choice-cards');
  assert.ok(listChoiceCards(next).length >= 2);
  assert.equal(next.data.mode, 'explore');
});

test('short teasers stay on the card face', () => {
  const next = compactChoiceCardCopy({
    label: 'LDPE',
    body: 'Long-chain branching, flexible films',
    reveal: 'Used for bags and squeeze bottles.',
  });
  assert.match(String(next.body), /Long-chain branching/);
  assert.match(String(next.reveal), /squeeze bottles/);
});
