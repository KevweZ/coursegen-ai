import JSZip from 'jszip';
import { CourseOutline } from '../types/course';
import { urlToDataUrl } from './ttsService';
import { isThemeBackgroundUrl } from '../lib/backgrounds';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type ScormVersion = '1.2' | '2004';

/** Player chrome that preview uses but used to be omitted from the zip. */
export interface ScormRuntimeSnapshot {
  playerConfig?: any;
  theme?: string;
  navigationMode?: string;
  requireInteractionsComplete?: boolean;
  voiceOverEnabled?: boolean;
  learningObjectives?: any;
  syntheticSlideOverrides?: Record<string, any>;
  syntheticAudioMap?: Record<string, string>;
  examQuestions?: any[];
  examConfig?: any;
  includeModuleOverviewSlides?: boolean;
  includeModuleTitleSlides?: boolean;
  includeSummarySlides?: boolean;
  imageMode?: string;
  imagePlaceholders?: boolean;
  processSkin?: string;
  processShowStepLabels?: boolean;
  verticalTabSkin?: string;
  verticalTabColorMode?: string;
  verticalTabUnifyColor?: string;
  verticalTabWellColor?: string;
  floatingImagesMap?: Record<string, any>;
}

export interface ScormExportOptions {
  version?: ScormVersion;
  /** 0–100; defaults to course.examConfig?.passingScore ?? 80 */
  masteryScore?: number;
  language?: string;
  onProgress?: (pct: number) => void;
  runtime?: ScormRuntimeSnapshot;
}

// ─────────────────────────────────────────────────────────────────────────────
// Keep preview media. blob: cannot survive a zip; convert or drop.
// ─────────────────────────────────────────────────────────────────────────────

function isEphemeralBlob(v: unknown): boolean {
  return typeof v === 'string' && v.startsWith('blob:');
}

async function persistBlobsForExport(value: any): Promise<any> {
  if (typeof value === 'string' && value.startsWith('blob:')) {
    try {
      return await urlToDataUrl(value);
    } catch {
      throw new Error(
        'Could not read an image or audio file for the SCORM zip. Stay on this page and try Publish again.',
      );
    }
  }
  if (typeof value === 'string' && isThemeBackgroundUrl(value)) {
    try {
      return await urlToDataUrl(value);
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) {
    return Promise.all(value.map(persistBlobsForExport));
  }
  if (value && typeof value === 'object') {
    const out: any = {};
    for (const [k, v] of Object.entries(value)) {
      const next = await persistBlobsForExport(v);
      if (next !== undefined) out[k] = next;
    }
    return out;
  }
  return value;
}

function sanitizeCourseForExport(course: CourseOutline): CourseOutline {
  const walk = (value: any): any => {
    if (isEphemeralBlob(value)) return undefined;
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === 'object') {
      const out: any = {};
      for (const [k, v] of Object.entries(value)) {
        if (isEphemeralBlob(v)) continue;
        out[k] = walk(v);
      }
      return out;
    }
    return value;
  };
  return walk(course);
}

/** Map a data: MIME type to a zip-safe extension. */
function extForMime(mime: string): string {
  const m = (mime || '').toLowerCase().split(';')[0].trim();
  const map: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/mp4': 'm4a',
    'audio/aac': 'm4a',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/ogg': 'ogv',
    'video/quicktime': 'mov',
  };
  return map[m] || 'bin';
}

function decodeDataUrl(dataUrl: string): { mime: string; bytes: Uint8Array } | null {
  if (!dataUrl.startsWith('data:')) return null;
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return null;
  const header = dataUrl.slice(5, comma);
  const payload = dataUrl.slice(comma + 1);
  const mime = header.split(';')[0] || 'application/octet-stream';
  try {
    if (/;base64/i.test(header)) {
      const bin = atob(payload);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { mime, bytes };
    }
    return { mime, bytes: new TextEncoder().encode(decodeURIComponent(payload)) };
  } catch {
    return null;
  }
}

/**
 * Pull data: image/audio URLs out of the course JSON into media/* files
 * so EFT/DLP scanners see .mp3/.png instead of an 80MB JavaScript payload.
 */
class ScormMediaExtractor {
  files: { path: string; bytes: Uint8Array }[] = [];
  private seen = new Map<string, string>();
  private n = 0;

