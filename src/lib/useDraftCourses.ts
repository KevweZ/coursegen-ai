/**
 * useDraftCourses — course draft management (Design + Development).
 *
 * Storage:
 *   - Cloud (Supabase) = source of truth for signed-in users
 *   - IndexedDB = local cache + offline fallback
 *     - `draft_index` / `draft_payload` / `draft_assets` (manifest) / `draft_asset_blobs`
 *   Cloud media upload is awaited (one retry). IndexedDB quota does not fail the save
 *   when the cloud copy succeeds — pictures download on the next open.
 *
 * Older v1 localStorage / single-blob IDB formats are migrated on read,
 * then uploaded to cloud when available.
 *
 * Tier limits:
 *   - Free (unauthenticated): 0
 *   - Pro / trial:            3
 *   - Team / enterprise:      10
 *   - Admin:                  100
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  detachHeavyMedia,
  mediaMapToRecord,
  approxCourseBytes,
  cloneLeanCourse,
  stashLegacyMedia,
  countCourseAudioClips,
  needsCloudImageDownload,
  dataUrlToBlob,
  blobToDataUrl,
  extractHeavyMediaToBlobs,
  mergeDraftAssetPaths,
  withAssetMime,
  addPlayableUrls,
  narrationRecordsToBlobs,
  revokeDraftPlayableUrls,
  collectNarrationRecords,
  unbindStolenNarrationBlobs,
  unbindStolenNarrationRecords,
  countAudioAssetKeys,
  isAudioAssetPath,
  coerceStoredAudioBlob,
  cloneStandaloneBlob,
  narrationRecordToBlob,
  type NarrationRecord,
} from './draftMedia';
import {
  listCloudDrafts,
  upsertCloudDraft,
  fetchCloudDraft,
  downloadCloudAssets,
  deleteCloudDraft,
  isCloudDraftsAvailable,
  resetCloudDraftsProbe,
  uploadCloudAssets,
} from './draftCloudService';
import {
  isBrowserStorageFull,
  MEDIA_SYNC_RETRY_MESSAGE,
  BROWSER_CACHE_FULL_MESSAGE,
} from './draftSaveErrors';
import { getNarrationCache, stashNarrationBlobs, flushLiveNarration, readLiveNarration, harvestPlayerAudio, playerElementHasAudio, getLiveNarrationScope } from './narrationCache';
import { getDraftLimitForPlan } from './draftSlots';
import {
  collectPreviewDraftLayout,
  stampPreviewLayoutOnCourse,
  type PreviewDraftLayout,
} from './previewDraftLayout';

export { MAX_PRO_DRAFTS, MAX_TEAM_DRAFTS, MAX_ADMIN_DRAFTS, getDraftLimitForPlan } from './draftSlots';

const STORAGE_PREFIX = 'nexcourse_drafts_v1_';
const IDB_NAME = 'nexcourse_drafts_db';
const IDB_VERSION = 7;
const STORE_INDEX = 'draft_index';
const STORE_PAYLOAD = 'draft_payload';
/** Manifest of per-file blobs (legacy: one fat Record of data-URLs) */
const STORE_ASSETS = 'draft_assets';
/** One Blob per image/audio path — avoids a single oversized IDB value */
const STORE_ASSET_BLOBS = 'draft_asset_blobs';
/** Narration clips as ArrayBuffer records keyed by slide/tab/synthetic id */
const STORE_NARRATION = 'draft_narration';
/** Confirmed deletes — prevents cloud/legacy refresh from resurrecting a draft */
const STORE_TOMBSTONES = 'draft_tombstones';
/** @deprecated v1 single-blob store — still read for migration */
const STORE_LEGACY = 'user_drafts';

export type DraftPhase = 'design' | 'preview';

export interface DesignDraftSnapshot {
  phase: 'design';
  courseTitle: string;
  courseDescription: string;
  prompt: string;
  learningObjectives: any[];
  objectiveFormat: string;
  examConfig: any;
  navigationMode: string;
  requireInteractionsComplete?: boolean;
  preset: string;
  slideCount: number;
  includeModuleTitleSlides: boolean;
  includeModuleOverviewSlides: boolean;
  includeSummarySlides: boolean;
  includeDiagrams?: boolean;
  interactionTypes: string[];
  scenarioConfig: any;
  outlineDraft: any | null;
  imageMode: string;
  imagePlaceholders?: boolean;
  voiceOverEnabled: boolean;
  ttsVoice: string;
  settingsMode?: 'defaults' | 'session' | 'quick';
}

export interface PreviewDraftSnapshot {
  phase: 'preview';
  course: any;
  playerConfig: any;
  theme: string;
  /** Last-saved player navigation for this draft (not the account default). */
  navigationMode?: string;
  requireInteractionsComplete?: boolean;
  /** Layout applied when this draft was saved — not live Course Settings. */
  layout?: PreviewDraftLayout;
  imageMode?: string;
  imagePlaceholders?: boolean;
  includeModuleTitleSlides?: boolean;
  includeModuleOverviewSlides?: boolean;
  includeSummarySlides?: boolean;
  includeDiagrams?: boolean;
  examConfig?: any;
  voiceOverEnabled?: boolean;
  /** Restored so Course Objectives / module overview rebuild correctly */
  learningObjectives?: any[];
  syntheticSlideOverrides?: Record<string, { content?: string; voiceOverText?: string }>;
  /** Keys for synthetic cover/objectives/module audio stored in the assets map */
  syntheticAudioIds?: string[];
  /** Pre-built mastery quiz questions — restored so Begin never regenerates */
  examQuestions?: any[];
}

export type DraftSnapshot = DesignDraftSnapshot | PreviewDraftSnapshot;

/** List-row metadata — never includes the heavy course payload */
export interface CourseDraft {
  id: string;
  savedAt: string;
  courseTitle: string;
  slideCount: number;
  moduleCount: number;
  theme: string;
  phase: DraftPhase;
  /** @deprecated kept optional for migration only — not held in React state */
  courseSnapshot?: string;
}

export type DraftLoadProgressPhase =
  | 'fetch'
  | 'parse'
  | 'hydrate'
  | 'done'
  | 'error';

function storageKey(userId: string) {
  return `${STORAGE_PREFIX}${userId}`;
}

function payloadKey(userId: string, draftId: string) {
  return `${userId}::${draftId}`;
}

function inferPhaseFromSnapshot(data: any): DraftPhase {
  if (data?.phase === 'design') return 'design';
  if (data?.phase === 'preview') return 'preview';
  if (data?.course) return 'preview';
  return 'design';
}

function metaFromDraft(d: CourseDraft): CourseDraft {
  return {
    id: d.id,
    savedAt: d.savedAt,
    courseTitle: d.courseTitle,
    slideCount: d.slideCount,
    moduleCount: d.moduleCount,
    theme: d.theme,
    phase: d.phase,
  };
}

function openDraftsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_INDEX)) {
        db.createObjectStore(STORE_INDEX);
      }
      if (!db.objectStoreNames.contains(STORE_PAYLOAD)) {
        db.createObjectStore(STORE_PAYLOAD);
      }
      if (!db.objectStoreNames.contains(STORE_ASSETS)) {
        db.createObjectStore(STORE_ASSETS);
      }
      if (!db.objectStoreNames.contains(STORE_ASSET_BLOBS)) {
        db.createObjectStore(STORE_ASSET_BLOBS);
      }
      if (!db.objectStoreNames.contains(STORE_NARRATION)) {
        db.createObjectStore(STORE_NARRATION);
      }
      if (!db.objectStoreNames.contains(STORE_TOMBSTONES)) {
        db.createObjectStore(STORE_TOMBSTONES);
      }
      // Keep legacy store readable during migration
      if (!db.objectStoreNames.contains(STORE_LEGACY)) {
        db.createObjectStore(STORE_LEGACY);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open drafts DB'));
  });
}

