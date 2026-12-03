/**
 * Talks to the packed SCORM bridge (`window.NexCourseScorm` from scorm_bridge.js).
 * Preview / NexCourse.app has no LMS API — every call is a no-op.
 */

declare global {
  interface Window {
    NexCourseScorm?: {
      ensureInit?: () => void;
      reportResult?: (score: number, passed: boolean) => void;
      reportComplete?: () => void;
      setLocation?: (slideIndex: number, totalSlides?: number) => void;
      suspend?: (data: Record<string, unknown>) => void;
      commit?: () => void;
      quit?: () => void;
    };
  }
}

function bridge() {
  return typeof window === 'undefined' ? undefined : window.NexCourseScorm;
}

function post(type: string, extra: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  try {
    window.postMessage({ type, ...extra }, '*');
  } catch {
    /* preview */
  }
}

export function scormInit(): boolean {
  const api = bridge();
  if (!api) return false;
  api.ensureInit?.();
  return true;
}

export function scormQuit(): void {
  bridge()?.quit?.();
}

export function scormCommit(): void {
  bridge()?.commit?.();
}

export function scormSetLocation(slideIndex: number): void {
  bridge()?.setLocation?.(slideIndex);
}

/** Slide index in the packed player (includes cover / exam chrome). */
export function scormNotifySlide(slideIndex: number, totalSlides: number, examEnabled: boolean): void {
  const api = bridge();
  if (api?.setLocation) {
    api.setLocation(slideIndex, totalSlides);
    return;
  }
  post('SLIDE_CHANGE', { slideIndex, totalSlides, examEnabled: !!examEnabled });
}

/**
 * Report Mastery Quiz results to the LMS.
 * Pass → SuccessFactors Training History; fail stays unsuccessful.
 */
export function scormReportScore(score: number, passed: boolean): void {
  const api = bridge();
  if (api?.reportResult) {
    api.reportResult(score, !!passed);
    return;
  }
  post('COURSE_COMPLETE', { score, passed: !!passed });
}

/** Last-slide finish when the course has no Mastery Quiz. */
export function scormReportComplete(): void {
  const api = bridge();
  if (api?.reportComplete) {
    api.reportComplete();
    return;
  }
  post('COURSE_COMPLETE', { browseComplete: true });
}

export function scormSuspend(data: Record<string, unknown>): void {
  const api = bridge();
  if (api?.suspend) {
    api.suspend(data);
    return;
  }
  post('SCORM_SUSPEND', { data });
}

export function scormResume(): Record<string, unknown> | null {
  return null;
}
