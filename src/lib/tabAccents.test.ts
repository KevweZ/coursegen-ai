import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOCKS_WELL_DEFAULT,
  PROCESS_PANEL_DEFAULT,
  resolveBlocksPanelBg,
  resolveProcessCanvas,
  resolveProcessSkin,
} from './tabAccents.ts';
import { sanitizeInteractionOstOnSave } from '../components/builder/EditSlideItemFields.tsx';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

test('Classic vs Blocks skins resolve independently of player theme', () => {
  assert.equal(resolveProcessSkin('blocks'), 'blocks');
  assert.equal(resolveProcessSkin('process'), 'default');
  assert.equal(resolveProcessSkin(undefined), 'default');

  const classic = resolveProcessCanvas({ skin: 'process' });
  assert.equal(classic.bg, PROCESS_PANEL_DEFAULT);
  assert.equal(classic.ink, '#0f172a');
  assert.equal(classic.lightTypeLock, true);

  const blocks = resolveProcessCanvas({ skin: 'blocks' });
  assert.equal(blocks.bg, PROCESS_PANEL_DEFAULT);
  assert.equal(blocks.ink, '#0f172a');
  assert.equal(blocks.lightTypeLock, true);

  assert.equal(resolveBlocksPanelBg(undefined, true), PROCESS_PANEL_DEFAULT);
  assert.equal(resolveBlocksPanelBg(BLOCKS_WELL_DEFAULT, true), PROCESS_PANEL_DEFAULT);
  assert.equal(resolveBlocksPanelBg('#0b1220', true), PROCESS_PANEL_DEFAULT);
  const authorDark = resolveProcessCanvas({ skin: 'blocks', wellColor: '#111827' });
  assert.equal(authorDark.bg, '#111827');
  assert.equal(authorDark.ink, '#ffffff');
  assert.equal(resolveBlocksPanelBg('#111827', true), '#111827');
});

test('Edit save keeps process skin and well colors on the slide', () => {
  const saved = sanitizeInteractionOstOnSave({
    id: 's1',
    type: 'tabbed-horizontal',
    content: '- Three steps',
    data: {
      tabSkin: 'blocks',
      blocksWellColor: '#111827',
      processPanelColor: '#eef2ff',
      processRailColor: '#f1f5f9',
      showProcessStepLabels: false,
      tabs: [{ id: 't1', label: 'Initiation', content: '- Radical attack' }],
    },
  });
  assert.equal(saved.data.tabSkin, 'blocks');
  assert.equal(saved.data.blocksWellColor, '#111827');
  assert.equal(saved.data.showProcessStepLabels, false);
  assert.match(saved.data.tabs[0].content, /Radical attack/);
});

test('Instruction well is white until a topic tab is selected', () => {
  const vert = readFileSync(resolve(process.cwd(), 'src/components/interactions/TabbedContentVertical.tsx'), 'utf8');
  assert.match(vert, /inIntro \? '#ffffff' : PROCESS_PANEL_DEFAULT/);
  assert.match(vert, /TabIntroEmpty/);
  const horiz = readFileSync(resolve(process.cwd(), 'src/components/interactions/TabbedContentHorizontal.tsx'), 'utf8');
  assert.match(horiz, /inIntro && isLight && !blocks \? '#ffffff'/);
  assert.match(horiz, /TabIntroEmpty/);
});