  store(dataUrl: string): string {
    const key = `${dataUrl.length}:${dataUrl.slice(5, 48)}:${dataUrl.slice(-24)}`;
    const hit = this.seen.get(key);
    if (hit) return hit;
    const decoded = decodeDataUrl(dataUrl);
    if (!decoded || decoded.bytes.length === 0) return dataUrl;
    this.n += 1;
    const ext = extForMime(decoded.mime);
    const path = `media/${String(this.n).padStart(3, '0')}.${ext}`;
    this.files.push({ path, bytes: decoded.bytes });
    this.seen.set(key, path);
    return path;
  }

  walk(value: any): any {
    if (typeof value === 'string') {
      if (value.startsWith('data:') && value.includes(',')) return this.store(value);
      return value;
    }
    if (Array.isArray(value)) return value.map(v => this.walk(v));
    if (value && typeof value === 'object') {
      const out: any = {};
      for (const [k, v] of Object.entries(value)) out[k] = this.walk(v);
      return out;
    }
    return value;
  }
}

function resourceFileLines(extraPaths: string[]): string {
  if (!extraPaths.length) return '';
  return '\n' + extraPaths.map(p => `      <file href="${escapeXml(p)}"/>`).join('\n');
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Rough estimation: 2 minutes per 10 slides */
function estimateDurationISO(totalSlides: number): string {
  const minutes = Math.max(5, Math.round(totalSlides * 2));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `PT${h}H${m}M` : `PT${m}M`;
}

function countSlides(course: CourseOutline): number {
  return course.modules.reduce((sum, mod) => sum + mod.slides.length, 0);
}

/** Strip React DEV source metadata so a leftover development player cannot leak local paths. */
function sanitizeScormPlayerJs(js: string): string {
  return js
    .replace(/fileName:\s*["'][^"']*["']/g, 'fileName:""')
    .replace(/,\s*lineNumber:\s*\d+\s*,\s*columnNumber:\s*\d+/g, '')
    .replace(/["'][A-Za-z]:\/(?:Users|home)\/[^"']+["']/gi, '""')
    .replace(/["']\/Users\/[^"']+["']/g, '""');
}

function splitScormPlayerBundle(html: string, title: string): { shellHtml: string; playerJs: string } {
  const open = html.match(/<script[^>]*type=["']module["'][^>]*>/i);
  const start = open && open.index != null ? open.index + open[0].length : 0;
  const after = html.slice(start);
  const closeMatch = after.match(/<\/script>\s*(?=<style[\s>]|<\/head>|<body)/i);
  const cut = closeMatch && closeMatch.index != null
    ? closeMatch.index
    : after.length;
  let playerJs = sanitizeScormPlayerJs(after.slice(0, cut).trim());
  const rest = closeMatch && closeMatch.index != null
    ? after.slice(closeMatch.index + closeMatch[0].length)
    : '';
  const styleMatch = rest.match(/<style[\s\S]*?<\/style>/i);
  const css = styleMatch ? styleMatch[0] : '';
  const safeTitle = escapeXml(title || 'Course');
  const shellHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <style>html,body,#root{height:100%;margin:0;overflow:hidden;}</style>
    <script src="scorm_bridge.js"></script>
    <script src="course_data.js"></script>
    <script type="module" src="player.js"></script>
    ${css}
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`;
  return { shellHtml, playerJs };
}

// ─────────────────────────────────────────────────────────────────────────────
// imsmanifest.xml — SCORM 1.2
// ─────────────────────────────────────────────────────────────────────────────

function buildScorm12Manifest(course: CourseOutline, masteryScore: number, lang: string, extraFiles: string[] = []): string {
  const id = `CourseGen_${Date.now()}`;
  const title = escapeXml(course.title);
  const desc  = escapeXml(course.description || course.title);
  const duration = estimateDurationISO(countSlides(course));

  // One SCO for the whole player. Listing each slide as its own <item> makes
  // SCORM Cloud (and most LMS players) open their multi-SCO chrome instead of
  // launching the course in a single window like a Storyline / Rise package.
  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${id}" version="1"
          xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
          xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
          xmlns:lom="http://www.imsglobal.org/xsd/imsmd_rootv1p2p1"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd
                              http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
    <lom:lom>
      <lom:general>
        <lom:title><lom:langstring xml:lang="${lang}">${title}</lom:langstring></lom:title>
        <lom:description><lom:langstring xml:lang="${lang}">${desc}</lom:langstring></lom:description>
        <lom:language>${lang}</lom:language>
      </lom:general>
      <lom:educational>
        <lom:typicallearningtime><lom:datetime>${duration}</lom:datetime></lom:typicallearningtime>
      </lom:educational>
      <lom:technical>
        <lom:format>text/html</lom:format>
      </lom:technical>
    </lom:lom>
  </metadata>
  <organizations default="org_main">
    <organization identifier="org_main">
      <title>${title}</title>
      <item identifier="item_sco" identifierref="res_sco">
        <title>${title}</title>
        <adlcp:masteryscore>${masteryScore}</adlcp:masteryscore>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res_sco" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html"/>
      <file href="story.html"/>
      <file href="player.js"/>
      <file href="scorm_bridge.js"/>
      <file href="course_data.js"/>${resourceFileLines(extraFiles)}
    </resource>
  </resources>
</manifest>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// imsmanifest.xml — SCORM 2004 3rd Edition
// ─────────────────────────────────────────────────────────────────────────────

function buildScorm2004Manifest(course: CourseOutline, masteryScore: number, lang: string, extraFiles: string[] = []): string {
  const id = `CourseGen_${Date.now()}`;
  const title = escapeXml(course.title);
  const desc  = escapeXml(course.description || course.title);
  const duration = estimateDurationISO(countSlides(course));

  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${id}" version="1"
          xmlns="http://www.imsglobal.org/xsd/imscp_v1p1"
          xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_v1p3"
          xmlns:adlseq="http://www.adlnet.org/xsd/adlseq_v1p3"
          xmlns:adlnav="http://www.adlnet.org/xsd/adlnav_v1p3"
          xmlns:imsss="http://www.imsglobal.org/xsd/imsss"
          xmlns:lom="http://ltsc.ieee.org/xsd/LOM"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="http://www.imsglobal.org/xsd/imscp_v1p1 imscp_v1p1.xsd
                              http://www.adlnet.org/xsd/adlcp_v1p3 adlcp_v1p3.xsd
                              http://www.adlnet.org/xsd/adlseq_v1p3 adlseq_v1p3.xsd
                              http://www.adlnet.org/xsd/adlnav_v1p3 adlnav_v1p3.xsd
                              http://www.imsglobal.org/xsd/imsss imsss_v1p0.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>2004 3rd Edition</schemaversion>
    <lom:lom>
      <lom:general>
        <lom:title><lom:string language="${lang}">${title}</lom:string></lom:title>
        <lom:description><lom:string language="${lang}">${desc}</lom:string></lom:description>
        <lom:language>${lang}</lom:language>
      </lom:general>
      <lom:educational>
        <lom:typicalLearningTime><lom:duration>${duration}</lom:duration></lom:typicalLearningTime>
      </lom:educational>
    </lom:lom>
  </metadata>
  <organizations default="org_main">
    <organization identifier="org_main" adlseq:objectivesGlobalToSystem="false">
      <title>${title}</title>
      <item identifier="item_sco" identifierref="res_sco">
        <title>${title}</title>
        <imsss:sequencing>
          <imsss:deliveryControls completionSetByContent="true" objectiveSetByContent="true"/>
        </imsss:sequencing>
      </item>
      <imsss:sequencing>
        <imsss:objectives>
          <imsss:primaryObjective objectiveID="obj_main" satisfiedByMeasure="true">
            <imsss:minNormalizedMeasure>${(masteryScore / 100).toFixed(2)}</imsss:minNormalizedMeasure>
          </imsss:primaryObjective>
        </imsss:objectives>
        <imsss:deliveryControls completionSetByContent="true" objectiveSetByContent="true"/>
      </imsss:sequencing>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res_sco" type="webcontent" adlcp:scormType="sco" href="index.html">
      <file href="index.html"/>
      <file href="story.html"/>
      <file href="player.js"/>
      <file href="scorm_bridge.js"/>
      <file href="course_data.js"/>${resourceFileLines(extraFiles)}
    </resource>
  </resources>
</manifest>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// SCORM Bridge JS — works with both 1.2 and 2004 APIs
// Injected as scorm_bridge.js into the SCORM package
// ─────────────────────────────────────────────────────────────────────────────

function buildScormBridgeJS(masteryScore: number, hasExam: boolean): string {
  return `/* NexCourse AI — SCORM Completion Bridge v3.0
 * Exam pass → LMS complete (SuccessFactors Training History).
 * 1.2: lesson_status passed + score. 2004: completion completed + success passed.
 */
(function () {
  var MASTERY_SCORE = ${Number(masteryScore) || 80};
  var HAS_EXAM = ${hasExam ? 'true' : 'false'};

  var SCORM = null;
  var apiVer = null;
  var started = false;
  var finishedPass = false;
  var playerSlideCount = 0;

  function findApi(win) {
    var tries = 0;
    while (tries < 300) {
      if (win.API_1484_11) return { api: win.API_1484_11, v: '2004' };
      if (win.API)         return { api: win.API,         v: '1.2'  };
      if (win.parent && win.parent !== win) { win = win.parent; tries++; }
      else break;
    }
    return null;
  }

  function discover() {
    var found = findApi(window);
    if (!found && window.opener) found = findApi(window.opener);
    if (found) { SCORM = found.api; apiVer = found.v; }
  }

  function lmsInit() {
    if (!SCORM || started) return;
    started = true;
    if (apiVer === '2004') SCORM.Initialize('');
    else SCORM.LMSInitialize('');
  }

  function lmsSet(key2004, key12, val) {
    if (!SCORM) return;
    try {
      if (apiVer === '2004') {
        if (key2004) SCORM.SetValue(key2004, val);
      } else if (key12) {
        SCORM.LMSSetValue(key12, val);
      }
    } catch (e) {}
  }

  function lmsGet(key2004, key12) {
    if (!SCORM) return '';
    try {
      if (apiVer === '2004') return String(SCORM.GetValue(key2004) || '');
      return String(SCORM.LMSGetValue(key12) || '');
    } catch (e) { return ''; }
  }

  function lmsCommit() {
    if (!SCORM) return;
    try {
      if (apiVer === '2004') SCORM.Commit('');
      else SCORM.LMSCommit('');
    } catch (e) {}
  }

  function lmsTerminate() {
    if (!SCORM) return;
    try {
      if (apiVer === '2004') SCORM.Terminate('');
      else SCORM.LMSFinish('');
    } catch (e) {}
  }

  function alreadySatisfied() {
    if (apiVer === '2004') {
      return lmsGet('cmi.success_status', '') === 'passed'
        && lmsGet('cmi.completion_status', '') === 'completed';
    }
    var st = lmsGet('', 'cmi.core.lesson_status');
    return st === 'passed' || st === 'completed';
  }

  function markIncomplete() {
    if (finishedPass || alreadySatisfied()) return;
    lmsSet('cmi.completion_status', 'cmi.core.lesson_status', 'incomplete');
    lmsCommit();
  }

  function reportResult(rawScore, explicitPassed) {
    lmsInit();
    var raw = Math.round(Number(rawScore));
    if (!isFinite(raw)) raw = 0;
    if (raw < 0) raw = 0;
    if (raw > 100) raw = 100;
    var passed = typeof explicitPassed === 'boolean' ? !!explicitPassed : raw >= MASTERY_SCORE;
    if (finishedPass && !passed) return;
    var scaled = (raw / 100).toFixed(2);
    lmsSet('cmi.score.raw', 'cmi.core.score.raw', String(raw));
    lmsSet('cmi.score.min', 'cmi.core.score.min', '0');
    lmsSet('cmi.score.max', 'cmi.core.score.max', '100');
    if (apiVer === '2004') {
      lmsSet('cmi.score.scaled', '', scaled);
      lmsSet('cmi.success_status', '', passed ? 'passed' : 'failed');
      lmsSet('cmi.progress_measure', '', passed ? '1' : '0');
      lmsSet('cmi.exit', '', passed ? 'normal' : 'suspend');
      if (passed) lmsSet('cmi.completion_status', '', 'completed');
      else lmsSet('cmi.completion_status', '', 'incomplete');
    } else {
      if (passed) lmsSet('', 'cmi.core.lesson_status', 'passed');
      else lmsSet('', 'cmi.core.lesson_status', 'failed');
      lmsSet('', 'cmi.core.exit', passed ? '' : 'suspend');
    }
    lmsCommit();
    if (passed) finishedPass = true;
  }

  function reportComplete() {
    lmsInit();
    if (finishedPass || alreadySatisfied()) return;
    if (apiVer === '2004') {
      lmsSet('cmi.completion_status', '', 'completed');
      lmsSet('cmi.success_status', '', 'passed');
      lmsSet('cmi.progress_measure', '', '1');
      lmsSet('cmi.exit', '', 'normal');
    } else {
      lmsSet('', 'cmi.core.lesson_status', 'completed');
      lmsSet('', 'cmi.core.exit', '');
    }
    lmsCommit();
    finishedPass = true;
  }

  function recordSlide(idx, total) {
    if (typeof total === 'number' && total > 0) playerSlideCount = total;
    if (HAS_EXAM) return;
    var n = playerSlideCount;
    if (n > 0 && idx >= n - 1) reportComplete();
  }

  function setLocation(idx, total) {
    lmsInit();
    lmsSet('cmi.location', 'cmi.core.lesson_location', String(idx));
    recordSlide(idx, total);
    lmsCommit();
  }

  function suspend(data) {
    lmsInit();
    try {
      var json = JSON.stringify(data || {}).slice(0, 4000);
      lmsSet('cmi.suspend_data', 'cmi.suspend_data', json);
      lmsCommit();
    } catch (e) {}
  }

  function boot() {
    discover();
    lmsInit();
    if (alreadySatisfied()) finishedPass = true;
    else markIncomplete();
  }

  window.addEventListener('message', function (e) {
    if (!e.data) return;
    if (e.data.type === 'COURSE_COMPLETE') {
      if (e.data.browseComplete) reportComplete();
      else reportResult(e.data.score, e.data.passed);
    }
    if (e.data.type === 'SLIDE_CHANGE') {
      recordSlide(e.data.slideIndex || 0, e.data.totalSlides);
    }
    if (e.data.type === 'SCORM_SUSPEND' && e.data.data) suspend(e.data.data);
  });

  var terminated = false;
  function onLeave() {
    if (terminated) return;
    terminated = true;
    lmsCommit();
    lmsTerminate();
  }
  window.addEventListener('beforeunload', onLeave);
  window.addEventListener('pagehide', onLeave);

  window.NexCourseScorm = {
    ensureInit: function () { discover(); lmsInit(); },
    reportResult: reportResult,
    reportComplete: reportComplete,
    setLocation: setLocation,
    suspend: suspend,
    commit: lmsCommit,
    quit: onLeave
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Legacy SCORM 1.2 XSD stubs (required by some strict LMS validators)
// ─────────────────────────────────────────────────────────────────────────────

const XSD_ADLCP = `<?xml version="1.0" encoding="UTF-8"?><xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" targetNamespace="http://www.adlnet.org/xsd/adlcp_rootv1p2" elementFormDefault="qualified" attributeFormDefault="unqualified"><xs:import namespace="http://www.imsproject.org/xsd/imscp_rootv1p1p2"/><xs:attribute name="scormtype"><xs:simpleType><xs:restriction base="xs:string"><xs:enumeration value="sco"/><xs:enumeration value="asset"/></xs:restriction></xs:simpleType></xs:attribute></xs:schema>`;
const XSD_IMS_XML = `<?xml version="1.0" encoding="UTF-8"?><xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" targetNamespace="http://www.w3.org/XML/1998/namespace"><xs:attribute name="lang" type="xs:language"/><xs:attribute name="space"><xs:simpleType><xs:restriction base="xs:NCName"><xs:enumeration value="default"/><xs:enumeration value="preserve"/></xs:restriction></xs:simpleType></xs:attribute></xs:schema>`;
const XSD_IMS_CP = `<?xml version="1.0" encoding="UTF-8"?><xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" targetNamespace="http://www.imsproject.org/xsd/imscp_rootv1p1p2"><xs:element name="manifest"/><xs:element name="organizations"/><xs:element name="resources"/></xs:schema>`;
const XSD_IMS_MD = `<?xml version="1.0" encoding="UTF-8"?><xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" targetNamespace="http://www.imsglobal.org/xsd/imsmd_rootv1p2p1"><xs:element name="lom"/></xs:schema>`;

// ─────────────────────────────────────────────────────────────────────────────
// Main export function
// ─────────────────────────────────────────────────────────────────────────────

export async function createScormPackage(
  course: CourseOutline,
  options: ScormExportOptions = {},
): Promise<Blob> {
  const {
    version      = '1.2',
    language     = 'en',
    onProgress,
    runtime,
  } = options;

  const masteryScore = options.masteryScore
    ?? (course as any).examConfig?.passingScore
    ?? 80;

  const report = (pct: number) => onProgress?.(pct);
  report(5);

  const zip = new JSZip();

  // ── 1. Durable media as media/*.mp3|png (not data: URLs inside JS) ────────
  const withDurableMedia = await persistBlobsForExport(course);
  const durableRuntime = runtime
    ? await persistBlobsForExport({
        ...runtime,
        examQuestions: runtime.examQuestions ?? (course as any).examQuestions ?? [],
        examConfig: runtime.examConfig ?? (course as any).examConfig ?? null,
      })
    : {};
  const extractor = new ScormMediaExtractor();
  const sanitised = sanitizeCourseForExport(extractor.walk(withDurableMedia));
  const runtimeOut = extractor.walk(durableRuntime);
  if (sanitised && typeof sanitised === 'object') {
    (sanitised as any).includeModuleOverviewSlides = runtimeOut?.includeModuleOverviewSlides;
    (sanitised as any).includeModuleTitleSlides = runtimeOut?.includeModuleTitleSlides;
    (sanitised as any).includeSummarySlides = runtimeOut?.includeSummarySlides;
    (sanitised as any).navigationMode = runtimeOut?.navigationMode;
  }
  report(12);

  for (const file of extractor.files) {
    zip.file(file.path, file.bytes);
  }
  const mediaPaths = extractor.files.map(f => f.path);
  report(18);

  const examConfig = runtimeOut?.examConfig ?? (course as any).examConfig ?? null;
  const hasExam = !!examConfig?.enabled;
  const runtimeJson = JSON.stringify({
    ...runtimeOut,
    examConfig,
  });
  const courseDataJs = [
    `/* NexCourse AI — Course Data */`,
    `window.__COURSE_DATA__ = ${JSON.stringify(sanitised)};`,
    `window.__EXAM_CONFIG__ = ${JSON.stringify(examConfig)};`,
    `window.__SCORM_RUNTIME__ = ${runtimeJson};`,
    `window.__SCORM_VERSION__ = '${version}';`,
    `window.__MASTERY_SCORE__ = ${masteryScore};`,
  ].join('\n');

  // ── 2. imsmanifest.xml ────────────────────────────────────────────────────
  const manifest = version === '2004'
    ? buildScorm2004Manifest(course, masteryScore, language, mediaPaths)
    : buildScorm12Manifest(course, masteryScore, language, mediaPaths);

  zip.file('imsmanifest.xml', manifest);
  report(20);

  // ── 3. SCORM schema stubs (1.2 only; 2004 validators are more lenient) ───
  if (version === '1.2') {
    zip.file('adlcp_rootv1p2.xsd',    XSD_ADLCP);
    zip.file('ims_xml.xsd',           XSD_IMS_XML);
    zip.file('imscp_rootv1p1p2.xsd',  XSD_IMS_CP);
    zip.file('imsmd_rootv1p2p1.xsd',  XSD_IMS_MD);
  }
  report(22);

  // ── 4. SCORM completion bridge + course JSON (paths, not binaries) ────────
  zip.file('scorm_bridge.js', buildScormBridgeJS(masteryScore, hasExam));
  zip.file('course_data.js', courseDataJs);
  report(25);

  // ── 5. Fetch SCORM player bundle ──────────────────────────────────────────
  try {
    const htmlRes = await fetch('/scorm-player/index.html');
    if (!htmlRes.ok) {
      throw new Error(
        `SCORM Player bundle not found (HTTP ${htmlRes.status}). ` +
        `Run 'npm run build:player' first, then retry.`,
      );
    }

    let html = await htmlRes.text();
    if (!html?.trim()) {
      throw new Error('SCORM Player build is empty. Re-run npm run build:player.');
    }
    if (html.length < 20000 && /<script[^>]+src=["']\/assets\//i.test(html)) {
      throw new Error(
        'SCORM player fetch returned the website shell instead of the player bundle.',
      );
    }
    report(40);

    // The player is a single-file HTML build. Do not scrape src/href out of the
    // inlined JS — those strings match course_data.js / scorm_bridge.js, and on
    // nexcourse.ai the SPA fallback returns index.html (200) which would
    // overwrite the real course payload.
    const { shellHtml, playerJs } = splitScormPlayerBundle(html, course.title || 'Course');
    if (!playerJs || playerJs.length < 50000) {
      throw new Error('SCORM player JS was empty. Re-run npm run build:player.');
    }
    zip.file('player.js', playerJs);
    zip.file('index.html', shellHtml);
    zip.file('story.html', shellHtml);
    // Re-write payload files last so nothing can clobber them.
    zip.file('scorm_bridge.js', buildScormBridgeJS(masteryScore, hasExam));
    zip.file('course_data.js', courseDataJs);
    if (!courseDataJs.includes('window.__COURSE_DATA__') || courseDataJs.startsWith('<')) {
      throw new Error('SCORM course data was not packaged. Retry Publish.');
    }
    report(90);
  } catch (err: any) {
    throw new Error('Failed to package SCORM player: ' + err.message);
  }

  report(95);
  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  report(100);
  return blob;
}
