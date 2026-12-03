import { ExamConfig, NavigationMode } from '../types/course';
import { pickPreferredRecord } from './courseSettingsPick';
import { normalizeImageMode, type CourseImageMode } from '../services/imageService';
import { pushAccountPreferences } from './accountPreferences';
import { stripParkedInteractionTypes } from './parkedInteractions';
import {
  BLOCKS_WELL_DEFAULT,
  resolveBlocksWellColor,
  resolveHexColor,
  resolveProcessSkin,
  resolveProcessStepLabels,
  resolveVerticalTabColorMode,
  resolveVerticalTabSkin,
  TAB_ACCENT_HEX,
} from './tabAccents';

export interface SavedCourseSettings {
  preset: 'quick' | 'standard' | 'comprehensive';
  objectiveFormat: string;
  examConfig: ExamConfig;
  navigationMode: NavigationMode;
  /** When true (and nav is linear/restricted/hub), Next stays locked until interactions on the slide are explored */
  requireInteractionsComplete: boolean;
  interactionTypes: string[];
  gameTemplateIds: string[];
  voiceOverEnabled: boolean;
  ttsVoice: string;
  includeModuleTitleSlides: boolean;
  /** Auto-injected per-module overview (objectives accordion) after the Module Title slide. */
  includeModuleOverviewSlides: boolean;
  includeSummarySlides: boolean;
  /** When false, outline/hydrate will not emit Mermaid diagram slides. */
  includeDiagrams: boolean;
  slideCount: number;
  /** Multimedia: none | ai | source | ai-and-source (legacy ai-title* accepted) */
  imageMode: CourseImageMode;
  /** Reserve empty image wells on content/tabs/click-reveal so OST is laid out for a later upload. */
  imagePlaceholders?: boolean;
  /** Hotspot backdrop AI when global AI/source images are off */
  hotspotGenerateBackdrop?: boolean;
  /** Default presentation for vertical tabs. `'blocks'` is the full-bleed stack; `'default'` is classic. */
  verticalTabSkin?: 'default' | 'blocks';
  /** Course-wide vertical tab colors: rainbow per tab, one color, or each module's accent. */
  verticalTabColorMode?: 'per-tab' | 'unify' | 'module';
  /** Used when verticalTabColorMode is `'unify'`. */
  verticalTabUnifyColor?: string;
  /** Content-well fill for the Blocks vertical-tab and Process skins. */
  verticalTabWellColor?: string;
  /** `'blocks'` gives Process slides the dark/colored reading area. */
  processSkin?: 'default' | 'blocks';
  /** Default for Process STEP 01 / STEP 02 labels. */
  processShowStepLabels?: boolean;
  /** Epoch ms when this device last saved — used to beat a stale cloud copy. */
  updatedAt?: number;
}

const STORAGE_KEY = 'nexcourse.courseSettings.v1';

/**
 * Factory defaults for every new account (no saved Course Settings yet).
 * Once a user saves Course Settings, their saved values replace these.
 */
export const DEFAULT_COURSE_SETTINGS: SavedCourseSettings = {
  preset: 'standard',
  objectiveFormat: 'AB',
  examConfig: {
    enabled: true,
    passingScore: 70,
    questionMode: 'total',
    questionCount: 10,
    allowRetake: true,
    questionTypes: ['mc', 'ma', 'tf'],
    presentationMode: 'one-at-a-time',
    showQuestionMap: true,
    knowledgeCheckMode: 'per-module',
    knowledgeCheckCount: 2,
    knowledgeCheckQuestionTypes: ['sorting', 'matching', 'drop-targets'],
  },
  navigationMode: 'restricted',
  requireInteractionsComplete: true,
  interactionTypes: ['tabbed-horizontal', 'tabbed-vertical', 'click-reveal'],
  gameTemplateIds: [],
  voiceOverEnabled: true,
  ttsVoice: 'alloy',
  includeModuleTitleSlides: true,
  includeModuleOverviewSlides: true,
  includeSummarySlides: true,
  includeDiagrams: true,
  /** Legacy field. Outline length is derived from enabling objectives, not this number. */
  slideCount: 14,
  imageMode: 'ai',
  imagePlaceholders: false,
  /** When hotspot is on but Multimedia AI/source are off, still AI-generate hotspot backdrops */
  hotspotGenerateBackdrop: false,
  verticalTabSkin: 'default',
  verticalTabColorMode: 'per-tab',
  verticalTabUnifyColor: TAB_ACCENT_HEX[0],
  verticalTabWellColor: BLOCKS_WELL_DEFAULT,
  processSkin: 'default',
  processShowStepLabels: true,
};

