import type { ExamConfig, NavigationMode } from '../types/course';
import { hasPlayableImageUrl } from './draftMedia';
import { resolvePreviewDraftNav, type PreviewNavSnapshot } from './previewDraftNav';
import { normalizeImageMode, type CourseImageMode } from '../services/imageService';
import { resolveImagePlaceholders } from './visualPlaceholder';
import {
  resolveBlocksWellColor,
  resolveHexColor,
  resolveProcessSkin,
  resolveProcessStepLabels,
  resolveVerticalTabColorMode,
  resolveVerticalTabSkin,
  TAB_ACCENT_HEX,
} from './tabAccents';

/**
 * Layout that was applied when this course was generated or last saved.
 * Account Course Settings are defaults for *new* courses only.
 */
export type PreviewDraftLayout = {
  navigationMode: NavigationMode;
  requireInteractionsComplete: boolean;
  imageMode: CourseImageMode;
  imagePlaceholders: boolean;
  includeModuleTitleSlides: boolean;
  includeModuleOverviewSlides: boolean;
  includeSummarySlides: boolean;
  includeDiagrams: boolean;
  examConfig?: ExamConfig | null;
  voiceOverEnabled?: boolean;
  hotspotGenerateBackdrop?: boolean;
  verticalTabSkin?: 'default' | 'blocks';
  verticalTabColorMode?: 'per-tab' | 'unify' | 'module';
  verticalTabUnifyColor?: string;
  verticalTabWellColor?: string;
  processSkin?: 'default' | 'blocks';
  processShowStepLabels?: boolean;
};

export type PreviewLayoutSnapshot = PreviewNavSnapshot & {
  imageMode?: string | null;
  imagePlaceholders?: boolean;
  includeModuleTitleSlides?: boolean;
  includeModuleOverviewSlides?: boolean;
  includeSummarySlides?: boolean;
  includeDiagrams?: boolean;
  examConfig?: ExamConfig | null;
  voiceOverEnabled?: boolean;
  hotspotGenerateBackdrop?: boolean;
  verticalTabSkin?: string | null;
  verticalTabColorMode?: string | null;
  verticalTabUnifyColor?: string | null;
  verticalTabWellColor?: string | null;
  processSkin?: string | null;
  processShowStepLabels?: boolean;
  layout?: Partial<PreviewDraftLayout> | null;
  course?: {
    navigationMode?: string | null;
    imageMode?: string | null;
    imagePlaceholders?: boolean;
    includeModuleTitleSlides?: boolean;
    includeModuleOverviewSlides?: boolean;
    includeSummarySlides?: boolean;
    includeDiagrams?: boolean;
    examConfig?: ExamConfig | null;
    previewLayout?: Partial<PreviewDraftLayout> | null;
    coverImage?: string | null;
    coverFloatingMedia?: unknown[];
    coverPanelHidden?: boolean;
    settings?: { voiceOverEnabled?: boolean } | null;
  } | null;
};

/** Generate-time factory defaults — used only when an older draft never stamped these flags. */
const LEGACY_CHROME_DEFAULTS = {
  includeModuleTitleSlides: true,
  includeModuleOverviewSlides: true,
  includeSummarySlides: true,
  includeDiagrams: true,
} as const;

function firstBoolean(...vals: unknown[]): boolean | undefined {
  for (const v of vals) {
    if (typeof v === 'boolean') return v;
  }
  return undefined;
}

function firstString(...vals: unknown[]): string | undefined {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v;
  }
  return undefined;
}

