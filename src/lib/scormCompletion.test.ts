import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  scormBrowseCompleteSets,
  scormQuizResultSets,
} from './scormCompletion.ts';

function src(rel: string): string {
  return readFileSync(resolve(process.cwd(), rel), 'utf8');
}

test('SCORM 1.2 pass writes lesson_status passed plus the exam score', () => {
  const sets = scormQuizResultSets('1.2', 85, true);
  assert.deepEqual(
    Object.fromEntries(sets.map(s => [s.key, s.value])),
    {
      'cmi.core.score.raw': '85',
      'cmi.core.score.min': '0',
      'cmi.core.score.max': '100',
      'cmi.core.lesson_status': 'passed',
      'cmi.core.exit': '',
    },
  );
});

test('SCORM 2004 pass writes completed + passed, never completion_status passed', () => {
  const sets = scormQuizResultSets('2004', 90, true);
  const map = Object.fromEntries(sets.map(s => [s.key, s.value]));
  assert.equal(map['cmi.completion_status'], 'completed');
  assert.equal(map['cmi.success_status'], 'passed');
  assert.equal(map['cmi.score.scaled'], '0.90');
  assert.equal(map['cmi.progress_measure'], '1');
  assert.equal(map['cmi.exit'], 'normal');
  assert.notEqual(map['cmi.completion_status'], 'passed');
});

test('a failed exam does not look like a completed course', () => {
  const v12 = Object.fromEntries(scormQuizResultSets('1.2', 40, false).map(s => [s.key, s.value]));
  const v04 = Object.fromEntries(scormQuizResultSets('2004', 40, false).map(s => [s.key, s.value]));
  assert.equal(v12['cmi.core.lesson_status'], 'failed');
  assert.equal(v04['cmi.completion_status'], 'incomplete');
  assert.equal(v04['cmi.success_status'], 'failed');
});

test('no-exam finish is completed, not a fake 100% quiz score', () => {
  const v12 = Object.fromEntries(scormBrowseCompleteSets('1.2').map(s => [s.key, s.value]));
  assert.equal(v12['cmi.core.lesson_status'], 'completed');
  assert.equal(v12['cmi.core.score.raw'], undefined);
});

test('packed bridge reports exam results on NexCourseScorm and does not fake last-slide 100%', () => {
  const scorm = src('src/services/scormService.ts');
  assert.match(scorm, /window\.NexCourseScorm/);
  assert.match(scorm, /reportResult/);
  assert.match(scorm, /HAS_EXAM/);
  assert.doesNotMatch(scorm, /passed \? 'passed' : 'completed'/);
  assert.doesNotMatch(scorm, /markComplete\(100\)/);
  assert.match(scorm, /cmi\.completion_status', '', 'completed'/);
  assert.match(scorm, /cmi\.core\.lesson_status', 'passed'/);
});

test('player submits the Mastery Quiz score to the LMS reporter, not pipwerks', () => {
  const reporter = src('src/services/scormReporter.ts');
  const app = src('src/App.tsx');
  assert.match(reporter, /NexCourseScorm/);
  assert.doesNotMatch(reporter, /window\.pipwerks/);
  assert.match(app, /scormReportScore\(newState\.score \?\? 0, newState\.passed \?\? false\)/);
  assert.match(app, /scormNotifySlide/);
});