function storageKey(userId?: string | null): string {
  return userId ? `${STORAGE_KEY}:${userId}` : STORAGE_KEY;
}

function cloneDefaults(): SavedCourseSettings {
  return {
    ...DEFAULT_COURSE_SETTINGS,
    examConfig: { ...DEFAULT_COURSE_SETTINGS.examConfig },
    interactionTypes: [...DEFAULT_COURSE_SETTINGS.interactionTypes],
    gameTemplateIds: [...DEFAULT_COURSE_SETTINGS.gameTemplateIds],
  };
}

function normalizeSaved(parsed: SavedCourseSettings): SavedCourseSettings {
  return {
    ...parsed,
    examConfig: {
      ...parsed.examConfig,
      showQuestionMap: parsed.examConfig?.showQuestionMap !== false,
    },
    interactionTypes: stripParkedInteractionTypes(parsed.interactionTypes),
    includeDiagrams: parsed.includeDiagrams !== false,
    imageMode: normalizeImageMode(parsed.imageMode),
    imagePlaceholders: parsed.imagePlaceholders === true,
    verticalTabSkin: resolveVerticalTabSkin(parsed.verticalTabSkin),
    verticalTabColorMode: resolveVerticalTabColorMode(parsed.verticalTabColorMode),
    verticalTabUnifyColor: resolveHexColor(parsed.verticalTabUnifyColor, TAB_ACCENT_HEX[0]),
    verticalTabWellColor: resolveBlocksWellColor(parsed.verticalTabWellColor),
    processSkin: resolveProcessSkin(parsed.processSkin),
    processShowStepLabels: resolveProcessStepLabels(parsed.processShowStepLabels),
  };
}

export function loadCourseSettings(userId?: string | null): SavedCourseSettings | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw && userId) {
      const fallback = localStorage.getItem(STORAGE_KEY);
      if (!fallback) return null;
      return normalizeSaved(JSON.parse(fallback) as SavedCourseSettings);
    }
    if (!raw) return null;
    return normalizeSaved(JSON.parse(raw) as SavedCourseSettings);
  } catch {
    return null;
  }
}

/** Saved settings when present; otherwise factory defaults for new accounts. */
export function resolveCourseSettings(userId?: string | null): SavedCourseSettings {
  return loadCourseSettings(userId) ?? cloneDefaults();
}

export { settingsUpdatedAt } from './courseSettingsPick';

/**
 * Prefer the copy the author just saved on this device over a slower cloud
 * round-trip that still has the previous multimedia / interaction picks.
 */
export function pickPreferredCourseSettings(
  local: SavedCourseSettings | null | undefined,
  cloud: SavedCourseSettings | null | undefined,
  sessionSavedAt = 0,
): SavedCourseSettings {
  const picked = pickPreferredRecord(local, cloud, sessionSavedAt);
  return picked ? normalizeSaved(picked) : cloneDefaults();
}

export function saveCourseSettings(settings: SavedCourseSettings, userId?: string | null): void {
  const next = {
    ...settings,
    interactionTypes: stripParkedInteractionTypes(settings.interactionTypes),
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(next));
  } catch (e) {
    console.warn('[courseSettingsStorage] Failed to save settings', e);
  }
  if (userId) {
    void pushAccountPreferences({ courseSettings: next }).then(r => {
      if (!r.ok) console.warn('[courseSettingsStorage] Cloud sync failed:', r.error);
    });
  }
}

/** Apply settings from the account cloud without re-pushing. */
export function cacheCourseSettings(settings: SavedCourseSettings, userId?: string | null): void {
  const next = {
    ...settings,
    interactionTypes: stripParkedInteractionTypes(settings.interactionTypes),
  };
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(next));
  } catch (e) {
    console.warn('[courseSettingsStorage] Failed to cache settings', e);
  }
}

export function collectCourseSettings(state: SavedCourseSettings): SavedCourseSettings {
  return { ...state };
}

export { PARKED_INTERACTION_TYPES, stripParkedInteractionTypes } from './parkedInteractions';