export function collectPreviewDraftLayout(input: {
  navigationMode?: string | null;
  requireInteractionsComplete?: boolean;
  imageMode?: string | null;
  imagePlaceholders?: boolean;
  includeModuleTitleSlides?: boolean;
  includeModuleOverviewSlides?: boolean;
  includeSummarySlides?: boolean;
  includeDiagrams?: boolean;
  examConfig?: ExamConfig | null;
  voiceOverEnabled?: boolean;
  hotspotGenerateBackdrop?: boolean;
  verticalTabSkin?: string | null;
  verticalTabColorMode?: string | null;
  verticalTabUnifyColor?: string | null;
  verticalTabWellColor?: string | null;
  processSkin?: string | null;
  processShowStepLabels?: boolean;
}): PreviewDraftLayout {
  const nav = resolvePreviewDraftNav({
    navigationMode: input.navigationMode,
    requireInteractionsComplete: input.requireInteractionsComplete,
  });
  return {
    navigationMode: nav.navigationMode,
    requireInteractionsComplete: nav.requireInteractionsComplete,
    imageMode: normalizeImageMode(input.imageMode),
    imagePlaceholders: resolveImagePlaceholders(input.imagePlaceholders),
    includeModuleTitleSlides: input.includeModuleTitleSlides !== false,
    includeModuleOverviewSlides: input.includeModuleOverviewSlides !== false,
    includeSummarySlides: input.includeSummarySlides !== false,
    includeDiagrams: input.includeDiagrams !== false,
    examConfig: input.examConfig ?? null,
    voiceOverEnabled: input.voiceOverEnabled !== false,
    hotspotGenerateBackdrop: !!input.hotspotGenerateBackdrop,
    verticalTabSkin: resolveVerticalTabSkin(input.verticalTabSkin),
    verticalTabColorMode: resolveVerticalTabColorMode(input.verticalTabColorMode),
    verticalTabUnifyColor: resolveHexColor(input.verticalTabUnifyColor, TAB_ACCENT_HEX[0]),
    verticalTabWellColor: resolveBlocksWellColor(input.verticalTabWellColor),
    processSkin: resolveProcessSkin(input.processSkin),
    processShowStepLabels: resolveProcessStepLabels(input.processShowStepLabels),
  };
}

/** Write layout onto the course JSON so a later save/open does not need live Course Settings. */
export function stampPreviewLayoutOnCourse(course: any, layout: PreviewDraftLayout): any {
  if (!course) return course;
  return {
    ...course,
    navigationMode: layout.navigationMode,
    imageMode: layout.imageMode,
    imagePlaceholders: layout.imagePlaceholders,
    includeModuleTitleSlides: layout.includeModuleTitleSlides,
    includeModuleOverviewSlides: layout.includeModuleOverviewSlides,
    includeSummarySlides: layout.includeSummarySlides,
    includeDiagrams: layout.includeDiagrams,
    examConfig: layout.examConfig ?? course.examConfig,
    previewLayout: layout,
    settings: {
      ...(course.settings || {}),
      voiceOverEnabled: layout.voiceOverEnabled !== false,
    },
  };
}

function inferImageMode(snapshot: PreviewLayoutSnapshot): CourseImageMode | undefined {
  const course = snapshot.course;
  const stamped = snapshot.layout || course?.previewLayout;
  const raw = firstString(
    snapshot.imageMode,
    stamped?.imageMode,
    course?.imageMode,
  );
  if (raw) return normalizeImageMode(raw);
  if (hasPlayableImageUrl(course?.coverImage) || (Array.isArray(course?.coverFloatingMedia) && course!.coverFloatingMedia!.length)) {
    return 'ai';
  }
  return undefined;
}

/**
 * Resolve the layout this draft was saved with.
 * Never fall back to live account Course Settings.
 */
