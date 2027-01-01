import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isMarketingMediaPath, isRetiredMarketingMediaPath, parseByteRange } from './mediaRange.ts';

test('only hashed-free marketing media paths are ranged', () => {
  assert.equal(isMarketingMediaPath('/marketing/nexcourse-walkthrough.mp4'), true);
  assert.equal(isMarketingMediaPath('/marketing/clip.webm'), true);
  assert.equal(isMarketingMediaPath('/assets/index-abc.mp4'), false);
  assert.equal(isMarketingMediaPath('/scorm-player/landing_background_4.mp4'), false);
});

test('parseByteRange covers suffix, open end, and unsatisfiable', () => {
  assert.deepEqual(parseByteRange('bytes=0-1', 21_376_071), { start: 0, end: 1 });
  assert.deepEqual(parseByteRange('bytes=1000-', 5000), { start: 1000, end: 4999 });
  assert.deepEqual(parseByteRange('bytes=-500', 5000), { start: 4500, end: 4999 });
  assert.equal(parseByteRange('bytes=99999999-', 5000), 'unsatisfiable');
  assert.equal(parseByteRange('bytes=0-1,5-6', 5000), null);
  assert.equal(parseByteRange(null, 5000), null);
});

test('Worker slices marketing mp4 into 206 Partial Content', () => {
  const worker = readFileSync(resolve(process.cwd(), 'worker.js'), 'utf8');
  assert.match(worker, /isMarketingMediaPath/);
  assert.match(worker, /parseByteRange/);
  assert.match(worker, /Accept-Ranges/);
  assert.match(worker, /status: 206/);
});

test('retired walkthrough URL 404s even if a leftover asset remains', () => {
  assert.equal(isRetiredMarketingMediaPath('/marketing/nexcourse-walkthrough.mp4'), true);
  assert.equal(isRetiredMarketingMediaPath('/marketing/clip.webm'), false);
  const worker = readFileSync(resolve(process.cwd(), 'worker.js'), 'utf8');
  const retiredAt = worker.indexOf('isRetiredMarketingMediaPath');
  const rangeAt = worker.indexOf('isMarketingMediaPath(url.pathname)');
  assert.ok(retiredAt >= 0 && rangeAt > retiredAt, 'retired 404 must run before range serving');
  assert.match(worker, /Cache-Control': 'no-store'/);
});