function idbGet<T>(store: string, key: string): Promise<T | undefined> {
  return openDraftsDb().then(
    db =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).get(key);
        req.onsuccess = () => resolve(req.result as T | undefined);
        req.onerror = () => reject(req.error);
      })
  );
}

function idbPut(store: string, key: string, value: unknown): Promise<void> {
  return openDraftsDb().then(
    db =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('IDB put failed'));
        tx.onabort = () => reject(tx.error || new Error('IDB put aborted'));
      })
  );
}

function idbDelete(store: string, key: string): Promise<void> {
  return openDraftsDb().then(
    db =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })
  );
}

function assetBlobKey(payloadKeyStr: string, path: string) {
  return `${payloadKeyStr}\n${path}`;
}

function isAssetManifest(value: unknown): value is { __nexcourseAssetManifest: 1; paths: string[] } {
  return !!value
    && typeof value === 'object'
    && (value as any).__nexcourseAssetManifest === 1
    && Array.isArray((value as any).paths);
}

async function readDraftAssets(userId: string, draftId: string): Promise<Record<string, string>> {
  const key = payloadKey(userId, draftId);
  const existing = await idbGet<any>(STORE_ASSETS, key);
  if (isAssetManifest(existing)) {
    const out: Record<string, string> = {};
    const collected: Record<string, unknown> = {};
    const db = await openDraftsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ASSET_BLOBS, 'readonly');
      const store = tx.objectStore(STORE_ASSET_BLOBS);
      for (const path of existing.paths) {
        const req = store.get(assetBlobKey(key, path));
        req.onsuccess = () => {
          collected[path] = req.result;
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    for (const [path, val] of Object.entries(collected)) {
      if (val instanceof Blob) out[path] = await blobToDataUrl(val);
      else if (typeof val === 'string' && val.length > 8) out[path] = val;
    }
    return out;
  }
  if (existing && typeof existing === 'object') {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(existing as Record<string, unknown>)) {
      if (k === '__nexcourseAssetManifest' || k === 'paths') continue;
      if (typeof v === 'string' && v.length > 8) out[k] = v;
    }
    return out;
  }
  return {};
}

async function readDraftAssetBlobs(userId: string, draftId: string): Promise<Record<string, Blob>> {
  const key = payloadKey(userId, draftId);
  const existing = await idbGet<any>(STORE_ASSETS, key);
  const out: Record<string, Blob> = {};
  if (!isAssetManifest(existing)) return out;
  const db = await openDraftsDb();
  const pending: Promise<void>[] = [];
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ASSET_BLOBS, 'readonly');
    const store = tx.objectStore(STORE_ASSET_BLOBS);
    for (const path of existing.paths) {
      if (typeof path !== 'string') continue;
      const req = store.get(assetBlobKey(key, path));
      req.onsuccess = () => {
        const val = req.result;
        if (!(val instanceof Blob) || val.size <= 0) return;
        const type = val.type;
        pending.push(
          val.arrayBuffer().then(buf => {
            if (buf.byteLength > 0) out[path] = withAssetMime(path, new Blob([buf], { type }));
          }).catch(() => { /* skip corrupt blob */ })
        );
      };
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  await Promise.all(pending);
  return out;
}

async function writeDraftAssets(
  userId: string,
  draftId: string,
  incoming?: Record<string, string | Blob> | null,
  onProgress?: (msg: string) => void,
): Promise<Record<string, string | Blob>> {
  const key = payloadKey(userId, draftId);
  const incomingRec = incoming && typeof incoming === 'object' ? incoming : {};
  let prevPaths: string[] = [];
  try {
    const existing = await idbGet<any>(STORE_ASSETS, key);
    if (isAssetManifest(existing)) {
      prevPaths = existing.paths.filter((p: unknown) => typeof p === 'string');
    }
    // Legacy fat JSON is ignored here — converting it on the main thread froze Update Draft
    // for tens of minutes. Incoming from the live course is the source of truth.
  } catch { /* ok */ }

  const incomingEntries = Object.entries(incomingRec).filter(([, val]) => (
    (typeof val === 'string' && val.length > 8) || (typeof Blob !== 'undefined' && val instanceof Blob && val.size > 0)
  ));
  const converted: Array<{ path: string; blob: Blob }> = [];
  for (let i = 0; i < incomingEntries.length; i++) {
    const [path, val] = incomingEntries[i];
    if (i === 0 || i % 2 === 0) {
      onProgress?.(`Saving media ${i + 1} of ${incomingEntries.length}…`);
      await yieldToUi(0);
    }
    converted.push({
      path,
      blob: withAssetMime(path, val instanceof Blob ? val : await dataUrlToBlob(val)),
    });
  }

  const incomingPaths = converted.map(c => c.path);
  const paths = mergeDraftAssetPaths(prevPaths, incomingPaths);
  const drop = prevPaths.filter(p => !paths.includes(p));
  const db = await openDraftsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_ASSET_BLOBS, STORE_ASSETS], 'readwrite');
    const blobStore = tx.objectStore(STORE_ASSET_BLOBS);
    const mans = tx.objectStore(STORE_ASSETS);
    for (const { path, blob } of converted) {
      blobStore.put(blob, assetBlobKey(key, path));
    }
    for (const path of drop) {
      blobStore.delete(assetBlobKey(key, path));
    }
    mans.put({ __nexcourseAssetManifest: 1, paths }, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IDB asset write failed'));
    tx.onabort = () => reject(tx.error || new Error('IDB asset write aborted'));
  });
  return incomingRec;
}

function narrationKey(userId: string, draftId: string) {
  return `${payloadKey(userId, draftId)}::`;
}

async function writeNarrationRecords(
  userId: string,
  draftId: string,
  records: Record<string, NarrationRecord>,
): Promise<number> {
  const prefix = narrationKey(userId, draftId);
  const entries: Array<{ id: string; blob: Blob }> = [];
  for (const [id, rec] of Object.entries(records || {})) {
    const blob = narrationRecordToBlob(rec);
    if (blob) entries.push({ id, blob });
  }
  const db = await openDraftsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NARRATION, 'readwrite');
    const store = tx.objectStore(STORE_NARRATION);
    const cursorReq = store.openCursor();
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (!cursor) return;
      if (String(cursor.key).startsWith(prefix)) cursor.delete();
      cursor.continue();
    };
    cursorReq.onerror = () => reject(cursorReq.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IDB narration write failed'));
    tx.onabort = () => reject(tx.error || new Error('IDB narration write aborted'));
  });
  if (entries.length) {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NARRATION, 'readwrite');
      const store = tx.objectStore(STORE_NARRATION);
      for (const { id, blob } of entries) {
        store.put(blob, `${prefix}${id}`);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IDB narration write failed'));
      tx.onabort = () => reject(tx.error || new Error('IDB narration write aborted'));
    });
    const verify = await readNarrationBlobs(userId, draftId);
    const n = Object.keys(verify).length;
    if (n === 0) {
      throw new Error('Narration did not persist in browser storage. Try Update Draft again.');
    }
    return n;
  }
  return 0;
}

async function readNarrationBlobs(userId: string, draftId: string): Promise<Record<string, Blob>> {
  const prefix = narrationKey(userId, draftId);
  const raw: Array<{ id: string; val: unknown }> = [];
  const db = await openDraftsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NARRATION, 'readonly');
    const req = tx.objectStore(STORE_NARRATION).openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const key = String(cursor.key);
      if (key.startsWith(prefix)) {
        raw.push({ id: key.slice(prefix.length), val: cursor.value });
      }
      cursor.continue();
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  const out: Record<string, Blob> = {};
  for (const { id, val } of raw) {
    const coerced = coerceStoredAudioBlob(val);
    if (!coerced) continue;
    const standalone = await cloneStandaloneBlob(coerced, id);
    if (standalone) out[id] = standalone;
  }
  return out;
}