export function resolvePreviewDraftLayout(
  snapshot: PreviewLayoutSnapshot,
  playerConfig?: { navigationMode?: string | null } | null,
): PreviewDraftLayout {
  const nav = resolvePreviewDraftNav(snapshot, playerConfig);
  const course = snapshot.course;
  const stamped = snapshot.layout || course?.previewLayout;
  const imageMode = inferImageMode(snapshot) ?? 'ai';

  return {
    navigationMode: nav.navigationMode,
    requireInteractionsComplete: nav.requireInteractionsComplete,
    imageMode,
    imagePlaceholders: resolveImagePlaceholders(firstBoolean(
      snapshot.imagePlaceholders,
      stamped?.imagePlaceholders,
      course?.imagePlaceholders,
    )),
    includeModuleTitleSlides: firstBoolean(
      snapshot.includeModuleTitleSlides,
      stamped?.includeModuleTitleSlides,
      course?.includeModuleTitleSlides,
    ) ?? LEGACY_CHROME_DEFAULTS.includeModuleTitleSlides,
    includeModuleOverviewSlides: firstBoolean(
      snapshot.includeModuleOverviewSlides,
      stamped?.includeModuleOverviewSlides,
      course?.includeModuleOverviewSlides,
    ) ?? LEGACY_CHROME_DEFAULTS.includeModuleOverviewSlides,
    includeSummarySlides: firstBoolean(
      snapshot.includeSummarySlides,
      stamped?.includeSummarySlides,
      course?.includeSummarySlides,
    ) ?? LEGACY_CHROME_DEFAULTS.includeSummarySlides,
    includeDiagrams: firstBoolean(
      snapshot.includeDiagrams,
      stamped?.includeDiagrams,
      course?.includeDiagrams,
    ) ?? LEGACY_CHROME_DEFAULTS.includeDiagrams,
    examConfig: snapshot.examConfig || stamped?.examConfig || course?.examConfig || null,
    voiceOverEnabled: firstBoolean(
      snapshot.voiceOverEnabled,
      stamped?.voiceOverEnabled,
      course?.settings?.voiceOverEnabled,
    ),
    hotspotGenerateBackdrop: firstBoolean(
      snapshot.hotspotGenerateBackdrop,
      stamped?.hotspotGenerateBackdrop,
    ),
    verticalTabSkin: firstString(snapshot.verticalTabSkin, stamped?.verticalTabSkin)
      ? resolveVerticalTabSkin(firstString(snapshot.verticalTabSkin, stamped?.verticalTabSkin))
      : undefined,
    verticalTabColorMode: firstString(snapshot.verticalTabColorMode, stamped?.verticalTabColorMode)
      ? resolveVerticalTabColorMode(firstString(snapshot.verticalTabColorMode, stamped?.verticalTabColorMode))
      : undefined,
    verticalTabUnifyColor: firstString(snapshot.verticalTabUnifyColor, stamped?.verticalTabUnifyColor)
      ? resolveHexColor(
          firstString(snapshot.verticalTabUnifyColor, stamped?.verticalTabUnifyColor),
          TAB_ACCENT_HEX[0],
        )
      : undefined,
    verticalTabWellColor: firstString(snapshot.verticalTabWellColor, stamped?.verticalTabWellColor)
      ? resolveBlocksWellColor(firstString(snapshot.verticalTabWellColor, stamped?.verticalTabWellColor))
      : undefined,
    processSkin: firstString(snapshot.processSkin, stamped?.processSkin)
      ? resolveProcessSkin(firstString(snapshot.processSkin, stamped?.processSkin))
      : undefined,
    processShowStepLabels: (() => {
      const flag = firstBoolean(snapshot.processShowStepLabels, stamped?.processShowStepLabels);
      return typeof flag === 'boolean' ? resolveProcessStepLabels(flag) : undefined;
    })(),
  };
}

/**
 * Hide the cover well from *this course's* image mode / author dismiss,
 * not from later account Course Settings.
 */
export function draftCoverPanelHidden(
  course: any,
  imageMode?: string | null,
): boolean {
  if (hasPlayableImageUrl(course?.coverImage)) return false;
  if (Array.isArray(course?.coverFloatingMedia) && course.coverFloatingMedia.length) return false;
  if (course?.coverPanelHidden) return true;
  if (imageMode == null || imageMode === '') {
    return true;
  }
  return normalizeImageMode(imageMode) === 'none';
}
