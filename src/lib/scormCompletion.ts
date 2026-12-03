/**
 * LMS completion fields for a scored SCO.
 * SCORM 1.2 uses one lesson_status; SCORM 2004 splits completion vs success.
 * SuccessFactors Training History needs a committed pass (1.2 `passed`,
 * 2004 `completed` + `passed`) — not `completion_status = passed`.
 */

export type ScormRuntimeVersion = '1.2' | '2004';

export type ScormCmiSet = { key: string; value: string };

export function clampScormScore(score: unknown): number {
  const n = Math.round(Number(score));
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

/** CMI keys/values written when the Mastery Quiz is submitted. */
export function scormQuizResultSets(
  version: ScormRuntimeVersion,
  score: unknown,
  passed: boolean,
): ScormCmiSet[] {
  const raw = clampScormScore(score);
  const scaled = (raw / 100).toFixed(2);
  if (version === '2004') {
    return [
      { key: 'cmi.score.raw', value: String(raw) },
      { key: 'cmi.score.min', value: '0' },
      { key: 'cmi.score.max', value: '100' },
      { key: 'cmi.score.scaled', value: scaled },
      { key: 'cmi.success_status', value: passed ? 'passed' : 'failed' },
      { key: 'cmi.completion_status', value: passed ? 'completed' : 'incomplete' },
      { key: 'cmi.progress_measure', value: passed ? '1' : '0' },
      { key: 'cmi.exit', value: passed ? 'normal' : 'suspend' },
    ];
  }
  return [
    { key: 'cmi.core.score.raw', value: String(raw) },
    { key: 'cmi.core.score.min', value: '0' },
    { key: 'cmi.core.score.max', value: '100' },
    { key: 'cmi.core.lesson_status', value: passed ? 'passed' : 'failed' },
    { key: 'cmi.core.exit', value: passed ? '' : 'suspend' },
  ];
}

/** No Mastery Quiz: finished the last slide. Do not invent a 100% exam score. */
export function scormBrowseCompleteSets(version: ScormRuntimeVersion): ScormCmiSet[] {
  if (version === '2004') {
    return [
      { key: 'cmi.completion_status', value: 'completed' },
      { key: 'cmi.success_status', value: 'passed' },
      { key: 'cmi.progress_measure', value: '1' },
      { key: 'cmi.exit', value: 'normal' },
    ];
  }
  return [
    { key: 'cmi.core.lesson_status', value: 'completed' },
    { key: 'cmi.core.exit', value: '' },
  ];
}