async function deleteNarrationRecords(userId: string, draftId: string): Promise<void> {
  const prefix = narrationKey(userId, draftId);
  const db = await openDraftsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NARRATION, 'readwrite');
    const store = tx.objectStore(STORE_NARRATION);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      if (String(cursor.key).startsWith(prefix)) cursor.delete();
      cursor.continue();
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function parseSnapshotRaw(raw: unknown): DraftSnapshot | null {
  try {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!data || typeof data !== 'object') return null;
    if (data.phase === 'design' || data.phase === 'preview') return data as DraftSnapshot;
    if (data.course) {
      return {
        phase: 'preview',
        course: data.course,
        playerConfig: data.playerConfig,
        theme: data.theme || 'light',
      };
    }
    return null;
  } catch {
    return null;
  }
}

/** Yield so the UI (progress bar) can paint between heavy steps */
export function yieldToUi(ms = 16): Promise<void> {
  return new Promise(resolve => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => setTimeout(resolve, ms));
    } else {
      setTimeout(resolve, ms);
    }
  });
}

async function readIndex(userId: string): Promise<CourseDraft[]> {
  try {
    const idx = await idbGet<CourseDraft[]>(STORE_INDEX, userId);
    // Empty array is a valid migrated state (user deleted all drafts) — do not fall through to legacy.
    if (Array.isArray(idx)) {
      return idx.map(metaFromDraft);
    }
  } catch (e) {
    console.warn('[DraftCourses] Index read failed:', e);
  }
  return [];
}

async function writeIndex(userId: string, drafts: CourseDraft[]): Promise<void> {
  const meta = drafts.map(metaFromDraft);
  await idbPut(STORE_INDEX, userId, meta);
  try {
    localStorage.setItem(`${STORAGE_PREFIX}meta_${userId}`, JSON.stringify(meta));
  } catch { /* optional */ }
}

async function readTombstones(userId: string): Promise<Set<string>> {
  try {
    const list = await idbGet<string[]>(STORE_TOMBSTONES, userId);
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

async function writeTombstones(userId: string, ids: Set<string>): Promise<void> {
  await idbPut(STORE_TOMBSTONES, userId, Array.from(ids));
}

async function addTombstone(userId: string, draftId: string): Promise<void> {
  const ids = await readTombstones(userId);
  ids.add(draftId);
  await writeTombstones(userId, ids);
}

async function removeTombstones(userId: string, draftIds: string[]): Promise<void> {
  if (!draftIds.length) return;
  const ids = await readTombstones(userId);
  let changed = false;
  for (const id of draftIds) {
    if (ids.delete(id)) changed = true;
  }
  if (changed) await writeTombstones(userId, ids);
}

/** Strip a deleted draft from legacy v1 blobs so an empty index never resurrects it. */
async function purgeLegacyDraft(userId: string, draftId: string): Promise<void> {
  try {
    const fromLegacyStore = await idbGet<any[]>(STORE_LEGACY, userId);
    if (Array.isArray(fromLegacyStore) && fromLegacyStore.length) {
      const next = fromLegacyStore.filter(d => d?.id !== draftId);
      if (next.length !== fromLegacyStore.length) {
        await idbPut(STORE_LEGACY, userId, next);
      }
    }
  } catch { /* ok */ }
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const next = parsed.filter((d: any) => d?.id !== draftId);
    if (next.length !== parsed.length) {
      localStorage.setItem(storageKey(userId), JSON.stringify(next));
    }
  } catch { /* ok */ }
}

/**
 * Migrate v1 formats (localStorage blob / single IDB array with embedded snapshots)
 * into index + per-draft payloads.
 */
async function migrateLegacyIfNeeded(userId: string): Promise<CourseDraft[]> {
  // If an index key already exists (even []), migration already ran — never re-import legacy.
  try {
    const idx = await idbGet<CourseDraft[]>(STORE_INDEX, userId);
    if (Array.isArray(idx)) return idx.map(metaFromDraft);
  } catch { /* fall through to migrate */ }

  let legacy: any[] = [];

  try {
    const fromLegacyStore = await idbGet<any[]>(STORE_LEGACY, userId);
    if (Array.isArray(fromLegacyStore) && fromLegacyStore.length) {
      legacy = fromLegacyStore;
    }
  } catch { /* ignore */ }

  if (!legacy.length) {
    try {
      const raw = localStorage.getItem(storageKey(userId));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) legacy = parsed;
      }
    } catch { /* ignore */ }
  }

  if (!legacy.length) return [];

  console.log(`[DraftCourses] Migrating ${legacy.length} legacy draft(s) to split storage…`);
  const metas: CourseDraft[] = [];

  for (const d of legacy) {
    const id = d.id || `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let snapshot: DraftSnapshot | null = null;
    if (d.courseSnapshot) {
      snapshot = parseSnapshotRaw(d.courseSnapshot);
    } else if (d.phase === 'preview' || d.course) {
      snapshot = parseSnapshotRaw(d);
    } else if (d.phase === 'design') {
      snapshot = parseSnapshotRaw({ phase: 'design', ...d });
    }

    const phase: DraftPhase =
      (d.phase as DraftPhase) ||
      (snapshot ? inferPhaseFromSnapshot(snapshot) : 'preview');

    const titleFromSnap =
      snapshot?.phase === 'design'
        ? snapshot.courseTitle
        : snapshot?.phase === 'preview'
          ? snapshot.course?.title
          : undefined;
    const meta: CourseDraft = {
      id,
      savedAt: d.savedAt || new Date().toISOString(),
      courseTitle: d.courseTitle || titleFromSnap || 'Untitled Course',
      slideCount: d.slideCount ?? 0,
      moduleCount: d.moduleCount ?? 0,
      theme: d.theme || 'light',
      phase,
    };

    if (snapshot) {
      // Store as structured object (no JSON.stringify of multi‑MB base64)
      await idbPut(STORE_PAYLOAD, payloadKey(userId, id), snapshot);
    }
    metas.push(meta);
  }

  await writeIndex(userId, metas);
  // Clear legacy sources so an empty index can never re-import deleted drafts
  try { await idbPut(STORE_LEGACY, userId, []); } catch { /* ok */ }
  try { localStorage.removeItem(storageKey(userId)); } catch { /* ok */ }
  return metas;
}

async function loadDraftsForUser(userId: string): Promise<CourseDraft[]> {
  try {
    return await migrateLegacyIfNeeded(userId);
  } catch (e) {
    console.warn('[DraftCourses] load failed:', e);
    return [];
  }
}

function makeDraftId() {
  return `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Drop leftover blob: URLs before save (cannot survive reload).
 * Call after persistCourseAudioUrls has converted live TTS blobs → data: URLs.
 * Keeps data: images and data: audio for IndexedDB detach.
 */
function stripEphemeralMedia(course: any): any {
  if (!course?.modules) return course;
  return {
    ...course,
    modules: course.modules.map((m: any) => ({
      ...m,
      slides: (m.slides || []).map((s: any) => {
        const next = { ...s };
        if (typeof next.voiceOverUrl === 'string' && next.voiceOverUrl.startsWith('blob:')) {
          delete next.voiceOverUrl;
        }
        if (typeof next.audioUrl === 'string' && next.audioUrl.startsWith('blob:')) {
          delete next.audioUrl;
        }
        // Also strip blob URLs nested in tab / card lists
        if (next.data && typeof next.data === 'object') {
          const data = { ...next.data };
          for (const key of ['tabs', 'items', 'cards'] as const) {
            if (!Array.isArray(data[key])) continue;
            data[key] = data[key].map((item: any) => {
              if (!item || typeof item !== 'object') return item;
              const copy = { ...item };
              if (typeof copy.voiceOverUrl === 'string' && copy.voiceOverUrl.startsWith('blob:')) {
                delete copy.voiceOverUrl;
              }
              return copy;
            });
          }
          next.data = data;
        }
        return next;
      }),
    })),
  };
}

function mergeDraftLists(cloud: CourseDraft[], local: CourseDraft[]): CourseDraft[] {
  const byId = new Map<string, CourseDraft>();
  for (const d of local) byId.set(d.id, metaFromDraft(d));
  for (const d of cloud) {
    const prev = byId.get(d.id);
    if (!prev || new Date(d.savedAt).getTime() >= new Date(prev.savedAt).getTime()) {
      byId.set(d.id, metaFromDraft(d));
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
  );
}

export interface UseDraftCoursesReturn {
  drafts: CourseDraft[];
  isReady: boolean;
  /** True when Supabase course_drafts table is reachable */
  cloudEnabled: boolean;
  canSave: boolean;
  slotsUsed: number;
  slotsTotal: number;
  refreshDrafts: () => Promise<{ migrated: number; failed: number; cloudCount: number; localCount: number; errors: string[] }>;
  savePreviewDraft: (
    course: any,
    playerConfig: any,
    theme: string,
    extras?: {
      learningObjectives?: any[];
      syntheticSlideOverrides?: Record<string, any>;
      syntheticAudioMap?: Record<string, string>;
      examQuestions?: any[];
      currentSlideId?: string | null;
      currentVoiceOverUrl?: string | null;
      navigationMode?: string;
      requireInteractionsComplete?: boolean;
      layout?: PreviewDraftLayout;
      /** Force a distinct library name (e.g. "Course (1)") without renaming the live editor title. */
      titleOverride?: string;
      onProgress?: (msg: string) => void;
    }
  ) => Promise<{ success: boolean; message: string; id?: string }>;
  saveDesignDraft: (design: Omit<DesignDraftSnapshot, 'phase'>) => Promise<{ success: boolean; message: string; id?: string }>;
  /** Sync peek from in-memory cache only — prefer loadDraftAsync */
  loadDraft: (id: string) => DraftSnapshot | null;
  /** Async load of a single draft payload (shell only — media via loadDraftAssets) */
  loadDraftAsync: (
    id: string,
    onProgress?: (pct: number, phase: DraftLoadProgressPhase) => void
  ) => Promise<DraftSnapshot | null>;
  /** Heavy data-URL images for a draft (may be empty for legacy inline payloads) */
  loadDraftAssets: (
    id: string,
    onProgress?: (pct: number, label: string) => void
  ) => Promise<Record<string, string>>;
  /** Narration clips keyed by slide:/tab:/synth: — apply before mounting the player */
  loadDraftNarration: (id: string) => Promise<Record<string, string>>;
  deleteDraft: (id: string) => Promise<void>;
  replacePreviewDraft: (
    id: string,
    course: any,
    playerConfig: any,
    theme: string,
    extras?: {
      learningObjectives?: any[];
      syntheticSlideOverrides?: Record<string, any>;
      syntheticAudioMap?: Record<string, string>;
      examQuestions?: any[];
      currentSlideId?: string | null;
      currentVoiceOverUrl?: string | null;
      navigationMode?: string;
      requireInteractionsComplete?: boolean;
      layout?: PreviewDraftLayout;
      onProgress?: (msg: string) => void;
    }
  ) => Promise<{ success: boolean; message: string }>;
  replaceDesignDraft: (id: string, design: Omit<DesignDraftSnapshot, 'phase'>) => Promise<{ success: boolean; message: string }>;
  /** Rename a draft in the library (does not change course content). */
  renameDraft: (id: string, title: string) => Promise<{ success: boolean; message: string }>;
  saveDraft: (
    course: any,
    playerConfig: any,
    theme: string,
    extras?: {
      learningObjectives?: any[];
      syntheticSlideOverrides?: Record<string, any>;
      syntheticAudioMap?: Record<string, string>;
      examQuestions?: any[];
    }
  ) => Promise<{ success: boolean; message: string; id?: string }>;
  replaceDraft: (
    id: string,
    course: any,
    playerConfig: any,
    theme: string,
    extras?: {
      learningObjectives?: any[];
      syntheticSlideOverrides?: Record<string, any>;
      syntheticAudioMap?: Record<string, string>;
      examQuestions?: any[];
    }
  ) => Promise<{ success: boolean; message: string }>;
}

export function useDraftCourses(
  userId: string | null,
  plan?: string | null,
  isAdmin?: boolean,
  workspaceId?: string | null
): UseDraftCoursesReturn {
  const [drafts, setDrafts] = useState<CourseDraft[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [cloudEnabled, setCloudEnabled] = useState(false);
  const draftsRef = useRef<CourseDraft[]>([]);
  draftsRef.current = drafts;
  /** Small cache of recently opened payloads (not the whole library) */
  const payloadCacheRef = useRef<Map<string, DraftSnapshot>>(new Map());

  const refreshDrafts = useCallback(async () => {
    const report = { migrated: 0, failed: 0, cloudCount: 0, localCount: 0, errors: [] as string[] };
    if (!userId) {
      setDrafts([]);
      setIsReady(true);
      return report;
    }
    try {
      const tombstones = await readTombstones(userId);
      let local = (await loadDraftsForUser(userId)).filter(d => !tombstones.has(d.id));
      report.localCount = local.length;
      // Show this device’s drafts immediately — don’t wait on cloud round-trips.
      setDrafts(local);
      setIsReady(true);

      resetCloudDraftsProbe();
      const cloudOk = await isCloudDraftsAvailable();
      setCloudEnabled(cloudOk);

      let cloud: CourseDraft[] = [];
      if (cloudOk) {
        // Retry cloud deletes for any confirmed local deletes that may have failed
        const cleared: string[] = [];
        for (const id of tombstones) {
          const del = await deleteCloudDraft(userId, id);
          if (del.ok) cleared.push(id);
        }
        if (cleared.length) await removeTombstones(userId, cleared);

        const activeTombstones = await readTombstones(userId);
        cloud = (await listCloudDrafts(userId, workspaceId)).filter(d => !activeTombstones.has(d.id));

        // Migrate local-only drafts up to the cloud (never re-upload tombstoned ids)
        const cloudIds = new Set(cloud.map(d => d.id));
        for (const meta of local) {
          if (activeTombstones.has(meta.id) || cloudIds.has(meta.id)) continue;
          try {
            const raw = await idbGet<unknown>(STORE_PAYLOAD, payloadKey(userId, meta.id));
            const snapshot = parseSnapshotRaw(raw);
            if (!snapshot) {
              report.failed += 1;
              report.errors.push(`“${meta.courseTitle}” — missing local content to upload`);
              continue;
            }
            let extraAssets: Record<string, string> | undefined;
            if (snapshot.phase === 'preview' && snapshot.course) {
              const detached = detachHeavyMedia(snapshot.course);
              if (detached.size) {
                extraAssets = mediaMapToRecord(detached);
                await idbPut(STORE_PAYLOAD, payloadKey(userId, meta.id), snapshot);
                await writeDraftAssets(userId, meta.id, extraAssets);
              }
            }
            const up = await upsertCloudDraft(userId, meta, snapshot, undefined, workspaceId);
            if (up.ok) {
              console.log(`[DraftCourses] Migrated "${meta.courseTitle}" → cloud`);
              cloudIds.add(meta.id);
              report.migrated += 1;
              if (up.error) report.errors.push(`“${meta.courseTitle}” — ${up.error}`);
              try {
                const blobs = await readDraftAssetBlobs(userId, meta.id);
                if (Object.keys(blobs).length) await uploadCloudAssets(userId, meta.id, blobs);
              } catch (assetErr: any) {
                report.errors.push(`“${meta.courseTitle}” — media upload failed (${assetErr?.message || 'storage error'})`);
              }
            } else {
              console.warn(`[DraftCourses] Cloud migrate skipped for ${meta.id}:`, up.error);
              report.failed += 1;
              report.errors.push(`“${meta.courseTitle}” — ${up.error || 'upload failed'}`);
            }
          } catch (e: any) {
            console.warn('[DraftCourses] Cloud migrate failed for', meta.id, e);
            report.failed += 1;
            report.errors.push(`“${meta.courseTitle}” — ${e?.message || 'upload failed'}`);
          }
        }
        cloud = (await listCloudDrafts(userId, workspaceId)).filter(d => !activeTombstones.has(d.id));
      } else {
        report.errors.push('Cloud sync unavailable — sign in again, then tap Sync.');
      }

      report.cloudCount = cloud.length;
      const remainingTombstones = await readTombstones(userId);
      // Always merge cloud + local so this device’s drafts stay visible while migrating up
      const merged = mergeDraftLists(cloud, local).filter(d => !remainingTombstones.has(d.id));
      await writeIndex(userId, merged);
      setDrafts(merged);
    } catch (e) {
      console.error('[DraftCourses] refresh failed:', e);
      report.errors.push(e instanceof Error ? e.message : 'Refresh failed');
    } finally {
      setIsReady(true);
    }
    return report;
  }, [userId, workspaceId]);

  useEffect(() => {
    if (!userId) {
      setDrafts([]);
      setIsReady(true);
      return;
    }
    void refreshDrafts();
  }, [refreshDrafts]);

  const slotsTotal = userId ? getDraftLimitForPlan(plan, isAdmin) : 0;
  const slotsUsed = drafts.length;
  const canSave = !!userId && slotsUsed < slotsTotal;

  /** Clone course lightly for save, strip blob URLs + extract heavy data-URLs to assets store */
  const preparePreviewSnapshot = async (
    course: any,
    playerConfig: any,
    theme: string,
    draftId: string,
    extras?: {
      learningObjectives?: any[];
      syntheticSlideOverrides?: Record<string, any>;
      syntheticAudioMap?: Record<string, string>;
      examQuestions?: any[];
      currentSlideId?: string | null;
      currentVoiceOverUrl?: string | null;
      navigationMode?: string;
      requireInteractionsComplete?: boolean;
      layout?: PreviewDraftLayout;
      onProgress?: (msg: string) => void;
    }
  ) => {
    extras?.onProgress?.('Preparing draft…');
    extras?.onProgress?.('Packing narration…');
    await flushLiveNarration();
    const collected = await collectNarrationRecords(
      course,
      extras?.syntheticAudioMap,
      (done, total) => extras?.onProgress?.(`Saving audio ${done} of ${total}…`),
    );
    const liveScopes = new Set([getLiveNarrationScope(), draftId, 'pending'].filter(Boolean));
    const fromLiveDb: Record<string, NarrationRecord> = {};
    for (const scope of liveScopes) {
      Object.assign(fromLiveDb, await readLiveNarration(scope));
    }
    const harvested = await harvestPlayerAudio(extras?.currentSlideId, extras?.currentVoiceOverUrl);
    const narrationRecords = unbindStolenNarrationRecords({
      ...harvested,
      ...fromLiveDb,
      ...getNarrationCache(),
      ...collected,
    });

    // structuredClone keeps us from mutating the live editor course
    let working: any;
    try {
      working = typeof structuredClone === 'function'
        ? structuredClone(course)
        : JSON.parse(JSON.stringify(course));
    } catch {
      working = JSON.parse(JSON.stringify(course));
    }

    // Persist mastery quiz with the course shell so Begin never regenerates
    if (Array.isArray(extras?.examQuestions) && extras!.examQuestions!.length) {
      working.examQuestions = extras!.examQuestions;
    }

    const audioClipsOnCourse = countCourseAudioClips(course);
    const cachedClips = Object.keys(narrationRecords).length;
    extras?.onProgress?.('Packing images and audio…');
    const blobAssets = await extractHeavyMediaToBlobs(working, (done, total) => {
      extras?.onProgress?.(`Saving media ${done} of ${total}…`);
    });

    // Convert leftover remote/blob TTS URLs → durable data: URLs before strip/detach
    try {
      const { persistCourseAudioUrls, persistSyntheticAudioMap } = await import('../services/ttsService');
      working = await persistCourseAudioUrls(working);
      const synthPersisted = await persistSyntheticAudioMap(extras?.syntheticAudioMap || {});
      (working as any).__syntheticAudioPending = synthPersisted;
    } catch (e) {
      console.warn('[DraftCourses] Audio persist step failed:', e);
    }

    working = stripEphemeralMedia(working);
    const before = approxCourseBytes(working);
    const media = detachHeavyMedia(working);

    const pendingSynth = (working as any).__syntheticAudioPending as Record<string, string> | undefined;
    delete (working as any).__syntheticAudioPending;
    const syntheticAudioIds: string[] = [];
    if (pendingSynth) {
      for (const [id, url] of Object.entries(pendingSynth)) {
        if (!url) continue;
        media.set(`__synthetic__.${id}`, url);
        syntheticAudioIds.push(id);
      }
    }

    const after = approxCourseBytes(working);
    const assets: Record<string, string | Blob> = {
      ...blobAssets,
      ...mediaMapToRecord(media),
      ...narrationRecordsToBlobs(narrationRecords),
    };
    const audioClips = Math.max(audioClipsOnCourse, cachedClips, Object.keys(narrationRecords).length) + syntheticAudioIds.length;
    console.log(
      `[DraftCourses] Media split for save: ${Object.keys(assets).length} asset(s), ` +
      `${Object.keys(narrationRecords).length} narration buffer(s), ` +
      `${Math.round(before / 1024)}KB → ${Math.round(after / 1024)}KB shell` +
      `, ${audioClips} narration clip(s)` +
      (syntheticAudioIds.length ? `, ${syntheticAudioIds.length} synthetic audio` : '')
    );
    const layout = extras?.layout || collectPreviewDraftLayout({
      navigationMode: extras?.navigationMode || playerConfig?.navigationMode || working.navigationMode,
      requireInteractionsComplete: extras?.requireInteractionsComplete,
      imageMode: working.imageMode || working.previewLayout?.imageMode,
      imagePlaceholders: working.imagePlaceholders ?? working.previewLayout?.imagePlaceholders,
      includeModuleTitleSlides: working.includeModuleTitleSlides ?? working.previewLayout?.includeModuleTitleSlides,
      includeModuleOverviewSlides: working.includeModuleOverviewSlides ?? working.previewLayout?.includeModuleOverviewSlides,
      includeSummarySlides: working.includeSummarySlides ?? working.previewLayout?.includeSummarySlides,
      includeDiagrams: working.includeDiagrams ?? working.previewLayout?.includeDiagrams,
      examConfig: working.examConfig || working.previewLayout?.examConfig,
      voiceOverEnabled: working.settings?.voiceOverEnabled,
      hotspotGenerateBackdrop: working.previewLayout?.hotspotGenerateBackdrop,
      verticalTabSkin: working.previewLayout?.verticalTabSkin,
      verticalTabColorMode: working.previewLayout?.verticalTabColorMode,
      verticalTabUnifyColor: working.previewLayout?.verticalTabUnifyColor,
      verticalTabWellColor: working.previewLayout?.verticalTabWellColor,
      processSkin: working.previewLayout?.processSkin,
      processShowStepLabels: working.previewLayout?.processShowStepLabels,
    });
    working = stampPreviewLayoutOnCourse(working, layout);
    const snapshot: PreviewDraftSnapshot = {
      phase: 'preview',
      course: {
        ...working,
        navigationMode: layout.navigationMode,
      },
      playerConfig: {
        ...playerConfig,
        navigationMode: layout.navigationMode,
      },
      theme,
      navigationMode: layout.navigationMode,
      requireInteractionsComplete: layout.requireInteractionsComplete,
      layout,
      imageMode: layout.imageMode,
      imagePlaceholders: layout.imagePlaceholders,
      includeModuleTitleSlides: layout.includeModuleTitleSlides,
      includeModuleOverviewSlides: layout.includeModuleOverviewSlides,
      includeSummarySlides: layout.includeSummarySlides,
      includeDiagrams: layout.includeDiagrams,
      examConfig: layout.examConfig,
      voiceOverEnabled: layout.voiceOverEnabled,
      learningObjectives: extras?.learningObjectives,
      syntheticSlideOverrides: extras?.syntheticSlideOverrides,
      syntheticAudioIds,
      examQuestions: Array.isArray(extras?.examQuestions) ? extras!.examQuestions : working.examQuestions,
    };
    return { snapshot, assets, draftId, audioClips, narrationRecords };
  };

  const persistShellAndMedia = async (
    id: string,
    meta: CourseDraft,
    snapshot: DraftSnapshot,
    assets?: Record<string, string | Blob>,
    expectedAudio = 0,
    onProgress?: (msg: string) => void,
    narrationRecords?: Record<string, NarrationRecord>,
    mode: 'new' | 'replace' = 'replace',
  ): Promise<{ ok: boolean; error?: string; packedNarration?: number }> => {
    if (!userId) return { ok: false, error: 'Sign in to save drafts.' };
    let packedNarration = 0;
    let localOk = false;
    let localNote = '';
    const nextMeta = metaFromDraft(
      mode === 'new'
        ? meta
        : ({ ...draftsRef.current.find(d => d.id === id), ...meta, id } as CourseDraft),
    );
    try {
      packedNarration = await writeNarrationRecords(userId, id, narrationRecords || {});
      if (expectedAudio > 0 && packedNarration === 0 && countAudioAssetKeys(assets) === 0) {
        return {
          ok: false,
          error: mode === 'new'
            ? 'Narration was generated but could not be packed for storage. Try saving again.'
            : 'Narration was generated but could not be packed for storage. Try Update Draft again.',
        };
      }
      if (assets) {
        await writeDraftAssets(userId, id, assets, onProgress);
      }
      await idbPut(STORE_PAYLOAD, payloadKey(userId, id), snapshot);
      const next = mode === 'new'
        ? [...draftsRef.current, nextMeta]
        : draftsRef.current.map(d => (d.id === id ? nextMeta : d));
      await writeIndex(userId, next);
      setDrafts(next);
      payloadCacheRef.current.set(id, snapshot);
      localOk = true;
    } catch (e: any) {
      if (!isBrowserStorageFull(e)) {
        console.error('[DraftCourses] Save failed:', e);
        return {
          ok: false,
          error: e?.message || 'Failed to save draft.',
        };
      }
      localNote = BROWSER_CACHE_FULL_MESSAGE;
      packedNarration = Math.max(packedNarration, countAudioAssetKeys(assets));
      payloadCacheRef.current.set(id, snapshot);
      if (mode === 'new' && !draftsRef.current.some(d => d.id === id)) {
        setDrafts([...draftsRef.current, nextMeta]);
      } else if (mode === 'replace') {
        setDrafts(draftsRef.current.map(d => (d.id === id ? nextMeta : d)));
      }
    }

    onProgress?.('Uploading pictures and audio…');
    const cloud = await upsertCloudDraft(userId, nextMeta, snapshot, undefined, workspaceId);
    if (!cloud.ok) {
      if (!localOk) {
        return {
          ok: false,
          error: 'Could not save this draft. This browser is full and cloud sync failed. Delete unused drafts, then try again.',
        };
      }
      return {
        ok: true,
        packedNarration,
        error: ` (local only — ${cloud.error || 'unavailable'})`,
      };
    }
    setCloudEnabled(true);
    const toUpload = assets && Object.keys(assets).length
      ? assets
      : await readDraftAssetBlobs(userId, id).catch(() => ({} as Record<string, string | Blob>));
    if (Object.keys(toUpload || {}).length) {
      try {
        await uploadCloudAssets(userId, id, toUpload);
      } catch (e) {
        console.warn('[DraftCourses] Media sync failed:', e);
        return { ok: true, packedNarration, error: MEDIA_SYNC_RETRY_MESSAGE };
      }
    }
    return { ok: true, packedNarration, error: localNote || undefined };
  };

  const persistNew = async (
    meta: CourseDraft,
    snapshot: DraftSnapshot,
    assets?: Record<string, string | Blob>,
    expectedAudio = 0,
    onProgress?: (msg: string) => void,
    narrationRecords?: Record<string, NarrationRecord>,
  ): Promise<{ ok: boolean; error?: string; packedNarration?: number }> => {
    return persistShellAndMedia(meta.id, meta, snapshot, assets, expectedAudio, onProgress, narrationRecords, 'new');
  };

  const persistReplace = async (
    id: string,
    metaPatch: Partial<CourseDraft>,
    snapshot: DraftSnapshot,
    assets?: Record<string, string | Blob>,
    expectedAudio = 0,
    onProgress?: (msg: string) => void,
    narrationRecords?: Record<string, NarrationRecord>,
  ): Promise<{ ok: boolean; error?: string; packedNarration?: number }> => {
    const meta = { ...draftsRef.current.find(d => d.id === id), ...metaPatch, id } as CourseDraft;
    return persistShellAndMedia(id, meta, snapshot, assets, expectedAudio, onProgress, narrationRecords, 'replace');
  };

  const savePreviewDraft = useCallback(async (
    course: any,
    playerConfig: any,
    theme: string,
    extras?: {
      learningObjectives?: any[];
      syntheticSlideOverrides?: Record<string, any>;
      syntheticAudioMap?: Record<string, string>;
      examQuestions?: any[];
      currentSlideId?: string | null;
      currentVoiceOverUrl?: string | null;
      titleOverride?: string;
      onProgress?: (msg: string) => void;
    }
  ) => {
    if (!userId) return { success: false, message: 'Sign in to save drafts.' };
    if (draftsRef.current.length >= slotsTotal) {
      return {
        success: false,
        message: `You've used all ${slotsTotal} draft slots. Delete an existing draft or upgrade your plan.`,
      };
    }
    if (!course?.modules) {
      return { success: false, message: 'Nothing to save — generate a course first.' };
    }

    const id = makeDraftId();
    const { snapshot, assets, audioClips, narrationRecords } = await preparePreviewSnapshot(course, playerConfig, theme, id, extras);
    // titleOverride names the library slot only — keep the in-course title unchanged
    const courseTitle = (extras?.titleOverride || snapshot.course?.title || 'Untitled Course').trim()
      || 'Untitled Course';
    const meta: CourseDraft = {
      id,
      savedAt: new Date().toISOString(),
      courseTitle,
      slideCount: (snapshot.course.modules || []).reduce((a: number, m: any) => a + (m.slides?.length || 0), 0),
      moduleCount: (snapshot.course.modules || []).length,
      theme,
      phase: 'preview',
    };
    const result = await persistNew(meta, snapshot, assets, audioClips, extras?.onProgress, narrationRecords);
    const stored = result.packedNarration ?? audioClips;
    if (!result.ok) return { success: false, message: result.error || 'Failed to save draft.' };
    if (stored === 0 && (Object.keys(narrationRecords || {}).length > 0 || playerElementHasAudio())) {
      return {
        success: false,
        message: 'Audio is in the player but was not stored with this draft. Wait until narration finishes, then save again.',
        id,
      };
    }
    const audioNote = stored > 0
      ? ` ${stored} narration clip${stored === 1 ? '' : 's'} stored.`
      : ' No narration clips were on the course at save time.';
    if (result.error?.includes('local only')) {
      return {
        success: true,
        message: `Draft "${meta.courseTitle}" saved on this device only — cloud sync failed:${result.error.replace(/^ \(local only —/, '')} Open View Drafts on another device after sync succeeds.${audioNote}`,
        id,
      };
    }
    if (result.error) {
      return { success: true, message: `Draft "${meta.courseTitle}" saved to your account. ${result.error}${audioNote}`, id };
    }
    return {
      success: true,
      message: `Draft "${meta.courseTitle}" saved to your account (available on other devices).${audioNote}`,
      id,
    };
  }, [userId, slotsTotal]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveDesignDraft = useCallback(async (design: Omit<DesignDraftSnapshot, 'phase'>) => {
    if (!userId) return { success: false, message: 'Sign in to save drafts.' };
    if (draftsRef.current.length >= slotsTotal) {
      return {
        success: false,
        message: `You've used all ${slotsTotal} draft slots. Delete an existing draft or upgrade your plan.`,
      };
    }
    const id = makeDraftId();
    const snapshot: DesignDraftSnapshot = { phase: 'design', ...design };
    const meta: CourseDraft = {
      id,
      savedAt: new Date().toISOString(),
      courseTitle: design.courseTitle || 'Untitled Course',
      slideCount: design.outlineDraft?.modules?.reduce(
        (a: number, m: any) => a + (m.slides?.length || 0), 0
      ) ?? 0,
      moduleCount: design.outlineDraft?.modules?.length ?? 0,
      theme: 'light',
      phase: 'design',
    };
    const result = await persistNew(meta, snapshot);
    if (!result.ok) return { success: false, message: result.error || 'Failed to save draft.' };
    if (result.error?.includes('local only')) {
      return {
        success: true,
        message: `Design draft "${meta.courseTitle}" saved on this device only — cloud sync failed:${result.error.replace(/^ \(local only —/, '')}`,
        id,
      };
    }
    if (result.error) {
      return { success: true, message: `Design draft "${meta.courseTitle}" saved. ${result.error}`, id };
    }
    return { success: true, message: `Design draft "${meta.courseTitle}" saved to your account.`, id };
  }, [userId, slotsTotal]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadDraftAsync = useCallback(async (
    id: string,
    onProgress?: (pct: number, phase: DraftLoadProgressPhase) => void
  ): Promise<DraftSnapshot | null> => {
    if (!userId) return null;
    const t0 = performance.now();

    onProgress?.(8, 'fetch');
    await yieldToUi(10);

    try {
      onProgress?.(18, 'fetch');
      // Local cache FIRST (fast). Cloud shell is a fallback — never wait on media downloads.
      let snapshot: DraftSnapshot | null = null;
      let cloudAssets: Record<string, string> = {};

      onProgress?.(25, 'fetch');
      const raw = await idbGet<unknown>(STORE_PAYLOAD, payloadKey(userId, id));
      if (raw != null) {
        snapshot = parseSnapshotRaw(raw);
        console.log(`[DraftCourses] Loaded "${id}" from local cache`);
      }

      if (!snapshot) {
        onProgress?.(32, 'fetch');
        // Wait for the cloud shell. A 4s race used to return "not found" on first open
        // of a sent copy (no IndexedDB cache, larger payload).
        const cloud = await fetchCloudDraft(userId, id);
        if (cloud?.snapshot) {
          snapshot = parseSnapshotRaw(cloud.snapshot);
          if (snapshot) {
            try {
              await idbPut(STORE_PAYLOAD, payloadKey(userId, id), snapshot);
            } catch { /* cache best-effort */ }
          }
          console.log(`[DraftCourses] Loaded "${id}" from cloud`);
        }
      }

      onProgress?.(45, 'parse');
      await yieldToUi(10);

      if (!snapshot) {
        onProgress?.(0, 'error');
        return null;
      }

      onProgress?.(60, 'parse');
      await yieldToUi(10);

      // Lean shell only — never keep base64 on the snapshot for setCourse
      if (snapshot.phase === 'preview' && snapshot.course) {
        onProgress?.(72, 'hydrate');
        await yieldToUi(10);
        const stripped = detachHeavyMedia(snapshot.course);
        if (stripped.size) {
          const rec = mediaMapToRecord(stripped);
          stashLegacyMedia(id, rec);
          // Merge leftovers into existing assets — never replace the whole
          // store (that raced Update Draft and wiped freshly saved narration).
          try {
            await writeDraftAssets(userId, id, rec);
          } catch { /* attach path still has stashLegacyMedia */ }
          console.log(`[DraftCourses] Detached ${stripped.size} inline asset(s)`);
        } else if (Object.keys(cloudAssets).length) {
          // Assets already separate in cloud/IDB — nothing to stash from shell
        }
        // Clone lean course so React never shares a fat object graph
        snapshot = {
          ...snapshot,
          course: cloneLeanCourse(snapshot.course),
        };
      }

      payloadCacheRef.current.set(id, snapshot);
      if (payloadCacheRef.current.size > 2) {
        const oldest = payloadCacheRef.current.keys().next().value;
        if (oldest && oldest !== id) payloadCacheRef.current.delete(oldest);
      }

      onProgress?.(85, 'hydrate');
      const kb =
        snapshot.phase === 'preview' ? Math.round(approxCourseBytes(snapshot.course) / 1024) : -1;
      console.log(
        `[DraftCourses] Ready to open "${id}" in ${Math.round(performance.now() - t0)}ms`,
        snapshot.phase === 'preview' ? `(lean shell ~${kb}KB)` : '(design)'
      );
      return snapshot;
    } catch (e) {
      console.error('[DraftCourses] loadDraftAsync failed:', e);
      onProgress?.(0, 'error');
      throw e;
    }
  }, [userId]);

  const loadDraftAssets = useCallback(async (
    id: string,
    onProgress?: (pct: number, label: string) => void
  ): Promise<Record<string, string>> => {
    if (!userId) return {};
    try {
      onProgress?.(8, 'Checking saved media…');
      let blobs = await readDraftAssetBlobs(userId, id);
      if (needsCloudImageDownload(blobs)) {
        try {
          onProgress?.(12, 'Downloading course media…');
          const cloudAssets = await downloadCloudAssets(userId, id, (done, total) => {
            const pct = 12 + Math.round((done / Math.max(1, total)) * 70);
            onProgress?.(pct, `Downloading media ${done} of ${total}…`);
          });
          if (Object.keys(cloudAssets).length) {
            onProgress?.(86, 'Preparing media…');
            await writeDraftAssets(userId, id, { ...blobs, ...cloudAssets });
            blobs = await readDraftAssetBlobs(userId, id);
            if (!Object.keys(blobs).length) {
              const fromCloud: Record<string, Blob> = {};
              for (const [k, v] of Object.entries(cloudAssets)) {
                try { fromCloud[k] = await dataUrlToBlob(v); } catch { /* skip */ }
              }
              onProgress?.(92, 'Opening media…');
              return addPlayableUrls(id, fromCloud);
            }
          }
        } catch (cloudErr) {
          console.warn('[DraftCourses] Cloud media fallback failed:', cloudErr);
        }
      }
      if (!Object.keys(blobs).length) {
        return await readDraftAssets(userId, id);
      }
      const imagesOnly: Record<string, Blob> = {};
      for (const [k, v] of Object.entries(blobs)) {
        if (!isAudioAssetPath(k)) imagesOnly[k] = v;
      }
      // Images only — narration object URLs were already created by loadDraftNarration.
      return addPlayableUrls(id, imagesOnly);
    } catch (e) {
      console.warn('[DraftCourses] loadDraftAssets failed:', e);
      return {};
    }
  }, [userId]);

  const loadDraftNarration = useCallback(async (id: string): Promise<Record<string, string>> => {
    if (!userId) return {};
    const blobs: Record<string, Blob> = {};
    const merge = (src: Record<string, Blob> | null | undefined) => {
      for (const [k, v] of Object.entries(src || {})) {
        if (!isAudioAssetPath(k)) continue;
        if (!(v instanceof Blob) || v.size < 64) continue;
        const prev = blobs[k];
        if (!prev || v.size >= prev.size) blobs[k] = v;
      }
    };
    try {
      merge(await readNarrationBlobs(userId, id));
    } catch (e) {
      console.warn('[DraftCourses] draft_narration read failed:', e);
    }
    try {
      merge(narrationRecordsToBlobs(await readLiveNarration(id)));
      merge(narrationRecordsToBlobs(await readLiveNarration('pending')));
    } catch (e) {
      console.warn('[DraftCourses] live narration read failed:', e);
    }
    try {
      const assets = await readDraftAssetBlobs(userId, id);
      const audio: Record<string, Blob> = {};
      for (const [k, v] of Object.entries(assets)) {
        if (isAudioAssetPath(k)) audio[k] = v;
      }
      merge(audio);
    } catch (e) {
      console.warn('[DraftCourses] asset-blob narration read failed:', e);
    }
    if (!Object.keys(blobs).length) {
      try {
        const cloudAssets = await downloadCloudAssets(userId, id);
        const fromCloudAudio: Record<string, Blob> = {};
        const fromCloudAll: Record<string, Blob> = {};
        for (const [k, v] of Object.entries(cloudAssets)) {
          try {
            const blob = await dataUrlToBlob(v);
            fromCloudAll[k] = blob;
            if (isAudioAssetPath(k) && blob.size >= 64) fromCloudAudio[k] = blob;
          } catch { /* skip */ }
        }
        merge(fromCloudAudio);
        if (Object.keys(fromCloudAll).length) {
          try {
            await writeDraftAssets(userId, id, fromCloudAll);
          } catch { /* play from cloud this session anyway */ }
        }
      } catch (cloudErr) {
        console.warn('[DraftCourses] Cloud narration fallback failed:', cloudErr);
      }
    }
    console.log(`[DraftCourses] Restored ${Object.keys(blobs).length} narration blob(s) for ${id}`);
    const cleanedBlobs = await unbindStolenNarrationBlobs(blobs);
    try {
      await stashNarrationBlobs(cleanedBlobs);
    } catch { /* play this session even if live stash fails */ }
    revokeDraftPlayableUrls(id);
    return addPlayableUrls(id, cleanedBlobs);
  }, [userId]);

  /** Sync API — only returns cached payloads (kept for legacy callers) */
  const loadDraft = useCallback((id: string): DraftSnapshot | null => {
    return payloadCacheRef.current.get(id) ?? null;
  }, []);

  const deleteDraft = useCallback(async (id: string) => {
    if (!userId) return;

    // Record the delete first so a refresh cannot resurrect this draft
    try {
      await addTombstone(userId, id);
    } catch (e) {
      console.warn('[DraftCourses] tombstone write failed:', e);
    }

    // Optimistic UI — remove from list immediately
    const next = draftsRef.current.filter(d => d.id !== id);
    setDrafts(next);
    payloadCacheRef.current.delete(id);

    try {
      await writeIndex(userId, next);
    } catch (e) {
      console.warn('[DraftCourses] index update after delete failed:', e);
    }

    try {
      await idbDelete(STORE_PAYLOAD, payloadKey(userId, id));
    } catch { /* continue */ }
    try {
      await idbDelete(STORE_ASSETS, payloadKey(userId, id));
    } catch { /* continue */ }
    try {
      await deleteNarrationRecords(userId, id);
    } catch { /* continue */ }

    await purgeLegacyDraft(userId, id);

    const cloud = await deleteCloudDraft(userId, id);
    if (cloud.ok) {
      try {
        await removeTombstones(userId, [id]);
      } catch { /* tombstone can clear on next refresh */ }
    } else {
      console.warn('[DraftCourses] Cloud delete incomplete; will retry on refresh:', cloud.error);
    }
  }, [userId]);

  const replacePreviewDraft = useCallback(async (
    id: string,
    course: any,
    playerConfig: any,
    theme: string,
    extras?: {
      learningObjectives?: any[];
      syntheticSlideOverrides?: Record<string, any>;
      syntheticAudioMap?: Record<string, string>;
      examQuestions?: any[];
      currentSlideId?: string | null;
      currentVoiceOverUrl?: string | null;
      onProgress?: (msg: string) => void;
    }
  ) => {
    if (!userId) return { success: false, message: 'Sign in to save drafts.' };
    const { snapshot, assets, audioClips, narrationRecords } = await preparePreviewSnapshot(course, playerConfig, theme, id, extras);
    const result = await persistReplace(id, {
      savedAt: new Date().toISOString(),
      courseTitle: snapshot.course.title || 'Untitled Course',
      slideCount: (snapshot.course.modules || []).reduce((a: number, m: any) => a + (m.slides?.length || 0), 0),
      moduleCount: (snapshot.course.modules || []).length,
      theme,
      phase: 'preview',
    }, snapshot, assets, audioClips, extras?.onProgress, narrationRecords);
    if (!result.ok) return { success: false, message: result.error || 'Failed to update draft.' };
    const stored = result.packedNarration ?? audioClips;
    if (stored === 0 && (Object.keys(narrationRecords || {}).length > 0 || playerElementHasAudio())) {
      return {
        success: false,
        message: 'Audio is in the player but was not stored with this draft. Wait until narration finishes, then click Update current draft again.',
      };
    }
    const audioNote = stored > 0
      ? ` ${stored} narration clip${stored === 1 ? '' : 's'} stored.`
      : ' No narration clips were on the course at save time.';
    const cloudNote = result.error ? ` ${result.error}` : ' Pictures and audio are stored in your account.';
    return { success: true, message: `Draft updated ✓${audioNote}${cloudNote} You can refresh this tab now.` };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const replaceDesignDraft = useCallback(async (id: string, design: Omit<DesignDraftSnapshot, 'phase'>) => {
    if (!userId) return { success: false, message: 'Sign in to save drafts.' };
    const snapshot: DesignDraftSnapshot = { phase: 'design', ...design };
    const result = await persistReplace(id, {
      savedAt: new Date().toISOString(),
      courseTitle: design.courseTitle || 'Untitled Course',
      slideCount: design.outlineDraft?.modules?.reduce(
        (a: number, m: any) => a + (m.slides?.length || 0), 0
      ) ?? 0,
      moduleCount: design.outlineDraft?.modules?.length ?? 0,
      theme: 'light',
      phase: 'design',
    }, snapshot);
    if (!result.ok) return { success: false, message: result.error || 'Failed to update draft.' };
    return { success: true, message: 'Design draft updated ✓' };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const renameDraft = useCallback(async (id: string, title: string) => {
    if (!userId) return { success: false, message: 'Sign in to rename drafts.' };
    const trimmed = title.trim();
    if (!trimmed) return { success: false, message: 'Enter a draft name.' };
    const existing = draftsRef.current.find(d => d.id === id);
    if (!existing) return { success: false, message: 'Draft not found.' };

    let snapshot = payloadCacheRef.current.get(id) || null;
    if (!snapshot) {
      try {
        snapshot = (await idbGet(STORE_PAYLOAD, payloadKey(userId, id))) as DraftSnapshot | null;
      } catch {
        snapshot = null;
      }
    }
    if (!snapshot) {
      try {
        snapshot = await loadDraftAsync(id);
      } catch {
        snapshot = null;
      }
    }
    if (!snapshot) return { success: false, message: 'Could not load draft to rename.' };

    const nextSnap: DraftSnapshot =
      snapshot.phase === 'preview'
        ? {
            ...snapshot,
            course: { ...(snapshot as PreviewDraftSnapshot).course, title: trimmed },
          }
        : {
            ...snapshot,
            courseTitle: trimmed,
          };

    try {
      // Update payload + index only — never touch the assets store on rename.
      await idbPut(STORE_PAYLOAD, payloadKey(userId, id), nextSnap);
      const nextMeta = metaFromDraft({
        ...existing,
        id,
        courseTitle: trimmed,
        savedAt: new Date().toISOString(),
      });
      const next = draftsRef.current.map(d => (d.id === id ? nextMeta : d));
      await writeIndex(userId, next);
      setDrafts(next);
      payloadCacheRef.current.set(id, nextSnap);

      const cloud = await upsertCloudDraft(userId, nextMeta, nextSnap, undefined, workspaceId);
      if (cloud.ok) setCloudEnabled(true);
      return { success: true, message: `Draft renamed to "${trimmed}".` };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Failed to rename draft.' };
    }
  }, [userId, loadDraftAsync, workspaceId]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    drafts,
    isReady,
    cloudEnabled,
    canSave,
    slotsUsed,
    slotsTotal,
    refreshDrafts,
    savePreviewDraft,
    saveDesignDraft,
    loadDraft,
    loadDraftAsync,
    loadDraftAssets,
    loadDraftNarration,
    deleteDraft,
    replacePreviewDraft,
    replaceDesignDraft,
    renameDraft,
    saveDraft: savePreviewDraft,
    replaceDraft: replacePreviewDraft,
  };
}
