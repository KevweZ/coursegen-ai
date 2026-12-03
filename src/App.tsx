import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Download, 
  Play, 
  Layout, 
  Layers, 
  Zap, 
  CheckCircle2, 
  ArrowRight,
  Loader2,
  Monitor,
  Smartphone,
  ChevronRight,
  ChevronLeft,
  FileText,
  Globe,
  Plus,
  Trash2,
  Wand2,
  Settings2,
  Settings,
  Target,
  ListChecks,
  X,
  FileUp,
  AlertCircle,
  Volume2,
  Image as ImageIcon,
  RotateCw,
  Edit3,
  Gamepad2,
  Trophy,
  Users,
  Dna,
  Lock,
  Grid3X3,
  DollarSign,
  LayoutTemplate,
  Upload,
  Eye,
  Crop,
  Move,
  Mic,
  Volume2 as Volume2Icon,
  Settings2 as PlayerIcon,
  Shield,
  ChevronDown,
  ChevronUp,
  Ear,
  CreditCard,
  Save,
  Undo2,
  Send,
  SlidersHorizontal,
  FolderOpen,
  RefreshCw,
  Library,
  Link2,
} from 'lucide-react';
import { 
  Accordion, 
  InteractiveTimeline, 
  SortingActivity, 
  MatchingActivity, 
  DragAndDropActivity
} from '@zomako/elearning-components/dist/elearning-components.es.js';
import { 
  HotspotPreview, MultipleChoicePreview, 
  SortingPreview, MatchingPreview, TimelinePreview, DropTargetsPreview,
  GamePreview, ScenarioPreview
} from './components/interactions/ExtraPreviews';
import { stripSlideTypePrefix } from './lib/stripSlideTypePrefix';
import { TAB_ACCENT_HEX, TAB_INTRO_DEFAULT_HEX, TAB_TITLE_HEX, tabAccentHex, resolveVerticalTabSkin, resolveVerticalTabColorMode, resolveProcessSkin, resolveProcessStepLabels, resolveHexColor, resolveBlocksWellColor, applyVerticalTabPresentation, BLOCKS_WELL_DEFAULT, BLOCKS_WELL_PRESETS } from './lib/tabAccents';
import { CAROUSEL_CARD_HEX } from './lib/colorContrast';
import { resolveClickRevealSlide } from './lib/parseHeadingSections';
import {
  splitKnowledgeCheckOst,
  SORTING_REORDER_HINT,
  quizScenarioText,
  alignQuizSelectPrompt,
  emptyScenarioQuizKind,
  quizQuestionList,
  quizFeedbackText,
  shuffleKnowledgeCheckOptions,
  shuffleQuizQuestionOptions,
  optionsWithCorrectFlags,
  isQuizKnowledgeCheckType,
  knowledgeCheckSeqNav,
} from './lib/knowledgeCheckOst';
import { isKeyTakeawaysType } from './lib/keyTakeawayOst';
import {
  isDiagramType,
  diagramIsSaved,
  stampDiagramSnapshot,
  clearDiagramSnapshot,
  diagramSourceCode,
  diagramSavedSvg,
  sanitizeMermaidCode,
} from './lib/mermaidNodes';
import {
  applyObjectiveModuleSync,
  needsObjectiveSyncPrompt,
  objectiveSyncDialogCopy,
  planObjectiveModuleSync,
  type ObjectiveSyncChoice,
  type ObjectiveSyncPlan,
} from './lib/objectiveModuleSync';
import { slideSkipsNarration, isKnowledgeCheckSlide as isQuizishSlideType } from './lib/enablingCoverage';
import { collapseChoiceCardsOst, ensureSelectChoicePrompt, normalizeKeyTakeaways } from './lib/hydrateGuards';
import { choiceCardsPromptForMode, ensureChoiceCards } from './lib/choiceCardCopy';
import { parseOstSectionGroups } from './lib/ostSectionGroups';
import {
  COURSE_OBJECTIVES_NARRATION,
  HUB_MENU_NARRATION,
  PLAYER_TOUR_NARRATION,
  defaultCoverNarration,
  hasLiveNarrationUrl,
  isTabbedNarrationType,
  mergeBackgroundCourseSnapshot,
  mergeCoursePreservingAudio,
  playbackNarrationKey,
  playbackUrlForSlide,
  resolveTabForAudio,
  stampSpokenClip,
  unbindStolenSlideAudio,
} from './lib/narrationAudio';
import { examNavTargetFromSlide, examNavigationAllowed, previousAllowedIndex } from './lib/examPreviewNav';
import { suggestLearningObjectives, generateCourseOutline, hydrateCourseContent, analyzeUploadedFile, FileAnalysisResult, CourseOutlineDraft, generateMasteryExam, generateInsertedContent } from './services/aiService';
import {
  attachMasteryExamForEdit,
  isMasteryExamType,
  persistMasteryExamQuestions,
  sanitizeMasteryExamQuestions,
} from './lib/masteryExam';
import { createScormPackage, ScormVersion } from './services/scormService';
import { FlashcardGrid } from './components/FlashcardGrid';
import { ScenarioEngine } from './components/interactions/ScenarioEngine';
import { ScenarioBuilderPanel } from './components/ScenarioBuilderPanel';
import { AIEditDrawer } from './components/AIEditDrawer';
import type { ScenarioData, ScenarioConfig } from './types/scenario';
import { DEFAULT_SCENARIO_CONFIG } from './types/scenario';

import { AccordionDarkWrapper } from './components/AccordionDarkWrapper';
import { QCTrackChangesModal } from './components/QCTrackChangesModal';
import { runFullQC, runStructuralQC, autoFixCourse, applyConfirmedFixes, simplifySlide, regenerateSlideData, normalizeRegenSlideType, isTabOrientationSwap, QCReport } from './services/qcService';

import { OutlinePreview } from './components/builder/OutlinePreview';
import { CourseSettingsPage } from './components/builder/CourseSettingsPage';
import { CourseReviewPage } from './components/builder/CourseReviewPage';
import { ConfirmDialog } from './components/builder/ConfirmDialog';
import { GenerateImagesDialog } from './components/builder/GenerateImagesDialog';
import { AddContentModal, type AddContentForm } from './components/builder/AddContentModal';
import { ReviewLinkModal } from './components/builder/ReviewLinkModal';
import { EditSlideItemFields, sanitizeInteractionOstOnSave } from './components/builder/EditSlideItemFields';
import { UploadPathModal, UploadPathChoice } from './components/builder/UploadPathModal';
import { SlideBackdropDialog, type SlideBackdropHandle } from './components/builder/SlideBackdropMenu';
import { PlayerPropertiesModal, PlayerConfig, defaultPlayerConfig } from './components/builder/PlayerPropertiesModal';
import {
  DEFAULT_COURSE_SETTINGS,
  resolveCourseSettings,
  saveCourseSettings,
  cacheCourseSettings,
  pickPreferredCourseSettings,
  settingsUpdatedAt,
  stripParkedInteractionTypes,
  SavedCourseSettings,
} from './lib/courseSettingsStorage';
import { loadPlayerProperties, savePlayerProperties, cachePlayerProperties } from './lib/playerPropertiesStorage';
import { fetchAccountPreferences, pushAccountPreferences } from './lib/accountPreferences';
import { CourseOutline, Slide, TerminalObjectiveGroup, ExamConfig, ExamQuestion, ExamSessionState, NavigationMode } from './types/course';
import { extractTextFromFile, extractImagesFromFile, EXTRACT_DEADLINE_MS, SourceImage } from './lib/fileProcessor';
import { shouldOfferStoryboardChoice, fileSourceConfigFromExtract, defaultSourceModeFromFileName, followsSpecifiedScreens, type SourceMode } from './lib/storyboardSource';
import {
  parsePptExtractFrames,
  compileVisualMockupScreens,
  applyVisualMockupCopy,
  applyVisualMockupMedia,
  visualMockupNeedsVisitAll,
} from './lib/visualMockup';
import { assessExtract, type ExtractQuality } from './lib/extractQuality';
import { reformatObjectiveGroups } from './lib/objectiveFormat';
import { splitInstructionalVerb } from './lib/instructionalVerb';
import { preventWidowLines } from './lib/preventWidow';
import { generateGameTemplate, generateStandaloneGame } from './services/aiGameService';
import { GameContainer } from './components/game-templates/core/GameContainer';
import { getRandomBackgroundForTheme, nextThemeBackground } from './lib/backgrounds';
import { getPresetOptions, getPresetConfig } from './lib/presetEngine';
import { GameTemplateType } from './types/game';
import {
  generateCourseCoverImage,
  attachSourceImagesToCourse,
  generateContentSlideImages,
  imageModeFlags,
  normalizeImageMode,
  type CourseImageMode,
} from './services/imageService';
import { usePlayer } from './lib/usePlayer';
import { PlayerBar } from './components/player/PlayerBar';
import { ClosedCaptionOverlay } from './components/player/ClosedCaptionOverlay';

import { SlideHeader } from './components/player/SlideHeader';
import { SlideErrorBoundary } from './components/player/SlideErrorBoundary';
import { useDraftCourses } from './lib/useDraftCourses';
import type { DesignDraftSnapshot } from './lib/useDraftCourses';
import {
  attachHeavyMedia,
  applyNarrationUrls,
  indexRestoredNarrationUrls,
  mediaRecordToMap,
  takeLegacyMedia,
  isAudioAssetPath,
  courseHasEmptyVisualSlots,
  hasPlayableImageUrl,
} from './lib/draftMedia';
import { clearNarrationCache, stashAudioUrl, setLiveNarrationScope } from './lib/narrationCache';
import { mergeRegenIntoSlide, patchCourseSlideById, slidesMatchId } from './lib/slideRegenMerge';
import {
  buildSpecifiedSlide,
  countRealModuleSlides,
  deleteSlideById,
  filledSpecifyTabCount,
  insertSlidesIntoCourse,
  ensureUniqueSlideIds,
  dedupeIdenticalModuleSlides,
  isChromePlayerSlide,
  isDeletableCourseSlide,
  isSpecifyTabbedType,
  MIN_SPECIFY_TABS,
  moveSlideInCourse,
  slideReorderState,
  moduleIndexFromVirtualSlideId,
  resolveInsertModuleIndex,
  applySyntheticChromeSave,
} from './lib/courseSlideEdits';
import { contentPromisesCarousel, ensureCarouselCards } from './lib/carouselCards';
import {
  ROUTES,
  parseAppPath,
  isProtectedPath,
  navigateTo,
  stashReturnTo,
  consumeReturnTo,
  captureTeamInviteFromLocation,
  peekTeamInvite,
  myAccountInvitePath,
} from './lib/routes';
import type { SandboxDemo } from './lib/routes';
import {
  ANALYSIS_WARM_TIMEOUT_MS,
  COLD_START_COUNTDOWN_SEC,
  formatAddContentFailure,
  formatAnalysisFailure,
  formatDraftOpenFailure,
  formatHydrateFailure,
  formatOutlineFailure,
  isAnalysisTransient,
  REGEN_KEEP_SLIDE_MESSAGE,
  SERVER_WARMING_MESSAGE,
} from './lib/analysisErrors';
import { foundationFingerprint, type FoundationFingerprintInput } from './lib/courseReviewSync';
import { DraftCoursesPanel } from './components/player/DraftCoursesPanel';
import { ViewDraftsModal } from './components/player/ViewDraftsModal';
import { DraftHandoffModal } from './components/builder/DraftHandoffModal';
import { handoffCloudDraft } from './lib/draftCloudService';
import { AppImagePickerModal } from './components/player/AppImagePickerModal';
import { EnlargeableImage } from './components/player/EnlargeableImage';
import { InFlowOrPlaceholder } from './components/player/VisualPlaceholderWell';
import { resolveImagePlaceholders, reserveInFlowImageColumn, slideGetsImagePlaceholder } from './lib/visualPlaceholder';
import { CourseTitleSlide } from './components/player/CourseTitleSlide';
import { HubMenuSlide } from './components/player/HubMenuSlide';
import { ClosingSlide } from './components/player/ClosingSlide';
import { ModuleCoverSlide } from './components/player/ModuleCoverSlide';
import { LearningObjectivesSlide }  from './components/player/LearningObjectivesSlide';
import { CourseObjectivesSlide }   from './components/player/CourseObjectivesSlide';
import { ModuleOverviewSlide, MODULE_COLORS } from './components/player/ModuleOverviewSlide';
import { PlayerTourSlide }       from './components/player/PlayerTourSlide';
import { WheelDiagram } from './components/interactions/WheelDiagram';
import { MermaidDiagram } from './components/MermaidDiagram';
import { DiagramAlignFrame, type DiagramAlign } from './components/DiagramAlignFrame';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CustomMatchingActivity } from './components/interactions/CustomMatchingActivity';
import { CustomSortingActivity } from './components/interactions/CustomSortingActivity';
import { HotspotInteraction } from './components/interactions/HotspotInteraction';
import ClickRevealInteraction from './components/interactions/ClickRevealInteraction';
import { OstSectionGroupsView } from './components/interactions/OstSectionGroupsView';
import ChoiceCardsInteraction, { inferChoiceCardsMode } from './components/interactions/ChoiceCardsInteraction';
import { getRecommendedGames } from './lib/gameEngine';
import { DUMMY_COURSE, DUMMY_EXAM_QUESTIONS } from './lib/dummyCourse';
import { sanitizeOstText, coerceOstText } from './lib/formatTabIntroOst';
import { qcFieldTouchesNarration } from './lib/qcTextFix';
import { useScaleToFit } from './hooks/useScaleToFit';
import { FloatingImageCanvas } from './components/FloatingImageCanvas';
import { TrialInvitePanel } from './components/TrialInvitePanel';

import { FloatingImage } from './types/course';
import { floatingFromFile } from './lib/floatingMedia';
import { COVER_SLIDE_ID, applyCoverMediaPatch, applyHubMediaPatch, isCoverAuthoringSlide, isHubAuthoringSlide, resolveCoverTitleAlign, stripCourseAutoPromotedFloating, floatingMapFromCourse, omitUndefinedDeep, stampFloatingMediaOnCourse } from './lib/promoteSlideImages';
import { sanitizeCourseTitles } from './lib/splitCourseTitle';
import {
  HUB_SLIDE_ID,
  HUB_SLIDE_TYPE,
  isHubMenuSlide,
  isHubNavigation,
  isSlideInteractionGateOpen,
} from './lib/interactionGate';
import {
  allContentModulesComplete,
  ensureHubImage,
  hubSlideIndex,
  isFirstSlideOfModule,
  moduleIndexRange,
  moduleNumberForSlide,
  nextIndexAfterSlide,
} from './lib/hubNavigation';
import {
  MAX_CONTENT_AI_IMAGES,
  collectContentImageJobs,
  contentImageJobKey,
  groupContentImageJobs,
  slideIdsCoveringPictures,
  slideTypeSkipsAiContentImages,
  type ContentImageJob,
  type ContentImageJobGroup,
  type ContentImageJobStatus,
} from './lib/contentImageJobs';
import { finishImageGenProgress } from './lib/imageGenProgress';
import { moveArrayItem } from './lib/objectiveOrder';
import { ObjectiveReorderButtons } from './components/builder/ObjectiveReorderButtons';
import { isApiColdStart, isImageAuthOrCreditStop, publicImageError, startPreviewApiKeepWarm, waitForApiWarm } from './lib/apiWarmup';
import { buildReviewSnapshot, createReviewLink, fetchReviewSnapshot } from './lib/reviewLinkService';
import { downloadReviewScriptDocx } from './lib/reviewScriptDocx';
import { tocRefMapFirstWins } from './lib/playerToc';
import { resolvePreviewDraftNav } from './lib/previewDraftNav';
import {
  collectPreviewDraftLayout,
  draftCoverPanelHidden,
  resolvePreviewDraftLayout,
  stampPreviewLayoutOnCourse,
} from './lib/previewDraftLayout';
import TabbedHorizontal, { PROCESS_PANEL_DEFAULT, PROCESS_PANEL_PRESETS } from './components/interactions/TabbedContentHorizontal';
import TabbedVertical from './components/interactions/TabbedContentVertical';
import FolderExplorer from './components/interactions/FolderExplorer';
import CarouselPanel from './components/interactions/CarouselPanel';
import { VerticalTimeline } from './components/interactions/VerticalTimeline';
import { HorizontalTimeline } from './components/interactions/HorizontalTimeline';
import ReactMarkdown from 'react-markdown';
import { cn } from './lib/utils';
import { SlideEditorBar } from './components/player/SlideEditorBar';
import { CourseNavSidebar } from './components/player/CourseNavSidebar';
import { LandscapePhoneFrame } from './components/player/LandscapePhoneFrame';
import { RichTextEditor } from './components/player/RichTextEditor';
import { useTTSGeneration } from './hooks/useTTSGeneration';
import { TTSProgressToast } from './components/TTSProgressToast';
import { ImageProgressToast, type ImageGenProgress } from './components/ImageProgressToast';
import { ExamIntroSlide } from './components/player/ExamIntroSlide';
import { MasteryExamSlide } from './components/player/MasteryExamSlide';
import { ExamResultsSlide } from './components/player/ExamResultsSlide';
import { scormInit, scormQuit, scormSetLocation, scormNotifySlide, scormReportScore, scormSuspend } from './services/scormReporter';
import { PricingPage } from './components/PricingPage';
import { AccountPage } from './components/AccountPage';
import { PaymentSuccessPage } from './components/PaymentSuccessPage';
import { PaymentCancelPage } from './components/PaymentCancelPage';
import { getPaymentStatus } from './services/paymentService';
import { canUseAllVoices } from './lib/planEntitlements';
import {
  readAdminAccountView,
  planForAdminView,
  isTeamPreviewView,
  resolveDraftAdminQuota,
  type AdminAccountView,
} from './lib/adminPreview';
import { useAuth } from './contexts/AuthContext';
import { accountHeaderInitial, accountHeaderName } from './lib/accountDisplayName';
import { AuthPage } from './components/auth/AuthPage';
import { ResetPasswordPage } from './components/auth/ResetPasswordPage';
import { MarketingHomepage } from './components/marketing/MarketingHomepage';
import { MethodologyPage } from './components/marketing/MethodologyPage';
import { ExamplesPage } from './components/marketing/ExamplesPage';
import { SIGNED_IN_CTA_LABEL } from './lib/marketingLaunch';
import { TermsOfServicePage } from './components/legal/TermsOfServicePage';
import { PrivacyPolicyPage } from './components/legal/PrivacyPolicyPage';
import { ReportBugPage } from './components/support/ReportBugPage';
import { HelpWidget } from './components/HelpWidget';
import { WelcomeTourModal, shouldShowWelcomeTour, dismissWelcomeTourForSession } from './components/WelcomeTourModal';
import { DevToolbarTourModal, shouldShowDevTour, migrateDevTourStorage } from './components/DevToolbarTourModal';
import { DropTargetsActivity } from './components/interactions/DropTargetsActivity';

const renderInstructionalText = (children: React.ReactNode, theme: string, isList: boolean = false) => {
  let textToParse = '';
  if (typeof children === 'string') textToParse = children;
  else if (Array.isArray(children) && typeof children[0] === 'string') textToParse = children[0];
  
  if (!textToParse) return null;

  const match = splitInstructionalVerb(textToParse, { inList: isList });
  if (!match) return null;

  const verb = match.verb;
  const rest = match.rest;
  const remainingChildren = Array.isArray(children) ? children.slice(1) : [];

  return (
    <div className={cn("flex flex-col sm:flex-row gap-2 sm:gap-4 items-start", isList ? "mt-1 mb-2" : "my-4")}>
      <span className={cn(
        "font-bold uppercase tracking-wider text-[0.8rem] mt-1 shrink-0 w-24",
        theme === 'light' ? "text-indigo-700" : "text-indigo-300"
      )}>
        {verb}:
      </span>
      <span className={cn(
        "flex-1 leading-relaxed border-l-2 pl-4 sm:ml-2",
        theme === 'light' ? "text-gray-800 border-indigo-200" : "text-gray-200 border-indigo-500/30"
      )}>
        {rest}
        {remainingChildren}
      </span>
    </div>
  );
};

type AppStep = 'marketing' | 'home' | 'details' | 'outline' | 'preview' | 'pricing' | 'account' | 'player-properties' | 'payment-success' | 'payment-cancel';
type CourseType = 'quick' | 'standard' | 'comprehensive';

/** Detects whether a string is HTML (from the rich-text editor) vs plain Markdown */
const isHTML = (str: string) => /<[a-z][\s\S]*>/i.test(str?.trim() ?? '');

const sanitizeContent = (content: string) => {
  // HTML content from the rich-text editor must never be run through markdown
  // cleanup regexes — return it untouched so SmartContent can render it correctly.
  if (isHTML(content)) return content;
  const cleaned = content
    .replace(/^[-*] \*\*.*\*\*:\s*$/gm, '') 
    .replace(/^[-*] \*\*\*\*:\s*/gm, '- ') 
    .replace(/\|\s*$/gm, '') 
    .replace(/\|\s*\|/g, '') 
    // Keep markdown headings (### Section) — they are real OST, not chrome to strip.
    // Ensure a blank line between the last list item and the first non-list paragraph
    // so ReactMarkdown renders them as separate block elements with proper spacing
    .replace(/(^[-*+][ \t]+.+)\n(?!\n)(?![ \t]*[-*+][ \t])/gm, '$1\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return preventWidowLines(cleaned, 4);
};

/**
 * Group B fix: lightweight Markdown → HTML converter for accordion / interaction item content.
 * The external @zomako Accordion component renders its item.content as plain text,
 * so we convert markdown to HTML before passing data in.
 */
function markdownToHtml(text: string): string {
  if (!text) return '';
  if (isHTML(text)) return text; // already HTML, don't double-process
  return text
    // Bold + italic (***)
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    // Bold (**text** or __text__)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Bullet lists: lines starting with - or *
    .replace(/^[\-\*]\s+(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]*?<\/li>)/, '<ul>$1</ul>')
    // Prevent em-dash from wrapping to start of new line (use non-breaking space)
    .replace(/ \u2014 /g, '\u00a0\u2014 ')
    // Line breaks
    .replace(/\n/g, '<br/>');
}

/** Pre-processes accordion data so item content renders markdown correctly. */
function preprocessAccordionData(data: any): any {
  if (!data?.items) return data;
  return {
    ...data,
    items: data.items.map((item: any) => ({
      ...item,
      content: item.content ? markdownToHtml(item.content) : item.content,
    })),
  };
}

/**
 * autoFormatAsBullets — converts multi-paragraph plain text to bullet points.
 * Skips blockquotes (>), headers (#), existing lists, HRs, and code fences.
 * Only fires when there are 2+ plain-text paragraphs.
 */
function autoFormatAsBullets(raw: string): string {
  // If content already has markdown structure (headings or lists), leave it as-is.
  if (/^#{1,6}\s/m.test(raw) || /^[-*+]\s/m.test(raw) || /^\d+\.\s/m.test(raw)) {
    return raw;
  }
  const isPlain = (b: string) => {
    const t = b.trim();
    if (!t) return false;
    if (/^#{1,6}\s/.test(t)) return false;
    if (/^[-*+]\s|^\d+\.\s/.test(t)) return false;
    if (/^>/.test(t)) return false;
    if (/^```/.test(t)) return false;
    if (/^---/.test(t)) return false;
    return true;
  };
  // First try double-newline paragraphs (original behaviour)
  const dblBlocks = raw.split(/\n{2,}/);
  if (dblBlocks.filter(isPlain).length >= 2) {
    return dblBlocks.map(b => isPlain(b) ? `- ${b.trim()}` : b).join('\n\n');
  }
  // Fall back: single-newline lines (e.g. two instruction sentences joined with \n)
  const lines = raw.split(/\n/);
  if (lines.filter(isPlain).length >= 2) {
    return lines.map(b => isPlain(b) ? `- ${b.trim()}` : b).join('\n');
  }
  return raw;
}

/** Direct <li> count for a markdown list (ignore nested wrappers / whitespace). */
function listChildCount(children: React.ReactNode): number {
  return React.Children.toArray(children).filter(c => React.isValidElement(c)).length;
}

/**
 * Fetch-only overlay. Must unmount the instant `active` is false —
 * never use a delayed "finishing" hide: a blocked main thread after
 * setCourse would freeze the overlay at 100% forever (see production bug).
 */
const DraftOpeningOverlay: React.FC<{ active: boolean; progress: number; statusText?: string }> = ({
  active,
  progress,
  statusText,
}) => {
  if (!active) return null;

  const pct = Math.round(Math.max(2, Math.min(99, progress)));
  const phase =
    statusText ||
    (pct < 25 ? 'Fetching saved draft…'
    : pct < 55 ? 'Reading course data…'
    : pct < 85 ? 'Preparing course…'
    : 'Opening preview…');

  return (
    <div className="fixed inset-0 z-[950] bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center gap-5 px-6">
      <Loader2 className="w-10 h-10 text-indigo-400 animate-spin" />
      <div className="text-center space-y-1.5">
        <p className="text-white font-bold text-base">Opening draft…</p>
        <p className="text-slate-400 text-sm">{phase}</p>
      </div>
      <div className="w-full max-w-sm space-y-2">
        <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest text-slate-500">
          <span>Progress</span>
          <span className="text-indigo-300 tabular-nums">{pct}%</span>
        </div>
        <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 transition-[width] duration-150 ease-out"
            style={{ width: `${Math.max(4, pct)}%` }}
          />
        </div>
      </div>
    </div>
  );
};

const DraftsSyncOverlay: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) return null;
  return (
    <div className="fixed inset-0 z-[800] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center px-6">
      <div className="flex flex-col items-center gap-3 px-8 py-6 rounded-2xl bg-slate-900/90 border border-indigo-500/25 shadow-lg max-w-sm text-center">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
        <p className="text-white font-bold text-base">Syncing drafts to your account…</p>
        <p className="text-slate-400 text-sm leading-relaxed">
          Fetching saved drafts from the cloud. This can take a few seconds if the server is waking up.
        </p>
        <div className="relative h-1.5 w-44 rounded-full bg-indigo-950/80 overflow-hidden">
          <div className="regen-progress-indeterminate bg-indigo-400" />
        </div>
      </div>
    </div>
  );
};

const EmptySlideRegenerate = ({
  title,
  onRegenerate,
  isRegenerating,
  compact = false,
}: {
  title: string;
  onRegenerate: () => void;
  isRegenerating: boolean;
  compact?: boolean;
}) => (
  <div className={cn(
    'flex flex-col items-center justify-center text-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50',
    compact ? 'py-10 px-6' : 'h-full min-h-[280px] px-8'
  )}>
    <AlertCircle className="w-8 h-8 text-amber-500" />
    <div>
      <p className="text-slate-800 font-bold text-lg">{title || 'This slide'}</p>
      <p className="text-slate-500 text-sm mt-1 max-w-md">
        Content didn’t generate for this slide. Regenerate to fill it from the course topic.
      </p>
    </div>
    <button
      type="button"
      onClick={onRegenerate}
      disabled={isRegenerating}
      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold disabled:opacity-60"
    >
      {isRegenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
      {isRegenerating ? 'Regenerating…' : 'Regenerate Slide Content'}
    </button>
  </div>
);

const SlideContent = ({
  content,
  theme,
  accentColor,
  hasSideImage = false,
}: {
  content: string;
  theme: string;
  accentColor?: string;
  /** Right-column image already occupies the second column — keep bullets stacked. */
  hasSideImage?: boolean;
}) => {
  // Bullet markers: use the module accent when provided so lists match the
  // module chrome (header / divider). Fall back to near-black so we never
  // leave the old hardcoded indigo/light-blue markers that clashed with
  // non-indigo modules (e.g. teal Module 2 headers with blue bullets).
  const markerColor = accentColor || (theme === 'light' ? '#0f172a' : '#94a3b8');
  // Two columns only when a given list has 4+ items (avoids a dangling 2+1)
  // and the slide is not already sharing the row with a side image.
  const htmlMultiCol = !hasSideImage
    ? '[&_ul:has(>li:nth-child(4))]:columns-2 [&_ul:has(>li:nth-child(4))]:gap-x-8 [&_ul:has(>li:nth-child(4))]:[column-fill:balance] [&_ol:has(>li:nth-child(4))]:columns-2 [&_ol:has(>li:nth-child(4))]:gap-x-8 [&_ol:has(>li:nth-child(4))]:[column-fill:balance] [&_li]:break-inside-avoid'
    : '';

  if (isHTML(content)) {
    return (
      <div
        className={cn(
          'prose max-w-none text-lg lg:text-xl leading-relaxed rich-slide-content',
          theme !== 'light' ? 'prose-invert text-gray-200' : 'text-gray-800',
          htmlMultiCol
        )}
        style={{ ['--slide-marker' as any]: markerColor }}
        dangerouslySetInnerHTML={{ __html: stripBulletBold(content) }}
      />
    );
  }
  return (
    <ReactMarkdown
      className={cn('prose max-w-none text-xl leading-relaxed', theme !== 'light' ? 'prose-invert' : '')}
      components={{
        p: ({ node, children, ...props }) => {
          const instructional = renderInstructionalText(children, theme);
          if (instructional) return instructional;
          return <p {...props} className={cn("text-lg mb-4", theme === 'light' ? "text-gray-800" : "text-gray-200")}>{children}</p>;
        },
        li: ({ node, children, ...props }) => {
          const instructional = renderInstructionalText(children, theme, true);
          if (instructional) {
            return (
              <li {...props} className="marker:[color:var(--slide-marker,#0f172a)] break-inside-avoid">
                {instructional}
              </li>
            );
          }
          return (
            <li
              {...props}
              className={cn(
                'marker:[color:var(--slide-marker,#0f172a)] break-inside-avoid',
                theme === 'light' ? 'text-gray-800' : 'text-gray-200'
              )}
            >
              {children}
            </li>
          );
        },
        ul: ({ node, children, ...props }) => {
          const n = listChildCount(children);
          const twoCol = !hasSideImage && n >= 4;
          return (
            <ul
              {...props}
              className={cn(
                'pl-6 space-y-2 list-disc border-l-0 mb-4',
                twoCol && 'columns-2 gap-x-8 [column-fill:balance]'
              )}
              style={{ ['--slide-marker' as any]: markerColor }}
            >
              {children}
            </ul>
          );
        },
        ol: ({ node, children, ...props }) => {
          const twoCol = !hasSideImage && listChildCount(children) >= 4;
          return (
            <ol
              {...props}
              className={cn(
                'pl-6 space-y-2 list-decimal pb-4 marker:[color:var(--slide-marker,#0f172a)]',
                twoCol && 'columns-2 gap-x-8 [column-fill:balance]'
              )}
              style={{ ['--slide-marker' as any]: markerColor }}
            >
              {children}
            </ol>
          );
        },
        // Body bold is intentionally subdued: headers already carry hierarchy, so
        // mid-bullet **keywords** should not compete with the title (looked noisy).
        strong: ({ node, children, ...props }) => (
          <strong {...props} className="font-medium text-inherit">{children}</strong>
        ),
        h2: ({ node, children, ...props }) => (
          <h2
            {...props}
            className={cn(
              'text-base font-bold tracking-wide mt-5 mb-2 first:mt-0',
              theme === 'light' ? 'text-slate-900' : 'text-white'
            )}
          >
            {children}
          </h2>
        ),
        h3: ({ node, children, ...props }) => (
          <h3
            {...props}
            className={cn(
              'text-sm font-bold tracking-wide mt-4 mb-2 first:mt-0 uppercase',
              theme === 'light' ? 'text-slate-700' : 'text-slate-200'
            )}
          >
            {children}
          </h3>
        ),
        h4: ({ node, children, ...props }) => (
          <h4
            {...props}
            className={cn(
              'text-sm font-semibold mt-3 mb-1.5 first:mt-0',
              theme === 'light' ? 'text-slate-700' : 'text-slate-300'
            )}
          >
            {children}
          </h4>
        ),
        // Render ```mermaid code blocks as actual Mermaid diagrams
        code({ node, className, children, ...props }: any) {
          const lang = /language-(\w+)/.exec(className ?? '')?.[1];
          if (lang === 'mermaid') {
            return (
              <MermaidDiagram
                code={String(children).replace(/\n$/, '')}
                theme={theme as any}
                className="my-4"
              />
            );
          }
          return <code className={className} {...props}>{children}</code>;
        },
      }}
    >
      {stripBulletBold(autoFormatAsBullets(content))}
    </ReactMarkdown>
  );
};

/**
 * Strip partial **bold** markers from bullet lines so on-screen lists don't
 * compete with already-bold slide titles. Leaves headings (#) untouched.
 * Existing courses that were generated with "**Keyword** rest of sentence"
 * patterns get cleaned at render time — no re-generation required.
 */
/** Preserve author bold in preview (HTML <strong>/<b> and markdown **). */
function stripBulletBold(raw: string): string {
  return raw || '';
}

/**
 * SmartContent — handles the numerous inline `<ReactMarkdown>` usages in the slide renderer.
 * Automatically switches between HTML rendering and Markdown based on content type.
 */
const SmartContent = ({ content, className, theme, accentColor }: { content: string; className?: string; theme?: string; accentColor?: string }) => {
  const markerColor = accentColor || (theme === 'light' ? '#0f172a' : '#94a3b8');
  if (isHTML(content)) {
    return (
      <div
        className={cn(className, 'rich-slide-content')}
        style={{ ['--slide-marker' as any]: markerColor }}
        dangerouslySetInnerHTML={{ __html: stripBulletBold(content) }}
      />
    );
  }
  return (
    <ReactMarkdown
      className={className}
      components={{
        ul: ({ node, children, ...props }) => (
          <ul {...props} className="pl-6 space-y-2 list-disc mb-4" style={{ ['--slide-marker' as any]: markerColor }}>{children}</ul>
        ),
        ol: ({ node, children, ...props }) => (
          <ol {...props} className="pl-6 space-y-2 list-decimal mb-4" style={{ ['--slide-marker' as any]: markerColor }}>{children}</ol>
        ),
        li: ({ node, children, ...props }) => (
          <li {...props} className="marker:[color:var(--slide-marker,#0f172a)]">{children}</li>
        ),
        strong: ({ node, children, ...props }) => (
          <strong {...props} className="font-medium text-inherit">{children}</strong>
        ),
        h2: ({ node, children, ...props }) => (
          <h2 {...props} className={cn('text-base font-bold mt-4 mb-2 first:mt-0', theme === 'light' ? 'text-slate-900' : 'text-white')}>{children}</h2>
        ),
        h3: ({ node, children, ...props }) => (
          <h3 {...props} className={cn('text-sm font-bold mt-3 mb-1.5 first:mt-0 uppercase tracking-wide', theme === 'light' ? 'text-slate-700' : 'text-slate-200')}>{children}</h3>
        ),
        h4: ({ node, children, ...props }) => (
          <h4 {...props} className={cn('text-sm font-semibold mt-2 mb-1 first:mt-0', theme === 'light' ? 'text-slate-700' : 'text-slate-300')}>{children}</h4>
        ),
      }}
    >
      {stripBulletBold(autoFormatAsBullets(content))}
    </ReactMarkdown>
  );
};

/** Synopsis (course content) + optional player-chrome instruction caption. */
const KnowledgeCheckFraming = ({
  content,
  instruction,
  theme,
  accentColor,
}: {
  content: unknown;
  instruction?: string;
  theme?: string;
  accentColor?: string;
}) => {
  const { synopsis, instruction: hint } = splitKnowledgeCheckOst(content, instruction);
  if (!synopsis && !hint) return null;
  return (
    <div className="space-y-2">
      {synopsis ? (
        <SmartContent
          content={sanitizeContent(synopsis)}
          theme={theme}
          accentColor={accentColor}
          className={cn('prose max-w-none', theme !== 'light' ? 'prose-invert' : '')}
        />
      ) : null}
      {hint ? (
        <p
          className={cn(
            'text-xs font-semibold leading-relaxed m-0',
            theme === 'light' ? 'text-slate-600' : 'text-slate-400'
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
};

// ─── Grid interaction IDs (must match the interactive-elements grid in the UI) ──
const GRID_INTERACTION_IDS = [
  'multiple-choice', 'multiple-answers', 'hotspot', 'flashcards',
  'timeline', 'sorting', 'matching', 'drop-targets',
  'tabbed-horizontal', 'tabbed-vertical', 'folder-explorer', 'carousel-panel',
  'click-reveal', 'choice-cards',
];
// Map legacy / AI-prompt IDs → visual grid IDs so the UI checkboxes stay in sync
const PRESET_TO_GRID: Record<string, string> = {
  quiz: 'multiple-choice',
  choice: 'multiple-choice',
  'drag-drop': 'drop-targets',
  'drag-drop-activity': 'drop-targets',
  accordion: 'click-reveal', // accordion folded into click-reveal (same UX pattern)
};
const mapToGridIds = (ids: string[]): string[] =>
  [...new Set(ids.map(id => PRESET_TO_GRID[id] ?? id).filter(id => GRID_INTERACTION_IDS.includes(id)))];

export default function App() {
  const isScormPlayer = typeof window !== 'undefined' && !!(window as any).__COURSE_DATA__;
  const scormRt = (typeof window !== 'undefined' && isScormPlayer)
    ? ((window as any).__SCORM_RUNTIME__ || {})
    : {};
  /** SCORM zip flags — read live so a later defaults load cannot re-inject Module Overviews. */
  const packedRt = (typeof window !== 'undefined' && isScormPlayer)
    ? ((window as any).__SCORM_RUNTIME__ || scormRt)
    : scormRt;
  const [isReviewPlayer] = useState(() =>
    typeof window !== 'undefined' && parseAppPath(window.location.pathname).kind === 'review'
  );
  const isLearnerPlayer = isScormPlayer || isReviewPlayer;
  const [reviewStatus, setReviewStatus] = useState<'loading' | 'ready' | 'error'>(
    isReviewPlayer ? 'loading' : 'ready'
  );
  const [reviewError, setReviewError] = useState<string | null>(null);
  const { user, session, loading: authLoading, signOut, isAdmin, isTrial, isTrialExpired, passwordRecovery, clearPasswordRecovery } = useAuth();

  // ── Plan entitlements (Stripe) — prefer over signup metadata for drafts/voices ─
  const [entitlementPlan, setEntitlementPlan] = React.useState<string | null>(null);
  const [workspaceId, setWorkspaceId] = React.useState<string | null>(null);
  const [adminAccountView, setAdminAccountView] = React.useState<AdminAccountView>(() =>
    typeof window !== 'undefined' ? readAdminAccountView() : 'admin'
  );
  React.useEffect(() => {
    const sync = () => setAdminAccountView(readAdminAccountView());
    window.addEventListener('nexcourse-admin-view', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('nexcourse-admin-view', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  React.useEffect(() => {
    if (!user?.id) {
      setEntitlementPlan(null);
      setWorkspaceId(null);
      return;
    }
    let cancelled = false;
    getPaymentStatus(user.id)
      .then(s => {
        if (!cancelled) {
          setEntitlementPlan(s?.subscription ?? null);
          setWorkspaceId(s?.workspace_id ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEntitlementPlan(null);
          setWorkspaceId(null);
        }
      });
    return () => { cancelled = true; };
  }, [user?.id]);

  // ── Draft Courses (shared Design + Development slots) ─────────────────────
  const realUserPlan =
    entitlementPlan
    ?? (user?.user_metadata?.plan as string | undefined)
    ?? null;
  // Admin can preview Free / Creator / Team plan gates without paying
  const userPlan = isAdmin
    ? planForAdminView(adminAccountView, realUserPlan)
    : realUserPlan;
  const draftsAsAdmin = resolveDraftAdminQuota(isAdmin, adminAccountView);
  const draftWorkspaceId =
    isAdmin && isTeamPreviewView(adminAccountView)
      ? workspaceId
      : (adminAccountView === 'admin' || !isAdmin)
        ? workspaceId
        : null;
  const draftManager = useDraftCourses(
    user?.id ?? null,
    userPlan,
    draftsAsAdmin,
    draftWorkspaceId
  );
  const syntheticAudioMapRef = React.useRef<Record<string, string>>({});
  const restoredBySlideRef = React.useRef<Record<string, string>>({});
  const [showDraftsPanel, setShowDraftsPanel] = React.useState(false);
  const [showViewDraftsModal, setShowViewDraftsModal] = React.useState(false);
  const [handoffDraftId, setHandoffDraftId] = React.useState<string | null>(null);
  const [isSyncingDrafts, setIsSyncingDrafts] = React.useState(false);
  const [isLoadingDraft, setIsLoadingDraft] = React.useState(false);
  const [draftLoadProgress, setDraftLoadProgress] = React.useState(0);
  const [draftLoadStatus, setDraftLoadStatus] = React.useState('');
  const [showAppImagePicker, setShowAppImagePicker] = React.useState(false);
  const [showImageDropdown, setShowImageDropdown] = React.useState(false);
  const [draftSaveMessage, setDraftSaveMessage] = React.useState<string | null>(null);
  const draftMessageTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeDraftId, setActiveDraftId] = React.useState<string | null>(null);
  const currentSlideIdRef = React.useRef<string | null>(null);
  const currentSlideVoiceOverUrlRef = React.useRef<string | null>(null);
  const [isSavingDraft, setIsSavingDraft] = React.useState(false);
  const [draftSaveKind, setDraftSaveKind] = React.useState<'update' | 'replace' | 'save' | null>(null);
  const [draftSaveId, setDraftSaveId] = React.useState<string | null>(null);
  const [qcAudioConfirm, setQcAudioConfirm] = React.useState<{
    ids: string[];
    options?: { dismissRemaining?: boolean };
    slideIds: string[];
  } | null>(null);
  const [designDraftSavedFlash, setDesignDraftSavedFlash] = React.useState(false);
  const playerDefaultsLoadedFor = React.useRef<string | null>(null);

  React.useEffect(() => {
    setLiveNarrationScope(activeDraftId || 'pending');
  }, [activeDraftId]);

  const showDraftMessage = (msg: string) => {
    setDraftSaveMessage(msg);
    if (draftMessageTimerRef.current) clearTimeout(draftMessageTimerRef.current);
    const long = /fail|full|error|quota|sign in|cannot|can’t|not found|narration|trial|credit|audio|eligible|skipped|system slide|sync|generating/i.test(msg);
    draftMessageTimerRef.current = setTimeout(() => setDraftSaveMessage(null), long ? 10000 : 4500);
  };

  const allocateUniqueDraftTitle = (base: string) => {
    const used = new Set(
      draftManager.drafts.map(d => (d.courseTitle || '').trim().toLowerCase()).filter(Boolean)
    );
    const root = (base || 'Untitled Course').trim() || 'Untitled Course';
    if (!used.has(root.toLowerCase())) return root;
    let n = 1;
    while (used.has(`${root} (${n})`.toLowerCase())) n += 1;
    return `${root} (${n})`;
  };

  const draftSaveExtras = (onProgress?: (msg: string) => void) => ({
    learningObjectives,
    syntheticSlideOverrides,
    syntheticAudioMap: syntheticAudioMapRef.current,
    examQuestions,
    currentSlideId: currentSlideIdRef.current,
    currentVoiceOverUrl: currentSlideVoiceOverUrlRef.current,
    navigationMode,
    requireInteractionsComplete,
    layout: collectPreviewDraftLayout({
      navigationMode,
      requireInteractionsComplete,
      imageMode,
      imagePlaceholders,
      includeModuleTitleSlides,
      includeModuleOverviewSlides,
      includeSummarySlides,
      includeDiagrams,
      examConfig,
      voiceOverEnabled,
      hotspotGenerateBackdrop,
      verticalTabSkin,
      verticalTabColorMode,
      verticalTabUnifyColor,
      verticalTabWellColor,
      processSkin,
      processShowStepLabels,
    }),
    ...(onProgress ? { onProgress } : {}),
  });

  const openDraftHandoff = (id?: string | null) => {
    const draftId = id || activeDraftId;
    if (!draftId) {
      showDraftMessage('Save a draft first, then send a copy.');
      return;
    }
    setHandoffDraftId(draftId);
  };

  /** Always create a new library slot (never overwrites the active draft). */
  const handleSaveDraft = async () => {
    const live = courseRef.current || course;
    if (!live) {
      showDraftMessage('Nothing to save — open or generate a course first.');
      return;
    }
    if (!draftManager.canSave) {
      showDraftMessage(`All ${draftManager.slotsTotal} draft slots are full — overwrite a draft below, or delete one first.`);
      return;
    }
    setIsSavingDraft(true);
    setDraftSaveKind('save');
    setDraftSaveId(null);
    showDraftMessage('Saving new draft…');
    try {
      const titleOverride = allocateUniqueDraftTitle(live.title || 'Untitled Course');
      const result = await draftManager.savePreviewDraft(live, playerConfig, theme, {
        ...draftSaveExtras(showDraftMessage),
        titleOverride,
      });
      showDraftMessage(
        result.success
          ? `${result.message} You can refresh safely — reopen from Save.`
          : result.message
      );
      if (result.success && result.id) {
        setActiveDraftId(result.id);
        navigateTo(ROUTES.preview(result.id));
      }
    } catch (err: any) {
      console.error('[Drafts] Save failed:', err);
      showDraftMessage(err?.message || 'Failed to save draft.');
    } finally {
      setIsSavingDraft(false);
      setDraftSaveKind(null);
      setDraftSaveId(null);
    }
  };

  /** Overwrite the currently open draft (or fall back to a new slot). */
  const handleUpdateActiveDraft = async () => {
    const live = courseRef.current || course;
    if (!live) {
      showDraftMessage('Nothing to save — open or generate a course first.');
      return;
    }
    if (!activeDraftId) {
      await handleSaveDraft();
      return;
    }
    setLiveNarrationScope(activeDraftId);
    setIsSavingDraft(true);
    setDraftSaveKind('update');
    setDraftSaveId(activeDraftId);
    showDraftMessage('Updating current draft…');
    try {
      const meta = draftManager.drafts.find(d => d.id === activeDraftId);
      // Do not loadDraftAsync here — that used to race and overwrite freshly saved audio.
      if (!meta || meta.phase === 'preview') {
        const updated = await draftManager.replacePreviewDraft(activeDraftId, live, playerConfig, theme, draftSaveExtras(showDraftMessage));
        showDraftMessage(
          updated.success
            ? `${updated.message} You can refresh safely — reopen from Save.`
            : updated.message
        );
        return;
      }
      // Active id isn’t a preview draft — create a new slot (do not nest handleSaveDraft busy state)
      if (!draftManager.canSave) {
        showDraftMessage(`All ${draftManager.slotsTotal} draft slots are full — overwrite a draft below, or delete one first.`);
        return;
      }
      showDraftMessage('Saving new draft…');
      const titleOverride = allocateUniqueDraftTitle(live.title || 'Untitled Course');
      const result = await draftManager.savePreviewDraft(live, playerConfig, theme, {
        ...draftSaveExtras(showDraftMessage),
        titleOverride,
      });
      showDraftMessage(
        result.success
          ? `${result.message} You can refresh safely — reopen from Save.`
          : result.message
      );
      if (result.success && result.id) {
        setActiveDraftId(result.id);
        navigateTo(ROUTES.preview(result.id));
      }
    } catch (err: any) {
      console.error('[Drafts] Update failed:', err);
      showDraftMessage(err?.message || 'Failed to update draft.');
    } finally {
      setIsSavingDraft(false);
      setDraftSaveKind(null);
      setDraftSaveId(null);
    }
  };

  const collectDesignSnapshot = (): Omit<DesignDraftSnapshot, 'phase'> => ({
    courseTitle,
    courseDescription,
    prompt,
    learningObjectives,
    objectiveFormat,
    examConfig,
    navigationMode,
    requireInteractionsComplete,
    preset,
    slideCount,
    includeModuleTitleSlides,
    includeModuleOverviewSlides,
    includeSummarySlides,
    includeDiagrams,
    interactionTypes,
    scenarioConfig,
    outlineDraft,
    imageMode,
    imagePlaceholders,
    voiceOverEnabled,
    ttsVoice,
    settingsMode: settingsMode === 'quick' ? 'session' : settingsMode,
  });

  const applyDesignSnapshot = (design: Omit<DesignDraftSnapshot, 'phase'> | DesignDraftSnapshot) => {
    setCourseTitle(design.courseTitle || '');
    setCourseDescription(design.courseDescription || '');
    setPrompt(design.prompt || '');
    setLearningObjectives(design.learningObjectives || []);
    if (design.objectiveFormat) setObjectiveFormat(design.objectiveFormat as any);
    if (design.examConfig) setExamConfig(design.examConfig);
    if (design.navigationMode) setNavigationMode(design.navigationMode as any);
    if (typeof design.requireInteractionsComplete === 'boolean') {
      setRequireInteractionsComplete(design.requireInteractionsComplete);
    }
    if (design.preset) { setPreset(design.preset as any); setCourseType(design.preset as any); }
    if (typeof design.slideCount === 'number') setSlideCount(design.slideCount);
    if (typeof design.includeModuleTitleSlides === 'boolean') setIncludeModuleTitleSlides(design.includeModuleTitleSlides);
    if (typeof design.includeModuleOverviewSlides === 'boolean') setIncludeModuleOverviewSlides(design.includeModuleOverviewSlides);
    if (typeof design.includeSummarySlides === 'boolean') setIncludeSummarySlides(design.includeSummarySlides);
    if (typeof (design as any).includeDiagrams === 'boolean') setIncludeDiagrams((design as any).includeDiagrams);
    if (design.interactionTypes) setInteractionTypes(design.interactionTypes);
    if (design.scenarioConfig) setScenarioConfig(design.scenarioConfig);
    setOutlineDraft(design.outlineDraft ?? null);
    setOutlineSourceFingerprint(
      design.outlineDraft
        ? foundationFingerprint({
            courseTitle: design.courseTitle || '',
            courseDescription: design.courseDescription || '',
            prompt: design.prompt || '',
            learningObjectives: design.learningObjectives || [],
            objectiveFormat: design.objectiveFormat || 'AB',
            includeModuleTitleSlides: !!design.includeModuleTitleSlides,
            includeModuleOverviewSlides: !!design.includeModuleOverviewSlides,
            includeSummarySlides: !!design.includeSummarySlides,
            includeDiagrams: (design as any).includeDiagrams !== false,
          })
        : null
    );
    if (design.imageMode) setImageMode(normalizeImageMode(design.imageMode));
    if (typeof (design as any).imagePlaceholders === 'boolean') {
      setImagePlaceholders(!!(design as any).imagePlaceholders);
    }
    if (typeof design.voiceOverEnabled === 'boolean') setVoiceOverEnabled(design.voiceOverEnabled);
    if (design.ttsVoice) setTtsVoice(design.ttsVoice);
    setSettingsMode(design.settingsMode === 'defaults' ? 'defaults' : 'session');
    setIsSandboxMode(false);
    setMobileDesignDemo(false);
    setStep('details');
  };

  const handleSaveDesignDraft = async () => {
    const design = collectDesignSnapshot();
    showDraftMessage('Saving design draft…');
    try {
      if (activeDraftId) {
        const existing = await draftManager.loadDraftAsync(activeDraftId);
        if (existing?.phase === 'design') {
          const updated = await draftManager.replaceDesignDraft(activeDraftId, design);
          showDraftMessage(updated.message);
          if (updated.success) {
            setDesignDraftSavedFlash(true);
            setTimeout(() => setDesignDraftSavedFlash(false), 2500);
            navigateTo(ROUTES.design(activeDraftId), true);
          }
          return;
        }
      }
      const result = await draftManager.saveDesignDraft(design);
      showDraftMessage(result.message);
      if (result.success && result.id) {
        setActiveDraftId(result.id);
        setDesignDraftSavedFlash(true);
        setTimeout(() => setDesignDraftSavedFlash(false), 2500);
        navigateTo(ROUTES.design(result.id));
      }
    } catch (err: any) {
      console.error('[Drafts] Design save failed:', err);
      showDraftMessage(err?.message || 'Failed to save design draft.');
    }
  };

  /** Open a full interactive preview from a lean draft shell (images attach in the background). */
  const openPreviewFromSnapshot = async (id: string, snapshot: Extract<Awaited<ReturnType<typeof draftManager.loadDraftAsync>>, object>) => {
    if (snapshot.phase !== 'preview' || !snapshot.course?.modules?.length) {
      setIsLoadingDraft(false);
      showDraftMessage('This draft has no course content and cannot be opened.');
      setStep('home');
      navigateTo(ROUTES.upload, true);
      return false;
    }

    clearNarrationCache();
    setLiveNarrationScope(id);
    restoredBySlideRef.current = {};

    const shell = snapshot.course;
    const legacyMedia = mediaRecordToMap(takeLegacyMedia(id));
    const cfg = snapshot.playerConfig || defaultPlayerConfig;
    const previewLayout = resolvePreviewDraftLayout(snapshot, cfg);
    previewDraftOpenIdRef.current = id;

    // Ensure no modal/backdrop can sit on top of the player and eat clicks
    setShowViewDraftsModal(false);
    setShowDraftsPanel(false);
    setShowPlayerProperties(false);
    setIsLoadingDraft(true);
    setDraftLoadProgress(prev => Math.max(prev, 36));
    setDraftLoadStatus('Loading narration…');

    setPlayerConfig({ ...cfg, navigationMode: previewLayout.navigationMode });
    setNavigationMode(previewLayout.navigationMode);
    setRequireInteractionsComplete(previewLayout.requireInteractionsComplete);
    setImageMode(previewLayout.imageMode);
    setImagePlaceholders(previewLayout.imagePlaceholders);
    setIncludeModuleTitleSlides(previewLayout.includeModuleTitleSlides);
    setIncludeModuleOverviewSlides(previewLayout.includeModuleOverviewSlides);
    setIncludeSummarySlides(previewLayout.includeSummarySlides);
    setIncludeDiagrams(previewLayout.includeDiagrams);
    if (previewLayout.examConfig) setExamConfig(previewLayout.examConfig);
    if (typeof previewLayout.voiceOverEnabled === 'boolean') {
      setVoiceOverEnabled(previewLayout.voiceOverEnabled);
    }
    if (typeof previewLayout.hotspotGenerateBackdrop === 'boolean') {
      setHotspotGenerateBackdrop(previewLayout.hotspotGenerateBackdrop);
    }
    if (previewLayout.verticalTabSkin) setVerticalTabSkin(previewLayout.verticalTabSkin);
    if (previewLayout.verticalTabColorMode) setVerticalTabColorMode(previewLayout.verticalTabColorMode);
    if (previewLayout.verticalTabUnifyColor) setVerticalTabUnifyColor(previewLayout.verticalTabUnifyColor);
    if (previewLayout.verticalTabWellColor) setVerticalTabWellColor(previewLayout.verticalTabWellColor);
    if (previewLayout.processSkin) setProcessSkin(previewLayout.processSkin);
    if (typeof previewLayout.processShowStepLabels === 'boolean') {
      setProcessShowStepLabels(previewLayout.processShowStepLabels);
    }
    setTheme((snapshot.theme as any) || 'light');
    // Restore objectives / VO overrides so Course Objectives & module overview rebuild
    const restoredObjectives =
      snapshot.learningObjectives ||
      shell.learningObjectives ||
      null;
    if (Array.isArray(restoredObjectives) && restoredObjectives.length) {
      setLearningObjectives(restoredObjectives);
    }
    if (snapshot.syntheticSlideOverrides && typeof snapshot.syntheticSlideOverrides === 'object') {
      setSyntheticSlideOverrides(snapshot.syntheticSlideOverrides);
    }

    const narrUrls = await draftManager.loadDraftNarration(id);
    setDraftLoadProgress(prev => Math.max(prev, 42));
    setDraftLoadStatus('Loading course media…');
    const applied = applyNarrationUrls(shell, narrUrls);
    const bySlide = indexRestoredNarrationUrls(narrUrls);
    for (const [sid, url] of Object.entries(bySlide)) {
      if (sid.startsWith('__') && sid.endsWith('__') && url) applied.synthetic[sid] = url;
    }
    if (snapshot.phase === 'preview') {
      for (const sid of snapshot.syntheticAudioIds || []) {
        const url =
          bySlide[sid]
          || narrUrls[`synth:${sid}`]
          || narrUrls[`__synthetic__.${sid}`]
          || narrUrls[`slide:${sid}`];
        if (url) {
          applied.synthetic[sid] = url;
          bySlide[sid] = url;
        }
      }
    }
    restoredBySlideRef.current = bySlide;
    applied.course = unbindStolenSlideAudio(ensureUniqueSlideIds(applied.course));
    console.log(
      `[Drafts] Restored ${Object.keys(narrUrls).length} clip key(s), ` +
      `${Object.keys(applied.synthetic).length} chrome, ` +
      `cover=${applied.synthetic['__cover__'] ? 'yes' : 'no'}`,
      Object.keys(narrUrls).slice(0, 12),
    );
    if (Object.keys(narrUrls).length) setVoiceOverEnabled(true);
    setSyntheticAudioMap(applied.synthetic);

    setCurrentSlideIndex(0);
    setHighestVisitedIndex(0);
    setCompletedSlideIds(new Set());
    setCompletedModuleNumbers(new Set());
    setQuizState({});
    setExploredBySlide({});
    setKcCheckedSlideIds(new Set());
    setFloatingImagesMap({});
    setIsSandboxMode(false);
    setMobileDesignDemo(false);
    setScenarioCompleted(false);
    setCourseBg(null);

    // Restore narration onto the shell before first paint so refresh isn't silent
    setCourse(applied.course);
    setOriginalCourse(applied.course);
    // Restore pre-built mastery quiz questions (never regenerate on Begin)
    const restoredExamQs =
      (Array.isArray((shell as any).examQuestions) && (shell as any).examQuestions) ||
      (snapshot.phase === 'preview' && Array.isArray((snapshot as any).examQuestions)
        ? (snapshot as any).examQuestions
        : null);
    if (Array.isArray(restoredExamQs) && restoredExamQs.length) {
      setExamQuestions(sanitizeMasteryExamQuestions(restoredExamQs, applied.course, previewLayout.examConfig || examConfig));
      setExamError(null);
    } else {
      setExamQuestions([]);
    }
    setExamPhase('idle');
    setIsGeneratingExam(false);
    examGenPromiseRef.current = null;
    setStep('preview');
    setActiveDraftId(id);
    navigateTo(ROUTES.preview(id));
    const restored = Object.keys(narrUrls).length;
    let attachedImageCount = 0;
    let courseAfterAttach = applied.course;
    // Images after first paint — do not re-apply audio from the lean shell (that wiped narration).
    const attachImages = async () => {
      try {
        await new Promise<void>(r => setTimeout(r, 40));
        const stored = await draftManager.loadDraftAssets(id, (pct, label) => {
          setDraftLoadProgress(42 + Math.round((pct / 100) * 50));
          setDraftLoadStatus(label);
        });
        const media = mediaRecordToMap(stored);
        legacyMedia.forEach((v, k) => { if (!media.has(k)) media.set(k, v); });

        const synthRestored: Record<string, string> = {};
        const imageMedia = new Map<string, string>();
        const audioMedia = new Map<string, string>();
        const idNarration: Record<string, string> = {};
        for (const [k, v] of [...media.entries()]) {
          if (k.startsWith('__synthetic__.')) {
            synthRestored[k.slice('__synthetic__.'.length)] = v;
            continue;
          }
          if (k.startsWith('slide:') || k.startsWith('tab:') || k.startsWith('synth:')) {
            idNarration[k] = v;
            continue;
          }
          if (isAudioAssetPath(k)) {
            audioMedia.set(k, v);
            continue;
          }
          imageMedia.set(k, v);
        }
        if (Object.keys(synthRestored).length) {
          setSyntheticAudioMap(prev => {
            const next = { ...prev };
            for (const [k, v] of Object.entries(synthRestored)) {
              if (v && !next[k]) next[k] = v;
            }
            return next;
          });
        }

        let working = applied.course;
        if (Object.keys(idNarration).length && Object.keys(narrUrls).length === 0) {
          const more = applyNarrationUrls(working, idNarration);
          working = more.course;
          if (Object.keys(more.synthetic).length) {
            setSyntheticAudioMap(prev => {
              const next = { ...prev };
              for (const [k, v] of Object.entries(more.synthetic)) {
                if (v && !next[k]) next[k] = v;
              }
              return next;
            });
          }
        }

        attachedImageCount = imageMedia.size;
        courseAfterAttach = working;
        if (!imageMedia.size && !audioMedia.size) {
          const missingAudio = (working.modules || []).some((m: any) =>
            (m.slides || []).some((s: any) =>
              !slideSkipsNarration(s) && (s.voiceOverText || s.narration) && !hasLiveNarrationUrl(s.voiceOverUrl)
            )
          );
          if (missingAudio && voiceOverEnabled && Object.keys(narrUrls).length === 0 && !Object.keys(applied.synthetic).length && !Object.keys(synthRestored).length) {
            showDraftMessage(
              'Draft loaded — narration was not saved with this draft. Use Edit → Regenerate all narration to restore audio.'
            );
          }
          if (working !== applied.course) {
            setCourse(working);
            setOriginalCourse(working);
          }
          return;
        }

        const keys = [...imageMedia.keys()];
        if (Object.keys(narrUrls).length === 0) {
          keys.push(...audioMedia.keys());
        }
        keys.sort((a, b) => {
          const au = /voiceOverUrl$|audioUrl$|^__synthetic__\./i.test(a) ? 0 : 1;
          const bu = /voiceOverUrl$|audioUrl$|^__synthetic__\./i.test(b) ? 0 : 1;
          return au - bu;
        });
        const BATCH = 2;
        const attachMap = Object.keys(narrUrls).length === 0
          ? new Map([...imageMedia, ...audioMedia])
          : imageMedia;
        for (let i = 0; i < keys.length; i += BATCH) {
          const subset = new Map<string, string>();
          for (const k of keys.slice(i, i + BATCH)) {
            const v = attachMap.get(k);
            if (v) subset.set(k, v);
          }
          if (!subset.size) continue;
          attachHeavyMedia(working, subset);
          working = {
            ...working,
            modules: working.modules?.map((m: any) => ({
              ...m,
              slides: m.slides ? m.slides.map((s: any) => ({ ...s })) : [],
            })),
          };
          setCourse(working);
          setOriginalCourse(working);
          if (working.coverImage) setCourseBg(working.coverImage);
          await new Promise<void>(r => setTimeout(r, 32));
        }
        console.log(`[Drafts] Attached ${attachMap.size} media asset(s) after preview open`);
        courseAfterAttach = working;

        // Remove auto-promoted floating overlays that broke tab layouts
        try {
          const cleaned = ensureHubImage(sanitizeCourseTitles(stripCourseAutoPromotedFloating(working)), previewLayout.navigationMode);
          const fmap = floatingMapFromCourse(cleaned);
          setFloatingImagesMap(fmap);
          if (cleaned !== working) {
            working = cleaned;
            setCourse(working);
            setOriginalCourse(working);
          }
          courseAfterAttach = working;
        } catch (e) {
          console.warn('[Drafts] Floating cleanup failed:', e);
        }

        const missingAudio = (working.modules || []).some((m: any) =>
          (m.slides || []).some((s: any) =>
            !slideSkipsNarration(s) && (s.voiceOverText || s.narration) && !hasLiveNarrationUrl(s.voiceOverUrl)
          )
        );
        if (missingAudio && voiceOverEnabled && Object.keys(narrUrls).length === 0 && !Object.keys(applied.synthetic).length && !Object.keys(synthRestored).length) {
          showDraftMessage(
            'Draft loaded — some narration is missing. Use Edit → Regenerate all narration to restore audio.'
          );
        }
      } catch (e) {
        console.warn('[Drafts] Media attach after open failed:', e);
      }
    };
    await attachImages();
    setDraftLoadProgress(100);
    setIsLoadingDraft(false);
    setDraftLoadStatus('');
    const imagesMissing = attachedImageCount === 0 && courseHasEmptyVisualSlots(courseAfterAttach);
    if (restored > 0 && imagesMissing) {
      showDraftMessage(
        `Draft loaded ✓ ${restored} narration clip${restored === 1 ? '' : 's'} restored. Course images did not restore.`
      );
    } else {
      showDraftMessage(
        restored > 0
          ? `Draft loaded ✓ ${restored} narration clip${restored === 1 ? '' : 's'} restored.`
          : 'Draft loaded ✓'
      );
    }
    return true;
  };

  const handleLoadDraft = (id: string) => {
    // Tear down every full-screen overlay first (blur backdrops were freezing the preview)
    setShowDraftsPanel(false);
    setShowViewDraftsModal(false);
    setAdminDropdownOpen(false);
    setShowPlayerProperties(false);
    setIsLoadingDraft(true);
    setDraftLoadProgress(4);
    setDraftLoadStatus('Fetching saved draft…');

    // Wait one frame so portal modals leave the DOM before mounting the player
    window.requestAnimationFrame(() => {
      void (async () => {
        const t0 = performance.now();
        try {
          const snapshot = await draftManager.loadDraftAsync(id, (pct, phase) => {
            setDraftLoadProgress(Math.max(4, Math.round(pct * 0.35)));
            setDraftLoadStatus(
              phase === 'fetch' ? 'Fetching saved draft…'
              : phase === 'parse' ? 'Reading course data…'
              : phase === 'hydrate' ? 'Preparing course…'
              : 'Opening draft…'
            );
          });

          if (!snapshot) {
            showDraftMessage('Could not open this draft. If it was just sent, wait a moment and try again from View drafts.');
            setStep('home');
            navigateTo(ROUTES.upload, true);
            return;
          }

          setActiveDraftId(id);

          if (snapshot.phase === 'design') {
            applyDesignSnapshot(snapshot);
            navigateTo(ROUTES.design(id));
            showDraftMessage('Design draft loaded ✓');
            return;
          }

          await openPreviewFromSnapshot(id, snapshot);
          console.log(`[Drafts] Open complete in ${Math.round(performance.now() - t0)}ms`);
        } catch (err: any) {
          console.error('[Drafts] Open failed:', err);
          showDraftMessage(formatDraftOpenFailure(err));
          setStep('home');
          navigateTo(ROUTES.upload, true);
        } finally {
          setIsLoadingDraft(false);
          setDraftLoadProgress(0);
          setDraftLoadStatus('');
          setShowViewDraftsModal(false);
          setShowDraftsPanel(false);
        }
      })();
    });
  };

  const handleReplaceDraft = async (id: string) => {
    const live = courseRef.current || course;
    if (!live) return;
    setIsSavingDraft(true);
    setDraftSaveKind('replace');
    setDraftSaveId(id);
    showDraftMessage('Overwriting draft…');
    try {
      const result = await draftManager.replacePreviewDraft(id, live, playerConfig, theme, draftSaveExtras(showDraftMessage));
      showDraftMessage(result.message);
      if (result.success) {
        setActiveDraftId(id);
        navigateTo(ROUTES.preview(id), true);
      }
    } finally {
      setIsSavingDraft(false);
      setDraftSaveKind(null);
      setDraftSaveId(null);
    }
  };

  // Controls which pre-auth view to show: public marketing homepage OR login/signup
  const [publicView, setPublicView] = useState<'homepage' | 'auth' | 'methodology' | 'pricing' | 'examples' | 'terms' | 'privacy' | 'report-a-bug'>('homepage');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>('login');
  
  const [step, setStep] = useState<AppStep>(isScormPlayer ? 'preview' : 'home');

  /** Filled after usePlayer() — used by goHome before player is in scope */
  const playerCtlRef = useRef<{ pause: () => void; clearAudio: () => void }>({
    pause: () => {},
    clearAudio: () => {},
  });

  /** In-app home — Course upload / builder dashboard */
  const goHome = () => {
    try {
      playerCtlRef.current.pause();
      playerCtlRef.current.clearAudio();
    } catch { /* ignore */ }
    setShowPlayerProperties(false);
    setStep('home');
    setMobileDesignDemo(false);
    setActiveDraftId(null);
    previewDraftOpenIdRef.current = null;
    setIsSandboxMode(false);
    setError(null);
    navigateTo(ROUTES.upload);
    if (!isLearnerPlayer) {
      applySavedSettings(resolveCourseSettings(user?.id));
      const pp = loadPlayerProperties(user?.id);
      if (pp) applyPlayerConfig(pp);
    }
  };

  /** Back from Course Settings / Review course — resume upload chooser if a file is still pending. */
  const backFromCourseSettings = () => {
    setError(null);
    if (settingsMode !== 'defaults') {
      setOutlineDraft(null);
      setOutlineSourceFingerprint(null);
    }
    if (pendingUploadFile) {
      setStep('home');
      setMobileDesignDemo(false);
      navigateTo(ROUTES.upload);
      setShowUploadPathModal(true);
      return;
    }
    goHome();
  };

  /** From upload chooser: open saved Course Settings without discarding the pending file. */
  const viewCourseSettingsFromUploadPath = () => {
    setShowUploadPathModal(false);
    setSettingsMode('defaults');
    setIsSandboxMode(false);
    setMobileDesignDemo(false);
    setActiveDraftId(null);
    setStep('details');
    navigateTo(ROUTES.courseSettings);
  };

  /** Public marketing landing (nexcourse.ai /) — logo + bare-domain default */
  const goToMarketingHome = () => {
    setShowPlayerProperties(false);
    setShowViewDraftsModal(false);
    setShowDraftsPanel(false);
    setAdminDropdownOpen(false);
    setMobileDesignDemo(false);
    setActiveDraftId(null);
    setIsSandboxMode(false);
    setPublicView('homepage');
    setStep('marketing');
    navigateTo(ROUTES.home);
  };

  /** Modal overlay — Course Development / Design only. Keeps the current course URL. */
  const openPlayerPropertiesModal = () => {
    setShowPlayerProperties(true);
  };

  const closePlayerPropertiesModal = () => {
    setShowPlayerProperties(false);
  };

  const dismissPlayerProperties = () => {
    setShowPlayerProperties(false);
  };

  const applyPlayerConfig = (cfg: PlayerConfig) => {
    if (isLearnerPlayer) return;
    setPlayerConfig(cfg);
    setNavigationMode(cfg.navigationMode);
    setExamConfig(c => ({
      ...c,
      presentationMode: cfg.examPresentationMode,
      showQuestionMap: cfg.showQuestionMap !== false,
    }));
  };

  const persistPlayerPropertyDefaults = (cfg: PlayerConfig) => {
    applyPlayerConfig(cfg);
    savePlayerProperties(cfg, user?.id);
  };

  /** Assigned after sandbox state hooks exist */
  const launchSandboxDemoRef = React.useRef<(demo: SandboxDemo, pushUrl?: boolean) => void>(() => {});
  const launchSandboxDemo = (demo: SandboxDemo, pushUrl = true) => launchSandboxDemoRef.current(demo, pushUrl);

  const [activeTab, setActiveTab] = useState<'topic' | 'file' | 'url'>('topic');
  const [courseTitle, setCourseTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [showUploadPathModal, setShowUploadPathModal] = useState(false);
  const [extractBusy, setExtractBusy] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractQuality, setExtractQuality] = useState<ExtractQuality | null>(null);
  const [showWelcomeTour, setShowWelcomeTour] = useState(false);
  const [showDevTour, setShowDevTour] = useState(false);
  /** defaults = profile menu; session = after customize upload; quick = one-click build */
  const [settingsMode, setSettingsMode] = useState<'defaults' | 'session' | 'quick'>('session');
  const [isGeneratingOutline, setIsGeneratingOutline] = useState(false);
  const [settingsSavedFlash, setSettingsSavedFlash] = useState(false);
  const [lastUploadPath, setLastUploadPath] = useState<UploadPathChoice | null>(null);
  const [regeneratingSlideId, setRegeneratingSlideId] = useState<string | null>(null);
  const [showEditMenu, setShowEditMenu] = useState(false);
  const [showMediaMenu, setShowMediaMenu] = useState(false);
  const backdropDialogRef = useRef<SlideBackdropHandle>(null);
  const [showSendMenu, setShowSendMenu] = useState(false);
  const [showPublishMenu, setShowPublishMenu] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [addContentOpen, setAddContentOpen] = useState(false);
  const [isAddingContent, setIsAddingContent] = useState(false);
  const addingContentRef = useRef(false);
  const [pendingSlideFocusId, setPendingSlideFocusId] = useState<string | null>(null);
  /** Ref so runAnalysis (defined earlier) can call finalize after hydrate */
  const finalizeGeneratedCourseRef = useRef<
    (course: any, settingsOverride?: SavedCourseSettings | null) => Promise<void>
  >(async () => {});
  /** Bumps when a new finalize starts so stale background imagery/QC work aborts safely */
  const finalizeBackgroundTokenRef = useRef(0);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [isHydrating, setIsHydrating] = useState(false);
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const coverRegenBusyRef = React.useRef(false);
  const [coverRegenBusy, setCoverRegenBusy] = useState(false);
  const imageGenTokenRef = React.useRef(0);
  /** While a saved draft is open, account Course Settings must not overwrite its layout. */
  const previewDraftOpenIdRef = React.useRef<string | null>(null);
  const [stopJobKind, setStopJobKind] = useState<null | 'images' | 'audio'>(null);
  const [imagePickOpen, setImagePickOpen] = useState(false);
  const [imagePickGroups, setImagePickGroups] = useState<ContentImageJobGroup[]>([]);
  const [imagePickJobs, setImagePickJobs] = useState<ContentImageJob[]>([]);
  const [imagePickCoverMissing, setImagePickCoverMissing] = useState(false);
  const [imageSelectedSlideIds, setImageSelectedSlideIds] = useState<string[]>([]);
  const [imageCoverSelected, setImageCoverSelected] = useState(false);
  const [imageRunGroups, setImageRunGroups] = useState<ContentImageJobGroup[]>([]);
  const [imageRunCover, setImageRunCover] = useState(false);
  const [imageJobStatus, setImageJobStatus] = useState<Record<string, ContentImageJobStatus>>({});
  const [imageProgress, setImageProgress] = useState<ImageGenProgress>({
    isRunning: false,
    isDone: false,
    current: 0,
    total: 0,
    error: null,
  });
  const clearImageProgress = () => setImageProgress({
    isRunning: false,
    isDone: false,
    current: 0,
    total: 0,
    error: null,
    stopping: false,
  });
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isRunningQC, setIsRunningQC] = useState(false);
  const [qcPhase, setQcPhase] = useState<'structural' | 'ai' | 'done' | null>(null);
  const [qcReport, setQcReport] = useState<QCReport | null>(null);
  const [qcModalOpen, setQcModalOpen] = useState(false);
  const [qcLoading, setQcLoading] = useState(false);
  const [qcConfirmed, setQcConfirmed] = useState<Set<string>>(new Set());
  const [qcDeclined, setQcDeclined] = useState<Set<string>>(new Set());
  const [showQcPublishWarning, setShowQcPublishWarning] = useState(false);
  const [showTrialExportModal, setShowTrialExportModal] = useState(false);
  const [showTrialInvitePanel, setShowTrialInvitePanel] = useState(false);
  const [adminToken, setAdminToken] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [course, setCourse] = useState<any>(isScormPlayer ? (window as any).__COURSE_DATA__ : null);
  /** Always-current ref so Save Changes uses the latest course even in stale closures */
  const courseRef = useRef<any>(null);
  courseRef.current = course;
  const [outlineDraft, setOutlineDraft] = useState<CourseOutlineDraft | null>(null);
  /** Foundation snapshot that produced `outlineDraft` — drift means structure is stale. */
  const [outlineSourceFingerprint, setOutlineSourceFingerprint] = useState<string | null>(null);
  const [skipOutlineReview, setSkipOutlineReview] = useState(false);
  
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  // 'light' is the default course theme: white background, black body text,
  // clean minimal slide layouts (per global visual redesign direction).
  const [theme, setTheme] = useState<'light' | 'dark' | 'unified'>(
    () => (scormRt.theme === 'dark' || scormRt.theme === 'unified' || scormRt.theme === 'light')
      ? scormRt.theme
      : 'light'
  );
  const [courseBg, setCourseBg] = useState<string | null>(
    () => (isScormPlayer && (window as any).__COURSE_DATA__?.coverImage) || null
  );
  const [scormVersion, setScormVersion] = useState<ScormVersion>('1.2');
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [isExportingReviewScript, setIsExportingReviewScript] = useState(false);

  // Mobile portrait orientation detection
  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 && window.innerHeight > window.innerWidth
  );
  // Compact / phone layouts: letterbox gutters host TOC (rails or Menu) per playerConfig.
  // Covers mobile preview mode, portrait phones, and landscape phones (short edge < 520).
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 520
  );
  /** Touch / stylus phones & tablets — not resized desktop browser windows. */
  const [isCoarsePointer, setIsCoarsePointer] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  );
  /** Real handheld preview — scale-to-fit in landscape; portrait shows a rotate prompt. */
  const isPhoneViewport = isCoarsePointer && isCompactViewport;
  /** Phone-like preview surfaces that should use gutter TOC instead of a desktop left rail. */
  const isPhoneLikeToc = viewMode === 'mobile' || isPortrait || isPhoneViewport;
  /** Touch phones in portrait: ask to rotate (no CSS fake-landscape). */
  const needsLandscapeForPreview = isPhoneViewport && isPortrait && !isScormPlayer;

  const [showSettings, setShowSettings] = useState(false);
  const [editingSlide, setEditingSlide] = useState<any>(null);
  const [playerTourUnlocked, setPlayerTourUnlocked] = useState(false);
  const [objectiveSyncPending, setObjectiveSyncPending] = useState<null | {
    cleaned: any[];
    plan: ObjectiveSyncPlan;
  }>(null);
  const [showImageGalleryForSlide, setShowImageGalleryForSlide] = useState<string | null>(null);
  const [sourceImages, setSourceImages] = useState<SourceImage[]>([]);
  const sourceImagesRef = useRef<SourceImage[]>([]);
  sourceImagesRef.current = sourceImages;

  // Interaction Previews
  const [previewModalOption, setPreviewModalOption] = useState<string | null>(null);
  const [previewModalViewMode, setPreviewModalViewMode] = useState<'desktop' | 'mobile'>('desktop');
  /** Admin Demo — Design (Mobile): wrap Course Settings inside enlarged phone chrome */
  const [mobileDesignDemo, setMobileDesignDemo] = useState(false);
  
  // Player Properties
  const [showPlayerProperties, setShowPlayerProperties] = useState(false);
  const [showReviewLinkModal, setShowReviewLinkModal] = useState(false);
  const [reviewLinkBusy, setReviewLinkBusy] = useState(false);
  const [reviewLinkError, setReviewLinkError] = useState<string | null>(null);
  const [reviewLinkUrl, setReviewLinkUrl] = useState<string | null>(null);
  const [reviewLinkExpiresAt, setReviewLinkExpiresAt] = useState<string | null>(null);
  const [playerConfig, setPlayerConfig] = useState<PlayerConfig>(() => (
    scormRt.playerConfig
      ? { ...defaultPlayerConfig, ...scormRt.playerConfig }
      : defaultPlayerConfig
  ));
  const phoneTocPlacement: 'hidden' | 'rail-left' | 'rail-right' | 'dropdown-gutter' | null = !isPhoneLikeToc
    ? null
    : playerConfig.tocPosition === 'hidden'
      ? 'hidden'
      : playerConfig.tocPosition === 'sidebar-left'
        ? 'rail-left'
        : playerConfig.tocPosition === 'sidebar-right'
          ? 'rail-right'
          : 'dropdown-gutter';
  const showDesktopSidebar = !isPhoneLikeToc && playerConfig.tocPosition !== 'hidden';
  
  // Edit Drawer
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  /** Always-current ref so Save Changes captures the latest editingSlide even after async edits */
  const editingSlideRef = useRef<any>(null);
  /** Original module slide object so Save patches that row even if ids were duplicated. */
  const editingSlideSourceRef = useRef<any>(null);
  const [editDrawerTab, setEditDrawerTab] = useState<'text'|'audio'|'regenerate'>('text');
  const [regenTargetType, setRegenTargetType] = useState<string>('content');
  const [regenNoInteraction, setRegenNoInteraction] = useState(false);
  const [isRegenSlideRunning, setIsRegenSlideRunning] = useState(false);
  const [regenConfirmOpen, setRegenConfirmOpen] = useState(false);
  const pendingSlideRegenRef = useRef<null | (() => Promise<void>)>(null);
  /** Knowledge-check slides where learner clicked Check Answers / Submit */
  const [kcCheckedSlideIds, setKcCheckedSlideIds] = useState<Set<string>>(() => new Set());

  // Player / Game
  const [quizState, setQuizState] = useState<Record<string, any>>({});
  // Sandbox / Admin dropdowns
  const [sandboxDropdownOpen, setSandboxDropdownOpen] = useState(false);
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(false); // kept for compat
  // Sandbox mode flag (dummy course active)
  const [isSandboxMode, setIsSandboxMode] = useState(false);
  const [leavePreviewOpen, setLeavePreviewOpen] = useState(false);
  const leavePreviewConfirmRef = useRef<(() => void) | null>(null);
  const previewGuardRef = useRef({
    step: 'home' as string,
    hasCourse: false,
    isSandboxMode: false,
    isScormPlayer: false,
    isReviewPlayer: false,
    activeDraftId: null as string | null,
  });
  previewGuardRef.current = {
    step,
    hasCourse: !!course,
    isSandboxMode,
    isScormPlayer,
    isReviewPlayer,
    activeDraftId,
  };
  const previewHasCourse = !!course;
  useEffect(() => {
    if (isLearnerPlayer || isScormPlayer || step !== 'preview' || !previewHasCourse) return;
    return startPreviewApiKeepWarm();
  }, [step, previewHasCourse, isLearnerPlayer, isScormPlayer]);
  const requestLeavePreview = (onConfirm: () => void) => {
    const g = previewGuardRef.current;
    if (g.isScormPlayer || g.isReviewPlayer || g.isSandboxMode || !g.hasCourse || g.step !== 'preview') {
      onConfirm();
      return;
    }
    leavePreviewConfirmRef.current = onConfirm;
    setLeavePreviewOpen(true);
  };

  // ── Sandbox demo launcher (shared by menu + deep links) ───────────────────
  launchSandboxDemoRef.current = (demo: SandboxDemo, pushUrl = true) => {
    setActiveDraftId(null);
    setShowPlayerProperties(false);
    if (demo === 'settings') {
      setCourseTitle('Advanced Workplace Communication');
      setCourseDescription('A comprehensive eLearning course covering modern workplace communication strategies.');
      setLearningObjectives([{ terminalObjective: 'Given a workplace scenario, the learner will identify the communication strategy that best supports effective collaboration.', enablingObjectives: [] }]);
      setCourseType('standard'); setPreset('standard');
      setSettingsMode('defaults');
      setPreviewModalViewMode('desktop');
      setMobileDesignDemo(false);
      setViewMode('desktop');
      setIsSandboxMode(true);
      setStep('details');
      if (pushUrl) navigateTo(ROUTES.sandboxSettings);
      return;
    }
    if (demo === 'designMobile') {
      setCourseTitle('Advanced Workplace Communication');
      setCourseDescription('A comprehensive eLearning course covering modern workplace communication strategies.');
      setPrompt('Advanced Workplace Communication');
      setLearningObjectives([{ terminalObjective: 'Given a workplace scenario, the learner will identify the communication strategy that best supports effective collaboration.', enablingObjectives: [] }]);
      setCourseType('standard'); setPreset('standard');
      setSettingsMode('session');
      setPreviewModalViewMode('mobile');
      setMobileDesignDemo(true);
      setViewMode('mobile');
      setIsSandboxMode(true);
      const dummyOutline = {
        title: DUMMY_COURSE.title,
        description: DUMMY_COURSE.description || '',
        learningObjectives: DUMMY_COURSE.learningObjectives || [],
        visualTheme: 'light',
        modules: DUMMY_COURSE.modules.map((m: any) => ({
          id: m.id,
          title: m.title,
          slides: (m.slides || []).map((s: any) => ({ id: s.id, type: s.type, title: s.title })),
        })),
      };
      setOutlineDraft(dummyOutline);
      setOutlineSourceFingerprint(foundationFingerprint({
        courseTitle: 'Advanced Workplace Communication',
        courseDescription: 'A comprehensive eLearning course covering modern workplace communication strategies.',
        prompt: 'Advanced Workplace Communication',
        learningObjectives: [{ terminalObjective: 'Given a workplace scenario, the learner will identify the communication strategy that best supports effective collaboration.', enablingObjectives: [] }],
        objectiveFormat,
        includeModuleTitleSlides,
        includeModuleOverviewSlides,
        includeSummarySlides,
        includeDiagrams,
      }));
      setStep('details');
      if (pushUrl) navigateTo(ROUTES.sandboxDesignMobile);
      return;
    }
    // development | mobile
    setCourse(DUMMY_COURSE); setOriginalCourse(DUMMY_COURSE);
    setCurrentSlideIndex(0); setQuizState({}); setTheme('light');
    setViewMode(demo === 'mobile' ? 'mobile' : 'desktop');
    setFloatingImagesMap({}); setSyntheticSlideOverrides({}); setCourseBg(null);
    setIsSandboxMode(true);
    setMobileDesignDemo(false);
    setImageMode('ai');
    setExamQuestions(DUMMY_EXAM_QUESTIONS); setExamConfig(DUMMY_COURSE.examConfig!);
    setExamPhase('idle'); setExamError(null); setIsGeneratingExam(false);
    setHighestVisitedIndex(0);
    setCompletedSlideIds(new Set());
    setCompletedModuleNumbers(new Set());
    setPlayerConfig(prev => ({ ...prev, playerResolution: '16:9' }));
    setNavigationMode(DUMMY_COURSE.navigationMode ?? 'free');
    setStep('preview');
    if (pushUrl) navigateTo(demo === 'mobile' ? ROUTES.sandboxMobile : ROUTES.sandboxDevelopment);
    setIsGeneratingImages(true);
    generateCourseCoverImage(DUMMY_COURSE.title, DUMMY_COURSE.description)
      .then((url) => {
        setCourse((prev: any) => prev ? { ...prev, coverImage: url } : prev);
        setOriginalCourse((prev: any) => prev ? { ...prev, coverImage: url } : prev);
        setCourseBg(url);
      })
      .catch((err) => {
        console.warn('[Demo] AI cover failed:', err);
        showDraftMessage('Demo cover image generation failed.');
      })
      .finally(() => setIsGeneratingImages(false));
  };

  const applyAuthenticatedPath = React.useCallback((target: string) => {
    const parsed = parseAppPath(target);

    // After login/signup → app dashboard
    if (parsed.kind === 'auth') {
      navigateTo(ROUTES.upload, true);
      setStep('home');
      return;
    }
    // Bare nexcourse.ai (/) → marketing landing (even when signed in)
    if (parsed.kind === 'marketing' && parsed.view === 'homepage') {
      setPublicView('homepage');
      setStep('marketing');
      navigateTo(ROUTES.home, true);
      return;
    }
    if (parsed.kind === 'marketing' && parsed.view !== 'pricing') {
      setPublicView(parsed.view);
      setStep('marketing');
      return;
    }
    if (target === '/' || target === '') {
      setPublicView('homepage');
      setStep('marketing');
      navigateTo(ROUTES.home, true);
      return;
    }
    if (parsed.kind === 'upload') {
      setStep('home');
      setActiveDraftId(null);
      setIsSandboxMode(false);
      setMobileDesignDemo(false);
      setShowPlayerProperties(false);
      setError(null);
      setSourceMode('raw');
      setExtractedFileText('');
      setExtractQuality(null);
      setUploadedFile(null);
      setPendingUploadFile(null);
      setOutlineDraft(null);
      setOutlineSourceFingerprint(null);
      storyboardDecisionForFileRef.current = null;
      setStoryboardConfirmOpen(false);
      pendingStoryboardAnalysisRef.current = null;
      return;
    }
    if (parsed.kind === 'building') {
      // Progress route — same home step UI; idle visits bounce back to /upload via sync effect
      setStep('home');
      setActiveDraftId(null);
      setIsSandboxMode(false);
      setMobileDesignDemo(false);
      setShowPlayerProperties(false);
      setShowWelcomeTour(false);
      return;
    }
    if (parsed.kind === 'courseSettings') {
      setSettingsMode('defaults');
      setIsSandboxMode(false);
      setMobileDesignDemo(false);
      setActiveDraftId(null);
      setShowPlayerProperties(false);
      setError(null);
      setStep('details');
      return;
    }
    if (parsed.kind === 'courseReview') {
      setSettingsMode('session');
      setIsSandboxMode(false);
      setMobileDesignDemo(false);
      setShowPlayerProperties(false);
      setStep('details');
      return;
    }
    if (parsed.kind === 'courseDevelopment') {
      setShowPlayerProperties(false);
      setIsSandboxMode(false);
      setMobileDesignDemo(false);
      if (courseRef.current) setStep('preview');
      else { navigateTo(ROUTES.upload, true); setStep('home'); }
      return;
    }
    if (parsed.kind === 'myAccount') {
      setShowPlayerProperties(false);
      setStep('account');
      return;
    }
    if (parsed.kind === 'pricingAuthed' || (parsed.kind === 'marketing' && parsed.view === 'pricing')) {
      setShowPlayerProperties(false);
      setStep('pricing');
      return;
    }
    if (parsed.kind === 'playerProperties') {
      setShowPlayerProperties(false);
      const saved = loadPlayerProperties(user?.id);
      if (saved) {
        setPlayerConfig(saved);
        setNavigationMode(saved.navigationMode);
        setExamConfig(c => ({ ...c, presentationMode: saved.examPresentationMode }));
      }
      setStep('player-properties');
      return;
    }
    if (parsed.kind === 'design') {
      void (async () => {
        setIsLoadingDraft(false);
        showDraftMessage('Opening design draft…');
        try {
          const snap = await draftManager.loadDraftAsync(parsed.draftId);
          if (snap?.phase === 'design') {
            setActiveDraftId(parsed.draftId);
            setShowPlayerProperties(false);
            applyDesignSnapshot(snap);
            showDraftMessage('Design draft loaded ✓');
          } else {
            showDraftMessage('Design draft not found.');
            navigateTo(ROUTES.upload, true);
            setStep('home');
          }
        } catch (e: any) {
          showDraftMessage(e?.message || 'Design draft not found.');
          navigateTo(ROUTES.upload, true);
          setStep('home');
        }
      })();
      return;
    }
    if (parsed.kind === 'review') {
      return;
    }
    if (parsed.kind === 'preview') {
      void (async () => {
        setIsLoadingDraft(true);
        setDraftLoadProgress(4);
        setDraftLoadStatus('Fetching saved draft…');
        try {
          const snap = await draftManager.loadDraftAsync(parsed.draftId, (pct, phase) => {
            setDraftLoadProgress(Math.max(4, Math.round(pct * 0.35)));
            setDraftLoadStatus(
              phase === 'fetch' ? 'Fetching saved draft…'
              : phase === 'parse' ? 'Reading course data…'
              : phase === 'hydrate' ? 'Preparing course…'
              : 'Opening draft…'
            );
          });
          if (snap?.phase === 'preview' && snap.course?.modules?.length) {
            setActiveDraftId(parsed.draftId);
            await openPreviewFromSnapshot(parsed.draftId, snap);
          } else {
            showDraftMessage('Course draft not found.');
            navigateTo(ROUTES.upload, true);
            setStep('home');
          }
        } catch (e: any) {
          console.error('[Drafts] Deep-link open failed:', e);
          showDraftMessage(e?.message || 'Failed to open draft.');
          navigateTo(ROUTES.upload, true);
          setStep('home');
        } finally {
          setIsLoadingDraft(false);
        }
      })();
      return;
    }
    if (parsed.kind === 'sandbox') {
      if (!isAdmin) {
        navigateTo(ROUTES.upload, true);
        setStep('home');
        return;
      }
      launchSandboxDemo(parsed.demo, false);
      return;
    }
    if (parsed.kind === 'payment') {
      setStep(parsed.outcome === 'success' ? 'payment-success' : 'payment-cancel');
      navigateTo(ROUTES.upload, true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftManager, isAdmin]);

  const pathBootstrappedForUser = React.useRef<string | null>(null);

  // ── Deep-link restore (auth + protected paths) ─────────────────────────────
  useEffect(() => {
    if (isScormPlayer || isReviewPlayer || authLoading || passwordRecovery) return;
    const path = window.location.pathname;

    if (!user) {
      pathBootstrappedForUser.current = null;
      captureTeamInviteFromLocation();
      if (isProtectedPath(path)) {
        stashReturnTo(path);
        setPublicView('auth');
        setAuthInitialMode('login');
        navigateTo(ROUTES.login, true);
        return;
      }
      const parsed = parseAppPath(path);
      if (parsed.kind === 'marketing') setPublicView(parsed.view === 'homepage' ? 'homepage' : parsed.view);
      else if (parsed.kind === 'auth') {
        setPublicView('auth');
        setAuthInitialMode(parsed.mode);
      } else if (parsed.kind === 'payment') {
        setStep(parsed.outcome === 'success' ? 'payment-success' : 'payment-cancel');
        navigateTo(ROUTES.home, true);
      }
      return;
    }

    // Authenticated bootstrap once per user session (honor returnTo after login)
    captureTeamInviteFromLocation();
    if (pathBootstrappedForUser.current === user.id) {
      // Already in-app: clicking an invite link must still open My Account.
      if (parseAppPath(path).kind === 'myAccount') applyAuthenticatedPath(path);
      return;
    }
    pathBootstrappedForUser.current = user.id;
    const invite = peekTeamInvite();
    const returnTo = consumeReturnTo();
    const target = invite ? myAccountInvitePath(invite) : (returnTo || path);
    if (invite || returnTo) navigateTo(target, true);
    applyAuthenticatedPath(target);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, isScormPlayer, isReviewPlayer, isAdmin, passwordRecovery]);

  // Keep URL in sync with major authenticated steps
  useEffect(() => {
    if (!user || isScormPlayer || isReviewPlayer) return;
    const path = window.location.pathname;
    if (path.startsWith('/sandbox/') || path.startsWith('/review/')) return;

    if (step === 'marketing') {
      if (publicView === 'homepage' && path !== ROUTES.home) navigateTo(ROUTES.home, true);
      else if (publicView === 'methodology' && path !== ROUTES.methodology) navigateTo(ROUTES.methodology, true);
      else if (publicView === 'pricing' && path !== ROUTES.pricing) navigateTo(ROUTES.pricing, true);
      else if (publicView === 'examples' && path !== ROUTES.examples) navigateTo(ROUTES.examples, true);
      else if (publicView === 'terms' && path !== ROUTES.terms) navigateTo(ROUTES.terms, true);
      else if (publicView === 'privacy' && path !== ROUTES.privacy) navigateTo(ROUTES.privacy, true);
      else if (publicView === 'report-a-bug' && path !== ROUTES.reportBug) navigateTo(ROUTES.reportBug, true);
      return;
    }
    // /upload vs /Building for step===home is handled in a later effect (needs analyze/generate flags)
    if (step === 'home') return;
    else if (step === 'details' && !isSandboxMode) {
      if (settingsMode === 'defaults') {
        if (path !== ROUTES.courseSettings) navigateTo(ROUTES.courseSettings, true);
      } else if (activeDraftId && !path.startsWith('/design/')) {
        navigateTo(ROUTES.design(activeDraftId), true);
      } else if (!activeDraftId && path !== ROUTES.courseReview && !path.startsWith('/design/')) {
        navigateTo(ROUTES.courseReview, true);
      }
    } else if (step === 'account' && path !== ROUTES.myAccount) {
      captureTeamInviteFromLocation();
      const invite = peekTeamInvite();
      navigateTo(invite ? myAccountInvitePath(invite) : ROUTES.myAccount, true);
    }
    else if (step === 'pricing' && path !== ROUTES.pricing) navigateTo(ROUTES.pricing, true);
    else if (step === 'player-properties' && path !== ROUTES.playerProperties) {
      navigateTo(ROUTES.playerProperties, true);
    } else if (step === 'preview' && !isSandboxMode) {
      if (activeDraftId && !path.startsWith('/preview/')) navigateTo(ROUTES.preview(activeDraftId), true);
      else if (!activeDraftId && path !== ROUTES.courseDevelopment && !path.startsWith('/preview/')) {
        navigateTo(ROUTES.courseDevelopment, true);
      }
    }
  }, [step, user, isScormPlayer, isReviewPlayer, isSandboxMode, activeDraftId, publicView, settingsMode]);

  // ── Browser back / forward ────────────────────────────────────────────────
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (!user) {
        if (isProtectedPath(path)) {
          stashReturnTo(path);
          setPublicView('auth');
          setAuthInitialMode('login');
          navigateTo(ROUTES.login, true);
          return;
        }
        const parsed = parseAppPath(path);
        if (parsed.kind === 'marketing') { setPublicView(parsed.view === 'homepage' ? 'homepage' : parsed.view); window.scrollTo(0, 0); }
        else if (parsed.kind === 'auth') { setPublicView('auth'); setAuthInitialMode(parsed.mode); }
        else setPublicView('homepage');
        return;
      }
      const g = previewGuardRef.current;
      if (g.step === 'preview' && g.hasCourse && !g.isScormPlayer && !g.isReviewPlayer && !g.isSandboxMode) {
        const parsed = parseAppPath(path);
        const stillPreview = parsed.kind === 'preview' || parsed.kind === 'courseDevelopment' || parsed.kind === 'review';
        if (!stillPreview) {
          const restore = g.activeDraftId ? ROUTES.preview(g.activeDraftId) : ROUTES.courseDevelopment;
          navigateTo(restore, true);
          leavePreviewConfirmRef.current = () => applyAuthenticatedPath(path);
          setLeavePreviewOpen(true);
          return;
        }
      }
      applyAuthenticatedPath(path);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, applyAuthenticatedPath]);

  // Scenario slide completion gate (unlocks Next button)
  const [scenarioCompleted, setScenarioCompleted] = useState(false);
  // Scenario builder config (feeds AI generation)
  const [scenarioConfig, setScenarioConfig] = useState<ScenarioConfig>(DEFAULT_SCENARIO_CONFIG);
  // AI Edit Drawer for scenario / game-template slides
  const [showAIEditDrawer, setShowAIEditDrawer] = useState(false);
  // Sandbox outline (derived from DUMMY_COURSE for outline step)
  const [sandboxOutline, setSandboxOutline] = useState<any>(null);
  // Theme dropdown in preview top bar
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  // Original course snapshot for Reset Layout
  const [originalCourse, setOriginalCourse] = useState<any>(
    () => (isScormPlayer ? (window as any).__COURSE_DATA__ : null)
  );
  // Per-slide floating images map: slideId -> FloatingImage[]
  const [floatingImagesMap, setFloatingImagesMap] = useState<Record<string, FloatingImage[]>>(() => {
    if (scormRt.floatingImagesMap && typeof scormRt.floatingImagesMap === 'object') {
      return scormRt.floatingImagesMap;
    }
    return isScormPlayer && (window as any).__COURSE_DATA__
      ? floatingMapFromCourse((window as any).__COURSE_DATA__)
      : {};
  });
  // Edits to synthetic slides (module-overview, etc.) that don't live in course.modules
  const [syntheticSlideOverrides, setSyntheticSlideOverrides] = useState<Record<string, {content?: string; voiceOverText?: string}>>(
    () => (scormRt.syntheticSlideOverrides && typeof scormRt.syntheticSlideOverrides === 'object')
      ? scormRt.syntheticSlideOverrides
      : {}
  );
  // Audio URLs for synthetic slides (cover, player-tour, module-overviews) keyed by slide id
  const [syntheticAudioMap, setSyntheticAudioMap] = useState<Record<string, string>>(
    () => (scormRt.syntheticAudioMap && typeof scormRt.syntheticAudioMap === 'object')
      ? scormRt.syntheticAudioMap
      : {}
  );
  syntheticAudioMapRef.current = syntheticAudioMap;
  // Closed captions toggle
  const [showCC, setShowCC] = useState(false);


  // ── Undo history (max 20 snapshots) ─────────────────────────────────────────
  const MAX_UNDO = 20;
  type UndoSnapshot = {
    course: any;
    floatingImagesMap: Record<string, FloatingImage[]>;
    courseBg: string | null;
    syntheticSlideOverrides: Record<string, any>;
    learningObjectives: (string | TerminalObjectiveGroup)[];
  };
  const [undoHistory, setUndoHistory] = useState<UndoSnapshot[]>([]);
  // Call before any user-triggered mutation to save current state
  const pushUndo = () => {
    setUndoHistory(prev => [
      ...prev.slice(-(MAX_UNDO - 1)),
      {
        course: JSON.parse(JSON.stringify(course)),
        floatingImagesMap: JSON.parse(JSON.stringify(floatingImagesMap)),
        courseBg,
        syntheticSlideOverrides: JSON.parse(JSON.stringify(syntheticSlideOverrides)),
        learningObjectives: JSON.parse(JSON.stringify(learningObjectives)),
      },
    ]);
  };
  const handleUndo = () => {
    setUndoHistory(prev => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setCourse(last.course);
      setFloatingImagesMap(last.floatingImagesMap);
      setCourseBg(last.courseBg);
      setSyntheticSlideOverrides(last.syntheticSlideOverrides || {});
      if (Array.isArray(last.learningObjectives)) setLearningObjectives(last.learningObjectives);
      return prev.slice(0, -1);
    });
  };

  // Course Details State
  const [pathway] = useState<'corporate'>('corporate');
  const [preset, setPreset] = useState<'quick' | 'standard' | 'comprehensive'>('standard');
  const [courseType, setCourseType] = useState<CourseType>('standard');
  const [courseDescription, setCourseDescription] = useState('');
  const [learningObjectives, setLearningObjectives] = useState<(string | TerminalObjectiveGroup)[]>(
    () => (Array.isArray(scormRt.learningObjectives) && scormRt.learningObjectives.length)
      ? scormRt.learningObjectives
      : [{ terminalObjective: '', enablingObjectives: [''] }]
  );
  const [objectiveFormat, setObjectiveFormat] = useState<string>(DEFAULT_COURSE_SETTINGS.objectiveFormat);
  const [slideCount, setSlideCount] = useState(DEFAULT_COURSE_SETTINGS.slideCount);
  const [interactionTypes, setInteractionTypes] = useState<string[]>([...DEFAULT_COURSE_SETTINGS.interactionTypes]);
  const [gameTemplateIds, setGameTemplateIds] = useState<string[]>([]);
  // Build mode: 'course' = full course builder, 'game' = standalone game mode
  const [buildMode, setBuildMode] = useState<'course' | 'game' | 'workflow'>('course');
  const [selectedGameType, setSelectedGameType] = useState<GameTemplateType>('jeopardy');
  const [extractedFileText, setExtractedFileText] = useState<string>('');
  const [sourceMode, setSourceMode] = useState<SourceMode>('raw');
  const [storyboardConfirmOpen, setStoryboardConfirmOpen] = useState(false);
  const storyboardDecisionForFileRef = useRef<string | null>(null);
  const pendingStoryboardAnalysisRef = useRef<{
    file: File;
    text: string;
    path?: UploadPathChoice | 'game';
    settingsOverride?: SavedCourseSettings | null;
  } | null>(null);
  const fileSourceConfig = (mode: SourceMode = sourceMode, text: string = extractedFileText) =>
    fileSourceConfigFromExtract(mode, text);
  const [voiceOverEnabled, setVoiceOverEnabled] = useState(
    () => typeof scormRt.voiceOverEnabled === 'boolean'
      ? scormRt.voiceOverEnabled
      : DEFAULT_COURSE_SETTINGS.voiceOverEnabled
  );

  // Phones and desktop 16:9/4:3: JS scale-to-fit (HDMI scale-up included).
  // Measure an empty overlay; keep a full-size in-flow host so the stage cannot
  // collapse. Never toggle flex-fill vs transform. Desktop Mobile bezel is separate.
  const measureScaleToFit =
    step === 'preview' &&
    playerConfig?.playerResolution !== 'full' &&
    (isScormPlayer || isReviewPlayer || isPhoneViewport || viewMode === 'desktop');
  const scaler = useScaleToFit(
    playerConfig?.playerResolution ?? '16:9',
    measureScaleToFit
  );
  const useScaleTransform = measureScaleToFit;
  /** Phones dock PlayerBar outside the CSS-scaled frame. Desktop keeps it inside. */
  const dockPlayerBarOutside = isPhoneViewport;
  const themeStageBg =
    theme === 'light' ? 'bg-white' : theme === 'unified' ? 'bg-indigo-950' : 'bg-slate-900';
  const [ttsVoice, setTtsVoice] = useState<string>(DEFAULT_COURSE_SETTINGS.ttsVoice);
  // Creator/free: Alloy only — clamp if plan can't use other voices
  React.useEffect(() => {
    if (!canUseAllVoices(userPlan) && ttsVoice !== 'alloy') {
      setTtsVoice('alloy');
    }
  }, [userPlan, ttsVoice]);
  // Per-slide TTS regeneration state
  const [regenSlideId, setRegenSlideId] = useState<string | null>(null);
  // Voice preview state
  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);
  const voicePreviewCache = useRef<Map<string, string>>(new Map());
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const previewVoice = async (voiceId: string) => {
    if (previewingVoice) return; // already loading one
    // Stop any currently playing preview
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    // Use cache if available
    if (voicePreviewCache.current.has(voiceId)) {
      const audio = new Audio(voicePreviewCache.current.get(voiceId)!);
      previewAudioRef.current = audio;
      audio.play().catch(() => {});
      return;
    }
    setPreviewingVoice(voiceId);
    try {
      const { generateSlideTTS } = await import('./services/ttsService');
      const sampleText = `Hello! I'm ${voiceId.charAt(0).toUpperCase() + voiceId.slice(1)}, and I'll be your narrator for this course.`;
      const blobUrl = await generateSlideTTS(sampleText, { voice: voiceId as any });
      voicePreviewCache.current.set(voiceId, blobUrl);
      const audio = new Audio(blobUrl);
      previewAudioRef.current = audio;
      audio.play().catch(() => {});
    } catch (err: any) {
      console.warn('[Voice Preview]', err.message);
    } finally {
      setPreviewingVoice(null);
    }
  };
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(true);
  // Module Overview (1.1, 2.1, …): synthetic objectives accordion after Module Title.
  // On by default — Course Settings → Objectives → Structure Components.
  const [includeModuleOverviewSlides, setIncludeModuleOverviewSlides] = useState(
    () => typeof scormRt.includeModuleOverviewSlides === 'boolean'
      ? scormRt.includeModuleOverviewSlides
      : isScormPlayer ? false : DEFAULT_COURSE_SETTINGS.includeModuleOverviewSlides
  );
  const [includeSummarySlides, setIncludeSummarySlides] = useState(
    () => typeof scormRt.includeSummarySlides === 'boolean'
      ? scormRt.includeSummarySlides
      : DEFAULT_COURSE_SETTINGS.includeSummarySlides
  );
  const [includeDiagrams, setIncludeDiagrams] = useState(
    () => DEFAULT_COURSE_SETTINGS.includeDiagrams !== false
  );
  const [includeModuleTitleSlides, setIncludeModuleTitleSlides] = useState(
    () => typeof scormRt.includeModuleTitleSlides === 'boolean'
      ? scormRt.includeModuleTitleSlides
      : DEFAULT_COURSE_SETTINGS.includeModuleTitleSlides
  );
  const [imageMode, setImageMode] = useState<CourseImageMode>(
    () => normalizeImageMode(scormRt.imageMode ?? DEFAULT_COURSE_SETTINGS.imageMode)
  );
  const [imagePlaceholders, setImagePlaceholders] = useState(
    () => resolveImagePlaceholders(scormRt.imagePlaceholders ?? DEFAULT_COURSE_SETTINGS.imagePlaceholders)
  );
  const imagePlaceholdersOn = resolveImagePlaceholders(
    isLearnerPlayer ? (course?.imagePlaceholders ?? imagePlaceholders) : imagePlaceholders
  );
  /** When Hotspot is on but Multimedia AI/source are off, still AI-generate hotspot backdrops */
  const [hotspotGenerateBackdrop, setHotspotGenerateBackdrop] = useState(
    !!DEFAULT_COURSE_SETTINGS.hotspotGenerateBackdrop
  );
  const [verticalTabSkin, setVerticalTabSkin] = useState<'default' | 'blocks'>(
    () => resolveVerticalTabSkin(scormRt.verticalTabSkin ?? DEFAULT_COURSE_SETTINGS.verticalTabSkin)
  );
  const [verticalTabColorMode, setVerticalTabColorMode] = useState(
    () => resolveVerticalTabColorMode(scormRt.verticalTabColorMode ?? DEFAULT_COURSE_SETTINGS.verticalTabColorMode)
  );
  const [verticalTabUnifyColor, setVerticalTabUnifyColor] = useState(
    () => resolveHexColor(scormRt.verticalTabUnifyColor ?? DEFAULT_COURSE_SETTINGS.verticalTabUnifyColor, TAB_ACCENT_HEX[0])
  );
  const [verticalTabWellColor, setVerticalTabWellColor] = useState(
    () => resolveBlocksWellColor(scormRt.verticalTabWellColor ?? DEFAULT_COURSE_SETTINGS.verticalTabWellColor)
  );
  const [processSkin, setProcessSkin] = useState<'default' | 'blocks'>(
    () => resolveProcessSkin(scormRt.processSkin ?? DEFAULT_COURSE_SETTINGS.processSkin)
  );
  const [processShowStepLabels, setProcessShowStepLabels] = useState(
    () => typeof scormRt.processShowStepLabels === 'boolean'
      ? scormRt.processShowStepLabels
      : resolveProcessStepLabels(DEFAULT_COURSE_SETTINGS.processShowStepLabels)
  );
  /** Per-tab narration override while on a tabbed slide (cleared on slide change) */
  const [activeTabAudioUrl, setActiveTabAudioUrl] = useState<string | null>(null);
  /** Per-tab CC script paired with activeTabAudioUrl (null = use slide-level voiceOverText) */
  const [activeTabNarrationText, setActiveTabNarrationText] = useState<string | null>(null);
  /** Active content tab id for tab-scoped floating images (null = intro / non-tab slide) */
  const [activeTabForImages, setActiveTabForImages] = useState<string | null>(null);
  /** Tab id under the pointer while dragging a floating image */
  const [dragOverTabId, setDragOverTabId] = useState<string | null>(null);
  const [generatedCourseTitle, setGeneratedCourseTitle] = useState('');
  const [qcFocusSlideId, setQcFocusSlideId] = useState<string | null>(null);

  // Mastery Quiz state
  const [examConfig, setExamConfig] = useState<ExamConfig>(() => {
    const extra = scormRt.examConfig || (typeof window !== 'undefined' ? (window as any).__EXAM_CONFIG__ : null);
    return extra && typeof extra === 'object'
      ? { ...DEFAULT_COURSE_SETTINGS.examConfig, ...extra }
      : { ...DEFAULT_COURSE_SETTINGS.examConfig };
  });
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>(() => {
    const fromRt = Array.isArray(scormRt.examQuestions) ? scormRt.examQuestions : [];
    const fromCourse = Array.isArray((typeof window !== 'undefined' ? (window as any).__COURSE_DATA__?.examQuestions : null))
      ? (window as any).__COURSE_DATA__.examQuestions
      : [];
    return fromRt.length ? fromRt : fromCourse;
  });
  const [examPhase, setExamPhase] = useState<'idle' | 'active' | 'complete'>('idle');
  const [examError, setExamError] = useState<string | null>(null);
  const [examSession, setExamSession] = useState<ExamSessionState>({
    questions: [],
    answers: {},
    currentQuestionIdx: 0,
    submitted: false,
    score: null,
    passed: null,
  });
  const [isGeneratingExam, setIsGeneratingExam] = useState(false);
  /** In-flight mastery quiz generation — Begin Quiz awaits this instead of starting a new job */
  const examGenPromiseRef = useRef<Promise<ExamQuestion[]> | null>(null);

  // Navigation restriction state
  const [navigationMode, setNavigationMode] = useState<NavigationMode>(
    () => (scormRt.navigationMode || scormRt.playerConfig?.navigationMode || DEFAULT_COURSE_SETTINGS.navigationMode) as NavigationMode
  );
  const [requireInteractionsComplete, setRequireInteractionsComplete] = useState(
    () => typeof scormRt.requireInteractionsComplete === 'boolean'
      ? scormRt.requireInteractionsComplete
      : DEFAULT_COURSE_SETTINGS.requireInteractionsComplete
  );
  const [highestVisitedIndex, setHighestVisitedIndex] = useState(0);
  /** Per-slide set of explored interaction item ids (for requireInteractionsComplete) */
  const [exploredBySlide, setExploredBySlide] = useState<Record<string, string[]>>({});
  /** Slides the learner already left via Next — revisits skip the interaction gate. */
  const [completedSlideIds, setCompletedSlideIds] = useState<Set<string>>(() => new Set());
  const [completedModuleNumbers, setCompletedModuleNumbers] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    if (!isReviewPlayer) return;
    const parsed = parseAppPath(window.location.pathname);
    if (parsed.kind !== 'review') return;
    let cancelled = false;
    (async () => {
      try {
        const { snapshot } = await fetchReviewSnapshot(parsed.token);
        if (cancelled) return;
        const cfg = snapshot.playerConfig || defaultPlayerConfig;
        setPlayerConfig(cfg);
        setTheme((snapshot.theme as any) || 'light');
        setNavigationMode((snapshot.navigationMode || cfg.navigationMode || 'free') as NavigationMode);
        setRequireInteractionsComplete(!!snapshot.requireInteractionsComplete);
        if (Array.isArray(snapshot.learningObjectives) && snapshot.learningObjectives.length) {
          setLearningObjectives(snapshot.learningObjectives);
        }
        if (snapshot.syntheticSlideOverrides && typeof snapshot.syntheticSlideOverrides === 'object') {
          setSyntheticSlideOverrides(snapshot.syntheticSlideOverrides);
        }
        setSyntheticAudioMap(snapshot.syntheticAudioMap || {});
        setVoiceOverEnabled(!!snapshot.voiceOverEnabled);
        if (typeof snapshot.includeModuleOverviewSlides === 'boolean') {
          setIncludeModuleOverviewSlides(snapshot.includeModuleOverviewSlides);
        }
        if (typeof snapshot.includeModuleTitleSlides === 'boolean') {
          setIncludeModuleTitleSlides(snapshot.includeModuleTitleSlides);
        }
        if (typeof snapshot.includeSummarySlides === 'boolean') {
          setIncludeSummarySlides(snapshot.includeSummarySlides);
        }
        if (typeof snapshot.includeDiagrams === 'boolean') {
          setIncludeDiagrams(snapshot.includeDiagrams);
        }
        if (snapshot.imageMode) setImageMode(normalizeImageMode(snapshot.imageMode));
        if (typeof snapshot.imagePlaceholders === 'boolean') {
          setImagePlaceholders(snapshot.imagePlaceholders);
        } else if (typeof snapshot.course?.imagePlaceholders === 'boolean') {
          setImagePlaceholders(snapshot.course.imagePlaceholders);
        }
        if (snapshot.processSkin) setProcessSkin(resolveProcessSkin(snapshot.processSkin));
        if (typeof snapshot.processShowStepLabels === 'boolean') {
          setProcessShowStepLabels(snapshot.processShowStepLabels);
        }
        if (snapshot.verticalTabSkin) setVerticalTabSkin(resolveVerticalTabSkin(snapshot.verticalTabSkin));
        if (snapshot.verticalTabColorMode) setVerticalTabColorMode(resolveVerticalTabColorMode(snapshot.verticalTabColorMode));
        if (typeof snapshot.verticalTabUnifyColor === 'string') setVerticalTabUnifyColor(snapshot.verticalTabUnifyColor);
        if (typeof snapshot.verticalTabWellColor === 'string') setVerticalTabWellColor(resolveBlocksWellColor(snapshot.verticalTabWellColor));
        const shell = snapshot.course;
        setCourse(shell);
        setOriginalCourse(shell);
        setFloatingImagesMap(
          snapshot.floatingImagesMap && typeof snapshot.floatingImagesMap === 'object'
            ? snapshot.floatingImagesMap
            : floatingMapFromCourse(shell)
        );
        if (shell?.coverImage) setCourseBg(shell.coverImage);
        const qs = (Array.isArray(snapshot.examQuestions) && snapshot.examQuestions)
          || (Array.isArray(shell?.examQuestions) && shell.examQuestions)
          || [];
        const examCfgForSanitize = snapshot.examConfig && typeof snapshot.examConfig === 'object'
          ? { ...examConfig, ...snapshot.examConfig }
          : examConfig;
        setExamQuestions(sanitizeMasteryExamQuestions(qs, shell, examCfgForSanitize));
        if (snapshot.examConfig && typeof snapshot.examConfig === 'object') {
          setExamConfig(prev => ({ ...prev, ...snapshot.examConfig }));
        }
        setExamError(null);
        setExamPhase('idle');
        setIsGeneratingExam(false);
        examGenPromiseRef.current = null;
        setCurrentSlideIndex(0);
        setHighestVisitedIndex(0);
    setCompletedSlideIds(new Set());
    setCompletedModuleNumbers(new Set());
        setQuizState({});
        setExploredBySlide({});
        setKcCheckedSlideIds(new Set());
        setIsSandboxMode(false);
        setMobileDesignDemo(false);
        setActiveDraftId(null);
        setShowPlayerProperties(false);
        setStep('preview');
        setReviewStatus('ready');
      } catch (e: any) {
        if (cancelled) return;
        setReviewError(e?.message || 'This review link has expired or was revoked.');
        setReviewStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [isReviewPlayer]);

  // Player defaults are loaded with Course Settings via account preferences (see effect below).
  useEffect(() => {
    if (!user?.id) playerDefaultsLoadedFor.current = null;
  }, [user?.id]);

  const markInteractionExplored = (slideId: string | undefined, itemId: string) => {
    if (!slideId || !itemId) return;
    setExploredBySlide(prev => {
      const cur = prev[slideId] || [];
      if (cur.includes(itemId)) return prev;
      return { ...prev, [slideId]: [...cur, itemId] };
    });
  };

  const normItemId = (raw: any, fallback: string) => {
    const s = raw != null ? String(raw).trim() : '';
    return s || fallback;
  };

  const expectedInteractionIds = (slide: any): string[] => {
    if (!slide) return [];
    const d = slide.data || {};
    const ix = slide.interactions?.[0] || {};
    if (slide.type === 'carousel-panel' || (slide.type === 'content' && contentPromisesCarousel(slide))) {
      const cards = ensureCarouselCards(slide).data?.cards || [];
      return cards.map((c: any, i: number) => normItemId(c.id, `card-${i}`));
    }
    switch (slide.type) {
      case 'hotspot':
        return (d.points || d.hotspots || ix.points || ix.hotspots || []).map((p: any, i: number) =>
          normItemId(p.id, `hs-${i}`)
        );
      case 'accordion':
      case 'click-reveal':
        return (d.items || ix.items || []).map((it: any, i: number) =>
          normItemId(it.id, slide.type === 'click-reveal' ? `cr-${i}` : `acc-${i}`)
        );
      case 'timeline':
        return (d.events || ix.events || []).map((ev: any, i: number) =>
          normItemId(ev.id, `ev-${i}`)
        );
      case 'tabbed-horizontal':
      case 'tabbed-vertical':
        return (d.tabs || d.items || ix.tabs || ix.items || []).map((t: any, i: number) =>
          normItemId(t.id, `tab-${i}`)
        );
      case 'flashcards':
        return (d.cards || ix.cards || []).map((c: any, i: number) =>
          normItemId(c.id, `fc-${i}`)
        );
      case 'choice-cards': {
        const cards = d.cards || d.items || ix.cards || ix.items || [];
        const mode = inferChoiceCardsMode({ ...d, cards });
        if (mode === 'explore') {
          return cards.map((c: any, i: number) => normItemId(c.id, `cc-${i}`));
        }
        return ['choice-cards-check'];
      }
      default:
        return [];
    }
  };

  // Player Audio/Refs
  const player = usePlayer();
  playerCtlRef.current = {
    pause: () => player.pause(),
    clearAudio: () => player.loadSlide('', null, null),
  };
  const { progress: ttsProgress, generateTTS, cancelTTS, resetTTS, clearTTSProgress } = useTTSGeneration();

  // Virtual exam slides appended after all content slides.
  // Module Title (module-cover) and Module Overview are injected per Course Settings.
  // In SCORM, packed zip flags win over React state (account/factory defaults).
  const showModuleTitleSlides = isScormPlayer && typeof packedRt.includeModuleTitleSlides === 'boolean'
    ? packedRt.includeModuleTitleSlides
    : includeModuleTitleSlides;
  const showModuleOverviewSlides = isScormPlayer && typeof packedRt.includeModuleOverviewSlides === 'boolean'
    ? packedRt.includeModuleOverviewSlides
    : includeModuleOverviewSlides;
  const contentSlides: Slide[] = course
    ? course.modules.flatMap((m: any, moduleIdx: number) => {
        const moduleObj = (learningObjectives as any)?.[moduleIdx] ?? null;
        const modNum = moduleIdx + 1;
        const cleanTitle = (m.title || `Module ${modNum}`).replace(/^Module\s+\d+\s*[—\-]\s*/i, '').trim();
        const synthetics: Slide[] = [];

        if (showModuleTitleSlides) {
          // Full-bleed Module Title — announces module number + name.
          const coverId = `__module-cover-${modNum}__`;
          const coverVo = `Module ${modNum}: ${cleanTitle}.${m.description ? ' ' + m.description : ''}`.trim();
          synthetics.push({
            id: coverId,
            title: m.title || `Module ${modNum}`,
            type: 'module-cover' as any,
            content: syntheticSlideOverrides[coverId]?.content ?? '',
            voiceOverText: syntheticSlideOverrides[coverId]?.voiceOverText ?? coverVo,
            voiceOverUrl: syntheticAudioMap[coverId] || undefined,
            // Title slides: no body OST — description is narration only
            _moduleNumber: modNum,
            _moduleTitle: m.title || `Module ${modNum}`,
          } as Slide);
        }

        if (showModuleOverviewSlides) {
          // Module Overview (e.g. 1.1, 2.1): objectives accordion after the title slide.
          // If the title slide is present, narration continues without re-announcing the name.
          const overviewId = `__module-overview-${modNum}__`;
          const overviewVo = showModuleTitleSlides
            ? `Let's revisit the objectives for this module.${m.description ? ' ' + m.description : ''}`.trim()
            : `Module ${modNum}: ${cleanTitle}. Let's revisit the objectives for this module.${m.description ? ' ' + m.description : ''}`.trim();
          synthetics.push({
            id: overviewId,
            title: `Module ${modNum} — Overview`,
            type: 'module-overview' as any,
            content: syntheticSlideOverrides[overviewId]?.content ?? (m.description || ''),
            voiceOverText: syntheticSlideOverrides[overviewId]?.voiceOverText ?? overviewVo,
            voiceOverUrl: syntheticAudioMap[overviewId] || undefined,
            _moduleNumber: modNum,
            _moduleTitle: m.title || `Module ${modNum}`,
            _objectives: moduleObj ? [moduleObj] : [],
          } as Slide);
        }

        return [...synthetics, ...(m.slides || []).filter((s: any) => {
          if (s?.type === 'game-template') return false;
          if (!showModuleOverviewSlides && (s?.type === 'module-overview' || String(s?.id || '').startsWith('__module-overview-'))) {
            return false;
          }
          return true;
        }).map((s: any) => ({
          ...s,
          _moduleNumber: s._moduleNumber || modNum,
          _moduleTitle: s._moduleTitle || m.title,
        }))];
      })
    : [];
  // Item 12: Title slides — OST is title only; description is narration/CC, not on-screen
  const coverDefaultVo = course ? defaultCoverNarration(course.title, course.description) : '';
  const coverSlide: Slide = course ? {
    id: '__cover__',
    title: course.title,
    type: 'cover' as any,
    content: syntheticSlideOverrides['__cover__']?.content ?? '',
    narration: syntheticSlideOverrides['__cover__']?.voiceOverText ?? coverDefaultVo,
    voiceOverText: syntheticSlideOverrides['__cover__']?.voiceOverText ?? coverDefaultVo,
    voiceOverUrl: syntheticAudioMap[COVER_SLIDE_ID] || undefined,
    // Only the AI/user cover — never stock photo archive (courseBg)
    coverImage: (course as any).coverImage || undefined,
    floatingMedia: (course as any).coverFloatingMedia,
  } as Slide : null as any;
  const closingVirtualSlide: Slide = {
    id: '__closing__',
    title: 'Thank You',
    type: 'closing' as any,
    content: '',
  } as Slide;
  const examVirtualSlides: Slide[] = examConfig.enabled && contentSlides.length > 0 ? [
    { id: '__exam-intro__',   title: 'Mastery Quiz',   type: 'exam-intro',   content: '' } as Slide,
    { id: '__mastery-exam__', title: 'Quiz Questions', type: 'mastery-exam', content: '' } as Slide,
    { id: '__exam-results__', title: 'Quiz Results',   type: 'exam-results', content: '' } as Slide,
    closingVirtualSlide,
  ] : [closingVirtualSlide];
  // Cover slide + 2 synthetic pre-content slides (Player Tour + Course Objectives)
  const playerTourDefaultVo = PLAYER_TOUR_NARRATION;
  const playerTourSlide: Slide = course ? {
    id: '__player-tour__',
    title: 'Player Navigation Guide',
    type: 'player-tour' as any,
    content: syntheticSlideOverrides['__player-tour__']?.content ?? '',
    narration: syntheticSlideOverrides['__player-tour__']?.voiceOverText ?? playerTourDefaultVo,
    voiceOverText: syntheticSlideOverrides['__player-tour__']?.voiceOverText ?? playerTourDefaultVo,
    voiceOverUrl: syntheticAudioMap['__player-tour__'] || undefined,
  } as Slide : null as any;
  const courseObjectivesDefaultVo = COURSE_OBJECTIVES_NARRATION;
  const courseObjectivesSlide: Slide = course ? {
    id: '__course-objectives__',
    title: 'Course Objectives',
    type: 'course-objectives' as any,
    content: syntheticSlideOverrides['__course-objectives__']?.content
      ?? syntheticSlideOverrides['__objectives__']?.content
      ?? '',
    voiceOverText: syntheticSlideOverrides['__course-objectives__']?.voiceOverText
      ?? syntheticSlideOverrides['__objectives__']?.voiceOverText
      ?? courseObjectivesDefaultVo,
    voiceOverUrl: syntheticAudioMap['__course-objectives__'] || undefined,
    _objectives: learningObjectives || [],
  } as Slide : null as any;
  const hubMode = isHubNavigation(navigationMode);
  const hubDefaultVo = HUB_MENU_NARRATION;
  const hubMenuSlide: Slide | null = course && hubMode ? {
    id: HUB_SLIDE_ID,
    title: 'Main Menu',
    type: HUB_SLIDE_TYPE as any,
    content: '',
    voiceOverText: syntheticSlideOverrides[HUB_SLIDE_ID]?.voiceOverText ?? hubDefaultVo,
    voiceOverUrl: syntheticAudioMap[HUB_SLIDE_ID] || undefined,
  } as Slide : null;
  const PRE_CONTENT = hubMode ? 4 : 3;
  const allSlides: Slide[] = course ? [
    coverSlide,
    playerTourSlide,
    courseObjectivesSlide,
    ...(hubMenuSlide ? [hubMenuSlide] : []),
    ...contentSlides,
    ...examVirtualSlides,
  ] : [];
  const currentModuleNumber = React.useMemo(() => {
    const tagged = moduleNumberForSlide(allSlides[currentSlideIndex] as any);
    if (tagged) return tagged;
    let mod = 0;
    for (let i = 0; i <= currentSlideIndex; i++) {
      const n = moduleNumberForSlide(allSlides[i] as any);
      if (n) mod = n;
    }
    return mod;
  }, [allSlides, currentSlideIndex]);

  const slideAccentColor = React.useMemo(() => {
    if ((playerConfig as any).accentMode === 'global') {
      return (playerConfig as any).globalAccentColor || '#4f46e5';
    }
    return MODULE_COLORS[(currentModuleNumber - 1) % MODULE_COLORS.length] || '#4f46e5';
  }, [playerConfig, currentModuleNumber]);

    const examIntroIndex   = contentSlides.length + PRE_CONTENT;
  const examQIndex       = contentSlides.length + PRE_CONTENT + 1;
  const examResultsIndex = contentSlides.length + PRE_CONTENT + 2;
  const currentSlide = allSlides[currentSlideIndex];
  const FULL_BLEED_TYPES = ['cover', 'title', 'module-cover', 'closing', 'key-takeaways', 'player-tour', 'course-objectives', 'module-overview', 'hub-menu', 'mastery-exam', 'exam-intro', 'exam-results'];
  const isFullBleed = FULL_BLEED_TYPES.includes(currentSlide?.type as string);
  const showContentPanel = !isFullBleed && !!currentSlide?.backgroundImage && currentSlide?.backgroundPanel !== false;

  React.useEffect(() => {
    if (!pendingSlideFocusId) return;
    const i = allSlides.findIndex(s => slidesMatchId(s?.id, pendingSlideFocusId));
    if (i >= 0) {
      setCurrentSlideIndex(i);
      setPendingSlideFocusId(null);
    }
  }, [allSlides, pendingSlideFocusId]);

  const KNOWLEDGE_CHECK_TYPES = new Set([
    'matching', 'sorting', 'drop-targets', 'quiz', 'multiple-choice',
    'multiple-answers', 'true-false', 'knowledge-check', 'multiple-answer',
  ]);

  const markKcChecked = (slideId?: string) => {
    if (!slideId) return;
    setKcCheckedSlideIds(prev => {
      if (prev.has(slideId)) return prev;
      const next = new Set(prev);
      next.add(slideId);
      return next;
    });
  };

  const isKnowledgeCheckSlide = (slide?: Slide | null) =>
    !!slide && KNOWLEDGE_CHECK_TYPES.has(slide.type as string);

  const isKcCheckSatisfied = (): boolean => {
    if (navigationMode === 'free') return true;
    if (!currentSlide || !isKnowledgeCheckSlide(currentSlide)) return true;
    return kcCheckedSlideIds.has(currentSlide.id);
  };

  const modulesComplete = allContentModulesComplete(course?.modules?.length || 0, completedModuleNumbers);
  const hubQuizLocked = hubMode && examConfig.enabled && !modulesComplete;

  const isCurrentSlideInteractionsComplete = (): boolean => {
    if (!currentSlide) return true;
    return isSlideInteractionGateOpen({
      requireInteractionsComplete,
      navigationMode,
      expectedIds: expectedInteractionIds(currentSlide),
      exploredIds: exploredBySlide[currentSlide.id] || [],
      slideCompleted: completedSlideIds.has(currentSlide.id),
    });
  };

  const interactionProgressLabel = (() => {
    if (hubMode && isHubMenuSlide(currentSlide) && hubQuizLocked) {
      return 'Complete every module to unlock the quiz';
    }
    if (navigationMode !== 'free' && currentSlide && isKnowledgeCheckSlide(currentSlide) && !kcCheckedSlideIds.has(currentSlide.id)) {
      return 'Check your answers to continue';
    }
    if (!requireInteractionsComplete || navigationMode === 'free' || !currentSlide) return null;
    if (completedSlideIds.has(currentSlide.id)) return null;
    const expected = expectedInteractionIds(currentSlide);
    if (expected.length === 0) return null;
    const explored = new Set(exploredBySlide[currentSlide.id] || []);
    const done = expected.filter(id => explored.has(id)).length;
    if (done >= expected.length) return null;
    return `Explore all parts to continue (${done}/${expected.length})`;
  })();

  /** TOC-aligned slide refs (1.1 = overview when enabled, then content slides) */
  const tocRefBySlideId = React.useMemo(() => tocRefMapFirstWins(allSlides), [allSlides]);

  const qcReportWithTocRefs = React.useMemo(() => {
    if (!qcReport) return null;
    return {
      ...qcReport,
      issues: qcReport.issues.map(i => ({
        ...i,
        slideRef: tocRefBySlideId.get(i.slideId) || i.slideRef,
      })),
    };
  }, [qcReport, tocRefBySlideId]);

  const canNavigateTo = (targetIdx: number): boolean => {
    const target = allSlides[targetIdx];
    const examTarget = examNavTargetFromSlide(target);
    if (hubMode && examTarget === 'exam-intro' && !modulesComplete) return false;
    if (hubMode && examTarget === 'mastery-exam' && !modulesComplete) return false;
    if (!examNavigationAllowed({ examPhase, isLearner: isLearnerPlayer, target: examTarget })) return false;
    if (examTarget !== 'content' && examTarget !== 'hub') return true;
    if (isHubMenuSlide(target)) return true;
    switch (navigationMode) {
      case 'free':       return true;
      case 'linear':     return false;
      case 'restricted': return targetIdx <= highestVisitedIndex;
      case 'hub': {
        if (isFirstSlideOfModule(allSlides as any, targetIdx)) return true;
        const n = moduleNumberForSlide(target as any);
        if (n && completedModuleNumbers.has(n)) return true;
        if (target?.id && completedSlideIds.has(target.id)) return true;
        return targetIdx <= highestVisitedIndex;
      }
      default:           return true;
    }
  };

  const markSlideCompleted = (slideId?: string) => {
    if (!slideId) return;
    setCompletedSlideIds(prev => {
      if (prev.has(slideId)) return prev;
      const next = new Set(prev);
      next.add(slideId);
      return next;
    });
  };

  const markModuleCompleted = (moduleNumber: number) => {
    if (!moduleNumber) return;
    const range = moduleIndexRange(allSlides as any, moduleNumber);
    setCompletedModuleNumbers(prev => {
      if (prev.has(moduleNumber)) return prev;
      const next = new Set(prev);
      next.add(moduleNumber);
      return next;
    });
    if (!range) return;
    setCompletedSlideIds(prev => {
      const next = new Set(prev);
      for (let i = range.start; i <= range.end; i++) {
        const id = allSlides[i]?.id;
        if (id) next.add(id);
      }
      return next;
    });
  };

  const handleNext = () => {
    if (!isKcCheckSatisfied()) return;
    if (!isCurrentSlideInteractionsComplete()) return;
    if (hubMode && isHubMenuSlide(currentSlide) && hubQuizLocked) return;
    markSlideCompleted(currentSlide?.id);
    if (hubMode && isHubMenuSlide(currentSlide)) {
      const dest = examConfig.enabled ? examIntroIndex : Math.max(0, allSlides.length - 1);
      setHighestVisitedIndex(prev => Math.max(prev, dest));
      setCurrentSlideIndex(dest);
      return;
    }
    const next = nextIndexAfterSlide(allSlides as any, currentSlideIndex, hubMode);
    if (hubMode && next === hubSlideIndex(allSlides as any)) {
      const n = moduleNumberForSlide(currentSlide as any);
      if (n) markModuleCompleted(n);
    }
    setHighestVisitedIndex(prev => Math.max(prev, next));
    setCurrentSlideIndex(next);
  };

  const handlePrev = () => {
    setCurrentSlideIndex(prev => previousAllowedIndex(prev, canNavigateTo));
  };

  const handleAuthorExitQuiz = () => {
    setExamPhase('idle');
    const dest = Math.max(0, examIntroIndex > 0 ? examIntroIndex - 1 : 0);
    setCurrentSlideIndex(dest);
  };

  // Orientation / compact-viewport listener
  useEffect(() => {
    const coarseMq = window.matchMedia('(pointer: coarse)');
    const check = () => {
      const w = window.visualViewport?.width ?? window.innerWidth;
      const h = window.visualViewport?.height ?? window.innerHeight;
      setIsPortrait(w < 768 && h > w);
      setIsCompactViewport(Math.min(w, h) < 520);
      setIsCoarsePointer(coarseMq.matches);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    window.visualViewport?.addEventListener('resize', check);
    coarseMq.addEventListener?.('change', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
      window.visualViewport?.removeEventListener('resize', check);
      coarseMq.removeEventListener?.('change', check);
    };
  }, []);

  // Touch-swipe refs for the course player (swipe left = next, swipe right = prev)
  const playerTouchStartX = useRef(0);
  const playerTouchStartY = useRef(0);
  const handlePlayerTouchStart = (e: React.TouchEvent) => {
    playerTouchStartX.current = e.touches[0].clientX;
    playerTouchStartY.current = e.touches[0].clientY;
  };
  const handlePlayerTouchEnd = (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - playerTouchStartX.current;
    const dy = e.changedTouches[0].clientY - playerTouchStartY.current;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) handleNext(); else handlePrev();
    }
  };

  // Derive only the current slide's synthetic URL — do NOT put the whole syntheticAudioMap
  // object in the effect deps, because every setSyntheticAudioMap() call (each module's
  // background audio generation) creates a new reference, which would fire loadSlide for
  // the current slide over and over, resetting playback mid-sentence.
  const currentSyntheticUrl = syntheticAudioMap[currentSlide?.id ?? ''] ?? null;

  // Clear per-tab audio / CC / tab-image scope when leaving a slide
  useEffect(() => {
    setActiveTabAudioUrl(null);
    setActiveTabNarrationText(null);
    setActiveTabForImages(null);
    setDragOverTabId(null);
    if ((currentSlide as any)?.type !== 'player-tour') setPlayerTourUnlocked(false);
  }, [currentSlide?.id]);

  /** Switch tab audio + CC together so captions never lag on intro script. */
  const handleTabAudio = (tabId: string) => {
    if (!voiceOverEnabled || !currentSlide || slideSkipsNarration(currentSlide)) return;
    if (tabId === '__intro__') {
      setActiveTabAudioUrl(null);
      setActiveTabNarrationText(null);
      return;
    }
    const tab = resolveTabForAudio(currentSlide, tabId);
    const script = String(tab?.voiceOverText || tab?.narration || '').trim();
    const tabPlay = playbackUrlForSlide(currentSlide, {
      tabAudioUrl: tab?.voiceOverUrl,
      tabExclusive: true,
      course,
    });
    setActiveTabAudioUrl(tabPlay || '');
    setActiveTabNarrationText(script || null);
    if (!tabPlay) player.pause();
  };

  useEffect(() => {
    // Only load/play audio while the course player is visible — never during generate/upload
    if (step !== 'preview' || !currentSlide) return;
    currentSlideIdRef.current = currentSlide.id || null;
    currentSlideVoiceOverUrlRef.current = currentSlide.voiceOverUrl || null;
    const restoredUrl = restoredBySlideRef.current[currentSlide.id];
    const tabExclusive = activeTabAudioUrl !== null;
    const tourLocked = (currentSlide as any)?.type === 'player-tour' && !playerTourUnlocked;
    const playUrl = voiceOverEnabled && !slideSkipsNarration(currentSlide) && !tourLocked
      ? playbackUrlForSlide(currentSlide, {
          tabAudioUrl: activeTabAudioUrl || undefined,
          tabExclusive,
          syntheticUrl: currentSyntheticUrl,
          restoredUrl,
          course: courseRef.current || course,
        })
      : null;
    if (playUrl && currentSlide.id) {
      void stashAudioUrl(
        playbackNarrationKey(currentSlide, playUrl, {
          syntheticUrl: currentSyntheticUrl,
          tabAudioUrl: activeTabAudioUrl,
        }),
        playUrl,
      );
    }
    player.loadSlide(
      currentSlide.id,
      // AI audio only — never fall back to browser TTS
      // Knowledge checks / mastery quiz: silent, same as Quiz Questions
      playUrl,
      null  // ttsText always null: slides are silent while AI audio loads, then auto-play
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, currentSlideIndex, currentSlide?.id, currentSlide?.voiceOverUrl, voiceOverEnabled, currentSyntheticUrl, activeTabAudioUrl, playerTourUnlocked]);


  // Extract images
  useEffect(() => {
    if (uploadedFile) {
      extractImagesFromFile(uploadedFile).then(imgs => setSourceImages(imgs)).catch(e => console.error(e));
    }
  }, [uploadedFile]);

  // SCORM lifecycle — safe no-op when not inside an LMS.
  // Do not LMSFinish on React unmount; that would close the attempt mid-course.
  useEffect(() => {
    scormInit();
    const onUnload = () => scormQuit();
    window.addEventListener('beforeunload', onUnload);
    window.addEventListener('pagehide', onUnload);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      window.removeEventListener('pagehide', onUnload);
    };
  }, []);

  // Warn before refresh/close while a course is open — drafts are not autosaved
  useEffect(() => {
    if (isScormPlayer || isReviewPlayer || !course) return;
    if (step !== 'preview') return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [course, step, isScormPlayer, isReviewPlayer]);

  useEffect(() => {
    scormSetLocation(currentSlideIndex);
    scormNotifySlide(currentSlideIndex, allSlides.length, !!examConfig.enabled);
  }, [currentSlideIndex, allSlides.length, examConfig.enabled]);

  // Reset scenario gate when entering a scenario slide
  useEffect(() => {
    if (currentSlide?.type === 'scenario') setScenarioCompleted(false);
  }, [currentSlideIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (examPhase !== 'idle') {
      scormSuspend({ currentSlideIndex, examPhase, score: examSession.score, passed: examSession.passed });
    }
  }, [currentSlideIndex, examPhase, examSession.score, examSession.passed]);

  // Keep courseBg in sync with the AI/user cover. Saved drafts keep an empty
  // stage — do not stamp a later theme-archive still (that painted Main Menu).
  useEffect(() => {
    const cover = (course as any)?.coverImage as string | undefined;
    if (cover) {
      if (courseBg !== cover) setCourseBg(cover);
      return;
    }
    if (isScormPlayer || isReviewPlayer) return;
    if (previewDraftOpenIdRef.current) return;
    if (course && !courseBg && course.visualTheme !== 'light') {
      setCourseBg(getRandomBackgroundForTheme(course.visualTheme));
    }
  }, [course]);

  // Item 13: Auto-play voice-over when slide changes
  // Uses a ref so the setTimeout closure always calls the LATEST play() — avoids stale isPlaying=true skip
  const playerPlayRef = useRef<() => void>(() => {});
  const playerPauseRef = useRef<() => void>(() => {});
  useEffect(() => { playerPlayRef.current = player.play; }, [player.play]);
  useEffect(() => { playerPauseRef.current = player.pause; }, [player.pause]);
  useEffect(() => {
    if (step !== 'preview' || !voiceOverEnabled) return;
    // Phone portrait shows a rotate prompt over the player — hold audio until landscape.
    if (needsLandscapeForPreview) {
      playerPauseRef.current();
      return;
    }
    const timer = setTimeout(() => {
      // Call via ref — guaranteed to use state from the most recent render
      playerPlayRef.current();
    }, 400);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, currentSlide?.id, player.hasAudio, voiceOverEnabled, activeTabAudioUrl, needsLandscapeForPreview]);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzeErrorAction, setAnalyzeErrorAction] = useState<'retry' | 'account'>('retry');
  /** Mirrors upload vs progress URL for tour gating (navigateTo does not re-render by itself). */
  const [homeRoutePath, setHomeRoutePath] = useState<string>(ROUTES.upload);
  /** When set, shows a non-error warm-up UI and auto-retries analysis at 0 */
  const [coldStartCountdown, setColdStartCountdown] = useState<number | null>(null);
  const coldStartTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // First-visit welcome tour — ONLY on exact /upload URL (never on /Building progress).
  // Closing sets sessionStorage; "Don't show again" sets localStorage.
  useEffect(() => {
    const busy =
      isAnalyzing ||
      isGenerating ||
      isHydrating ||
      isGeneratingImages ||
      coldStartCountdown != null;
    const onUploadUrl = homeRoutePath === ROUTES.upload;

    if (!user || step !== 'home' || busy || !onUploadUrl) {
      setShowWelcomeTour(false);
      return;
    }
    if (shouldShowWelcomeTour()) setShowWelcomeTour(true);
    else setShowWelcomeTour(false);
  }, [user?.id, step, isAnalyzing, isGenerating, isHydrating, isGeneratingImages, coldStartCountdown, homeRoutePath]);

  // Idle upload stays on /upload; analyze / quick-build progress uses /Building
  useEffect(() => {
    if (!user || isScormPlayer || isReviewPlayer || step !== 'home') return;
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    if (path.startsWith('/sandbox/')) return;
    const busy =
      isAnalyzing ||
      isGenerating ||
      isHydrating ||
      isGeneratingImages ||
      coldStartCountdown != null;
    const target = busy ? ROUTES.building : ROUTES.upload;
    if (path !== target) navigateTo(target, true);
    setHomeRoutePath(target);
  }, [
    user,
    isScormPlayer,
    isReviewPlayer,
    step,
    isAnalyzing,
    isGenerating,
    isHydrating,
    isGeneratingImages,
    coldStartCountdown,
  ]);

  // Course Development toolbar tour — once per session (or forever if "Don't show again").
  // On phones, wait until landscape so the tour never covers the rotate prompt.
  useEffect(() => {
    migrateDevTourStorage();
    if (!user || step !== 'preview' || isSandboxMode || isReviewPlayer) return;
    if (needsLandscapeForPreview) return;
    if (shouldShowDevTour()) setShowDevTour(true);
  }, [user?.id, step, isSandboxMode, course?.title, needsLandscapeForPreview]);

  // One-time heal: strip auto-promoted floating images that overlapped tab titles
  // and rewrite PE/PP-style cover/module titles on existing drafts.
  useEffect(() => {
    if (step !== 'preview' || !course?.modules || isLearnerPlayer) return;
    const cleaned = ensureHubImage(
      sanitizeCourseTitles(stripCourseAutoPromotedFloating(dedupeIdenticalModuleSlides(course))),
      navigationMode,
    );
    const hadPromoInCourse = cleaned !== course;

    setFloatingImagesMap(prev => {
      let changed = false;
      const next: typeof prev = {};
      for (const [id, imgs] of Object.entries(prev)) {
        const kept = (imgs || []).filter(f => !String(f.id || '').match(/^(fi-promo-|fi-ai-|fi-src-)/));
        if (kept.length !== (imgs || []).length) changed = true;
        if (kept.length) next[id] = kept;
      }
      if (!changed) return prev;
      return next;
    });

    if (hadPromoInCourse) {
      setCourse(cleaned);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- heal when preview opens / hub nav changes
  }, [step, course?.title, course?.modules?.length, navigationMode]);

  const clearColdStartCountdown = () => {
    if (coldStartTimerRef.current) {
      clearInterval(coldStartTimerRef.current);
      coldStartTimerRef.current = null;
    }
    setColdStartCountdown(null);
  };

  const retryAnalysisAfterWarmup = () => {
    if (!uploadedFile) return;
    clearColdStartCountdown();
    setAnalyzeError(null);
    if (lastUploadPath) {
      const override = collectCurrentSettings();
      saveCourseSettings(override, user?.id);
      applySavedSettings(override);
      runAnalysis(uploadedFile, lastUploadPath, override);
    } else {
      runAnalysis(uploadedFile);
    }
  };

  const startColdStartCountdown = () => {
    clearColdStartCountdown();
    setAnalyzeError(null);
    setColdStartCountdown(COLD_START_COUNTDOWN_SEC);
    setProgress(80);
    coldStartTimerRef.current = setInterval(() => {
      setColdStartCountdown(prev => {
        if (prev == null) return null;
        if (prev <= 1) {
          if (coldStartTimerRef.current) {
            clearInterval(coldStartTimerRef.current);
            coldStartTimerRef.current = null;
          }
          // Defer retry so we don't call setState during this updater
          setTimeout(() => retryAnalysisAfterWarmup(), 0);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const applySavedSettings = (saved: SavedCourseSettings) => {
    // SCORM / review already have the course's packed settings. Do not replace
    // them with account or factory defaults (overviews on, restricted nav).
    // An open preview draft is locked to the layout it was saved with.
    if (isLearnerPlayer || previewDraftOpenIdRef.current) return;
    setPreset(saved.preset);
    setCourseType(saved.preset);
    setObjectiveFormat(saved.objectiveFormat);
    setExamConfig(saved.examConfig);
    setNavigationMode(saved.navigationMode);
    setRequireInteractionsComplete(!!saved.requireInteractionsComplete);
    // Assessment types moved to Assessments tab — strip from interactive elements.
    // Accordion is folded into click-reveal (same progressive-disclosure UX).
    const QUIZ_ONLY = new Set(['multiple-choice', 'multiple-answers', 'sorting', 'matching', 'drop-targets']);
    setInteractionTypes(stripParkedInteractionTypes(
      mapToGridIds((saved.interactionTypes || []).filter(t => !QUIZ_ONLY.has(t)))
    ));
    setGameTemplateIds([]); // Games temporarily disabled
    setVoiceOverEnabled(saved.voiceOverEnabled);
    setTtsVoice(saved.ttsVoice);
    setIncludeModuleTitleSlides(saved.includeModuleTitleSlides ?? true);
    // New key (default ON). Do not inherit legacy includeObjectiveSlides — that
    // flag meant "AI-authored objectives slide" and was false by default.
    setIncludeModuleOverviewSlides(
      typeof saved.includeModuleOverviewSlides === 'boolean'
        ? saved.includeModuleOverviewSlides
        : true
    );
    setIncludeSummarySlides(saved.includeSummarySlides ?? true);
    setIncludeDiagrams(saved.includeDiagrams !== false);
    setSlideCount(saved.slideCount);
    setImageMode(normalizeImageMode(saved.imageMode));
    setImagePlaceholders(resolveImagePlaceholders(saved.imagePlaceholders));
    setHotspotGenerateBackdrop(!!saved.hotspotGenerateBackdrop);
    setVerticalTabSkin(resolveVerticalTabSkin(saved.verticalTabSkin));
    setVerticalTabColorMode(resolveVerticalTabColorMode(saved.verticalTabColorMode));
    setVerticalTabUnifyColor(resolveHexColor(saved.verticalTabUnifyColor, TAB_ACCENT_HEX[0]));
    setVerticalTabWellColor(resolveBlocksWellColor(saved.verticalTabWellColor));
    setProcessSkin(resolveProcessSkin(saved.processSkin));
    setProcessShowStepLabels(resolveProcessStepLabels(saved.processShowStepLabels));
  };

  const collectCurrentSettings = (): SavedCourseSettings => ({
    preset,
    objectiveFormat,
    examConfig,
    navigationMode,
    requireInteractionsComplete,
    interactionTypes: stripParkedInteractionTypes(interactionTypes),
    gameTemplateIds: [], // Games temporarily disabled — do not persist selections
    voiceOverEnabled,
    ttsVoice,
    includeModuleTitleSlides,
    includeModuleOverviewSlides,
    includeSummarySlides,
    includeDiagrams,
    slideCount,
    imageMode,
    imagePlaceholders,
    hotspotGenerateBackdrop,
    verticalTabSkin,
    verticalTabColorMode,
    verticalTabUnifyColor,
    verticalTabWellColor,
    processSkin,
    processShowStepLabels,
  });

  const persistCourseSettings = () => {
    saveCourseSettings(collectCurrentSettings(), user?.id);
    // Account defaults must not restyle a generated course or an open draft.
    if (course && settingsMode !== 'defaults') {
      setCourse(prev => prev
        ? applyVerticalTabPresentation(prev, {
            skin: verticalTabSkin,
            colorMode: verticalTabColorMode,
            unifyColor: verticalTabUnifyColor,
            wellColor: verticalTabWellColor,
            processSkin,
            processShowStepLabels,
          })
        : prev);
    }
    try {
      sessionStorage.setItem('nexcourse.courseSettings.savedAt', String(Date.now()));
    } catch { /* ignore */ }
    setSettingsSavedFlash(true);
    setTimeout(() => setSettingsSavedFlash(false), 2000);
  };

  // Load saved course defaults once auth is ready (cloud account prefs → local cache → factory defaults)
  useEffect(() => {
    if (isScormPlayer || isReviewPlayer) return;
    if (authLoading) return;
    let cancelled = false;
    (async () => {
      if (!user?.id) {
        applySavedSettings(resolveCourseSettings(null));
        return;
      }
      const cloud = await fetchAccountPreferences();
      if (cancelled) return;
      if (previewDraftOpenIdRef.current) {
        if (cloud?.courseSettings && typeof cloud.courseSettings === 'object') {
          cacheCourseSettings(cloud.courseSettings as SavedCourseSettings, user.id);
        }
        if (cloud?.playerProperties && typeof cloud.playerProperties === 'object') {
          cachePlayerProperties({ ...defaultPlayerConfig, ...cloud.playerProperties }, user.id);
        }
        playerDefaultsLoadedFor.current = user.id;
        return;
      }
      const localSettings = resolveCourseSettings(user.id);
      const localPlayer = loadPlayerProperties(user.id);

      let sessionSavedAt = 0;
      try {
        sessionSavedAt = Number(sessionStorage.getItem('nexcourse.courseSettings.savedAt') || 0);
      } catch { /* ignore */ }

      const cloudSettings = (cloud?.courseSettings && typeof cloud.courseSettings === 'object')
        ? cloud.courseSettings as SavedCourseSettings
        : null;
      const preferred = pickPreferredCourseSettings(localSettings, cloudSettings, sessionSavedAt);
      applySavedSettings(preferred);
      cacheCourseSettings(preferred, user.id);
      const localWon = !cloudSettings
        || Math.max(settingsUpdatedAt(localSettings), sessionSavedAt) >= settingsUpdatedAt(cloudSettings);
      if (localWon) {
        void pushAccountPreferences({ courseSettings: preferred });
      }

      if (cloud?.playerProperties && typeof cloud.playerProperties === 'object') {
        const merged = { ...defaultPlayerConfig, ...cloud.playerProperties };
        cachePlayerProperties(merged, user.id);
        applyPlayerConfig(merged);
      } else if (localPlayer) {
        applyPlayerConfig(localPlayer);
        void pushAccountPreferences({ playerProperties: localPlayer });
      }
      playerDefaultsLoadedFor.current = user.id;
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  // Re-apply packed SCORM structure/nav after auth so factory defaults cannot stick.
  useEffect(() => {
    if (!isScormPlayer) return;
    const rt = (window as any).__SCORM_RUNTIME__ || {};
    if (typeof rt.includeModuleOverviewSlides === 'boolean') {
      setIncludeModuleOverviewSlides(rt.includeModuleOverviewSlides);
    }
    if (typeof rt.includeModuleTitleSlides === 'boolean') {
      setIncludeModuleTitleSlides(rt.includeModuleTitleSlides);
    }
    if (typeof rt.includeSummarySlides === 'boolean') {
      setIncludeSummarySlides(rt.includeSummarySlides);
    }
    if (rt.navigationMode) setNavigationMode(rt.navigationMode as NavigationMode);
    if (typeof rt.requireInteractionsComplete === 'boolean') {
      setRequireInteractionsComplete(rt.requireInteractionsComplete);
    }
  }, [isScormPlayer, authLoading]);

  const buildOutlineFromCurrentSettings = async (): Promise<CourseOutlineDraft> => {
    // Quiz activity types must NOT be merged into content interactionTypes —
    // they only appear as Knowledge Check slides (see aiService outline prompt).
    const contentInteractions = stripParkedInteractionTypes((interactionTypes || []).filter(
      t => !['sorting', 'matching', 'drop-targets', 'multiple-choice', 'multiple-answers', 'quiz'].includes(t)
    ));
    return generateCourseOutline(
      prompt,
      learningObjectives,
      {
        courseType,
        interactionTypes: contentInteractions,
        includeModuleTitleSlides,
        includeModuleOverviewSlides,
        includeSummarySlides,
        includeDiagrams,
        // Games temporarily disabled in UI — never request game slides
        gameTemplateIds: undefined,
        includeKnowledgeChecks: true,
        knowledgeCheckMode: examConfig.knowledgeCheckMode || 'per-module',
        knowledgeCheckCount: examConfig.knowledgeCheckCount ?? 1,
        quizActivityTypes: (
          Array.isArray(examConfig.knowledgeCheckQuestionTypes)
            ? examConfig.knowledgeCheckQuestionTypes
            : ['sorting', 'matching', 'drop-targets']
        ).filter(t =>
          ['sorting', 'matching', 'drop-targets', 'mc', 'ma', 'tf'].includes(t)
        ),
        objectiveFormat,
        ...fileSourceConfig(),
      }
    );
  };

  /**
   * Runs the full AI document analysis. Can be called directly for retries.
   * Stays on the analyzing screen on failure — shows error + Retry button in-place.
   * @param path 'quick' skips settings UI and builds; 'customize' opens Course review with outline;
   *             'game' extracts text only; undefined keeps legacy → details without outline.
   */
  const runAnalysis = async (
    file: File,
    path?: UploadPathChoice | 'game',
    settingsOverride?: SavedCourseSettings | null,
    resume?: { sourceMode: SourceMode; extractedText?: string }
  ) => {
    clearColdStartCountdown();
    // Leave /upload immediately so welcome tour cannot remount on the progress screen
    setShowWelcomeTour(false);
    dismissWelcomeTourForSession();
    setHomeRoutePath(ROUTES.building);
    navigateTo(ROUTES.building, true);
    setIsAnalyzing(true);
    setAnalyzeError(null);
    setError(null);
    setProgress(15);
    const analysisTimer = setInterval(() => {
      setProgress(prev => prev < 80 ? Math.min(80, prev + 5) : prev);
    }, 500);
    try {
      const warmed = await waitForApiWarm({ timeoutMs: ANALYSIS_WARM_TIMEOUT_MS });
      if (!warmed) {
        clearInterval(analysisTimer);
        startColdStartCountdown();
        return;
      }
      const text = (typeof resume?.extractedText === 'string' && resume.extractedText.trim())
        ? resume.extractedText
        : await extractTextFromFile(file);
      setExtractedFileText(text);
      const quality = assessExtract(text, file.name);
      setExtractQuality(quality);
      if (quality.imageOnly || quality.thin) {
        showDraftMessage(quality.lines[0]);
      }

      const effectivePath = path ?? (buildMode === 'game' ? 'game' : undefined);

      if (effectivePath === 'game' || buildMode === 'game') {
        // Game Mode: extract text only, derive topic from filename, stay on home screen
        const baseName = file.name.replace(/\.(pdf|docx|pptx|txt)$/i, '').replace(/[-_]/g, ' ');
        setPrompt(baseName);
        clearInterval(analysisTimer);
        setProgress(100);
        setIsAnalyzing(false);
        return;
      }

      const fileKey = `${file.name}:${file.size}:${file.lastModified}`;
      const decidedMode: SourceMode | undefined = resume?.sourceMode
        ?? (storyboardDecisionForFileRef.current === fileKey ? sourceMode : undefined);
      if (shouldOfferStoryboardChoice(text, file.name) && !decidedMode) {
        clearInterval(analysisTimer);
        pendingStoryboardAnalysisRef.current = { file, text, path: effectivePath, settingsOverride };
        setStoryboardConfirmOpen(true);
        return;
      }
      const activeSourceMode: SourceMode = decidedMode ?? 'raw';
      setSourceMode(activeSourceMode);

      // Course Builder: full AI analysis
      const result = await analyzeUploadedFile(text, file.name, { sourceMode: activeSourceMode });
      clearInterval(analysisTimer);
      setProgress(100);
      setPrompt(result.title || file.name);
      setCourseTitle(result.title || file.name);
      if (result.summary) setCourseDescription(result.summary);
      // Honor Course Settings objective format — do not let AI recommendation overwrite AB/ABC/ABCD choice
      const lockedFmt = (settingsOverride?.objectiveFormat ?? objectiveFormat) as 'AB' | 'ABC' | 'ABCD';
      if (result.objectives?.length) {
        setLearningObjectives(
          followsSpecifiedScreens(activeSourceMode)
            ? result.objectives
            : reformatObjectivesClientSide(result.objectives, lockedFmt)
        );
      }

      // Snapshot settings for outline/hydrate (avoid stale React state after setState)
      let outlineCourseType: 'quick' | 'standard' | 'comprehensive' = settingsOverride?.preset ?? preset;
      let outlineInteractions = stripParkedInteractionTypes(
        (settingsOverride?.interactionTypes ?? interactionTypes).filter(
          t => !['sorting', 'matching', 'drop-targets', 'multiple-choice', 'multiple-answers', 'quiz'].includes(t)
        )
      );
      let outlineIncludeModuleTitles = settingsOverride?.includeModuleTitleSlides ?? includeModuleTitleSlides;
      let outlineIncludeModuleOverviews = settingsOverride?.includeModuleOverviewSlides ?? includeModuleOverviewSlides;
      const outlineIncludeSummarySlides = settingsOverride?.includeSummarySlides ?? includeSummarySlides;
      const outlineIncludeDiagrams = settingsOverride?.includeDiagrams !== false && includeDiagrams !== false;
      const outlineExamCfg = settingsOverride?.examConfig ?? examConfig;
      // Explicit array (including []) must win — never re-expand to factory KC types when the user cleared some.
      const outlineQuizActivityTypes = (
        Array.isArray(outlineExamCfg.knowledgeCheckQuestionTypes)
          ? outlineExamCfg.knowledgeCheckQuestionTypes
          : ['sorting', 'matching', 'drop-targets']
      ).filter(t =>
        ['sorting', 'matching', 'drop-targets', 'mc', 'ma', 'tf'].includes(t)
      );

      // Both Build now and Review before build honor saved Course Settings.
      // Do NOT let AI recommendedPreset overwrite interactions or KC types.

      await new Promise(r => setTimeout(r, 300));

      if (effectivePath === 'quick') {
        setSettingsMode('quick');
        setIsAnalyzing(false);
        setIsGenerating(true);
        setProgress(20);
        let quickOutline: CourseOutlineDraft | null = null;
        try {
          const draft = await generateCourseOutline(
            result.title || file.name,
            result.objectives || learningObjectives,
            {
              courseType: outlineCourseType,
              interactionTypes: outlineInteractions,
              includeModuleTitleSlides: outlineIncludeModuleTitles,
              includeModuleOverviewSlides: outlineIncludeModuleOverviews,
              includeSummarySlides: outlineIncludeSummarySlides,
              includeDiagrams: outlineIncludeDiagrams,
              gameTemplateIds: undefined,
              includeKnowledgeChecks: true,
              knowledgeCheckMode: outlineExamCfg.knowledgeCheckMode || 'per-module',
              knowledgeCheckCount: outlineExamCfg.knowledgeCheckCount ?? 1,
              quizActivityTypes: outlineQuizActivityTypes,
              objectiveFormat: settingsOverride?.objectiveFormat ?? objectiveFormat,
              ...fileSourceConfig(activeSourceMode, text),
            }
          );
          quickOutline = draft;
          setOutlineDraft(draft);
          setProgress(45);
          const finalCourse = await hydrateCourseContent(
            draft,
            result.title || file.name,
            {
              courseType: outlineCourseType,
              // Scenario parked like Game Modes — never request a branching sim this version
              scenarioConfig: undefined,
              interactionTypes: outlineInteractions,
              includeDiagrams: outlineIncludeDiagrams,
              includeKnowledgeChecks: true,
              knowledgeCheckMode: outlineExamCfg.knowledgeCheckMode || 'per-module',
              knowledgeCheckCount: outlineExamCfg.knowledgeCheckCount ?? 1,
              quizActivityTypes: outlineQuizActivityTypes,
              ...fileSourceConfig(activeSourceMode, text),
            },
            // Leave 55–100% for images + audio in finalize
            (pct) => setProgress(20 + Math.round(pct * 0.35))
          );
          // Apply Course Settings; preview opens after cover — visuals/QC continue in background
          await finalizeGeneratedCourseRef.current(
            {
              ...finalCourse,
              learningObjectives: result.objectives || learningObjectives,
              title: result.title || finalCourse.title,
              description: result.summary || finalCourse.description,
            },
            settingsOverride
          );
        } catch (e: any) {
          setError(quickOutline ? formatHydrateFailure(e) : formatOutlineFailure(e));
          setSettingsMode('session');
          setStep('details');
        } finally {
          setIsGenerating(false);
          setProgress(0);
        }
        return;
      }

      // Customize path: open Course review and generate outline for Structure tab
      setSettingsMode('session');
      setIsAnalyzing(false);
      setProgress(0);
      setActiveDraftId(null);
      setIsSandboxMode(false);
      setMobileDesignDemo(false);
      setOutlineDraft(null);
      setOutlineSourceFingerprint(null);
      setStep('details');
      navigateTo(ROUTES.courseReview);
      setIsGeneratingOutline(true);
      setProgress(12);
      const outlineTimer = setInterval(() => {
        setProgress(prev => (prev < 85 ? Math.min(85, prev + 4) : prev));
      }, 400);
      try {
        const draft = await generateCourseOutline(
          result.title || file.name,
          result.objectives || learningObjectives,
          {
            courseType: outlineCourseType,
            interactionTypes: outlineInteractions,
            includeModuleTitleSlides: outlineIncludeModuleTitles,
            includeModuleOverviewSlides: outlineIncludeModuleOverviews,
            includeSummarySlides: outlineIncludeSummarySlides,
            includeDiagrams: outlineIncludeDiagrams,
            gameTemplateIds: undefined,
            includeKnowledgeChecks: true,
            knowledgeCheckMode: outlineExamCfg.knowledgeCheckMode || 'per-module',
            knowledgeCheckCount: outlineExamCfg.knowledgeCheckCount ?? 1,
            quizActivityTypes: outlineQuizActivityTypes,
            objectiveFormat: settingsOverride?.objectiveFormat ?? objectiveFormat,
            ...fileSourceConfig(activeSourceMode, text),
          }
        );
        setOutlineDraft(draft);
        setOutlineSourceFingerprint(foundationFingerprint({
          courseTitle: result.title || file.name,
          courseDescription: result.summary || '',
          prompt: result.title || file.name,
          learningObjectives: result.objectives?.length
            ? (followsSpecifiedScreens(activeSourceMode)
              ? result.objectives
              : reformatObjectivesClientSide(result.objectives, lockedFmt))
            : learningObjectives,
          objectiveFormat: lockedFmt,
          includeModuleTitleSlides: outlineIncludeModuleTitles,
          includeModuleOverviewSlides: outlineIncludeModuleOverviews,
          includeSummarySlides: outlineIncludeSummarySlides,
          includeDiagrams: outlineIncludeDiagrams,
        }));
      } catch (e: any) {
        console.warn('[runAnalysis] Outline generation failed:', e);
        setError(formatOutlineFailure(e));
      } finally {
        clearInterval(outlineTimer);
        setIsGeneratingOutline(false);
        setProgress(0);
      }
    } catch (err: any) {
      clearInterval(analysisTimer);
      console.error('File analysis error:', err);
      if (isAnalysisTransient(err) || isAnalysisTransient(err?.message)) {
        startColdStartCountdown();
        return;
      }
      const failure = formatAnalysisFailure(err?.message);
      setAnalyzeError(failure.body);
      setAnalyzeErrorAction(failure.action);
      // Keep progress at 80% and stay on the analyzing screen so the user can retry
      setProgress(80);
      // Do NOT call setIsAnalyzing(false) — stay on the overlay to show the error
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const maxMb = 50;
    if (file.size > maxMb * 1024 * 1024) {
      setUploadedFile(null);
      setPendingUploadFile(null);
      setAnalyzeError(
        `File is ${(file.size / (1024 * 1024)).toFixed(1)}MB — max upload size is ${maxMb}MB. Compress or split the PDF/PPTX, then try again.`
      );
      setAnalyzeErrorAction('retry');
      setHomeRoutePath(ROUTES.building);
      navigateTo(ROUTES.building, true);
      setIsAnalyzing(true);
      setProgress(80);
      return;
    }
    if (buildMode === 'game') {
      setUploadedFile(file);
      await runAnalysis(file, 'game');
      return;
    }
    // Course Builder: choose Build now / Review immediately; extract after Continue.
    setPendingUploadFile(file);
    setUploadedFile(file);
    setExtractedFileText('');
    setExtractQuality(null);
    setExtractError(null);
    setExtractBusy(false);
    setSourceMode(defaultSourceModeFromFileName(file.name));
    storyboardDecisionForFileRef.current = null;
    setStoryboardConfirmOpen(false);
    pendingStoryboardAnalysisRef.current = null;
    setShowUploadPathModal(true);
  };

  const confirmUploadPath = async (choice: UploadPathChoice, chosenSourceMode: SourceMode = 'raw') => {
    const file = pendingUploadFile || uploadedFile;
    setShowUploadPathModal(false);
    setPendingUploadFile(null);
    setLastUploadPath(choice);
    if (!file) return;
    // Both Build now and Review before build must honor the live Course Settings
    // (interactions, knowledge-check types, multimedia) no matter how Settings was opened.
    const settingsOverride = collectCurrentSettings();
    saveCourseSettings(settingsOverride, user?.id);
    try {
      sessionStorage.setItem('nexcourse.courseSettings.savedAt', String(Date.now()));
    } catch { /* ignore */ }
    applySavedSettings(settingsOverride);
    setSourceMode(chosenSourceMode);
    const fileKey = `${file.name}:${file.size}:${file.lastModified}`;
    storyboardDecisionForFileRef.current = fileKey;
    await runAnalysis(
      file,
      choice,
      settingsOverride,
      { sourceMode: chosenSourceMode, extractedText: extractedFileText || undefined },
    );
  };

  const cancelUploadPath = () => {
    setShowUploadPathModal(false);
    setPendingUploadFile(null);
    setUploadedFile(null);
    setExtractedFileText('');
    setExtractQuality(null);
    setExtractError(null);
    setExtractBusy(false);
    setSourceMode('raw');
    storyboardDecisionForFileRef.current = null;
    setStoryboardConfirmOpen(false);
    pendingStoryboardAnalysisRef.current = null;
  };

  const captureFoundationFingerprint = (override?: Partial<FoundationFingerprintInput>) => {
    setOutlineSourceFingerprint(foundationFingerprint({
      courseTitle: override?.courseTitle ?? courseTitle,
      courseDescription: override?.courseDescription ?? courseDescription,
      prompt: override?.prompt ?? prompt,
      learningObjectives: override?.learningObjectives ?? learningObjectives,
      objectiveFormat: override?.objectiveFormat ?? objectiveFormat,
      includeModuleTitleSlides: override?.includeModuleTitleSlides ?? includeModuleTitleSlides,
      includeModuleOverviewSlides: override?.includeModuleOverviewSlides ?? includeModuleOverviewSlides,
      includeSummarySlides: override?.includeSummarySlides ?? includeSummarySlides,
      includeDiagrams: override?.includeDiagrams ?? includeDiagrams,
    }));
  };

  const structureStale = !!outlineDraft && outlineSourceFingerprint != null
    && foundationFingerprint({
      courseTitle,
      courseDescription,
      prompt,
      learningObjectives,
      objectiveFormat,
      includeModuleTitleSlides,
      includeModuleOverviewSlides,
      includeSummarySlides,
      includeDiagrams,
    }) !== outlineSourceFingerprint;

  const regenerateOutlineForSettings = async () => {
    setIsGeneratingOutline(true);
    setError(null);
    setProgress(12);
    const timer = setInterval(() => {
      setProgress(prev => (prev < 85 ? Math.min(85, prev + 4) : prev));
    }, 400);
    try {
      const warmed = await waitForApiWarm({ timeoutMs: ANALYSIS_WARM_TIMEOUT_MS });
      if (!warmed) {
        setError(SERVER_WARMING_MESSAGE);
        return;
      }
      const draft = await buildOutlineFromCurrentSettings();
      setOutlineDraft(draft);
      captureFoundationFingerprint();
      setProgress(100);
    } catch (e: any) {
      setError(formatOutlineFailure(e));
    } finally {
      clearInterval(timer);
      setIsGeneratingOutline(false);
      setProgress(0);
    }
  };

  const handleGenerateCourseFromSettings = async () => {
    setError(null);
    if (isSandboxMode) {
      // Sandbox: jump to preview with dummy course (optionally reordered from outline)
      if (outlineDraft) {
        const allDummySlides: any[] = [];
        DUMMY_COURSE.modules.forEach((m: any) => m.slides.forEach((s: any) => allDummySlides.push(s)));
        const reorderedCourse = {
          ...DUMMY_COURSE,
          modules: outlineDraft.modules.map((mod: any, mi: number) => ({
            ...DUMMY_COURSE.modules[mi] || DUMMY_COURSE.modules[0],
            id: mod.id,
            title: mod.title,
            slides: mod.slides.map((s: any) => {
              const found = allDummySlides.find(ds => ds.id === s.id);
              return found || allDummySlides[0];
            }),
          })),
        };
        setCourse(reorderedCourse);
        setOriginalCourse(reorderedCourse);
      } else {
        setCourse(DUMMY_COURSE);
        setOriginalCourse(DUMMY_COURSE);
      }
      setCurrentSlideIndex(0);
      setCourseBg(null);
      setExamError(null);
      setIsGeneratingExam(false);
      setTheme('light');
      if (mobileDesignDemo) {
        setViewMode('mobile');
        setMobileDesignDemo(false);
      }
      setStep('preview');
      return;
    }
    if (!outlineDraft) {
      await regenerateOutlineForSettings();
      return;
    }
    await hydrateCourse();
  };

  const reformatObjectivesClientSide = (
    objectives: (string | TerminalObjectiveGroup)[],
    fmt: string,
  ): TerminalObjectiveGroup[] => reformatObjectiveGroups(objectives, fmt);



  const handleSuggestObjectives = async () => {
    if (!prompt && !courseTitle) return;
    setIsSuggesting(true);
    try {
      const fmt = objectiveFormat as 'AB' | 'ABC' | 'ABCD';
      const suggestions = await suggestLearningObjectives(
        courseTitle || prompt, 
        courseDescription || prompt, 
        pathway, 
        preset, 
        fmt,
        // Pass existing objectives for context so the AI knows the content areas,
        // but the result fully REPLACES the current list (no merge) so multiple
        // terminal objective groups returned by the AI all appear cleanly.
        learningObjectives.length > 0 ? learningObjectives : undefined
      );
      // Replace objectives with the full AI-generated set
      setLearningObjectives(suggestions);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSuggesting(false);
    }
  };

  /** Switch format: apply client-side reformat IMMEDIATELY, then refine with AI in background */
  const handleFormatChange = async (fmt: string) => {
    setObjectiveFormat(fmt);

    // 1. Immediate synchronous reformat so the user sees the change instantly
    if (learningObjectives.length > 0) {
      const instant = reformatObjectivesClientSide(learningObjectives, fmt);
      setLearningObjectives(instant);
    }

    // 2. Fire AI refinement in the background for higher-quality output
    if (learningObjectives.length > 0 && (courseTitle || prompt)) {
      setIsSuggesting(true);
      try {
        const apiFormat = fmt as 'AB' | 'ABC' | 'ABCD';
        const suggestions = await suggestLearningObjectives(
          courseTitle || prompt,
          courseDescription || prompt,
          pathway,
          preset,
          apiFormat,
          learningObjectives
        );
        setLearningObjectives(suggestions);
      } catch (e) {
        // API failed — client-side reformatted objectives remain visible
        console.warn('AI refinement failed, keeping client-side reformatted objectives:', e);
      } finally {
        setIsSuggesting(false);
      }
    }
  };

  /**
   * Switch the complexity preset and update all dependent state:
   * slide count, objective format, interaction defaults, and re-suggest objectives via AI.
   */
  const handlePresetChange = async (newPreset: 'quick' | 'standard' | 'comprehensive') => {
    if (preset === newPreset) return;
    const config = getPresetConfig('corporate', newPreset);
    setPreset(newPreset);
    setSlideCount(config.slideCountTarget);
    setInteractionTypes(mapToGridIds(config.interactions).filter(
      t => !['sorting', 'matching', 'drop-targets', 'quiz', 'multiple-choice', 'multiple-answers'].includes(t)
    ));
    setIncludeModuleTitleSlides(config.includeModuleTitleSlides);
    setIncludeModuleOverviewSlides(config.includeModuleOverviewSlides);
    setIncludeSummarySlides(config.includeSummarySlides);
    const newFmt = config.objectiveFormat;
    setObjectiveFormat(newFmt);
    // Immediate client-side reformat so the user sees results instantly
    if (learningObjectives.length > 0) {
      const instant = reformatObjectivesClientSide(learningObjectives, newFmt);
      setLearningObjectives(instant);
    }
    // AI refinement in the background (re-scopes objectives to the new complexity)
    if (learningObjectives.length > 0 && (courseTitle || prompt)) {
      setIsSuggesting(true);
      try {
        const suggestions = await suggestLearningObjectives(
          courseTitle || prompt,
          courseDescription || prompt,
          pathway,
          newPreset,
          newFmt as 'AB' | 'ABC' | 'ABCD',
          learningObjectives
        );
        setLearningObjectives(suggestions);
      } catch (e) {
        console.warn('[handlePresetChange] AI objective re-scope failed:', e);
      } finally {
        setIsSuggesting(false);
      }
    }
  };


  const handleStartDetails = () => {
    // With a file already chosen, show the quick/customize chooser first.
    if (uploadedFile && buildMode === 'course') {
      setPendingUploadFile(uploadedFile);
      setShowUploadPathModal(true);
      return;
    }
    setSettingsMode('session');
    setActiveDraftId(null);
    setIsSandboxMode(false);
    setMobileDesignDemo(false);
    setStep('details');
    navigateTo(ROUTES.courseReview);
  };

  const handleGenerateGame = async () => {
    if (!selectedGameType) return;
    const topic = prompt || (uploadedFile?.name.replace(/\.(pdf|docx|pptx|txt)$/i, '') ?? '');
    if (!topic) { setError('Please enter a topic or upload a file first.'); return; }
    setIsGenerating(true);
    setProgress(30);
    try {
      const result = await generateStandaloneGame(topic, selectedGameType, extractedFileText || undefined);
      setCourse(result);
      setStep('preview');
    } catch (err: any) {
      setError(`Game generation failed: ${err.message}`);
    } finally {
      setIsGenerating(false);
      setProgress(100);
    }
  };

  const generateOutline = async () => {
    setIsGenerating(true);
    setProgress(15);
    try {
      const warmed = await waitForApiWarm({ timeoutMs: ANALYSIS_WARM_TIMEOUT_MS });
      if (!warmed) {
        setError(SERVER_WARMING_MESSAGE);
        return;
      }
      const contentInteractions = stripParkedInteractionTypes((interactionTypes || []).filter(
        t => !['sorting', 'matching', 'drop-targets', 'multiple-choice', 'multiple-answers', 'quiz'].includes(t)
      ));
      const draft = await generateCourseOutline(
        prompt, 
        learningObjectives, 
        { 
          courseType, 
          interactionTypes: contentInteractions, 
          includeModuleTitleSlides,
          includeModuleOverviewSlides,
          includeSummarySlides,
          includeDiagrams,
          gameTemplateIds: undefined,
          includeKnowledgeChecks: true,
          knowledgeCheckMode: examConfig.knowledgeCheckMode || 'per-module',
          knowledgeCheckCount: examConfig.knowledgeCheckCount ?? 1,
          quizActivityTypes: (
            Array.isArray(examConfig.knowledgeCheckQuestionTypes)
              ? examConfig.knowledgeCheckQuestionTypes
              : ['sorting', 'matching', 'drop-targets']
          ).filter(t =>
            ['sorting', 'matching', 'drop-targets', 'mc', 'ma', 'tf'].includes(t)
          ),
          objectiveFormat,
          ...fileSourceConfig(),
        }
      );
      setOutlineDraft(draft);
      captureFoundationFingerprint();
      if (skipOutlineReview) {
        setProgress(45);
        const settingsSnap = collectCurrentSettings();
        const finalCourse = await hydrateCourseContent(
          draft,
          prompt,
          {
            courseType: settingsSnap.preset,
            scenarioConfig: undefined,
            interactionTypes: contentInteractions,
            includeDiagrams: settingsSnap.includeDiagrams !== false,
            includeKnowledgeChecks: true,
            knowledgeCheckMode: settingsSnap.examConfig.knowledgeCheckMode || 'per-module',
            knowledgeCheckCount: settingsSnap.examConfig.knowledgeCheckCount ?? 1,
            quizActivityTypes: (
              Array.isArray(settingsSnap.examConfig.knowledgeCheckQuestionTypes)
                ? settingsSnap.examConfig.knowledgeCheckQuestionTypes
                : ['sorting', 'matching', 'drop-targets']
            ).filter(t =>
              ['sorting', 'matching', 'drop-targets', 'mc', 'ma', 'tf'].includes(t)
            ),
            ...fileSourceConfig(),
          },
          (pct) => setProgress(45 + Math.round(pct * 0.1))
        );
        // Preview opens after cover; visuals/QC continue in background
        await finalizeGeneratedCourse(finalCourse, settingsSnap);
      } else {
        // Item 7: Jump to 100% when outline generation is done
        setProgress(100);
        await new Promise(r => setTimeout(r, 300));
        setStep('outline');
      }
    } catch (e: any) {
      setError(formatAddContentFailure(e));
    } finally {
      setIsGenerating(false);
      setProgress(0);
    }
  };

  /** Apply Course Settings, open preview; cover/visuals/QC/TTS continue in background. */
  const finalizeGeneratedCourse = async (
    finalCourse: any,
    settingsOverride?: SavedCourseSettings | null
  ) => {
    // Snapshot from override when provided — React state can still be stale right after
    // applySavedSettings (imageMode / interactions / exam) during quick build.
    const objectiveFormatSnap = (settingsOverride?.objectiveFormat ?? objectiveFormat) as 'AB' | 'ABC' | 'ABCD';
    const examConfigSnap = settingsOverride?.examConfig ?? examConfig;
    const navigationModeSnap = settingsOverride?.navigationMode ?? navigationMode;
    const voiceSnapshot = settingsOverride?.voiceOverEnabled ?? voiceOverEnabled;
    const voiceIdSnapshot = settingsOverride?.ttsVoice ?? ttsVoice;
    const includeModuleTitlesSnapshot = settingsOverride?.includeModuleTitleSlides ?? includeModuleTitleSlides;
    const includeModuleOverviewsSnapshot = settingsOverride?.includeModuleOverviewSlides ?? includeModuleOverviewSlides;
    const modeSnapshot = normalizeImageMode(settingsOverride?.imageMode ?? imageMode);
    const hotspotBackdropSnapshot = settingsOverride?.hotspotGenerateBackdrop ?? hotspotGenerateBackdrop;
    const verticalTabSkinSnap = resolveVerticalTabSkin(settingsOverride?.verticalTabSkin ?? verticalTabSkin);
    const verticalTabColorModeSnap = resolveVerticalTabColorMode(settingsOverride?.verticalTabColorMode ?? verticalTabColorMode);
    const verticalTabUnifyColorSnap = resolveHexColor(settingsOverride?.verticalTabUnifyColor ?? verticalTabUnifyColor, TAB_ACCENT_HEX[0]);
    const verticalTabWellColorSnap = resolveBlocksWellColor(settingsOverride?.verticalTabWellColor ?? verticalTabWellColor);
    const processSkinSnap = resolveProcessSkin(settingsOverride?.processSkin ?? processSkin);
    const processShowStepLabelsSnap = resolveProcessStepLabels(
      settingsOverride?.processShowStepLabels ?? processShowStepLabels
    );
    const interactionTypesSnap = settingsOverride?.interactionTypes ?? interactionTypes;
    const sourceModeSnap = sourceMode;
    const mockupScreens = sourceModeSnap === 'visual-mockup'
      ? compileVisualMockupScreens(parsePptExtractFrames(extractedFileText))
      : [];
    const mockupVisitAll = visualMockupNeedsVisitAll(mockupScreens);
    const requireCompleteSnap = mockupVisitAll
      || (settingsOverride?.requireInteractionsComplete ?? requireInteractionsComplete);
    if (mockupVisitAll) setRequireInteractionsComplete(true);

    const rawObjectives = finalCourse.learningObjectives?.length
      ? finalCourse.learningObjectives
      : learningObjectives;
    const formattedObjectives = followsSpecifiedScreens(sourceModeSnap)
      ? rawObjectives
      : reformatObjectivesClientSide(rawObjectives, objectiveFormatSnap);
    setLearningObjectives(formattedObjectives);
    const layoutSnap = collectPreviewDraftLayout({
      navigationMode: navigationModeSnap,
      requireInteractionsComplete: requireCompleteSnap,
      imageMode: modeSnapshot,
      imagePlaceholders: resolveImagePlaceholders(settingsOverride?.imagePlaceholders ?? imagePlaceholders),
      includeModuleTitleSlides: includeModuleTitlesSnapshot,
      includeModuleOverviewSlides: includeModuleOverviewsSnapshot,
      includeSummarySlides: settingsOverride?.includeSummarySlides ?? includeSummarySlides,
      includeDiagrams: settingsOverride?.includeDiagrams ?? includeDiagrams,
      examConfig: examConfigSnap,
      voiceOverEnabled: voiceSnapshot,
      hotspotGenerateBackdrop: hotspotBackdropSnapshot,
      verticalTabSkin: verticalTabSkinSnap,
      verticalTabColorMode: verticalTabColorModeSnap,
      verticalTabUnifyColor: verticalTabUnifyColorSnap,
      verticalTabWellColor: verticalTabWellColorSnap,
      processSkin: processSkinSnap,
      processShowStepLabels: processShowStepLabelsSnap,
    });
    const preparedCourse = mockupScreens.length
      ? applyVisualMockupCopy(finalCourse, mockupScreens)
      : finalCourse;
    const stamped = stampPreviewLayoutOnCourse(ensureHubImage(ensureUniqueSlideIds(applyVerticalTabPresentation({
      ...preparedCourse,
      examConfig: examConfigSnap,
      navigationMode: navigationModeSnap,
      settings: {
        ...(finalCourse.settings || {}),
        voiceOverEnabled: voiceSnapshot,
        soundEffectsEnabled,
        theme: finalCourse.settings?.theme || 'light',
      },
      learningObjectives: formattedObjectives,
    }, {
      skin: verticalTabSkinSnap,
      colorMode: verticalTabColorModeSnap,
      unifyColor: verticalTabUnifyColorSnap,
      wellColor: verticalTabWellColorSnap,
      processSkin: processSkinSnap,
      processShowStepLabels: processShowStepLabelsSnap,
    })), navigationModeSnap), layoutSnap);
    setCourse(stamped);
    setOriginalCourse(stamped);
    clearNarrationCache();
    setLiveNarrationScope('pending');
    setSyntheticAudioMap({});
    setExploredBySlide({});
    // Always open a newly generated course on the title/cover slide — never reuse
    // the previous course's last-viewed index (e.g. Key Takeaways before quiz).
    setCurrentSlideIndex(0);
    setHighestVisitedIndex(0);
    setCompletedSlideIds(new Set());
    setCompletedModuleNumbers(new Set());
    setQuizState({});
    setKcCheckedSlideIds(new Set());
    setExamPhase('idle');
    setExamSession({
      questions: [],
      answers: {},
      currentQuestionIdx: 0,
      submitted: false,
      score: null,
      passed: null,
    });
    setActiveTabAudioUrl(null);
    setActiveTabNarrationText(null);
    setActiveTabForImages(null);
    setDragOverTabId(null);
    // Leaving Design phase — unsaved design draft id must not stick to Development
    setActiveDraftId(null);
    setIsSandboxMode(false);
    setMobileDesignDemo(false);
    // Perceived speed: open Course Development after hydrate. Cover, content
    // visuals, QC, exam await, and TTS continue in the background.

    // Pre-generate mastery quiz in parallel — await it in background so Begin Quiz
    // still uses a ready bank without blocking first preview.
    if (examConfigSnap.enabled) {
      setIsGeneratingExam(true);
      setExamError(null);
      const examCfg = examConfigSnap;
      examGenPromiseRef.current = generateMasteryExam(stamped, examCfg)
        .then((questions) => {
          setIsGeneratingExam(false);
          if (questions?.length) {
            setExamQuestions(questions);
            setCourse(prev => prev ? { ...prev, examQuestions: questions } : prev);
            return questions;
          }
          setExamError('No quiz questions could be generated. You can retry from the Mastery Quiz intro.');
          return [] as ExamQuestion[];
        })
        .catch((err: any) => {
          console.error('[Mastery Quiz] Pre-generation failed:', err);
          setExamError(err?.message || 'Quiz generation failed.');
          setIsGeneratingExam(false);
          return [] as ExamQuestion[];
        });
    } else {
      setExamQuestions([]);
      examGenPromiseRef.current = null;
      setIsGeneratingExam(false);
    }

    const fileSnapshot = uploadedFile;
    // Prefer live ref — generate/hydrate can outlive the render that closed over sourceImages,
    // so a stale [] here would re-run a multi-minute PPTX extract at 56%.
    let imgs =
      sourceImagesRef.current.length > 0 ? sourceImagesRef.current : sourceImages;
    const syntheticOverridesSnapshot = syntheticSlideOverrides;
    const { ai: wantsAi, source: wantsSource } = imageModeFlags(modeSnapshot);
    const wantsMockupMedia = sourceModeSnap === 'visual-mockup';
    const wantsHotspotBackdrop =
      hotspotBackdropSnapshot &&
      (interactionTypesSnap || []).includes('hotspot');
    const runImagery = wantsAi || wantsSource || wantsHotspotBackdrop || wantsMockupMedia;
    const genToken = ++finalizeBackgroundTokenRef.current;
    const stillActive = () => genToken === finalizeBackgroundTokenRef.current;

    const seedFloatingFromCourse = (c: any) => {
      // Strip bad auto-promoted floats from prior beta; keep author uploads only
      const cleaned = stripCourseAutoPromotedFloating(c);
      const map = floatingMapFromCourse(cleaned);
      setFloatingImagesMap(prev => {
        const next = { ...prev };
        // Drop auto-promoted entries from map too
        for (const [slideId, imgs] of Object.entries(next)) {
          const kept = (imgs || []).filter(f => !String(f.id || '').match(/^(fi-promo-|fi-ai-|fi-src-)/));
          if (kept.length) next[slideId] = kept;
          else delete next[slideId];
        }
        return { ...next, ...map };
      });
      return cleaned;
    };

    const mergeImageryInto = (base: any, imagery: any, coverFallback: string | null) => {
      if (!imagery) {
        return { ...base, coverImage: base.coverImage || coverFallback || undefined };
      }
      const byId: Record<string, any> = {};
      for (const m of imagery.modules || []) {
        for (const s of m.slides || []) byId[s.id] = s;
      }
      return {
        ...base,
        coverImage: base.coverImage || imagery.coverImage || coverFallback || undefined,
        modules: (base.modules || []).map((m: any) => ({
          ...m,
          slides: (m.slides || []).map((s: any) => {
            const src = byId[s.id];
            if (!src) return s;
            const mergedData = (() => {
              if (!src.data) return s.data;
              if (!s.data) return src.data;
              const out = { ...s.data };
              if (src.data.imageUrl && !out.imageUrl) out.imageUrl = src.data.imageUrl;
              for (const key of ['tabs', 'items'] as const) {
                const srcList = src.data[key];
                const baseList = out[key];
                if (!Array.isArray(srcList)) continue;
                if (!Array.isArray(baseList)) {
                  out[key] = srcList;
                  continue;
                }
                out[key] = baseList.map((item: any, i: number) => {
                  const fromSrc = srcList[i];
                  if (!fromSrc?.imageUrl || item?.imageUrl) return item;
                  return { ...item, imageUrl: fromSrc.imageUrl };
                });
              }
              return out;
            })();
            return {
              ...s,
              coverImage: s.coverImage || src.coverImage,
              imageUrl: s.imageUrl || src.imageUrl,
              backgroundImage: s.backgroundImage || src.backgroundImage,
              backgroundDim: s.backgroundDim ?? src.backgroundDim,
              backgroundPanel: s.backgroundPanel ?? src.backgroundPanel,
              floatingMedia: (s.floatingMedia?.length ? s.floatingMedia : src.floatingMedia) || s.floatingMedia,
              data: mergedData,
            };
          }),
        })),
      };
    };

    const commitCourse = (next: any) => {
      working = next;
      setCourse(prev => mergeBackgroundCourseSnapshot(prev, next));
      setOriginalCourse(prev => mergeBackgroundCourseSnapshot(prev, next));
    };

    let working: any = stamped;
    let coverUrl: string | null = working.coverImage || null;

    // Instant source cover from images already extracted at upload — no wait.
    if (wantsMockupMedia && imgs.length > 0) {
      working = applyVisualMockupMedia(working, mockupScreens, imgs);
      if (working.coverImage) coverUrl = working.coverImage;
    } else if (wantsSource && imgs.length > 0) {
      working = attachSourceImagesToCourse(working, imgs);
      if (!coverUrl && !working.coverImage) {
        const best = [...imgs].sort((a, b) => (b.width * b.height) - (a.width * a.height))[0];
        if (best?.dataUrl) {
          coverUrl = best.dataUrl;
          working = { ...working, coverImage: coverUrl };
        }
      }
    }

    if (coverUrl) {
      working = { ...working, coverImage: coverUrl };
      setCourseBg(coverUrl);
    } else if (!wantsAi && !wantsSource && !wantsMockupMedia) {
      showDraftMessage('Multimedia images are off in Course Settings — enable AI Images to generate a cover.');
    }
    working = seedFloatingFromCourse(working) || working;
    setCourse(working);
    setOriginalCourse(working);
    if (coverUrl) {
      const finalCover = coverUrl;
      setCourse((prev: any) => (prev ? { ...prev, coverImage: prev.coverImage || finalCover } : prev));
      setOriginalCourse((prev: any) => (prev ? { ...prev, coverImage: prev.coverImage || finalCover } : prev));
      setCourseBg(finalCover);
    }
    setProgress(100);
    if (runImagery) setIsGeneratingImages(true);
    setCurrentSlideIndex(0);
    setHighestVisitedIndex(0);
    setCompletedSlideIds(new Set());
    setCompletedModuleNumbers(new Set());
    setStep('preview');
    navigateTo(ROUTES.courseDevelopment);

    // Cancel any prior course's in-flight TTS immediately before starting the new job
    resetTTS();

    // ── Audio in background (server job + poll; toast shows progress) ─────
    if (voiceSnapshot) {
      const courseForTts = working;
      const voiceForTts = voiceIdSnapshot;
      const ov = syntheticOverridesSnapshot || {};
      const titlesOn = includeModuleTitlesSnapshot;
      const overviewsOn = includeModuleOverviewsSnapshot;
      const syntheticJobs: Array<{ id: string; text: string; title?: string }> = [
        {
          id: '__cover__',
          title: 'Course cover',
          text: (ov['__cover__']?.voiceOverText || defaultCoverNarration(courseForTts.title, courseForTts.description)).trim(),
        },
        {
          id: '__player-tour__',
          title: 'Player tour',
          text: (ov['__player-tour__']?.voiceOverText || PLAYER_TOUR_NARRATION).trim(),
        },
        {
          id: '__course-objectives__',
          title: 'Course objectives',
          text: (ov['__course-objectives__']?.voiceOverText
            || ov['__objectives__']?.voiceOverText
            || COURSE_OBJECTIVES_NARRATION).trim(),
        },
      ];
      if (isHubNavigation(navigationModeSnap)) {
        syntheticJobs.push({
          id: HUB_SLIDE_ID,
          title: 'Main Menu',
          text: (ov[HUB_SLIDE_ID]?.voiceOverText || HUB_MENU_NARRATION).trim(),
        });
      }
      const moduleSynthetics: Array<{ id: string; text: string; title?: string }> = (courseForTts.modules || []).flatMap(
        (m: any, idx: number) => {
          const modNum = idx + 1;
          const ct = (m.title || `Module ${modNum}`).replace(/^Module\s+\d+\s*[\u2014\-]\s*/i, '').trim();
          const items: Array<{ id: string; text: string; title?: string }> = [];
          if (titlesOn) {
            const id = `__module-cover-${modNum}__`;
            items.push({
              id,
              title: `Module ${modNum} title`,
              text: (ov[id]?.voiceOverText
                || `Module ${modNum}: ${ct}.${m.description ? ' ' + m.description : ''}`).trim(),
            });
          }
          if (overviewsOn) {
            const id = `__module-overview-${modNum}__`;
            const fallback = titlesOn
              ? `Let's revisit the objectives for this module.${m.description ? ' ' + m.description : ''}`.trim()
              : `Module ${modNum}: ${ct}. Let's revisit the objectives for this module.${m.description ? ' ' + m.description : ''}`.trim();
            items.push({
              id,
              title: `Module ${modNum} overview`,
              text: (ov[id]?.voiceOverText || fallback).trim(),
            });
          }
          return items;
        }
      );
      const allSynthetic = [...syntheticJobs, ...moduleSynthetics].filter(j => j.text.trim());
      void (async () => {
        try {
          await generateTTS(courseForTts, setCourse, voiceForTts, undefined, {
            synthetic: allSynthetic,
            setSyntheticAudioMap,
          });
        } catch (err) {
          console.warn('[TTS] Narration job failed:', err);
          const { formatTtsErrorForUser } = await import('./services/ttsService');
          showDraftMessage(`${formatTtsErrorForUser(err)} — use Edit → Regenerate all narration to retry.`);
        }
      })();
    } else {
      showDraftMessage('Voice-over is off in Course Settings — enable it and use Edit → Regenerate all narration if you want audio.');
    }

    // ── Content visuals + QC + exam (after preview) ───────────────────
    void (async () => {
      try {
        const qcTask = (async () => {
          setIsRunningQC(true);
          setQcPhase('structural');
          showDraftMessage('Running quality check…');
          return runFullQC(working, voiceSnapshot, (phase) => {
            if (stillActive()) setQcPhase(phase);
          });
        })();
        // Surface QC as soon as the scan finishes — do not keep the Quality
        // button spinning for the rest of image generation.
        void qcTask
          .then((report) => {
            if (!stillActive()) return;
            setQcReport(report);
            showDraftMessage('Quality check ready ✓');
          })
          .catch(() => { /* non-fatal */ })
          .finally(() => {
            if (stillActive()) {
              setIsRunningQC(false);
              setQcPhase(null);
            }
          });

        if (runImagery) {
          try {
            setIsGeneratingImages(true);
            // Cover + late source extract after preview so hydrate is not blocked.
            if ((wantsSource || wantsMockupMedia) && fileSnapshot && imgs.length === 0) {
              try {
                const extractPromise = extractImagesFromFile(fileSnapshot);
                let timedOut = false;
                imgs = await Promise.race([
                  extractPromise,
                  new Promise<SourceImage[]>((resolve) => {
                    setTimeout(() => {
                      timedOut = true;
                      resolve(sourceImagesRef.current.length ? sourceImagesRef.current : []);
                    }, EXTRACT_DEADLINE_MS);
                  }),
                ]);
                if (timedOut) {
                  console.warn(
                    `[ImageService] Source extract hit ${EXTRACT_DEADLINE_MS}ms deadline — proceeding with ${imgs.length} image(s)`
                  );
                  if (imgs.length) {
                    setSourceImages(imgs);
                    showDraftMessage(
                      `Using ${imgs.length} image(s) from your upload (extract time-capped).`
                    );
                  } else {
                    showDraftMessage(
                      'Source image extract is taking too long — continuing without them for now. You can still insert from the gallery later if they finish loading.'
                    );
                  }
                } else if (imgs.length) {
                  setSourceImages(imgs);
                  showDraftMessage(`Extracted ${imgs.length} image(s) from ${fileSnapshot.name}`);
                } else {
                  console.warn('[ImageService] Source extract returned 0 images from', fileSnapshot.name);
                  showDraftMessage('No extractable images found in the uploaded file (PNG/JPEG in PPTX media).');
                }
              } catch (e) {
                console.warn('[ImageService] Late source extract failed:', e);
                showDraftMessage('Could not extract images from the uploaded file.');
              }
            }

            if (!stillActive()) return;

            if (wantsMockupMedia && imgs.length > 0) {
              working = applyVisualMockupMedia(working, mockupScreens, imgs);
              if (working.coverImage && working.coverImage !== coverUrl) {
                coverUrl = working.coverImage;
                setCourseBg(coverUrl);
              }
              working = seedFloatingFromCourse(working) || working;
              if (stillActive()) commitCourse(working);
              if (coverUrl && !wantsAi) {
                showDraftMessage('Images placed from the visual mockup PPT.');
              }
            } else if (wantsSource && imgs.length > 0) {
              working = attachSourceImagesToCourse(working, imgs);
              if (!coverUrl && !working.coverImage) {
                const best = [...imgs].sort((a, b) => (b.width * b.height) - (a.width * a.height))[0];
                if (best?.dataUrl) {
                  coverUrl = best.dataUrl;
                  working = { ...working, coverImage: coverUrl };
                  setCourseBg(coverUrl);
                }
              }
              working = seedFloatingFromCourse(working) || working;
              if (stillActive()) commitCourse(working);
              if (coverUrl && !wantsAi) {
                showDraftMessage('Title cover set from your uploaded file (AI Images is off).');
              }
            }

            if (wantsAi && stillActive()) {
              await waitForApiWarm({ timeoutMs: 40000, requireImageGen: true });
              if (!stillActive()) return;
              try {
                const aiCover = await generateCourseCoverImage(working.title || 'Course', working.description);
                coverUrl = aiCover;
                working = { ...working, coverImage: coverUrl };
                setCourseBg(coverUrl);
                if (stillActive()) {
                  commitCourse(working);
                  showDraftMessage('AI cover image ready ✓');
                }
              } catch (err: any) {
                console.warn('[ImageService] Cover generation failed, retrying once:', err);
                if (isImageAuthOrCreditStop(err)) {
                  showDraftMessage(publicImageError(err));
                } else {
                  try {
                    await new Promise(r => setTimeout(r, 2000));
                    if (!stillActive()) return;
                    const aiCover = await generateCourseCoverImage(working.title || 'Course', working.description);
                    coverUrl = aiCover;
                    working = { ...working, coverImage: coverUrl };
                    setCourseBg(coverUrl);
                    if (stillActive()) {
                      commitCourse(working);
                      showDraftMessage('AI cover image ready ✓');
                    }
                  } catch (err2: any) {
                    console.warn('[ImageService] Cover generation failed:', err2);
                    showDraftMessage(publicImageError(err2));
                  }
                }
              }
            } else if (wantsAi && !coverUrl) {
              console.warn('[ImageService] AI images enabled but no cover URL after cover phase');
            }

            showDraftMessage('Generating content visuals…');
            setImageProgress({ isRunning: false, isDone: false, current: 0, total: 0, error: null });
            const { enrichHotspotAndCarouselImages } = await import('./services/imageService');
            let next = await enrichHotspotAndCarouselImages(working, imgs, {
              generateAi: wantsAi || wantsHotspotBackdrop,
              useSource: wantsSource,
              hotspotOnly: !wantsAi && wantsHotspotBackdrop,
            });
            if (coverUrl) next = { ...next, coverImage: coverUrl };
            next = seedFloatingFromCourse(next) || next;
            if (!stillActive()) return;
            commitCourse(next);

            if (wantsAi) {
              const onImageProgress = (applied: number, total: number, latest?: any, meta?: { tried: number }) => {
                if (!stillActive()) return;
                if (latest) {
                  const cleaned = stripCourseAutoPromotedFloating(latest);
                  const withCover = coverUrl ? { ...cleaned, coverImage: cleaned.coverImage || coverUrl } : cleaned;
                  const seeded = seedFloatingFromCourse(withCover) || withCover;
                  commitCourse(seeded);
                  next = seeded;
                }
                setImageProgress({
                  isRunning: true,
                  isDone: false,
                  current: applied,
                  total,
                  error: null,
                  tried: meta?.tried,
                });
              };
              let imageResult = await generateContentSlideImages(
                next,
                onImageProgress,
                { shouldCancel: () => !stillActive() },
              );
              if (
                stillActive() &&
                imageResult.jobsApplied === 0 &&
                isApiColdStart(imageResult.lastError)
              ) {
                await waitForApiWarm({ timeoutMs: 30000 });
                if (stillActive()) {
                  imageResult = await generateContentSlideImages(
                    next,
                    onImageProgress,
                    { shouldCancel: () => !stillActive() },
                  );
                }
              }
              if (!stillActive()) return;
              next = stripCourseAutoPromotedFloating(imageResult.course);
              if (coverUrl) next = { ...next, coverImage: next.coverImage || coverUrl };
              next = seedFloatingFromCourse(next) || next;
              commitCourse(next);
              setImageProgress(finishImageGenProgress(imageResult));
            }
          } catch (err: any) {
            console.warn('[ImageService] Background imagery failed:', err);
            if (stillActive()) {
              const cold = isApiColdStart(err);
              setImageProgress(prev => ({
                ...prev,
                isRunning: cold ? true : false,
                isDone: cold ? false : prev.total > 0,
                error: cold ? null : publicImageError(err),
              }));
            }
          } finally {
            if (stillActive()) setIsGeneratingImages(false);
          }
        }

        if (!stillActive()) return;

        try {
          const report = await qcTask;
          if (!stillActive()) return;
          if (report.issues.some(i => i.autoFixable)) {
            const { course: fixedCourse } = autoFixCourse(working, report);
            const merged = mergeImageryInto(fixedCourse, working, coverUrl);
            const seeded = seedFloatingFromCourse(merged) || merged;
            if (!stillActive()) return;
            commitCourse(seeded);
          }
        } catch {
          // QC failure is non-fatal
        }

        if (!stillActive()) return;

        try {
          const diagramSlides = (working.modules || []).flatMap((m: any) =>
            (m.slides || []).filter((s: any) => s.type === 'diagram' && s.data?.mermaidCode)
          );
          if (diagramSlides.length) {
            const mermaid = (await import('mermaid')).default;
            mermaid.initialize({ startOnLoad: false, theme: 'base', securityLevel: 'loose' });
            for (const s of diagramSlides.slice(0, 8)) {
              try {
                const source = sanitizeMermaidCode(String(s.data.mermaidCode)) || String(s.data.mermaidCode);
                const { svg } = await mermaid.render(`prewarm-${s.id}-${Date.now()}`, source);
                if (svg) working = stampDiagramSnapshot(working, s.id, svg, source);
              } catch { /* non-fatal */ }
            }
            if (stillActive()) commitCourse(working);
          }
        } catch { /* mermaid optional */ }

        if (examGenPromiseRef.current) {
          try {
            const qs = await examGenPromiseRef.current;
            if (qs?.length && stillActive()) {
              setExamQuestions(qs);
              setCourse(prev => prev ? { ...prev, examQuestions: qs } : prev);
              setOriginalCourse(prev => prev ? { ...prev, examQuestions: qs } : prev);
              working = { ...working, examQuestions: qs };
            }
          } catch (e) {
            console.warn('[Mastery Quiz] Await pre-generation failed:', e);
          } finally {
            if (stillActive()) {
              setIsGeneratingExam(false);
              examGenPromiseRef.current = null;
            }
          }
        }
      } finally {
        if (stillActive()) {
          setIsGeneratingImages(false);
          setIsRunningQC(false);
          setQcPhase(null);
        }
      }
    })();
  };

  finalizeGeneratedCourseRef.current = finalizeGeneratedCourse;

  /** Regenerate a blank/empty slide in-place from the course topic. */
  const regenerateBlankSlide = async (slide: Slide) => {
    if (!course || !slide?.id) return;
    setRegeneratingSlideId(slide.id);
    try {
      const targetType = normalizeRegenSlideType(slide);
      const isTakeaway = slide.type === 'key-takeaways' || /key\s*takeaway/i.test(slide.title || '');
      try {
        const result = await regenerateSlideData(
          slide,
          course.title ?? '',
          isTakeaway ? 'content' : targetType,
          fileSourceConfig()
        );
        await applySlideRegenAndAudio(slide, {
          ...result,
          type: isTakeaway ? 'key-takeaways' : result.type,
          data: isTakeaway && !result.data
            ? {
                objectives: [
                  { id: '1', label: `Review ${slide.title}`, content: '' },
                  { id: '2', label: 'Apply the core module practices', content: '' },
                  { id: '3', label: 'Confirm understanding before moving on', content: '' },
                  { id: '4', label: 'Follow up with next steps', content: '' },
                ],
              }
            : result.data,
        });
        showDraftMessage('Slide regenerated ✓');
      } catch (err: any) {
        console.warn('[regenerateBlankSlide] AI failed; leaving the existing slide', err);
        showDraftMessage(
          isAnalysisTransient(err) || isAnalysisTransient(err?.message)
            ? SERVER_WARMING_MESSAGE
            : REGEN_KEEP_SLIDE_MESSAGE,
        );
      }
    } finally {
      setRegeneratingSlideId(null);
    }
  };

  /** Open Edit Slide drawer on Regenerate tab with intended type preselected. */
  const openRegenerateSlideDrawer = (slide?: Slide | null) => {
    const s = attachMasteryExamForEdit(slide || currentSlide, examQuestions);
    if (!s) return;
    const normalized = normalizeRegenSlideType(s);
    editingSlideRef.current = s;
    editingSlideSourceRef.current = slide || currentSlide;
    setEditingSlide(s);
    setEditDrawerOpen(true);
    setEditDrawerTab('regenerate');
    setRegenTargetType(normalized);
    setRegenNoInteraction(normalized === 'content' || s.type === 'summary' || s.type === 'key-takeaways');
  };

  const isSyntheticSlideId = (id?: string | null) =>
    typeof id === 'string' && id.startsWith('__') && id.endsWith('__');

  /** Jobs for injected slides (cover / tour / objectives / module title+overview) currently in the player. */
  const collectSyntheticNarrationJobs = (slides: Slide[] = allSlides): Array<{ id: string; text: string; voiceOverUrl?: string }> =>
    slides
      .filter(s => isSyntheticSlideId(s?.id) && !['__closing__', '__exam-intro__', '__mastery-exam__', '__exam-results__'].includes(String(s.id)))
      .map(s => ({
        id: String(s.id),
        text: String(s.voiceOverText || s.narration || '').trim(),
        voiceOverUrl: s.voiceOverUrl,
      }))
      .filter(j => j.text.length > 0);

  /** Rebuild TTS for every narratable slide + synthetic cover/objectives/module audio.
   *  This control is a full rebuild (the menu says “every slide”). Auto-resume after a
   *  dropped connection still fills gaps only, so finished clips in that run are kept. */
  const regenerateAllNarration = async () => {
    if (!course?.modules) return;
    if (ttsProgress.isRunning) {
      showDraftMessage('Narration is already generating…');
      return;
    }
    setShowEditMenu(false);
    showDraftMessage('Regenerating all narration…');
    try {
      const syntheticJobs = collectSyntheticNarrationJobs(allSlides).map(j => ({
        ...j,
        title: j.id,
      }));
      const outcome = await generateTTS(course, setCourse, ttsVoice, undefined, {
        onlyMissing: false,
        synthetic: syntheticJobs,
        setSyntheticAudioMap,
      });
      setVoiceOverEnabled(true);
      const queued = outcome?.queued ?? 0;
      const skipped = outcome?.skippedNoText ?? 0;
      if (queued === 0 && skipped > 0) {
        showDraftMessage(
          `No new audio. ${skipped} teaching slide${skipped === 1 ? '' : 's'} have no narration script — they stayed silent. Check Edit → Audio, or regenerate those slides.`
        );
      } else if (queued === 0) {
        showDraftMessage('No narratable slides were found to generate.');
      } else if (skipped > 0) {
        showDraftMessage(
          `${queued} clip${queued === 1 ? '' : 's'} generated. ${skipped} teaching slide${skipped === 1 ? '' : 's'} still have no narration script. Save the draft to keep audio.`
        );
      } else {
        showDraftMessage(
          syntheticJobs.length > 0
            ? 'All narration regenerated (content + system slides). Save the draft to keep audio for next time.'
            : 'Content narration regenerated. No system-slide narration text was found — check Edit → Audio on module title/overview slides.'
        );
      }
    } catch (err: any) {
      console.error('[TTS] Regenerate all failed:', err);
      const { formatTtsErrorForUser } = await import('./services/ttsService');
      showDraftMessage(formatTtsErrorForUser(err) || 'Failed to regenerate narration.');
    }
  };

  const retryMissingNarration = async () => {
    if (!course?.modules) return;
    if (ttsProgress.isRunning) {
      showDraftMessage('Narration is already generating…');
      return;
    }
    showDraftMessage('Retrying remaining narration…');
    try {
      const syntheticJobs = collectSyntheticNarrationJobs(allSlides).map(j => ({
        ...j,
        title: j.id,
      }));
      await generateTTS(course, setCourse, ttsVoice, undefined, {
        onlyMissing: true,
        synthetic: syntheticJobs,
        setSyntheticAudioMap,
      });
      showDraftMessage('Remaining narration queued. Save the draft to keep audio.');
    } catch (err: any) {
      console.error('[TTS] Retry remaining failed:', err);
      const { formatTtsErrorForUser } = await import('./services/ttsService');
      showDraftMessage(formatTtsErrorForUser(err) || 'Failed to retry narration.');
    }
  };

  /** Strip slide imageUrl / coverImage / nested tab images (keeps course cover optional). */
  const clearCourseImages = () => {
    if (!course?.modules) return;
    if (!window.confirm('Remove images from all slides? (Course cover is kept. You can re-add via Upload or regenerate AI images later.)')) {
      return;
    }
    setShowEditMenu(false);
    pushUndo();
    setCourse(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        modules: (prev.modules || []).map((m: any) => ({
          ...m,
          slides: (m.slides || []).map((s: any) => {
            const next = { ...s };
            delete next.imageUrl;
            delete next.coverImage;
            if (next.data && typeof next.data === 'object') {
              const data = { ...next.data };
              delete data.imageUrl;
              delete data.introImageUrl;
              for (const key of ['tabs', 'items', 'cards'] as const) {
                if (!Array.isArray(data[key])) continue;
                data[key] = data[key].map((item: any) => {
                  if (!item || typeof item !== 'object') return item;
                  const copy = { ...item };
                  delete copy.imageUrl;
                  return copy;
                });
              }
              next.data = data;
            }
            return next;
          }),
        })),
      };
    });
    setFloatingImagesMap({});
    showDraftMessage('Slide images cleared. Save the draft when ready.');
  };

  /** Fill remaining empty content visuals (course-wide, ~14 cap) or this slide only. Never rewrites OST/tabs. */
  const runAiContentImages = async (opts?: {
    slideId?: string;
    jobs?: ContentImageJob[];
    includeCover?: boolean;
    skipBenefitHeuristic?: boolean;
  }) => {
    if (!course?.modules) return;
    const thisSlideOnly = !!opts?.slideId;
    const coverSlideOnly = thisSlideOnly && isCoverAuthoringSlide(currentSlide);
    if (thisSlideOnly && slideTypeSkipsAiContentImages(currentSlide?.type) && !coverSlideOnly) {
      setShowEditMenu(false);
      showDraftMessage(
        'This slide type does not get AI images (quizzes, objectives). Use Upload media, or Generate AI images to fill remaining content slides.'
      );
      return;
    }
    setShowEditMenu(false);
    const token = ++imageGenTokenRef.current;
    setIsGeneratingImages(true);
    setImageProgress({ isRunning: true, isDone: false, current: 0, total: 0, error: null, stopping: false });
    showDraftMessage(
      thisSlideOnly
        ? 'Generating AI image for this slide…'
        : 'Generating AI images for slides without visuals…'
    );
    try {
      const { generateContentSlideImages, generateCourseCoverImage } = await import('./services/imageService');
      let working: any = course;
      let coverMade = false;
      const coverEmpty = !working.coverImage
        && !(Array.isArray(working.coverFloatingMedia) && working.coverFloatingMedia.length);
      const wantCover = coverEmpty && (
        coverSlideOnly
        || (!thisSlideOnly && (opts?.includeCover !== false) && (opts?.includeCover === true || opts?.jobs == null))
      );
      if (wantCover && imageGenTokenRef.current === token) {
        setImageJobStatus(prev => ({ ...prev, cover: 'generating' }));
        try {
          const cover = await generateCourseCoverImage(working.title || 'Course', working.description || '');
          if (cover) {
            coverMade = true;
            working = { ...working, coverImage: cover };
            setCourse(working);
            setCourseBg(cover);
            setImageJobStatus(prev => ({ ...prev, cover: 'done' }));
          } else {
            setImageJobStatus(prev => ({ ...prev, cover: 'skipped' }));
          }
        } catch (e) {
          console.warn('[Images] Cover regen failed', e);
          setImageJobStatus(prev => ({ ...prev, cover: 'skipped' }));
        }
      }
      if (imageGenTokenRef.current !== token) {
        showDraftMessage(
          coverMade
            ? 'Stopped image generation. Cover was updated — Save the draft to keep it.'
            : 'Stopped image generation.'
        );
        return;
      }
      const imageResult = await generateContentSlideImages(
        working,
        (applied, total, latest, meta) => {
          if (latest) {
            const next = stripCourseAutoPromotedFloating(latest);
            setCourse(next);
            setFloatingImagesMap(floatingMapFromCourse(next));
            working = next;
          }
          setImageProgress({
            isRunning: true,
            isDone: false,
            current: applied,
            total,
            error: null,
            stopping: imageGenTokenRef.current !== token,
            tried: meta?.tried,
          });
        },
        {
          ...(thisSlideOnly ? { slideId: opts!.slideId } : {}),
          ...(Array.isArray(opts?.jobs) ? { jobs: opts.jobs } : {}),
          skipBenefitHeuristic: !!opts?.skipBenefitHeuristic,
          shouldCancel: () => imageGenTokenRef.current !== token,
          onJob: (job, status) => {
            const key = contentImageJobKey(job);
            setImageJobStatus(prev => ({
              ...prev,
              [key]: status === 'started' ? 'generating' : status === 'done' ? 'done' : 'skipped',
            }));
          },
        },
      );
      const cancelled = imageGenTokenRef.current !== token;
      const { course: withImages, jobsAttempted, jobsApplied, lastError } = imageResult;
      working = stripCourseAutoPromotedFloating(withImages);
      setFloatingImagesMap(floatingMapFromCourse(working));
      setCourse(working);
      const failMsg = publicImageError(lastError || 'No image was returned.');
      setImageProgress(finishImageGenProgress({
        ...imageResult,
        lastError: lastError ? failMsg : null,
      }));
      if (cancelled) {
        showDraftMessage(
          jobsApplied > 0
            ? `Stopped image generation. ${jobsApplied} visual${jobsApplied === 1 ? '' : 's'} kept — Save the draft to keep them.`
            : 'Stopped image generation.'
        );
      } else if (!coverMade && jobsAttempted === 0) {
        showDraftMessage(
          thisSlideOnly
            ? 'This slide already has an image, or it is not a content/tab slide. Remove the photo first to generate a new one. Crop and Move still work on the current image.'
            : 'No eligible slides for AI images. Objectives, overviews, and quizzes are skipped — only content/tabs that still need visuals are filled. Use Upload Image for a specific slide.'
        );
      } else if (coverMade || jobsApplied > 0) {
        const parts = [
          coverMade ? 'cover updated' : null,
          jobsApplied > 0 ? `${jobsApplied} content visual${jobsApplied === 1 ? '' : 's'}` : null,
        ].filter(Boolean);
        showDraftMessage(
          parts.length
            ? `AI images updated (${parts.join(', ')}). Text and interactions were not changed. Save the draft to keep them.`
            : 'AI images updated. Save the draft to keep them.'
        );
      }
    } catch (err: any) {
      console.error('[Images] Regen failed:', err);
      const cold = isApiColdStart(err);
      setImageProgress(prev => ({
        ...prev,
        isRunning: cold ? true : false,
        isDone: cold ? false : prev.total > 0,
        error: cold ? null : publicImageError(err),
      }));
      if (!cold) showDraftMessage(publicImageError(err));
    } finally {
      setIsGeneratingImages(false);
    }
  };

  const openGenerateImagesPicker = () => {
    if (!course?.modules) return;
    setShowEditMenu(false);
    const jobs = collectContentImageJobs(course, { skipBenefitHeuristic: true, noCap: true });
    const groups = groupContentImageJobs(jobs, tocRefBySlideId);
    const coverMissing = !course.coverImage;
    setImagePickJobs(jobs);
    setImagePickGroups(groups);
    setImagePickCoverMissing(coverMissing);
    setImageSelectedSlideIds(slideIdsCoveringPictures(jobs, MAX_CONTENT_AI_IMAGES));
    setImageCoverSelected(coverMissing);
    setImagePickOpen(true);
  };

  const confirmGenerateImagesFromPicker = () => {
    const selected = new Set(imageSelectedSlideIds);
    const jobs = imagePickJobs.filter(j => selected.has(j.slideId));
    const includeCover = imagePickCoverMissing && imageCoverSelected;
    const jobKeys = new Set(jobs.map(j => contentImageJobKey(j)));
    const groups = imagePickGroups
      .map(g => ({ ...g, jobs: g.jobs.filter(j => jobKeys.has(contentImageJobKey(j))) }))
      .filter(g => g.jobs.length > 0);
    const status: Record<string, ContentImageJobStatus> = {};
    if (includeCover) status.cover = 'pending';
    for (const job of jobs) status[contentImageJobKey(job)] = 'pending';
    setImageRunGroups(groups);
    setImageRunCover(includeCover);
    setImageJobStatus(status);
    setImagePickOpen(false);
    void runAiContentImages({ jobs, includeCover, skipBenefitHeuristic: true });
  };

  const regenerateAiImages = () => openGenerateImagesPicker();
  const coverImageErrorMessage = (err: unknown) => publicImageError(err);
  const regenerateCoverImage = async (opts?: { title?: string; description?: string }) => {
    const live = courseRef.current || course;
    if (!live || coverRegenBusyRef.current) return;
    coverRegenBusyRef.current = true;
    setCoverRegenBusy(true);
    setShowEditMenu(false);
    showDraftMessage('Waking the image server…');
    try {
      await waitForApiWarm({ timeoutMs: 40000 });
      showDraftMessage('Generating cover image…');
      const { generateCourseCoverImage } = await import('./services/imageService');
      const cover = await generateCourseCoverImage(
        (opts?.title || live.title || 'Course').trim(),
        (opts?.description ?? live.description ?? '').trim(),
      );
      if (!cover) {
        showDraftMessage('The image model did not send a picture back. Try AI again.');
        return;
      }
      setCourse((prev: any) => applyCoverMediaPatch(prev, {
        coverImage: cover,
        coverPanelHidden: false,
        floatingMedia: [],
      }));
      setFloatingImagesMap(prev => {
        const next = { ...prev };
        delete next[COVER_SLIDE_ID];
        return next;
      });
      setCourseBg(cover);
      showDraftMessage('Cover image updated ✓');
    } catch (err: any) {
      console.error('[Images] Cover regenerate failed:', err);
      showDraftMessage(coverImageErrorMessage(err));
    } finally {
      coverRegenBusyRef.current = false;
      setCoverRegenBusy(false);
    }
  };
  const regenerateAiImagesForCurrentSlide = () => {
    if (!currentSlide?.id || !course?.modules) return;
    if (isCoverAuthoringSlide(currentSlide)) {
      void regenerateCoverImage();
      return;
    }
    const jobs = collectContentImageJobs(course, {
      slideId: currentSlide.id,
      skipBenefitHeuristic: true,
    });
    const groups = groupContentImageJobs(jobs, tocRefBySlideId);
    const status: Record<string, ContentImageJobStatus> = {};
    for (const job of jobs) status[contentImageJobKey(job)] = 'pending';
    setImageRunGroups(groups);
    setImageRunCover(false);
    setImageJobStatus(status);
    void runAiContentImages({ slideId: currentSlide.id, jobs, skipBenefitHeuristic: true });
  };

  const hydrateCourse = async () => {
    setError(null);
    setIsHydrating(true);
    setProgress(10);
    try {
      const warmed = await waitForApiWarm({ timeoutMs: ANALYSIS_WARM_TIMEOUT_MS });
      if (!warmed) {
        setError(SERVER_WARMING_MESSAGE);
        return;
      }
      // Snapshot live Course Settings so multimedia / VO aren't stale vs React batching.
      const settingsSnap = collectCurrentSettings();
      const contentInteractions = stripParkedInteractionTypes((settingsSnap.interactionTypes || []).filter(
        t => !['sorting', 'matching', 'drop-targets', 'multiple-choice', 'multiple-answers', 'quiz'].includes(t)
      ));
      const finalCourse = await hydrateCourseContent(
        outlineDraft!,
        prompt,
        {
          courseType: settingsSnap.preset,
          scenarioConfig: undefined,
          interactionTypes: contentInteractions,
          includeDiagrams: settingsSnap.includeDiagrams !== false,
          includeKnowledgeChecks: true,
          knowledgeCheckMode: settingsSnap.examConfig.knowledgeCheckMode || 'per-module',
          knowledgeCheckCount: settingsSnap.examConfig.knowledgeCheckCount ?? 1,
          quizActivityTypes: (
            Array.isArray(settingsSnap.examConfig.knowledgeCheckQuestionTypes)
              ? settingsSnap.examConfig.knowledgeCheckQuestionTypes
              : ['sorting', 'matching', 'drop-targets']
          ).filter(t =>
            ['sorting', 'matching', 'drop-targets', 'mc', 'ma', 'tf'].includes(t)
          ),
          ...fileSourceConfig(),
        },
        // Leave 55–100% for images + audio in finalize
        (pct) => setProgress(Math.round(pct * 0.55))
      );
      await finalizeGeneratedCourse(finalCourse, settingsSnap);
    } catch (e: any) {
      setError(formatHydrateFailure(e));
    } finally {
      setIsHydrating(false);
      setProgress(0);
    }
  };

  const handleCreateReviewLink = async () => {
    if (!course || reviewLinkBusy) return;
    setReviewLinkBusy(true);
    setReviewLinkError(null);
    try {
      const snapshot = await buildReviewSnapshot({
        course,
        playerConfig,
        theme,
        navigationMode,
        requireInteractionsComplete,
        voiceOverEnabled,
        learningObjectives,
        syntheticSlideOverrides,
        syntheticAudioMap,
        examQuestions,
        examConfig,
        includeModuleOverviewSlides,
        includeModuleTitleSlides,
        includeSummarySlides,
        imageMode,
        imagePlaceholders,
        processSkin,
        processShowStepLabels,
        verticalTabSkin,
        verticalTabColorMode,
        verticalTabUnifyColor,
        verticalTabWellColor,
        floatingImagesMap,
      });
      const created = await createReviewLink(snapshot, course.title || 'Untitled Course');
      setReviewLinkUrl(created.url);
      setReviewLinkExpiresAt(created.expiresAt);
    } catch (e: any) {
      setReviewLinkError(e?.message || 'Could not create a review link.');
    } finally {
      setReviewLinkBusy(false);
    }
  };

  const exportScorm = async () => {
    if (!course || isExporting) return;
    setIsExporting(true);
    setExportProgress(0);
    try {
      const { persistCourseAudioUrls, persistSyntheticAudioMap } = await import('./services/ttsService');
      const packagedCourse = {
        ...stampFloatingMediaOnCourse(
          ensureHubImage(await persistCourseAudioUrls(course), navigationMode),
          floatingImagesMap,
        ),
        imagePlaceholders,
      };
      const packagedSynth = await persistSyntheticAudioMap(syntheticAudioMap || {});
      const blob = await createScormPackage(packagedCourse, {
        version: scormVersion,
        onProgress: (pct) => setExportProgress(pct),
        runtime: {
          playerConfig,
          theme,
          navigationMode,
          requireInteractionsComplete,
          voiceOverEnabled,
          learningObjectives,
          syntheticSlideOverrides,
          syntheticAudioMap: packagedSynth,
          examQuestions,
          examConfig,
          includeModuleOverviewSlides,
          includeModuleTitleSlides,
          includeSummarySlides,
          imageMode,
          imagePlaceholders,
          processSkin,
          processShowStepLabels,
          verticalTabSkin,
          verticalTabColorMode,
          verticalTabUnifyColor,
          verticalTabWellColor,
          floatingImagesMap,
        },
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${course.title.replace(/\s+/g, '_')}_SCORM${scormVersion === '2004' ? '2004' : '12'}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      console.error('Failed to export SCORM', e);
      alert('SCORM export failed: ' + (e?.message || 'Unknown error'));
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const exportReviewScript = async () => {
    if (!course || isExportingReviewScript || !allSlides.length) return;
    setIsExportingReviewScript(true);
    try {
      await downloadReviewScriptDocx(course.title || 'Untitled Course', allSlides, {
        examQuestions,
      });
      showDraftMessage('Downloaded the review script (OST and narration) as a Word file.');
    } catch (e: any) {
      console.error('Failed to export review script', e);
      showDraftMessage(e?.message || 'Could not build the review script.');
    } finally {
      setIsExportingReviewScript(false);
    }
  };

  const commitCourseObjectives = (cleaned: any[], choice: ObjectiveSyncChoice | null, plan: ObjectiveSyncPlan | null) => {
    setLearningObjectives(cleaned as any);
    if (choice && plan) {
      setCourse(prev => {
        if (!prev) return prev;
        return applyObjectiveModuleSync(prev, learningObjectives, cleaned, plan, choice);
      });
    }
    setObjectiveSyncPending(null);
  };

  const handleUpdateSlideMedia = (slideId: string, updates: any) => {
    const id = String(slideId || '').trim();
    if (!id) return;
    if (id === COVER_SLIDE_ID) {
      setCourse(prev => applyCoverMediaPatch(prev, {
        ...('coverImage' in updates ? { coverImage: updates.coverImage } : {}),
        ...('floatingMedia' in updates ? { floatingMedia: updates.floatingMedia } : {}),
      }));
      if ('coverImage' in updates) setCourseBg(updates.coverImage || null);
      return;
    }
    if (id === HUB_SLIDE_ID) {
      setCourse(prev => applyHubMediaPatch(prev, {
        ...('hubImage' in updates ? { hubImage: updates.hubImage } : {}),
        ...('imageUrl' in updates ? { hubImage: updates.imageUrl } : {}),
        ...('floatingMedia' in updates ? { floatingMedia: updates.floatingMedia } : {}),
      }));
      return;
    }
    setCourse(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        modules: (prev.modules || []).map((mod: any) => ({
          ...mod,
          slides: (mod.slides || []).map((s: any) =>
            slidesMatchId(s.id, id) ? omitUndefinedDeep({ ...s, ...updates }) : s
          ),
        })),
      };
    });
  };

  /** Apply AI regen to ONE slide by id, then rebuild narration audio for that slide. */
  async function applySlideRegenAndAudio(
    slideSnapshot: any,
    result: { type: string; data?: any; content?: string; voiceOverText?: string },
  ) {
    const id = String(slideSnapshot?.id || '').trim();
    if (!id) {
      throw new Error('This slide has no id — cannot update it without risking other slides.');
    }
    pushUndo();
    setCourse((prev: any) => {
      if (!prev) return prev;
      return patchCourseSlideById(prev, id, (s: any) => mergeRegenIntoSlide(s, result));
    });

    const newScript = String(result.voiceOverText || '').trim();
    const skipAudio = slideSkipsNarration({ ...slideSnapshot, type: result.type, voiceOverText: newScript });
    if (!voiceOverEnabled || skipAudio || !newScript) return;

    showDraftMessage('Regenerating narration audio…');
    try {
      const { generateSlideTTS: genTTS, urlToDataUrl } = await import('./services/ttsService');
      const toDurable = async (blobUrl: string) => {
        try { return await urlToDataUrl(blobUrl); } catch { return blobUrl; }
      };
      const durable = await toDurable(await genTTS(newScript, { voice: ttsVoice as any }));
      void stashAudioUrl(`slide:${id}`, durable);
      handleUpdateSlideMedia(id, stampSpokenClip({}, durable, newScript));

      const listKey = Array.isArray(result.data?.tabs) ? 'tabs' : Array.isArray(result.data?.items) ? 'items' : null;
      const tabs: any[] = listKey ? [...(result.data?.[listKey] || [])] : [];
      const tabJobs = tabs
        .map((t, i) => ({ t, i, text: String(t?.voiceOverText || '').trim() }))
        .filter(j => j.text);
      if (isTabbedNarrationType(result.type) && listKey && tabJobs.length) {
        const nextTabs = [...tabs];
        for (let n = 0; n < tabJobs.length; n++) {
          const job = tabJobs[n];
          showDraftMessage(`Generating tab audio ${n + 1}/${tabJobs.length}…`);
          const tabUrl = await toDurable(await genTTS(job.text, { voice: ttsVoice as any }));
          nextTabs[job.i] = stampSpokenClip(nextTabs[job.i], tabUrl, job.text);
          void stashAudioUrl(`tab:${id}:${listKey}:${job.t?.id}`, tabUrl);
          await new Promise(r => setTimeout(r, 200));
        }
        setCourse(prev => {
          if (!prev) return prev;
          return patchCourseSlideById(prev, id, (s: any) => ({
            ...s,
            voiceOverUrl: durable,
            data: { ...(s.data || {}), [listKey]: nextTabs },
          }));
        });
      }
    } catch (e) {
      console.warn('[slide regen] TTS failed', e);
      showDraftMessage('Slide updated. Audio could not be regenerated — use Regenerate audio on this slide.');
    }
  }

  const handleMoveCurrentSlide = (delta: -1 | 1) => {
    if (!course || !currentSlide || isLearnerPlayer) return;
    const id = String(currentSlide.id || '').trim();
    if (!id) return;
    const moved = moveSlideInCourse(courseRef.current || course, id, delta);
    if (!moved) {
      showDraftMessage(delta < 0 ? 'Already at the start of this module.' : 'Already at the end of this module.');
      return;
    }
    pushUndo();
    setCourse(moved);
    setPendingSlideFocusId(id);
  };

  const slideMove = slideReorderState(course, currentSlide?.id);

  const handleDeleteCurrentSlide = () => {
    if (!course || !currentSlide || isLearnerPlayer) return;
    if (!isDeletableCourseSlide(currentSlide)) {
      showDraftMessage('Course chrome (title, overview, quiz) can’t be deleted. Delete a teaching slide instead.');
      setDeleteConfirmOpen(false);
      return;
    }
    if (countRealModuleSlides(course) <= 1) {
      showDraftMessage('Keep at least one content slide. Add a replacement first if you need to replace this one.');
      setDeleteConfirmOpen(false);
      return;
    }
    const stayIndex = Math.max(0, currentSlideIndex - 1);
    pushUndo();
    const next = deleteSlideById(course, currentSlide.id);
    if (!next) {
      showDraftMessage('This slide can’t be deleted.');
      setDeleteConfirmOpen(false);
      return;
    }
    setCourse(next);
    setCurrentSlideIndex(stayIndex);
    setDeleteConfirmOpen(false);
    const gone = String(currentSlide.id);
    setFloatingImagesMap(prev => {
      if (!prev[gone]) return prev;
      const { [gone]: _drop, ...rest } = prev;
      return rest;
    });
    showDraftMessage('Slide deleted. Use Undo to restore it.');
  };

  const handleGenerateAddedContent = async (form: AddContentForm) => {
    if (!course || isLearnerPlayer) return;
    if (addingContentRef.current) return;
    const specify = form.scope === 'slide' && form.authoring === 'specify';
    const brief = form.brief.trim();
    if (!specify && brief.length < 8) {
      showDraftMessage('Paste the source content to teach, then generate.');
      return;
    }
    if (specify && isSpecifyTabbedType(form.specifyType)) {
      if (filledSpecifyTabCount(form.specifyTabs) < MIN_SPECIFY_TABS) {
        showDraftMessage('Add at least two steps or tabs with a heading or on-screen text.');
        return;
      }
    } else if (specify && !form.ostText.trim() && !form.narrationText.trim()) {
      showDraftMessage('Enter on-screen text or narration for the new slide.');
      return;
    }
    addingContentRef.current = true;
    setIsAddingContent(true);
    showDraftMessage(specify ? 'Adding slide…' : 'Generating new content…');
    try {
      if (!specify) {
        const warmed = await waitForApiWarm({ timeoutMs: ANALYSIS_WARM_TIMEOUT_MS });
        if (!warmed) {
          showDraftMessage(SERVER_WARMING_MESSAGE);
          return;
        }
      }
      const live = courseRef.current || course;
      const moduleIdx = resolveInsertModuleIndex(live, currentSlide);
      const hostModule = live.modules?.[moduleIdx];
      const allowQuiz = (form.preferredTypes || []).some(t => isQuizishSlideType({ type: t }));
      const typePool = form.preferredTypes?.length ? form.preferredTypes : (interactionTypes || []);
      const result = specify
        ? {
            slides: [buildSpecifiedSlide({
              title: form.titleHint,
              ost: form.ostText,
              narration: form.narrationText,
              type: form.specifyType,
              tabs: form.specifyTabs,
              showProcessStepLabels: form.showProcessStepLabels,
            })],
          }
        : await generateInsertedContent({
        courseTitle: live.title || 'Course',
        courseDescription: live.description || courseDescription,
        moduleTitle: hostModule?.title || `Module ${moduleIdx + 1}`,
        existingSlideTitles: (hostModule?.slides || []).map((s: any) => String(s?.title || '')).filter(Boolean),
        brief,
        titleHint: form.titleHint,
        newObjective: form.newObjective,
        scope: form.scope,
        slideCount: form.slideCount,
        autoSlideCount: form.autoSlideCount,
        allowedInteractionTypes: allowQuiz
          ? typePool
          : typePool.filter(t => !isQuizishSlideType({ type: t })),
        includeDiagrams: includeDiagrams !== false || typePool.includes('diagram'),
      });
      if (!result.slides.length) throw new Error('No slides were generated.');
      pushUndo();
      const insertOpts = {
        placement: form.placement,
        currentSlide,
        newModule: form.placement === 'new-module'
          ? { title: result.moduleTitle || form.titleHint || 'New module', description: result.objective || form.newObjective || '' }
          : undefined,
      };
      const baseNow = courseRef.current || live;
      const spliced = insertSlidesIntoCourse(baseNow, result.slides, insertOpts);
      if (!spliced) throw new Error('Those slides already exist in this module.');
      setCourse(spliced.course);
      if (form.placement === 'new-module') {
        const terminal = result.objective || form.newObjective || result.moduleTitle || 'New module';
        setLearningObjectives(prev => [
          ...prev,
          { terminalObjective: terminal, enablingObjectives: form.newObjective ? [form.newObjective] : [] },
        ]);
      }
      setPendingSlideFocusId(spliced.firstId);
      setAddContentOpen(false);
      const n = spliced.inserted.length;
      showDraftMessage(n === 1 ? 'Slide added. Use Undo if this isn’t what you wanted.' : `${n} slides added. Use Undo if this isn’t what you wanted.`);
      addingContentRef.current = false;
      setIsAddingContent(false);

      if (voiceOverEnabled) {
        if (ttsProgress.isRunning) {
          showDraftMessage('Slide added. Narration is already generating…');
        } else {
          try {
            await generateTTS({ modules: [{ slides: spliced.inserted }] }, setCourse, ttsVoice);
          } catch (e: any) {
            console.warn('[add content] TTS failed', e);
            const { formatTtsErrorForUser } = await import('./services/ttsService');
            showDraftMessage(`${formatTtsErrorForUser(e)} — use Edit → Regenerate audio to retry.`);
          }
        }
      }
    } catch (e: any) {
      showDraftMessage(formatAddContentFailure(e));
    } finally {
      addingContentRef.current = false;
      setIsAddingContent(false);
    }
  };

  const finishQcApplyUi = (confirmedIds: string[], options?: { dismissRemaining?: boolean }) => {
    const dismissRemaining = !!options?.dismissRemaining;
    const applied = new Set(confirmedIds);
    if (dismissRemaining) {
      setQcReport(null);
      setQcConfirmed(new Set());
      setQcDeclined(new Set());
      setQcModalOpen(false);
      return;
    }
    const remaining = (qcReport?.issues ?? []).filter(i => !applied.has(i.id));
    if (remaining.length === 0) {
      setQcReport(null);
      setQcConfirmed(new Set());
      setQcDeclined(new Set());
      setQcModalOpen(false);
      return;
    }
    setQcReport(prev => prev ? {
      ...prev,
      issues: remaining,
      totalIssues: remaining.length,
      errors: remaining.filter(i => i.severity === 'error').length,
      warnings: remaining.filter(i => i.severity === 'warning').length,
      info: remaining.filter(i => i.severity === 'info').length,
    } : null);
    setQcConfirmed(new Set());
    const remainingIds = new Set(remaining.map(i => i.id));
    setQcDeclined(prev => {
      const next = new Set<string>();
      prev.forEach(id => { if (remainingIds.has(id)) next.add(id); });
      return next;
    });
  };

  async function applyQcConfirmedFixes(
    confirmedIds: string[],
    options?: { dismissRemaining?: boolean },
    regenAudioSlideIds: string[] = [],
  ) {
    if (course && qcReport) {
      const fixed = applyConfirmedFixes(course, confirmedIds, qcReport);
      pushUndo();
      setCourse(fixed);
      if (voiceOverEnabled && regenAudioSlideIds.length) {
        showDraftMessage('Regenerating narration audio for QA fixes…');
        try {
          const { generateSlideTTS: genTTS, urlToDataUrl } = await import('./services/ttsService');
          const toDurable = async (blobUrl: string) => {
            try { return await urlToDataUrl(blobUrl); } catch { return blobUrl; }
          };
          for (const slideId of regenAudioSlideIds) {
            let found: any = null;
            for (const m of fixed.modules || []) {
              found = (m.slides || []).find((s: any) => slidesMatchId(s.id, slideId));
              if (found) break;
            }
            if (!found || slideSkipsNarration(found)) continue;
            const script = String(found.voiceOverText || found.narration || '').trim();
            if (script) {
              const durable = await toDurable(await genTTS(script, { voice: ttsVoice as any }));
              void stashAudioUrl(`slide:${slideId}`, durable);
              handleUpdateSlideMedia(slideId, stampSpokenClip({
                voiceOverText: found.voiceOverText,
                narration: found.narration,
              }, durable, script));
            }
            const listKey = Array.isArray(found.data?.tabs) ? 'tabs' : Array.isArray(found.data?.items) ? 'items' : null;
            if (isTabbedNarrationType(found.type) && listKey) {
              const tabs = [...(found.data[listKey] || [])];
              let changed = false;
              for (let i = 0; i < tabs.length; i++) {
                const text = String(tabs[i]?.voiceOverText || '').trim();
                if (!text) continue;
                const tabUrl = await toDurable(await genTTS(text, { voice: ttsVoice as any }));
                tabs[i] = stampSpokenClip(tabs[i], tabUrl, text);
                void stashAudioUrl(`tab:${slideId}:${listKey}:${tabs[i].id}`, tabUrl);
                changed = true;
              }
              if (changed) {
                setCourse(prev => patchCourseSlideById(prev, slideId, (s: any) => ({
                  ...s,
                  data: { ...(s.data || {}), [listKey]: tabs },
                })));
              }
            }
          }
          showDraftMessage('QA fixes applied and narration audio updated ✓');
        } catch (e) {
          console.warn('[QC] audio regen failed', e);
          showDraftMessage('Text fixes applied. Audio could not be regenerated — use Regenerate audio on those slides.');
        }
      }
    }
    finishQcApplyUi(confirmedIds, options);
  };

  /** Keep floatingImagesMap and course.floatingMedia in sync (drafts / SCORM). */
  const syncFloatingImages = (slideId: string, imgs: FloatingImage[]) => {
    if (!slideId) return;
    setFloatingImagesMap(prev => ({ ...prev, [slideId]: imgs }));
    handleUpdateSlideMedia(slideId, { floatingMedia: imgs });
  };

  const promoteInFlowToFloat = (
    info: { src: string; x: number; y: number; width: number; height: number },
    tabId: string | null,
    clear: (slide: any) => any
  ) => {
    if (!currentSlide?.id) return;
    const slideId = currentSlide.id;
    const w = Number.isFinite(info.width) && info.width > 32 ? info.width : 240;
    const h = Number.isFinite(info.height) && info.height > 32 ? info.height : 180;
    const newImg: FloatingImage = {
      id: `fi-${Date.now()}`,
      url: info.src,
      x: Number.isFinite(info.x) ? info.x : 40,
      y: Number.isFinite(info.y) ? info.y : 40,
      width: w,
      height: h,
      tabId,
    };
    pushUndo();
    const floatId = isCoverAuthoringSlide(currentSlide) || isHubAuthoringSlide(currentSlide)
      ? (isHubAuthoringSlide(currentSlide) ? HUB_SLIDE_ID : COVER_SLIDE_ID)
      : slideId;
    setFloatingImagesMap(prev => ({ ...prev, [floatId]: [...(prev[floatId] || []), newImg] }));
    if (isCoverAuthoringSlide(currentSlide) || slideId === COVER_SLIDE_ID) {
      setCourse(prev => applyCoverMediaPatch(prev, {
        coverImage: undefined,
        coverPanelHidden: true,
        floatingMedia: [...(prev?.coverFloatingMedia || []), newImg],
      }));
      setCourseBg(null);
      return;
    }
    if (isHubAuthoringSlide(currentSlide) || slideId === HUB_SLIDE_ID) {
      setCourse(prev => applyHubMediaPatch(prev, {
        hubImage: undefined,
        hubPanelHidden: false,
        floatingMedia: [...(prev?.hubFloatingMedia || []), newImg],
      }));
      return;
    }
    setCourse(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        modules: (prev.modules || []).map((mod: any) => ({
          ...mod,
          slides: (mod.slides || []).map((s: any) => {
            if (!slidesMatchId(s.id, slideId)) return s;
            return omitUndefinedDeep(clear({ ...s, floatingMedia: [...(s.floatingMedia || []), newImg] }));
          }),
        })),
      };
    });
  };

  const pinFloatBackToFlow = (img: FloatingImage) => {
    if (!currentSlide?.id) return;
    const slideId = currentSlide.id;
    pushUndo();
    const next = (floatingImagesMap[slideId] || []).filter(i => i.id !== img.id);
    setFloatingImagesMap(prev => ({ ...prev, [slideId]: next }));
    if (slideId === COVER_SLIDE_ID || isCoverAuthoringSlide(currentSlide)) {
      setCourse(prev => applyCoverMediaPatch(prev, {
        coverImage: img.url,
        floatingMedia: next,
      }));
      setCourseBg(img.url);
      return;
    }
    if (slideId === HUB_SLIDE_ID || isHubAuthoringSlide(currentSlide)) {
      const hubNext = (floatingImagesMap[HUB_SLIDE_ID] || []).filter(i => i.id !== img.id);
      setFloatingImagesMap(prev => ({ ...prev, [HUB_SLIDE_ID]: hubNext }));
      setCourse(prev => applyHubMediaPatch(prev, {
        hubImage: img.url,
        floatingMedia: hubNext,
      }));
      return;
    }
    setCourse(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        modules: (prev.modules || []).map((mod: any) => ({
          ...mod,
          slides: (mod.slides || []).map((s: any) => {
            if (!slidesMatchId(s.id, slideId)) return s;
            const floatingMedia = (s.floatingMedia || []).filter((i: FloatingImage) => i.id !== img.id);
            if (img.tabId === '__intro__') {
              return { ...s, floatingMedia, data: { ...s.data, introImageUrl: img.url } };
            }
            if (img.tabId) {
              const key = s.data?.tabs ? 'tabs' : 'items';
              return {
                ...s,
                floatingMedia,
                data: {
                  ...s.data,
                  [key]: (s.data?.[key] || []).map((t: any) =>
                    t.id === img.tabId ? { ...t, imageUrl: img.url } : t
                  ),
                },
              };
            }
            return { ...s, floatingMedia, imageUrl: img.url };
          }),
        })),
      };
    });
  };

  const handleUpdateSlide = (updated: Slide) => {
    if (!course) return;
    const newCourse = { ...course };
    for (const mod of newCourse.modules) {
      const idx = mod.slides.findIndex((s: any) => s.id === updated.id);
      if (idx !== -1) {
        mod.slides[idx] = updated;
        break;
      }
    }
    setCourse(newCourse);
    setEditingSlide(null);
  };

  const renderProgressState = () => {
    const isWorking = isGenerating || isHydrating;
    if (!isWorking && !error) return null;
    const title = isGeneratingImages
      ? 'Adding Course Visuals…'
      : ttsProgress.isRunning
        ? 'Generating Narration Audio…'
        : isRunningQC
          ? (qcPhase === 'structural' ? 'Checking Structure & Format…'
             : qcPhase === 'ai' ? 'Running AI Quality Scan…'
             : 'Finalising…')
          : isGenerating && progress < 55
            ? 'Structuring Module Flow...'
            : progress < 55
              ? 'Synthesizing Course Content...'
              : progress < 78
                ? 'Adding Course Visuals…'
                : progress < 98
                  ? 'Generating Narration Audio…'
                  : 'Finishing Up…';
    const subtitle = isGeneratingImages
      ? 'Creating the cover, placing source images, and adding visuals where they help learning…'
      : ttsProgress.isRunning
        ? `Recording slide ${ttsProgress.currentSlide} of ${ttsProgress.totalSlides}${ttsProgress.currentSlideTitle ? ` — ${ttsProgress.currentSlideTitle}` : ''}…`
        : isRunningQC
          ? (qcPhase === 'ai' ? 'AI is reviewing spelling, grammar, and clarity. Almost there…' : 'Running instant checks on your course content…')
          : isGenerating && progress < 55
            ? 'Analyzing topics and creating progressive learning paths. This usually takes 10-15 seconds.'
            : progress < 55
              ? 'Generating detailed slide content, interactions, and knowledge checks. This can take up to a minute.'
              : progress < 78
                ? 'Inserting AI and source images into the course before preview…'
                : progress < 98
                  ? 'Generating voice-over for every slide before opening the course…'
                  : 'Opening Course Development…';
    return (
      <div className="w-full flex-col items-center justify-center p-8 bg-slate-900 rounded-3xl border border-indigo-500/30 text-center animate-in fade-in zoom-in duration-500 mb-8 max-w-4xl mx-auto shadow-2xl">
        {error ? (
          <div className="space-y-4">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto" />
            <h3 className="text-2xl font-bold text-white">Generation Failed</h3>
            <p className="text-red-400 font-medium max-w-lg mx-auto">{error}</p>
            <div className="flex flex-wrap gap-3 justify-center mt-4">
              <button
                type="button"
                onClick={() => { setError(null); void handleGenerateCourseFromSettings(); }}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all"
              >
                Try again
              </button>
              {outlineDraft && settingsMode !== 'defaults' && (
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold transition-all"
                >
                  Back to Review
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setSourceMode('raw');
                  setExtractedFileText('');
                  setExtractQuality(null);
                  setUploadedFile(null);
                  setPendingUploadFile(null);
                  setOutlineDraft(null);
                  setOutlineSourceFingerprint(null);
                  storyboardDecisionForFileRef.current = null;
                  setStep('home');
                  navigateTo(ROUTES.upload);
                }}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all"
              >
                Start Over
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-8 w-full max-w-xl mx-auto">
            <div className="relative w-32 h-32 mx-auto">
              <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-xl animate-pulse" />
              <div className="absolute inset-0 border-t-4 border-indigo-500 rounded-full animate-spin" />
              <div className="absolute inset-2 border-r-4 border-purple-500 rounded-full animate-[spin_1.5s_linear_infinite]" />
              <Wand2 className="w-12 h-12 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
            </div>
            
            <div className="space-y-3">
              <h3 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
                {title}
              </h3>
              <p className="text-slate-400 text-lg">
                {subtitle}
              </p>
            </div>

            <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden p-0.5 border border-slate-700">
              <motion.div 
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full relative overflow-hidden"
                initial={{ width: '0%' }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              >
                <div className="absolute inset-0 bg-white/20 w-1/2 -skew-x-[30deg] animate-[shimmer_2s_infinite]" />
              </motion.div>
            </div>
            <p className="text-sm font-bold text-indigo-400 font-mono">{Math.round(progress)}% Complete</p>
            
            <style>{`
              @keyframes shimmer {
                0% { transform: translateX(-150%) skewX(-30deg); }
                100% { transform: translateX(250%) skewX(-30deg); }
              }
            `}</style>
          </div>
        )}
      </div>
    );
  };

  // ── Interactive Timeline Preview Component ──
  const TimelinePreviewDemo = () => {
    const [openStep, setOpenStep] = React.useState<number | null>(null);
    const steps = [
      { n: 1, title: 'Preparation', content: 'Establish IR policies, train your teams, and set up communication channels before an incident occurs.', color: 'bg-blue-500', border: 'border-blue-500/50' },
      { n: 2, title: 'Identification', content: 'Detect and determine whether a security incident has actually occurred using monitoring tools and alerts.', color: 'bg-yellow-500', border: 'border-yellow-500/50' },
      { n: 3, title: 'Containment', content: 'Limit the damage and prevent further spread. Short-term containment isolates affected systems.', color: 'bg-orange-500', border: 'border-orange-500/50' },
      { n: 4, title: 'Eradication', content: 'Remove the root cause — eliminate malware, close vulnerabilities, and patch systems.', color: 'bg-red-500', border: 'border-red-500/50' },
      { n: 5, title: 'Recovery', content: 'Restore systems to normal operations and verify they are clean before reconnecting.', color: 'bg-green-500', border: 'border-green-500/50' },
    ];
    return (
      <div className="w-full max-w-2xl">
        <p className="text-white font-bold text-lg mb-1">Incident Response Timeline</p>
        <p className="text-slate-400 text-xs mb-5 font-medium">Click each step to reveal details</p>
        <div className="relative">
          <div className="absolute left-[22px] top-4 bottom-4 w-0.5 bg-gradient-to-b from-blue-500 via-orange-500 to-green-500 opacity-40" />
          <div className="space-y-3">
            {steps.map((step, i) => (
              <div key={i}>
                <button
                  onClick={() => setOpenStep(openStep === i ? null : i)}
                  className={`w-full relative flex items-center gap-4 pl-14 pr-4 py-3 rounded-xl border transition-all text-left group ${
                    openStep === i ? `${step.border} bg-slate-800 text-white` : 'border-slate-700 bg-slate-800/50 text-slate-300 hover:border-slate-600 hover:bg-slate-800'
                  }`}
                >
                  <div className={`absolute left-3 w-8 h-8 rounded-full ${step.color} flex items-center justify-center text-white font-bold text-sm shadow-lg shrink-0`}>{step.n}</div>
                  <span className="font-bold text-sm flex-1">{step.title}</span>
                  <span className="text-slate-500 text-xs group-hover:text-slate-300 transition-colors">{openStep === i ? '▲ Close' : '▼ Details'}</span>
                </button>
                {openStep === i && (
                  <div className={`mt-1 ml-14 p-4 rounded-xl bg-slate-900 border ${step.border} text-slate-300 text-sm leading-relaxed`}>{step.content}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderCoursePrepPage = (compactMobile = false) => (
    settingsMode === 'defaults' ? (
      <CourseSettingsPage
        mode="defaults"
        isSandboxMode={isSandboxMode}
        compactMobile={compactMobile}
        isGenerating={isGenerating}
        isHydrating={isHydrating}
        isSuggesting={isSuggesting}
        isGeneratingOutline={isGeneratingOutline}
        progress={progress}
        error={error}
        renderProgressState={renderProgressState}
        courseTitle={courseTitle}
        setCourseTitle={setCourseTitle}
        courseDescription={courseDescription}
        setCourseDescription={setCourseDescription}
        prompt={prompt}
        setPrompt={setPrompt}
        objectiveFormat={objectiveFormat}
        learningObjectives={learningObjectives}
        setLearningObjectives={setLearningObjectives}
        onFormatChange={(fmt) => setObjectiveFormat(fmt)}
        onSuggestObjectives={handleSuggestObjectives}
        examConfig={examConfig}
        setExamConfig={setExamConfig}
        navigationMode={navigationMode}
        setNavigationMode={setNavigationMode}
        requireInteractionsComplete={requireInteractionsComplete}
        setRequireInteractionsComplete={setRequireInteractionsComplete}
        preset={preset}
        onPresetChange={handlePresetChange}
        slideCount={slideCount}
        setSlideCount={setSlideCount}
        includeModuleTitleSlides={includeModuleTitleSlides}
        setIncludeModuleTitleSlides={setIncludeModuleTitleSlides}
        includeModuleOverviewSlides={includeModuleOverviewSlides}
        setIncludeModuleOverviewSlides={setIncludeModuleOverviewSlides}
        includeSummarySlides={includeSummarySlides}
        setIncludeSummarySlides={setIncludeSummarySlides}
        includeDiagrams={includeDiagrams}
        setIncludeDiagrams={setIncludeDiagrams}
        interactionTypes={interactionTypes}
        setInteractionTypes={setInteractionTypes}
        scenarioConfig={scenarioConfig}
        setScenarioConfig={setScenarioConfig}
        onPreviewOption={setPreviewModalOption}
        gameTemplateIds={gameTemplateIds}
        setGameTemplateIds={setGameTemplateIds}
        voiceOverEnabled={voiceOverEnabled}
        setVoiceOverEnabled={setVoiceOverEnabled}
        ttsVoice={ttsVoice}
        setTtsVoice={setTtsVoice}
        subscriptionPlan={userPlan}
        imageMode={imageMode}
        setImageMode={setImageMode}
        imagePlaceholders={imagePlaceholders}
        setImagePlaceholders={setImagePlaceholders}
        hotspotGenerateBackdrop={hotspotGenerateBackdrop}
        setHotspotGenerateBackdrop={setHotspotGenerateBackdrop}
        verticalTabSkin={verticalTabSkin}
        setVerticalTabSkin={setVerticalTabSkin}
        verticalTabColorMode={verticalTabColorMode}
        setVerticalTabColorMode={setVerticalTabColorMode}
        verticalTabUnifyColor={verticalTabUnifyColor}
        setVerticalTabUnifyColor={setVerticalTabUnifyColor}
        verticalTabWellColor={verticalTabWellColor}
        setVerticalTabWellColor={setVerticalTabWellColor}
        processSkin={processSkin}
        setProcessSkin={setProcessSkin}
        processShowStepLabels={processShowStepLabels}
        setProcessShowStepLabels={setProcessShowStepLabels}
        previewingVoice={previewingVoice}
        onPreviewVoice={previewVoice}
        outlineDraft={outlineDraft}
        onOutlineChange={setOutlineDraft}
        onRegenerateOutline={regenerateOutlineForSettings}
        onBack={backFromCourseSettings}
        onReplaceDocument={(e) => { if (e.target.files?.[0]) handleFileUpload(e); }}
        onSaveSettings={persistCourseSettings}
        onGenerateCourse={handleGenerateCourseFromSettings}
        onOpenPlayerProperties={openPlayerPropertiesModal}
        onSaveDesignDraft={handleSaveDesignDraft}
        designDraftSavedFlash={designDraftSavedFlash}
        settingsSavedFlash={settingsSavedFlash}
      />
    ) : (
      <CourseReviewPage
        compactMobile={compactMobile}
        isSandboxMode={isSandboxMode}
        isGenerating={isGenerating}
        isHydrating={isHydrating}
        isSuggesting={isSuggesting}
        isGeneratingOutline={isGeneratingOutline}
        progress={progress}
        error={error}
        renderProgressState={renderProgressState}
        courseTitle={courseTitle}
        setCourseTitle={setCourseTitle}
        courseDescription={courseDescription}
        setCourseDescription={setCourseDescription}
        prompt={prompt}
        setPrompt={setPrompt}
        objectiveFormat={objectiveFormat}
        learningObjectives={learningObjectives}
        setLearningObjectives={setLearningObjectives}
        onFormatChange={handleFormatChange}
        onSuggestObjectives={handleSuggestObjectives}
        includeModuleTitleSlides={includeModuleTitleSlides}
        setIncludeModuleTitleSlides={setIncludeModuleTitleSlides}
        includeModuleOverviewSlides={includeModuleOverviewSlides}
        setIncludeModuleOverviewSlides={setIncludeModuleOverviewSlides}
        includeSummarySlides={includeSummarySlides}
        setIncludeSummarySlides={setIncludeSummarySlides}
        includeDiagrams={includeDiagrams}
        setIncludeDiagrams={setIncludeDiagrams}
        outlineDraft={outlineDraft}
        onOutlineChange={setOutlineDraft}
        onRegenerateOutline={regenerateOutlineForSettings}
        structureStale={structureStale}
        interactionTypes={interactionTypes}
        onBack={backFromCourseSettings}
        onReplaceDocument={(e) => { if (e.target.files?.[0]) handleFileUpload(e); }}
        onGenerateCourse={handleGenerateCourseFromSettings}
        onOpenPlayerProperties={openPlayerPropertiesModal}
        onSaveDesignDraft={handleSaveDesignDraft}
        designDraftSavedFlash={designDraftSavedFlash}
      />
    )
  );

  // ── Auth Gate ────────────────────────────────────────────────────────────
  // Loading spinner while Supabase session is restoring.
  // Published SCORM / SME review must not wait on auth (LMS popups often block it).
  if (authLoading && !isLearnerPlayer) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-t-2 border-indigo-500 rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 text-sm font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  // Password-reset email must show set-password UI before marketing/home routing.
  // Also honor /reset-password path directly (PKCE often drops ?reset=true).
  const onResetPasswordPath =
    typeof window !== 'undefined'
    && (window.location.pathname.replace(/\/+$/, '') || '/') === '/reset-password';
  if (!isLearnerPlayer && (passwordRecovery || onResetPasswordPath)) {
    if (!user) {
      const hash = typeof window !== 'undefined' ? window.location.hash : '';
      const search = typeof window !== 'undefined' ? window.location.search : '';
      const stillExchanging =
        hash.includes('access_token') ||
        hash.includes('type=recovery') ||
        /[?&]code=/.test(search) ||
        /[?&]token_hash=/.test(search);
      if (stillExchanging) {
        return (
          <div className="min-h-screen bg-slate-900 flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="w-12 h-12 border-t-2 border-indigo-500 rounded-full animate-spin mx-auto" />
              <p className="text-slate-400 text-sm font-medium">Confirming reset link…</p>
            </div>
          </div>
        );
      }
      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
          <div className="max-w-md w-full rounded-2xl border border-slate-700/70 bg-slate-900/80 p-6 text-center space-y-4">
            <p className="text-lg font-extrabold text-white">Reset link expired or invalid</p>
            <p className="text-sm text-slate-400 leading-relaxed">
              Request a new password reset from the sign-in page, then open the latest email link.
              If this keeps happening, add <span className="text-slate-300">https://nexcourse.ai/reset-password</span> under Supabase Auth → Redirect URLs.
            </p>
            <button
              type="button"
              onClick={() => {
                clearPasswordRecovery();
                setPublicView('auth');
                setAuthInitialMode('login');
                navigateTo(ROUTES.login);
              }}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3 rounded-xl transition-colors"
            >
              Back to sign in
            </button>
          </div>
        </div>
      );
    }
    return (
      <ResetPasswordPage
        onComplete={() => {
          clearPasswordRecovery();
          setStep('home');
          navigateTo(ROUTES.upload);
        }}
      />
    );
  }

  if (isReviewPlayer && reviewStatus === 'error') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-700/70 bg-slate-900/80 p-6 text-center space-y-3">
          <p className="text-lg font-extrabold text-white">Review link unavailable</p>
          <p className="text-sm text-slate-400 leading-relaxed">
            {reviewError || 'This review link has expired or was revoked.'}
          </p>
        </div>
      </div>
    );
  }
  if (isReviewPlayer && (reviewStatus !== 'ready' || !course)) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-t-2 border-sky-500 rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 text-sm font-medium">Opening course for review…</p>
        </div>
      </div>
    );
  }

  // Marketing / auth pages — also shown to signed-in users on the landing URL (/)
  if (!isLearnerPlayer && (!user || step === 'marketing')) {
    const enterApp = () => {
      setStep('home');
      navigateTo(ROUTES.upload);
    };
    const goMarketing = () => {
      setPublicView('homepage');
      if (user) setStep('marketing');
      navigateTo(ROUTES.home);
    };
    const goSignup = () => {
      setAuthInitialMode('signup');
      setPublicView('auth');
      navigateTo(ROUTES.signup);
    };

    if (!user && publicView === 'auth') {
      return (
        <AuthPage
          onBackToHome={goMarketing}
          initialMode={authInitialMode}
        />
      );
    }
    if (publicView === 'methodology') {
      return (
        <MethodologyPage
          onGetStarted={user ? enterApp : goSignup}
          onBack={goMarketing}
          signedIn={!!user}
        />
      );
    }
    if (publicView === 'pricing') {
      return (
        <div className="min-h-screen bg-slate-950">
          <nav className="sticky top-0 z-50 border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-xl">
            <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
              <button onClick={goMarketing}
                className="flex items-center gap-2 text-slate-400 hover:text-white text-sm font-bold transition-colors">
                <ArrowRight className="w-4 h-4 rotate-180" /> Back to Home
              </button>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-indigo-500/15 rounded-lg flex items-center justify-center border border-indigo-500/20">
                  <Zap className="w-4 h-4 text-indigo-400" />
                </div>
                <span className="font-extrabold text-lg text-white">NexCourse <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">AI</span></span>
              </div>
              <button onClick={user ? enterApp : goSignup}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold px-4 py-2 rounded-xl transition-all shadow-lg shadow-indigo-500/20 whitespace-nowrap shrink-0">
                {user ? SIGNED_IN_CTA_LABEL : 'Get Started'} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </nav>
          <PricingPage />
        </div>
      );
    }
    if (publicView === 'examples') {
      return (
        <ExamplesPage
          onBack={goMarketing}
          onGetStarted={user ? enterApp : goSignup}
          signedIn={!!user}
        />
      );
    }
    if (publicView === 'terms') {
      return <TermsOfServicePage onBack={goMarketing} />;
    }
    if (publicView === 'privacy') {
      return <PrivacyPolicyPage onBack={goMarketing} />;
    }
    if (publicView === 'report-a-bug') {
      return <ReportBugPage onBack={goMarketing} />;
    }
    return (
      <MarketingHomepage
        onGetStarted={user ? enterApp : () => { setAuthInitialMode('signup'); setPublicView('auth'); navigateTo(ROUTES.signup); }}
        onSignIn={user ? enterApp : () => { setAuthInitialMode('login'); setPublicView('auth'); navigateTo(ROUTES.login); }}
        onMethodology={() => { setPublicView('methodology'); if (user) setStep('marketing'); navigateTo(ROUTES.methodology); }}
        onViewPricing={() => { setPublicView('pricing'); if (user) setStep('marketing'); navigateTo(ROUTES.pricing); window.scrollTo(0, 0); }}
        onExamples={() => { setPublicView('examples'); if (user) setStep('marketing'); navigateTo(ROUTES.examples); }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 font-sans selection:bg-indigo-500/30 selection:text-indigo-200 overflow-x-hidden">
      {/* Help & Support floating widget — hidden during course preview to avoid covering Next button */}
      {step !== 'preview' && !mobileDesignDemo && <HelpWidget userEmail={user?.email ?? ''} userId={user?.id} />}
      {/* Background decoration */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-indigo-900/20 rounded-full blur-[120px] mix-blend-screen overflow-hidden transform translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-900/20 rounded-full blur-[100px] mix-blend-screen transform -translate-x-1/3 translate-y-1/3" />
        <div className="absolute inset-0 opacity-20 mix-blend-overlay"></div>
      </div>

      {/* Global marketing/nav header — hidden during course preview so the player
          owns the full viewport height. */}
      {step !== 'preview' && !mobileDesignDemo && (
      <header className="relative z-[600] border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-xl">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div
            className="flex items-center gap-3 relative group cursor-pointer"
            onClick={goToMarketingHome}
            title="NexCourse AI home"
            role="link"
          >
            <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center border border-indigo-500/20 group-hover:scale-105 group-hover:bg-indigo-500/20 transition-all">
              <Zap className="w-5 h-5 text-indigo-400 group-hover:text-indigo-300 group-hover:scale-110 transition-all" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-white">
              NexCourse <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">AI</span>
            </span>
          </div>
          
          <div className="flex gap-3 items-center">


            {/* ── Pricing Button ── */}
            <button
              onClick={() => { dismissPlayerProperties(); setStep('pricing'); navigateTo(ROUTES.pricing); }}
              className={`flex items-center gap-2 px-4 py-2 border rounded-lg font-bold text-sm transition-all ${
                step === 'pricing'
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                  : 'bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20 text-amber-300'
              }`}
            >
              <DollarSign className="w-4 h-4" />
              Pricing
            </button>

            {/* ── User Profile ── */}
            {user && (
              <div className="relative">
                {adminDropdownOpen && (
                  <div className="fixed inset-0 z-[699]" onClick={() => setAdminDropdownOpen(false)} />
                )}
                <button onClick={() => setAdminDropdownOpen(o => !o)} className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-700/60 border border-slate-700/60 hover:border-slate-600 transition-all">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-black text-white shrink-0">
                    {accountHeaderInitial(user)}
                  </div>
                  <span className="text-slate-200 text-sm font-semibold max-w-[100px] truncate hidden sm:block">
                    {accountHeaderName(user)}
                  </span>
                  <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-150 ${adminDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                {/* Dropdown — click controlled */}
                {adminDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-slate-900 border border-slate-700/60 rounded-xl shadow-2xl overflow-hidden z-[700]">
                  <div className="px-4 py-3 border-b border-slate-800">
                    <p className="text-xs font-bold text-slate-400 truncate">{user.email}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">
                        Corporate
                      </p>
                      {isAdmin && (
                        <span className="text-[9px] font-black uppercase tracking-widest text-amber-400 bg-amber-500/15 px-1.5 py-0.5 rounded-full">Admin</span>
                      )}
                    </div>
                  </div>
                  <div className="p-1.5">
                    {/* Sandbox — admin only */}
                    {isAdmin && (
                      <>
                        <div className="px-3 py-1.5">
                          <p className="text-[10px] font-black uppercase tracking-widest text-purple-400">Sandbox</p>
                        </div>
                        <button
                          onClick={() => {
                            setAdminDropdownOpen(false);
                            launchSandboxDemo('settings');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-purple-300 hover:bg-purple-500/10 text-sm font-medium transition-all text-left"
                        >
                          <FileText className="w-3.5 h-3.5" /> Demo — Course Settings
                        </button>
                        <button
                          onClick={() => {
                            setAdminDropdownOpen(false);
                            launchSandboxDemo('development');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-purple-300 hover:bg-purple-500/10 text-sm font-medium transition-all text-left"
                        >
                          <Eye className="w-3.5 h-3.5" /> Demo — Course Development
                        </button>
                        <button
                          onClick={() => {
                            setAdminDropdownOpen(false);
                            launchSandboxDemo('mobile');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-purple-300 hover:bg-purple-500/10 text-sm font-medium transition-all text-left"
                        >
                          <Smartphone className="w-3.5 h-3.5" /> Demo — Mobile (Landscape)
                        </button>
                        <button
                          onClick={() => {
                            setAdminDropdownOpen(false);
                            launchSandboxDemo('designMobile');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-purple-300 hover:bg-purple-500/10 text-sm font-medium transition-all text-left"
                        >
                          <Smartphone className="w-3.5 h-3.5" /> Demo — Design (Mobile)
                        </button>
                        {/* Game Mode demo temporarily hidden — code retained for future re-enable
                        <button
                          onClick={() => {
                            setAdminDropdownOpen(false);
                            setBuildMode('game');
                            setSelectedGameType('jeopardy');
                            setPrompt('Workplace Communication Skills');
                            setUploadedFile(null);
                            setExtractedFileText('');
                            setIsSandboxMode(true);
                            setStep('home');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-purple-300 hover:bg-purple-500/10 text-sm font-medium transition-all text-left"
                        >
                          <Gamepad2 className="w-3.5 h-3.5" /> Demo — Game Mode
                        </button>
                        */}
                        <div className="border-t border-slate-800 my-1" />
                        {/* Trial Invites — admin only */}
                        <button
                          onClick={() => {
                              setAdminDropdownOpen(false);
                              setAdminToken(session?.access_token ?? '');
                              setShowTrialInvitePanel(true);
                            }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-amber-300 hover:bg-amber-500/10 text-sm font-medium transition-all text-left"
                        >
                          <Send className="w-3.5 h-3.5" /> Trial Invites
                        </button>
                        <div className="border-t border-slate-800 my-1" />
                      </>
                    )}

                    <button
                      onClick={() => {
                        setAdminDropdownOpen(false);
                        dismissPlayerProperties();
                        setSettingsMode('defaults');
                        setIsSandboxMode(false);
                        setMobileDesignDemo(false);
                        setActiveDraftId(null);
                        setStep('details');
                        navigateTo(ROUTES.courseSettings);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-300 hover:bg-slate-800 text-sm font-medium transition-all text-left"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
                      Course Settings
                    </button>
                    <button
                      onClick={() => {
                        setAdminDropdownOpen(false);
                        setStep('player-properties');
                        navigateTo(ROUTES.playerProperties);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-300 hover:bg-slate-800 text-sm font-medium transition-all text-left"
                    >
                      <Settings2 className="w-3.5 h-3.5 text-orange-400" />
                      Player Properties
                    </button>
                    <button
                      onClick={() => {
                        setAdminDropdownOpen(false);
                        setShowViewDraftsModal(true);
                        void (async () => {
                          try {
                            const report = await draftManager.refreshDrafts();
                            if (report.migrated > 0 && report.failed === 0) {
                              showDraftMessage(
                                `Synced ${report.migrated} draft${report.migrated === 1 ? '' : 's'} to your account — they also appear on other devices.`
                              );
                            } else if (report.failed > 0) {
                              showDraftMessage(
                                `Cloud sync issue: ${report.errors[0] || `${report.failed} draft(s) failed`}. Local drafts: ${report.localCount}, cloud: ${report.cloudCount}.`
                              );
                            }
                          } catch { /* list already visible from login / local cache */ }
                        })();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-300 hover:bg-slate-800 text-sm font-medium transition-all text-left"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-emerald-400" />
                      View Drafts
                    </button>
                    <button
                      onClick={() => {
                        setAdminDropdownOpen(false);
                        dismissPlayerProperties();
                        setStep('account');
                        navigateTo(ROUTES.myAccount);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-300 hover:bg-slate-800 text-sm font-medium transition-all text-left"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                      My Account &amp; Billing
                    </button>
                    <button
                      onClick={() => { setAdminDropdownOpen(false); signOut(); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-red-400 hover:bg-red-500/10 text-sm font-medium transition-all text-left"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
      )}

      <main className="relative">
        {/* Do NOT use mode="wait" here: modals + drafts panel are siblings of step pages.
            mode=wait + unkeyed siblings flooded console with empty key "" + multiple-children
            warnings on every setProgress during Building, thrashing the main thread. */}
        <AnimatePresence>
          {step === 'pricing' && (
            <motion.div
              key="pricing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35 }}
              className="relative z-10"
            >
              <PricingPage />
            </motion.div>
          )}
          {step === 'account' && (
            <motion.div
              key="account"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35 }}
              className="relative z-10"
            >
              <AccountPage onUpgrade={() => { dismissPlayerProperties(); setStep('pricing'); navigateTo(ROUTES.pricing); }} />
            </motion.div>
          )}
          {step === 'player-properties' && (
            <motion.div
              key="player-properties"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35 }}
              className="relative z-10"
            >
              <PlayerPropertiesModal
                variant="page"
                config={{
                  ...playerConfig,
                  navigationMode,
                  examPresentationMode: examConfig.presentationMode,
                  showQuestionMap: examConfig.showQuestionMap !== false,
                }}
                onChange={persistPlayerPropertyDefaults}
                onClose={goHome}
              />
            </motion.div>
          )}
          {step === 'payment-success' && (
            <motion.div key="payment-success" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <PaymentSuccessPage
                userId={user?.id}
                onContinue={() => {
                  setStep('account');
                  navigateTo(ROUTES.myAccount);
                }}
              />
            </motion.div>
          )}
          {step === 'payment-cancel' && (
            <motion.div key="payment-cancel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <PaymentCancelPage
                onBackToPricing={() => setStep('pricing')}
                onBackToHome={() => setStep('home')}
              />
            </motion.div>
          )}

          {/* Publish Warning — pending QC items */}
          {showQcPublishWarning && (
            <div key="qc-publish-warning" className="fixed inset-0 z-[900] flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowQcPublishWarning(false)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative bg-slate-950 border border-amber-500/40 rounded-2xl shadow-2xl p-6 w-full max-w-md"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                    <AlertCircle className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-black text-white">Pending QC Items</h3>
                    <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                      Your QC report has <span className="text-amber-300 font-bold">
                        {qcReport ? qcReport.issues.filter(i => !qcConfirmed.has(i.id) && !qcDeclined.has(i.id)).length : 0} unreviewed item{(qcReport ? qcReport.issues.filter(i => !qcConfirmed.has(i.id) && !qcDeclined.has(i.id)).length : 0) !== 1 ? 's' : ''}
                      </span> that haven't been confirmed or declined yet.
                    </p>
                    <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                      You can review them first, or publish anyway.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 mt-6 justify-end">
                  <button
                    onClick={() => { setShowQcPublishWarning(false); setQcFocusSlideId(null); setQcModalOpen(true); }}
                    className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 hover:text-white text-sm font-bold transition-all hover:bg-slate-800"
                  >
                    Review QC Items
                  </button>
                  <button
                    onClick={() => { setShowQcPublishWarning(false); exportScorm(); }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all"
                  >
                    Publish Anyway
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {/* App Image Picker Modal */}
          <AppImagePickerModal
            key="app-image-picker"
            isOpen={showAppImagePicker}
            onClose={() => setShowAppImagePicker(false)}
            theme={theme}
            onInsert={(url) => {
              if (!currentSlide) return;
              pushUndo();
              syncFloatingImages(currentSlide.id, [
                ...(floatingImagesMap[currentSlide.id] || []),
                { id: `fi-lib-${Date.now()}`, url, x: 40, y: 40, width: 320, height: 240, tabId: activeTabForImages || null },
              ]);
            }}
          />

          {/* AI Edit Drawer — scenario and game-template slides */}
          <AnimatePresence>
            {showAIEditDrawer && currentSlide && (['scenario', 'game-template', 'knowledge-check', 'mastery-exam', 'quiz', 'multiple-choice', 'multiple-answers', 'true-false', 'matching', 'sorting', 'drop-targets'].includes(currentSlide.type)) && (
              <AIEditDrawer
                key="ai-edit-drawer"
                slideType={
                  currentSlide.type === 'scenario' || currentSlide.type === 'game-template' || currentSlide.type === 'mastery-exam'
                    ? currentSlide.type
                    : 'knowledge-check'
                }
                slideTitle={currentSlide.title}
                currentData={currentSlide.data ?? {}}
                courseContext={course?.title ?? prompt}
                theme={theme}
                onApply={(newData) => {
                  if (!course || !currentSlide) return;
                  const updated = {
                    ...course,
                    modules: course.modules.map(mod => ({
                      ...mod,
                      slides: mod.slides.map(sl =>
                        sl.id === currentSlide.id ? { ...sl, data: newData } : sl
                      ),
                    })),
                  };
                  pushUndo(); setCourse(updated);
                }}
                onClose={() => setShowAIEditDrawer(false)}
              />
            )}
          </AnimatePresence>

          {/* Draft Courses Panel - Pro feature (skip while Building — avoids presence key thrash) */}
          {course && !isGenerating && (
            <DraftCoursesPanel
              key="draft-courses-panel"
              isOpen={showDraftsPanel}
              onClose={() => setShowDraftsPanel(false)}
              theme={theme}
              drafts={draftManager.drafts}
              slotsUsed={draftManager.slotsUsed}
              slotsTotal={draftManager.slotsTotal}
              canSave={draftManager.canSave}
              isAuthenticated={!!user}
              currentCourseTitle={course?.title}
              activeDraftId={activeDraftId}
              isSaving={isSavingDraft}
              savingKind={draftSaveKind}
              savingDraftId={draftSaveId}
              onSave={handleSaveDraft}
              onUpdateCurrent={activeDraftId ? () => { void handleUpdateActiveDraft(); } : undefined}
              onLoad={handleLoadDraft}
              onDelete={(id) => { void draftManager.deleteDraft(id); }}
              onReplace={(id) => { void handleReplaceDraft(id); }}
              onRename={async (id, title) => {
                const result = await draftManager.renameDraft(id, title);
                showDraftMessage(result.message);
              }}
              onHandoff={(id) => openDraftHandoff(id)}
              saveMessage={draftSaveMessage}
            />
          )}

          <ViewDraftsModal
            key="view-drafts-modal"
            isOpen={showViewDraftsModal}
            onClose={() => setShowViewDraftsModal(false)}
            drafts={draftManager.drafts}
            isReady={draftManager.isReady}
            cloudEnabled={draftManager.cloudEnabled}
            slotsUsed={draftManager.slotsUsed}
            slotsTotal={draftManager.slotsTotal}
            onRefresh={async () => {
              try {
                const report = await draftManager.refreshDrafts();
                if (report.migrated > 0 && report.failed === 0) {
                  showDraftMessage(
                    `Synced ${report.migrated} draft${report.migrated === 1 ? '' : 's'} — they should now appear on your iPhone after refresh.`
                  );
                } else if (report.failed > 0) {
                  showDraftMessage(
                    `Sync problem: ${report.errors[0] || 'upload failed'}`
                  );
                } else if (report.cloudCount > 0) {
                  showDraftMessage(`Up to date — ${report.cloudCount} draft(s) on your account.`);
                } else {
                  showDraftMessage(
                    report.localCount > 0
                      ? 'Drafts are on this device only — re-save a draft, then Sync again.'
                      : 'No drafts to sync yet.'
                  );
                }
              } catch { /* keep the current list visible */ }
            }}
            onLoad={handleLoadDraft}
            onDelete={(id) => { void draftManager.deleteDraft(id); }}
            onRename={async (id, title) => {
              const result = await draftManager.renameDraft(id, title);
              showDraftMessage(result.message);
            }}
            onHandoff={(id) => openDraftHandoff(id)}
          />

          <DraftHandoffModal
            isOpen={!!handoffDraftId}
            courseTitle={draftManager.drafts.find(d => d.id === handoffDraftId)?.courseTitle || course?.title}
            onClose={() => setHandoffDraftId(null)}
            onSend={async (email) => {
              if (!handoffDraftId) return { ok: false, error: 'No draft selected.' };
              const result = await handoffCloudDraft(handoffDraftId, email);
              if (result.ok) showDraftMessage(`Copy sent to ${email}. They will see it under View drafts.`);
              return result;
            }}
          />

          <DraftsSyncOverlay active={isSyncingDrafts} />

          <DraftOpeningOverlay
            key="draft-opening-overlay"
            active={isLoadingDraft}
            progress={draftLoadProgress}
            statusText={draftLoadStatus}
          />

          {/* QC Track Changes Modal — overlays preview, persists across open/close */}
          <QCTrackChangesModal
            key="qc-track-changes"
            open={qcModalOpen}
            report={qcReportWithTocRefs}
            loading={qcLoading}
            loadingPhase={qcPhase}
            confirmed={qcConfirmed}
            declined={qcDeclined}
            focusSlideId={qcFocusSlideId}
            onConfirm={(id) => {
              setQcConfirmed(prev => new Set([...prev, id]));
              setQcDeclined(prev => { const n = new Set(prev); n.delete(id); return n; });
            }}
            onDecline={(id) => {
              setQcDeclined(prev => new Set([...prev, id]));
              setQcConfirmed(prev => { const n = new Set(prev); n.delete(id); return n; });
            }}
            onConfirmAll={(ids) => {
              setQcConfirmed(prev => new Set([...prev, ...ids]));
              setQcDeclined(prev => { const n = new Set(prev); ids.forEach(id => n.delete(id)); return n; });
            }}
            onDeclineAll={(ids) => {
              setQcDeclined(prev => new Set([...prev, ...ids]));
              setQcConfirmed(prev => { const n = new Set(prev); ids.forEach(id => n.delete(id)); return n; });
            }}
            onClose={() => { setQcModalOpen(false); setQcFocusSlideId(null); }}
            onGoToSlide={(moduleIndex, slideIndex, field) => {
              const slideId = course?.modules?.[moduleIndex]?.slides?.[slideIndex]?.id;
              let targetSlide: any = null;
              if (slideId) {
                const idx = allSlides.findIndex(s => s.id === slideId);
                if (idx >= 0) {
                  setCurrentSlideIndex(idx);
                  targetSlide = allSlides[idx];
                }
              }
              if (!targetSlide && course?.modules) {
                let globalIdx = PRE_CONTENT;
                for (let m = 0; m < moduleIndex; m++) {
                  globalIdx += (includeModuleTitleSlides ? 1 : 0) + (includeModuleOverviewSlides ? 1 : 0);
                  globalIdx += course.modules[m]?.slides?.length ?? 0;
                }
                globalIdx += (includeModuleTitleSlides ? 1 : 0) + (includeModuleOverviewSlides ? 1 : 0);
                globalIdx += slideIndex;
                const idx = Math.min(globalIdx, allSlides.length - 1);
                setCurrentSlideIndex(idx);
                targetSlide = allSlides[idx];
              }
              setQcModalOpen(false);
              setQcFocusSlideId(null);
              if (targetSlide) {
                const f = String(field || '').toLowerCase();
                const openAudio = /voiceover|narration|audio/.test(f) && !slideSkipsNarration(targetSlide);
                editingSlideSourceRef.current = targetSlide;
                editingSlideRef.current = attachMasteryExamForEdit({
                  ...targetSlide,
                  _objectives: targetSlide.id === '__course-objectives__'
                    ? JSON.parse(JSON.stringify(learningObjectives || []))
                    : (targetSlide as any)._objectives,
                }, examQuestions);
                setEditingSlide(editingSlideRef.current);
                setEditDrawerTab(openAudio ? 'audio' : 'text');
                showDraftMessage(
                  openAudio
                    ? 'Opened Audio editor — check Narration script for this finding.'
                    : 'Opened Edit Text — look for the highlighted finding on this slide.'
                );
              }
            }}
            onSimplify={(moduleIndex, slideIndex) => {
              pushUndo(); setCourse(simplifySlide(course, moduleIndex, slideIndex));
              // Remove resolved issue from report
              setQcReport(prev => prev ? {
                ...prev,
                issues: prev.issues.filter(i =>
                  !(i.moduleIndex === moduleIndex && i.slideIndex === slideIndex && i.type === 'interaction_empty')
                ),
                totalIssues: prev.totalIssues - 1,
                errors: Math.max(0, prev.errors - 1),
              } : null);
            }}
            onRegenerate={async (moduleIndex, slideIndex, slideId) => {
              const slide = course?.modules?.[moduleIndex]?.slides?.[slideIndex];
              if (!slide) return;
              try {
                const result = await regenerateSlideData(slide, course.title ?? '', normalizeRegenSlideType(slide), fileSourceConfig());
                await applySlideRegenAndAudio(slide, result);
                setQcReport(prev => prev ? {
                  ...prev,
                  issues: prev.issues.filter(i =>
                    !(i.slideId === slideId && (i.type === 'interaction_empty' || i.fixActions?.includes('regenerate')))
                  ),
                  totalIssues: Math.max(0, prev.totalIssues - 1),
                  errors: Math.max(0, prev.errors - 1),
                } : null);
                showDraftMessage('Slide regenerated ✓');
              } catch (err: any) {
                console.error('[QC] Regeneration failed:', err);
                showDraftMessage(err?.message || 'Regeneration failed. Please try again.');
              }
            }}
            onRunScan={async () => {
              setQcConfirmed(new Set());
              setQcDeclined(new Set());
              setQcReport(null);
              setQcLoading(true);
              try {
                const report = await runFullQC(course, voiceOverEnabled, (phase) => setQcPhase(phase));
                setQcReport(report);
              } catch {
                setQcReport(null);
              } finally {
                setQcLoading(false);
                setQcPhase(null);
              }
            }}
            onApply={(confirmedIds, options) => {
              const issues = (qcReport?.issues ?? []).filter(i => confirmedIds.includes(i.id));
              const slideIds = [...new Set(
                issues
                  .filter(i => qcFieldTouchesNarration(i.field))
                  .map(i => i.slideId)
                  .filter(Boolean)
              )];
              if (slideIds.length && voiceOverEnabled) {
                setQcAudioConfirm({ ids: confirmedIds, options, slideIds });
                return;
              }
              void applyQcConfirmedFixes(confirmedIds, options, []);
            }}
          />


          {step === 'home' && (

            <motion.div key="home" className="flex flex-col items-center justify-center w-full min-h-[calc(100vh-5rem)] relative z-10 overflow-hidden">


              {(isAnalyzing || coldStartCountdown != null || (isGenerating && settingsMode === 'quick')) ? (
                 <div className="relative z-10 max-w-2xl mx-auto text-center space-y-8 w-full px-6 py-16 bg-slate-950/80 backdrop-blur-xl rounded-[3rem] border border-indigo-500/30 shadow-2xl">
                   {coldStartCountdown != null ? (
                     /* ——— Cold start: warm-up countdown + auto-retry ——— */
                     <>
                       <div className="relative w-32 h-32 mx-auto mb-2">
                         <div className="absolute inset-0 bg-amber-500/15 rounded-full blur-xl animate-pulse" />
                         <div className="absolute inset-0 border-2 border-amber-500/40 rounded-full" />
                         <div className="absolute inset-0 flex items-center justify-center">
                           <span className="text-5xl font-black text-amber-300 tabular-nums">{coldStartCountdown}</span>
                         </div>
                       </div>
                       <div>
                         <h3 className="text-2xl font-bold text-white">Server is warming up</h3>
                         <p className="text-slate-400 mt-3 text-sm leading-relaxed max-w-md mx-auto">
                           This is normal after a period of inactivity — nothing is wrong with your file or account.
                           The app will automatically try again in <span className="text-amber-300 font-bold">{coldStartCountdown} second{coldStartCountdown === 1 ? '' : 's'}</span>.
                         </p>
                       </div>
                       <div className="w-full max-w-sm mx-auto h-2.5 bg-slate-800 rounded-full overflow-hidden">
                         <div
                           className="h-full bg-gradient-to-r from-amber-500 to-indigo-500 rounded-full transition-all duration-1000 ease-linear"
                           style={{ width: `${((COLD_START_COUNTDOWN_SEC - coldStartCountdown) / COLD_START_COUNTDOWN_SEC) * 100}%` }}
                         />
                       </div>
                       <div className="flex gap-3 justify-center">
                         <button
                           onClick={retryAnalysisAfterWarmup}
                           className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all"
                         >
                           Try Now
                         </button>
                         <button
                           onClick={() => {
                             clearColdStartCountdown();
                             setIsAnalyzing(false);
                             setAnalyzeError(null);
                             setUploadedFile(null);
                             setProgress(0);
                           }}
                           className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition-all"
                         >
                           Cancel
                         </button>
                       </div>
                     </>
                   ) : analyzeError && isAnalyzing ? (
                     /* ——— Error state: stay on overlay, show message + actions ——— */
                     <>
                       <div className="w-20 h-20 mx-auto bg-red-500/20 rounded-full flex items-center justify-center">
                         <AlertCircle className="w-10 h-10 text-red-400" />
                       </div>
                       <div>
                         <h3 className="text-2xl font-bold text-red-400">Analysis Failed</h3>
                         <p className="text-slate-400 mt-3 text-sm leading-relaxed max-w-md mx-auto">{analyzeError}</p>
                       </div>
                       <div className="flex gap-3 justify-center">
                         {analyzeErrorAction === 'account' ? (
                           <button
                             onClick={() => {
                               setIsAnalyzing(false);
                               setAnalyzeError(null);
                               setAnalyzeErrorAction('retry');
                               setProgress(0);
                               clearColdStartCountdown();
                               dismissPlayerProperties();
                               setStep('account');
                               navigateTo(ROUTES.myAccount);
                             }}
                             className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all"
                           >
                             My Account
                           </button>
                         ) : (
                           <button
                             onClick={() => {
                               if (!uploadedFile) {
                                 setIsAnalyzing(false);
                                 setAnalyzeError(null);
                                 setAnalyzeErrorAction('retry');
                                 setProgress(0);
                                 clearColdStartCountdown();
                                 setHomeRoutePath(ROUTES.upload);
                                 navigateTo(ROUTES.upload, true);
                                 return;
                               }
                               if (lastUploadPath) {
                                 const override = collectCurrentSettings();
                                 saveCourseSettings(override, user?.id);
                                 applySavedSettings(override);
                                 runAnalysis(uploadedFile, lastUploadPath, override);
                               } else {
                                 setPendingUploadFile(uploadedFile);
                                 setIsAnalyzing(false);
                                 setAnalyzeError(null);
                                 setShowUploadPathModal(true);
                               }
                             }}
                             className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all"
                           >
                             {uploadedFile ? 'Try Again' : 'Choose another file'}
                           </button>
                         )}
                         <button
                           onClick={() => { setIsAnalyzing(false); setAnalyzeError(null); setAnalyzeErrorAction('retry'); setUploadedFile(null); setProgress(0); clearColdStartCountdown(); }}
                           className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition-all"
                         >
                           Cancel
                         </button>
                       </div>
                     </>
                   ) : (
                     /* ——— Normal loading state ——— */
                     <>
                       <div className="relative w-32 h-32 mx-auto mb-4">
                         <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-xl animate-pulse" />
                         <div className="absolute inset-0 border-t-4 border-indigo-500 rounded-full animate-spin" />
                         <div className="absolute inset-2 border-r-4 border-purple-500 rounded-full animate-[spin_1.5s_linear_infinite]" />
                         <FileText className="w-10 h-10 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
                       </div>
                       <div>
                         <h3 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
                           {storyboardConfirmOpen
                             ? 'Storyboard detected'
                             : isGenerating && settingsMode === 'quick' && !isAnalyzing ? 'Building Your Course' : 'Analyzing Document'}
                         </h3>
                         <p className="text-slate-400 mt-2">
                           {storyboardConfirmOpen
                             ? 'Choose whether to follow the specified screens or treat this as lecture source.'
                             : isGenerating && settingsMode === 'quick' && !isAnalyzing
                             ? 'Using your saved defaults to generate the full course…'
                             : 'Extracting structure, topics, and generating learning objectives...'}
                         </p>
                       </div>
                       {/* Progress bar — driven by the analysisTimer in runAnalysis */}
                       <div className="w-full max-w-sm mx-auto space-y-2">
                         <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-widest">
                           <span>Progress</span>
                           <span>{Math.round(progress)}%</span>
                         </div>
                         <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                           <div
                             className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                             style={{ width: `${progress}%` }}
                           />
                         </div>
                         <p className="text-xs text-slate-600 text-center">
                           {storyboardConfirmOpen
                             ? 'Waiting for your choice…'
                             : isGenerating && settingsMode === 'quick' && !isAnalyzing
                             ? (progress < 40 ? 'Creating course structure...' :
                                progress < 55 ? 'Writing slides and interactions...' :
                                progress < 78 ? 'Adding course visuals…' :
                                progress < 98 ? 'Generating narration audio…' :
                                'Opening course preview…')
                             : (progress < 30 ? 'Reading document structure...' :
                                progress < 55 ? 'Extracting topics and key concepts...' :
                                progress < 80 ? 'Generating learning objectives...' :
                                'Finalizing course blueprint...')}
                         </p>
                       </div>
                     </>
                   )}
                 </div>
              ) : (
                <div className="relative z-10 max-w-4xl mx-auto text-center w-full px-4 sm:px-6 py-8 sm:py-12 bg-slate-950/40 backdrop-blur-md rounded-[2rem] sm:rounded-[3rem] border border-indigo-500/20 shadow-2xl space-y-4 sm:space-y-6 my-4 sm:my-8 landscape:py-6 landscape:my-2">
                  {/* Title */}
                  <div>
                    <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight text-white mb-4 sm:mb-6 landscape:text-3xl landscape:mb-2">
                      NexCourse <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400 font-extrabold pb-2">AI</span>
                    </h1>
                    <p className="text-xl text-slate-300 font-medium max-w-2xl mx-auto">
                      Transform Any Document Into a Complete eLearning Experience
                    </p>
                  </div>

                  <div className="w-full flex flex-col items-center gap-4 max-w-xl mx-auto">
                    {/* File upload */}
                    <div className="w-full flex flex-col items-center justify-center gap-4 px-8 py-8 bg-slate-900/80 rounded-2xl border-[2px] border-dashed border-indigo-500/50 hover:border-indigo-400 hover:bg-slate-800/90 transition-all cursor-pointer relative group">
                      <input
                        type="file"
                        onChange={(e) => { handleFileUpload(e); }}
                        className="absolute inset-0 opacity-0 cursor-pointer z-10 w-full h-full"
                        accept=".pdf,.docx,.pptx,.txt"
                      />
                      <div className="w-16 h-16 bg-indigo-500/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                        <FileUp className="w-8 h-8 text-indigo-400 group-hover:text-indigo-300 transition-colors" />
                      </div>
                      <div className="text-center">
                        <span className="text-xl text-white font-bold block mb-1">
                          {uploadedFile ? 'File Ready ✓' : 'Upload File to Begin'}
                        </span>
                        <span className="text-sm text-indigo-300/70 font-medium group-hover:text-indigo-300 transition-colors">
                          {uploadedFile ? uploadedFile.name : 'Drop PDF, Word, or PowerPoint files here'}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-slate-400 font-medium">Upload a document. NexCourse builds an editable, SCORM-ready course you can review and publish to your LMS.</p>
                    <button
                      onClick={() => handleStartDetails()}
                      disabled={!uploadedFile}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-10 py-5 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-lg hover:shadow-indigo-500/25 border border-indigo-500/50 text-xl"
                    >
                      Start Configuration
                      <ArrowRight className="w-6 h-6" />
                    </button>
                    <div className="w-full flex items-center gap-6 opacity-60 justify-center">
                      <span className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2"><CheckCircle2 className="w-4 h-4"/> SCORM Compliant</span>
                      <span className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2"><CheckCircle2 className="w-4 h-4"/> AI Generated</span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {step === 'details' && (
            <motion.div
              key="details"
              className={cn(
                'w-full relative z-10',
                mobileDesignDemo && 'fixed inset-0 z-50 bg-slate-950 flex flex-col'
              )}
            >
              {mobileDesignDemo ? (
                <>
                  <div className="px-3 bg-slate-900 border-b border-slate-800 shrink-0">
                    <div className="h-11 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={goHome}
                          className="p-1.5 -ml-0.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
                          title="Back to home"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <div className="flex items-center gap-2 min-w-0">
                          <h1 className="text-white font-bold text-sm truncate max-w-[260px]">
                            Design Demo
                          </h1>
                          <span className="hidden sm:inline px-1.5 py-0.5 rounded-md bg-slate-700 text-slate-400 text-[10px] font-bold uppercase tracking-wider shrink-0">
                            Mobile
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 min-h-0 overflow-hidden">
                    <LandscapePhoneFrame label="Design Demo — Mobile Landscape" screenClassName="bg-slate-950 overflow-y-auto custom-scrollbar">
                      {renderCoursePrepPage(true)}
                    </LandscapePhoneFrame>
                  </div>
                </>
              ) : (
              <>
              {pendingUploadFile && settingsMode === 'defaults' && (
                <div className="max-w-5xl mx-auto px-6 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/30 bg-indigo-950/40 px-4 py-3 text-sm">
                    <p className="text-slate-300">
                      Upload waiting: <strong className="text-white">{pendingUploadFile.name}</strong>. Adjust Course Settings, then continue your build choice.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setStep('home');
                        navigateTo(ROUTES.upload);
                        setShowUploadPathModal(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shrink-0"
                    >
                      Back to build choices
                    </button>
                  </div>
                </div>
              )}
              {renderCoursePrepPage(false)}
              </>
              )}
            </motion.div>
          )}

          {step === 'outline' && outlineDraft && (
             <OutlinePreview
               initialOutline={outlineDraft}
               isHydrating={isHydrating}
               progress={progress}
               onApprove={isSandboxMode
                 ? (reorderedOutline: any) => {
                     // Sandbox: reorder DUMMY_COURSE slides to match the outline order, no AI
                     const allDummySlides: any[] = [];
                     DUMMY_COURSE.modules.forEach((m: any) => m.slides.forEach((s: any) => allDummySlides.push(s)));
                     const reorderedCourse = {
                       ...DUMMY_COURSE,
                       modules: reorderedOutline.modules.map((mod: any, mi: number) => ({
                         ...DUMMY_COURSE.modules[mi] || DUMMY_COURSE.modules[0],
                         id: mod.id,
                         title: mod.title,
                         slides: mod.slides.map((s: any) => {
                           const found = allDummySlides.find(ds => ds.id === s.id);
                           return found || allDummySlides[0];
                         }),
                       })),
                     };
                     pushUndo(); setCourse(reorderedCourse);
                     setOriginalCourse(reorderedCourse);
                     setCurrentSlideIndex(0);
                     setCourseBg(null);
                     setExamError(null); setIsGeneratingExam(false);
                     setTheme('light');
                     setStep('preview');
                   }
                 : hydrateCourse
               }
               onCancel={() => {
                 if (isSandboxMode) { setStep('details'); }
                 else setStep('details');
               }}
               error={error}
               sandboxMode={isSandboxMode}
               allowedInteractionTypes={interactionTypes}
             />
          )}

          {step === 'preview' && course && (
            // top-0 (not top-20) -- the global header is hidden during preview (see above),
            // so the player now owns the full viewport height.
            <motion.div
              key="preview"
              initial={false}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed top-0 left-0 right-0 bottom-0 z-50"
            >
              {/* Phone portrait: rotate prompt. Landscape phones: scale-to-fit.
                  Desktop web: flex-fill, or scale-up when the stage is larger than the
                  design (HDMI). Tour opens after landscape on phones. */}
              <div
                className="bg-slate-900 overflow-hidden flex flex-col"
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              >
              {needsLandscapeForPreview && (
                <div className="absolute inset-0 z-[900] flex flex-col items-center justify-center gap-4 bg-slate-950 px-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center">
                    <Smartphone className="w-8 h-8 text-indigo-300 rotate-90" />
                  </div>
                  <div className="space-y-2 max-w-sm">
                    <h2 className="text-white font-black text-xl tracking-tight">Rotate to landscape</h2>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      Course preview works best in a wide handheld view. Turn your phone sideways to continue — other app pages still work in portrait.
                    </p>
                  </div>
                    <button
                    type="button"
                    onClick={() => requestLeavePreview(goHome)}
                    className="mt-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold border border-slate-600/60"
                  >
                    Back
                  </button>
                </div>
              )}
              {/* ── Preview Top Bar — hidden in SCORM / SME review ── */}
              {!isLearnerPlayer && <div className={cn('px-3 bg-slate-900 border-b border-slate-800 shrink-0', isPhoneViewport && 'px-2')}>
                <div className={cn('h-11 flex items-center justify-between gap-2', isPhoneViewport && 'h-9 gap-1')}>
                  {/* Left: back + title */}
                  <div className="flex items-center gap-2 min-w-0">
                    <button onClick={() => requestLeavePreview(goHome)} className="p-1.5 -ml-0.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-2 min-w-0">
                      <h1 className="text-white font-bold text-sm truncate max-w-[220px]">
                        {isSandboxMode ? 'Demo Course' : course.title}
                      </h1>
                      <span className="hidden sm:inline px-1.5 py-0.5 rounded-md bg-slate-700 text-slate-400 text-[10px] font-bold uppercase tracking-wider shrink-0">Dev</span>
                    </div>
                  </div>

                  {/* Background work after early preview */}
                  {isGeneratingImages && (
                    <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-purple-900/50 border border-purple-700/50 text-purple-300 text-[10px] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping inline-block" />
                      Generating visuals…
                    </div>
                  )}
                  {isRunningQC && (
                    <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-indigo-900/50 border border-indigo-700/50 text-indigo-300 text-[10px] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping inline-block" />
                      Quality check…
                    </div>
                  )}
                  {isGeneratingExam && examQuestions.length === 0 && (
                    <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-900/50 border border-amber-700/50 text-amber-300 text-[10px] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping inline-block" />
                      Building quiz…
                    </div>
                  )}

                  {/* Single unified toolbar — L→R: Desktop, Player Props, Edit, Media, Undo, Reset, Quality, Save, Send, Publish */}
                  <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                    {!isPhoneViewport && (
                    <button
                      title={viewMode === 'desktop' ? 'Switch to mobile landscape preview' : 'Switch to desktop preview'}
                      onClick={() => setViewMode(viewMode === 'desktop' ? 'mobile' : 'desktop')}
                      className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                        viewMode === 'mobile'
                          ? 'border-cyan-600/50 bg-cyan-500/10 text-cyan-300'
                          : 'border-slate-600/60 hover:bg-slate-700/30 text-slate-300'
                      }`}
                    >
                      {viewMode === 'desktop' ? <Monitor className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
                      <span className="hidden lg:inline">{viewMode === 'desktop' ? 'Desktop' : 'Mobile'}</span>
                    </button>
                    )}

                    <button
                      title="Player Properties"
                      onClick={openPlayerPropertiesModal}
                      className="flex items-center gap-1 px-2 py-1 rounded-md border border-orange-700/50 hover:bg-orange-800/20 text-orange-300 text-[11px] font-semibold"
                    >
                      <Settings2 className="w-3 h-3" /><span className="hidden lg:inline">Player Props</span>
                    </button>

                    <div className="relative">
                      <button
                        title="Edit — slide text, narration, and course media"
                        onClick={() => {
                          setShowEditMenu(v => !v);
                          setShowMediaMenu(false);
                          setShowSendMenu(false);
                          setShowPublishMenu(false);
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-md border border-indigo-700/50 hover:bg-indigo-800/20 text-indigo-300 text-[11px] font-semibold"
                      >
                        <Edit3 className="w-3 h-3" /><span className="hidden lg:inline">Edit</span>
                        <ChevronDown className="w-3 h-3 opacity-70" />
                      </button>
                      {showEditMenu && (
                        <>
                          <div className="fixed inset-0 z-[60]" onClick={() => setShowEditMenu(false)} />
                          <div className="fixed right-2 top-11 sm:absolute sm:right-0 sm:top-full sm:mt-1 z-[70] w-72 max-h-[min(70dvh,24rem)] overflow-y-auto overscroll-contain [touch-action:pan-y] rounded-lg border border-slate-700 bg-slate-900 shadow-xl py-1 text-[12px]">
                            <button
                              type="button"
                              onClick={() => {
                                setShowEditMenu(false);
                                const seeded = attachMasteryExamForEdit(
                                  currentSlide?.id === '__course-objectives__'
                                    ? {
                                        ...currentSlide,
                                        _objectives: JSON.parse(JSON.stringify(learningObjectives || [])),
                                      }
                                    : currentSlide,
                                  examQuestions,
                                );
                                // Sanitize so Edit Slide OST matches what the player shows (no orphan "-" bullets)
                                const cleaned = seeded
                                  ? { ...seeded, content: sanitizeOstText(String(seeded.content || '')) }
                                  : seeded;
                                editingSlideRef.current = cleaned;
                                editingSlideSourceRef.current = currentSlide;
                                setEditingSlide(cleaned);
                                setEditDrawerOpen(true);
                                setEditDrawerTab('text');
                                const n = normalizeRegenSlideType(currentSlide);
                                setRegenTargetType(n);
                                setRegenNoInteraction(n === 'content' || currentSlide?.type === 'summary');
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-indigo-200 flex items-start gap-2"
                            >
                              <Edit3 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Edit Slide</span>
                                <span className="text-slate-500 text-[10px]">Text, narration, and regenerate this slide</span>
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isAddingContent || isRegenSlideRunning}
                              onClick={() => {
                                setShowEditMenu(false);
                                setAddContentOpen(true);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-cyan-200 disabled:opacity-40 flex items-start gap-2"
                            >
                              <Plus className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Add content</span>
                                <span className="text-slate-500 text-[10px]">One slide, a few slides, or a new module</span>
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={!slideMove.canUp}
                              onClick={() => handleMoveCurrentSlide(-1)}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-sky-200 disabled:opacity-40 disabled:hover:bg-transparent flex items-start gap-2"
                            >
                              <ChevronUp className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Move up</span>
                                <span className="text-slate-500 text-[10px]">
                                  {isDeletableCourseSlide(currentSlide)
                                    ? 'Swap with the previous slide in this module'
                                    : 'System slides stay in place'}
                                </span>
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={!slideMove.canDown}
                              onClick={() => handleMoveCurrentSlide(1)}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-sky-200 disabled:opacity-40 disabled:hover:bg-transparent flex items-start gap-2"
                            >
                              <ChevronDown className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Move down</span>
                                <span className="text-slate-500 text-[10px]">
                                  {isDeletableCourseSlide(currentSlide)
                                    ? 'Swap with the next slide in this module'
                                    : 'System slides stay in place'}
                                </span>
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowEditMenu(false);
                                if (!isDeletableCourseSlide(currentSlide)) {
                                  showDraftMessage('Course chrome (title, overview, quiz) can’t be deleted. Delete a teaching slide instead.');
                                  return;
                                }
                                if (countRealModuleSlides(course) <= 1) {
                                  showDraftMessage('Keep at least one content slide. Add a replacement first if you need to replace this one.');
                                  return;
                                }
                                setDeleteConfirmOpen(true);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-rose-200 flex items-start gap-2"
                            >
                              <Trash2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Delete this slide</span>
                                <span className="text-slate-500 text-[10px]">
                                  {isDeletableCourseSlide(currentSlide)
                                    ? 'Remove from this course — Undo restores it'
                                    : 'System slides can’t be deleted'}
                                </span>
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowEditMenu(false);
                                const sid = String(currentSlide?.id || '');
                                if (sid.startsWith('__') && sid !== '__cover__') {
                                  showDraftMessage(
                                    'This system slide can’t be regenerated as an interaction. Use Edit Slide → Edit Text or Audio, or open a content/knowledge-check slide to regenerate.'
                                  );
                                  return;
                                }
                                openRegenerateSlideDrawer(currentSlide);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-amber-200 flex items-start gap-2"
                            >
                              <RefreshCw className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Regenerate slide</span>
                                <span className="text-slate-500 text-[10px]">Rebuild this slide’s interaction or content</span>
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={ttsProgress.isRunning}
                              onClick={() => void regenerateAllNarration()}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-teal-200 disabled:opacity-40 flex items-start gap-2"
                            >
                              <Volume2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Regenerate all narration</span>
                                <span className="text-slate-500 text-[10px]">Rebuild TTS for every slide</span>
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isGeneratingImages}
                              onClick={() => void regenerateAiImages()}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-violet-200 disabled:opacity-40 flex items-start gap-2"
                            >
                              <ImageIcon className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Generate AI images</span>
                                <span className="text-slate-500 text-[10px]">Fill empty pictures on content slides</span>
                              </span>
                            </button>
                            {isHubAuthoringSlide(currentSlide) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = nextThemeBackground(
                                    (course as any)?.visualTheme,
                                    (course as any)?.hubImage,
                                  );
                                  if (!next) return;
                                  pushUndo();
                                  setCourse((prev: any) => applyHubMediaPatch(prev, { hubImage: next, hubPanelHidden: false }));
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-slate-800 text-emerald-200 flex items-start gap-2"
                              >
                                <ImageIcon className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                <span>
                                  <span className="font-semibold block">Swap menu image</span>
                                  <span className="text-slate-500 text-[10px]">Cycle the theme archive still on the Main Menu</span>
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isGeneratingImages || !currentSlide?.id}
                              onClick={() => void regenerateAiImagesForCurrentSlide()}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-violet-200 disabled:opacity-40 flex items-start gap-2"
                            >
                              <ImageIcon className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">
                                  {isCoverAuthoringSlide(currentSlide) ? 'Regenerate cover image' : 'Generate AI image for this slide'}
                                </span>
                                <span className="text-slate-500 text-[10px]">
                                  {isCoverAuthoringSlide(currentSlide)
                                    ? 'Replace the title photo'
                                    : 'Fill empty pictures on this slide only'}
                                </span>
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={clearCourseImages}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-rose-200 flex items-start gap-2"
                            >
                              <Trash2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Clear slide images</span>
                                <span className="text-slate-500 text-[10px]">Remove visuals across the course (keeps cover)</span>
                              </span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {(currentSlide?.type === 'scenario' || currentSlide?.type === 'game-template' || ['knowledge-check', 'mastery-exam', 'quiz', 'multiple-choice', 'multiple-answers', 'true-false', 'matching', 'sorting', 'drop-targets'].includes(currentSlide?.type ?? '')) && (
                      <button
                        title="Edit via AI"
                        onClick={() => setShowAIEditDrawer(true)}
                        className="flex items-center gap-1 px-2 py-1 rounded-md border border-cyan-700/50 hover:bg-cyan-800/20 text-cyan-300 text-[11px] font-semibold"
                      >
                        <Sparkles className="w-3 h-3" /><span className="hidden lg:inline">Edit via AI</span>
                      </button>
                    )}

                    <div className="relative">
                      <button
                        title="Media — upload, source images, and slide background"
                        onClick={() => {
                          setShowMediaMenu(v => !v);
                          setShowEditMenu(false);
                          setShowSendMenu(false);
                          setShowPublishMenu(false);
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-md border border-violet-700/50 hover:bg-violet-800/20 text-violet-300 text-[11px] font-semibold"
                      >
                        <Upload className="w-3 h-3" /><span className="hidden lg:inline">Media</span>
                        <ChevronDown className="w-3 h-3 opacity-70" />
                      </button>
                      {!isLearnerPlayer && (
                        <SlideBackdropDialog
                          ref={backdropDialogRef}
                          course={course}
                          slideId={currentSlide?.id}
                          onApply={(next) => {
                            pushUndo();
                            setCourse(next);
                          }}
                        />
                      )}
                      {showMediaMenu && (
                        <>
                          <div className="fixed inset-0 z-[60]" onClick={() => setShowMediaMenu(false)} />
                          <div className="fixed right-2 top-11 sm:absolute sm:right-0 sm:top-full sm:mt-1 z-[70] w-72 max-h-[min(70dvh,24rem)] overflow-y-auto overscroll-contain [touch-action:pan-y] rounded-lg border border-slate-700 bg-slate-900 shadow-xl py-1 text-[12px]">
                            <label
                              htmlFor="topbar-img-upload"
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-violet-200 flex items-start gap-2 cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Upload media</span>
                                <span className="text-slate-500 text-[10px]">Images or video — move and resize on the slide</span>
                              </span>
                              <input id="topbar-img-upload" type="file" accept="image/*,video/*" multiple className="hidden"
                                onChange={e => {
                                  if (!e.target.files?.length || !currentSlide?.id) return;
                                  const files = Array.from(e.target.files);
                                  if (isHubMenuSlide(currentSlide)) {
                                    const photo = files.find(f => String(f.type || '').startsWith('image/'));
                                    const rest = files.filter(f => f !== photo);
                                    pushUndo();
                                    if (photo) {
                                      const url = URL.createObjectURL(photo);
                                      setCourse((prev: any) => applyHubMediaPatch(prev, { hubImage: url, hubPanelHidden: false }));
                                    }
                                    if (rest.length) {
                                      const extra = rest.map((f, i) => floatingFromFile(f, i, null));
                                      syncFloatingImages(currentSlide.id, [...(floatingImagesMap[currentSlide.id] || []), ...extra]);
                                    }
                                    e.target.value = '';
                                    setShowMediaMenu(false);
                                    return;
                                  }
                                  const newImgs: FloatingImage[] = files.map((f, i) =>
                                    floatingFromFile(f, i, activeTabForImages || null)
                                  );
                                  pushUndo();
                                  syncFloatingImages(currentSlide.id, [...(floatingImagesMap[currentSlide.id] || []), ...newImgs]);
                                  e.target.value = '';
                                  setShowMediaMenu(false);
                                }}
                              />
                            </label>
                            {sourceImages.length > 0 && currentSlide?.id && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowImageGalleryForSlide(currentSlide.id);
                                  setShowMediaMenu(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-slate-800 text-teal-200 flex items-start gap-2"
                              >
                                <Library className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                <span>
                                  <span className="font-semibold block">Source image</span>
                                  <span className="text-slate-500 text-[10px]">{sourceImages.length} from the uploaded file</span>
                                </span>
                              </button>
                            )}
                            {!isLearnerPlayer && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowMediaMenu(false);
                                  backdropDialogRef.current?.open();
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-slate-800 text-fuchsia-200 flex items-start gap-2"
                              >
                                <ImageIcon className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                <span>
                                  <span className="font-semibold block">Background</span>
                                  <span className="text-slate-500 text-[10px]">Slide, module, or whole-course backdrop</span>
                                </span>
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    <button
                      title={undoHistory.length > 0 ? `Undo (${undoHistory.length})` : 'Nothing to undo'}
                      onClick={handleUndo}
                      disabled={undoHistory.length === 0}
                      className="flex items-center gap-1 px-2 py-1 rounded-md border border-slate-600/60 hover:bg-slate-700/30 text-slate-300 text-[11px] font-semibold disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Undo2 className="w-3 h-3" /><span className="hidden lg:inline">Undo</span>
                    </button>

                    <button
                      title="Reset — restore to original generated state"
                      onClick={() => { if (originalCourse) { setCourse(originalCourse); setCurrentSlideIndex(0); setQuizState({}); setFloatingImagesMap({}); setCourseBg(null); setUndoHistory([]); setSyntheticSlideOverrides({}); } }}
                      className="flex items-center gap-1 px-2 py-1 rounded-md border border-amber-700/50 hover:bg-amber-800/20 text-amber-300 text-[11px] font-semibold"
                    >
                      <RotateCw className="w-3 h-3" /><span className="hidden lg:inline">Reset</span>
                    </button>

                    {(() => {
                      const pendingCount = qcReport
                        ? qcReport.issues.filter(i => !qcConfirmed.has(i.id) && !qcDeclined.has(i.id)).length
                        : 0;
                      const hasPending = pendingCount > 0;
                      return (
                        <button
                          id="qc-check-button"
                          title={hasPending
                            ? `Quality — ${pendingCount} item${pendingCount !== 1 ? 's' : ''} pending review`
                            : 'Quality — scan for spelling, grammar, and formatting issues'}
                          onClick={async () => {
                            setQcFocusSlideId(null);
                            if (qcReport && hasPending) {
                              setQcModalOpen(true);
                              return;
                            }
                            setQcConfirmed(new Set());
                            setQcDeclined(new Set());
                            setQcReport(null);
                            setQcModalOpen(true);
                            setQcLoading(true);
                            try {
                              const report = await runFullQC(course, voiceOverEnabled, (phase) => setQcPhase(phase));
                              setQcReport(report);
                            } catch {
                              setQcReport(null);
                            } finally {
                              setQcLoading(false);
                              setQcPhase(null);
                            }
                          }}
                          className={`relative flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                            hasPending
                              ? 'border-amber-700/50 hover:bg-amber-800/20 text-amber-300'
                              : 'border-emerald-700/50 hover:bg-emerald-800/20 text-emerald-300'
                          }`}
                        >
                          <Shield className="w-3 h-3" />
                          <span className="hidden lg:inline">Quality</span>
                          {hasPending && (
                            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center">
                              {pendingCount > 9 ? '9+' : pendingCount}
                            </span>
                          )}
                        </button>
                      );
                    })()}

                    <button
                      title={`Save Draft (${draftManager.slotsUsed}/${draftManager.slotsTotal} slots used)`}
                      onClick={() => setShowDraftsPanel(true)}
                      className="relative flex items-center gap-1 px-2 py-1 rounded-md border border-slate-600/60 hover:bg-slate-700/30 text-slate-300 text-[11px] font-semibold"
                    >
                      {isSavingDraft ? <Loader2 className="w-3 h-3 animate-spin text-indigo-300" /> : <Save className="w-3 h-3" />}
                      <span className="hidden lg:inline">{isSavingDraft ? 'Saving…' : 'Save'}</span>
                      {draftManager.slotsUsed > 0 && !isSavingDraft && (
                        <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-indigo-500 text-white text-[10px] font-black rounded-full flex items-center justify-center">
                          {draftManager.slotsUsed}
                        </span>
                      )}
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        title="Send — copy to another account or SME review link"
                        onClick={() => {
                          setShowSendMenu(v => !v);
                          setShowEditMenu(false);
                          setShowMediaMenu(false);
                          setShowPublishMenu(false);
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-md border border-sky-700/50 hover:bg-sky-800/20 text-sky-300 text-[11px] font-semibold"
                      >
                        <Send className="w-3 h-3" /><span className="hidden lg:inline">Send</span>
                        <ChevronDown className="w-3 h-3 opacity-70" />
                      </button>
                      {showSendMenu && (
                        <>
                          <div className="fixed inset-0 z-[60]" onClick={() => setShowSendMenu(false)} />
                          <div className="fixed right-2 top-11 sm:absolute sm:right-0 sm:top-full sm:mt-1 z-[70] w-72 max-h-[min(70dvh,24rem)] overflow-y-auto overscroll-contain [touch-action:pan-y] rounded-lg border border-slate-700 bg-slate-900 shadow-xl py-1 text-[12px]">
                            <button
                              type="button"
                              onClick={() => {
                                setShowSendMenu(false);
                                openDraftHandoff(activeDraftId);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-sky-200 flex items-start gap-2"
                            >
                              <Send className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Send copy</span>
                                <span className="text-slate-500 text-[10px]">Duplicate this draft onto another NexCourse account</span>
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowSendMenu(false);
                                setReviewLinkError(null);
                                setShowReviewLinkModal(true);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-sky-200 flex items-start gap-2"
                            >
                              <Link2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Review link</span>
                                <span className="text-slate-500 text-[10px]">Temporary play-only link for SME review</span>
                              </span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        title="Publish — SCORM zip or review script"
                        onClick={() => {
                          setShowPublishMenu(v => !v);
                          setShowEditMenu(false);
                          setShowMediaMenu(false);
                          setShowSendMenu(false);
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-md border border-violet-700/50 hover:bg-violet-800/20 text-violet-300 text-[11px] font-semibold"
                      >
                        {isExporting ? (
                          <div className="w-3 h-3 rounded-full border-2 border-violet-300/30 border-t-violet-300 animate-spin" />
                        ) : (
                          <Download className="w-3 h-3" />
                        )}
                        <span className="hidden lg:inline">{isExporting ? (exportProgress < 100 ? `${exportProgress}%` : '…') : 'Publish'}</span>
                        <ChevronDown className="w-3 h-3 opacity-70" />
                      </button>
                      {showPublishMenu && (
                        <>
                          <div className="fixed inset-0 z-[60]" onClick={() => setShowPublishMenu(false)} />
                          <div className="fixed right-2 top-11 sm:absolute sm:right-0 sm:top-full sm:mt-1 z-[70] w-72 max-h-[min(70dvh,24rem)] overflow-y-auto overscroll-contain [touch-action:pan-y] rounded-lg border border-slate-700 bg-slate-900 shadow-xl py-1 text-[12px]">
                            <button
                              type="button"
                              disabled={isExporting}
                              onClick={() => {
                                setShowPublishMenu(false);
                                const pendingCount = qcReport
                                  ? qcReport.issues.filter(i => !qcConfirmed.has(i.id) && !qcDeclined.has(i.id)).length
                                  : 0;
                                if (pendingCount > 0) setShowQcPublishWarning(true);
                                else exportScorm();
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-violet-200 disabled:opacity-60 flex items-start gap-2"
                            >
                              <Download className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                <span className="font-semibold block">Publish SCORM {scormVersion}</span>
                                <span className="text-slate-500 text-[10px]">Download a zip for your LMS</span>
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setScormVersion(v => v === '1.2' ? '2004' : '1.2')}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-slate-300 flex items-start gap-2"
                            >
                              <span className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[10px] font-black">{scormVersion === '1.2' ? '04' : '12'}</span>
                              <span>
                                <span className="font-semibold block">Switch to SCORM {scormVersion === '1.2' ? '2004' : '1.2'}</span>
                                <span className="text-slate-500 text-[10px]">Current package version is {scormVersion}</span>
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isExportingReviewScript}
                              onClick={() => {
                                setShowPublishMenu(false);
                                void exportReviewScript();
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-800 text-teal-200 disabled:opacity-60 flex items-start gap-2"
                            >
                              {isExportingReviewScript ? <Loader2 className="w-3.5 h-3.5 mt-0.5 shrink-0 animate-spin" /> : <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
                              <span>
                                <span className="font-semibold block">Review script</span>
                                <span className="text-slate-500 text-[10px]">Word file of on-screen text and narration</span>
                              </span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>}



              {/* ── Body: Sidebar + Main Player Area ── */}
              <div className={cn("flex flex-row flex-1 overflow-hidden min-h-0 h-full", playerConfig.playerResolution === 'full' ? 'overflow-x-hidden' : undefined)}>
                {/* Course Navigation — fixed left sidebar on desktop.
                    Phone / mobile preview uses letterbox gutters (rails or Menu). */}
                {showDesktopSidebar && (
                <CourseNavSidebar
                  modules={course.modules}
                  currentSlideIndex={currentSlideIndex}
                  allSlides={allSlides}
                  includeModuleOverviewSlides={showModuleOverviewSlides}
                  onNavigate={(idx) => {
                    if (canNavigateTo(idx)) {
                              setHighestVisitedIndex(prev => Math.max(prev, idx));
                      setCurrentSlideIndex(idx);
                    }
                  }}
                  theme={theme}
                  tocNumbering={playerConfig.tocNumbering}
                  navigationMode={navigationMode}
                  examPhase={examPhase}
                  examIntroIndex={examIntroIndex}
                  highestVisitedIndex={highestVisitedIndex}
                  canNavigateTo={canNavigateTo}
                  defaultCollapsed={playerConfig.tocStartsCollapsed}
                  variant="sidebar"
                  qcPendingSlideIds={
                    qcReport
                      ? new Set(
                          qcReport.issues
                            .filter(i => !qcConfirmed.has(i.id) && !qcDeclined.has(i.id))
                            .map(i => i.slideId)
                        )
                      : undefined
                  }
                  qcResolvedSlideIds={
                    qcReport
                      ? new Set(
                          qcReport.issues
                            .filter(i => qcConfirmed.has(i.id) || qcDeclined.has(i.id))
                            .map(i => i.slideId)
                        )
                      : undefined
                  }
                />
                )}

                {/* Main slide area — swipe left/right on mobile to navigate slides */}
                <div
                  className="flex flex-col flex-1 min-w-0 min-h-0 h-full overflow-hidden"
                  onTouchStart={handlePlayerTouchStart}
                  onTouchEnd={handlePlayerTouchEnd}
                >
                  {/* Background canvas — scale-to-fit measures an empty overlay.
                      In-flow full-size host keeps the stage from collapsing. */}
                  <div
                    className={cn(
                      "relative flex flex-1 overflow-hidden min-h-0 h-full",
                      phoneTocPlacement
                        ? 'flex-row bg-slate-800'
                        : cn(
                            'flex-col',
                            useScaleTransform
                              ? (isPhoneViewport ? 'bg-slate-800' : themeStageBg)
                              : 'bg-white',
                            !useScaleTransform && !isPhoneViewport && viewMode === 'mobile' ? 'items-center justify-center bg-slate-950 gap-2' : undefined,
                            isPhoneViewport && playerConfig.playerResolution === 'full' ? 'bg-slate-900' : undefined
                          )
                    )}
                  >
                  {(phoneTocPlacement === 'rail-left' || phoneTocPlacement === 'dropdown-gutter') && (
                    <div
                      className={cn(
                        'shrink-0 h-full min-h-0 z-20',
                        phoneTocPlacement === 'dropdown-gutter' ? 'w-[3.25rem]' : 'w-[min(26%,11rem)]'
                      )}
                    >
                      <CourseNavSidebar
                        modules={course.modules}
                        currentSlideIndex={currentSlideIndex}
                        allSlides={allSlides}
                        includeModuleOverviewSlides={showModuleOverviewSlides}
                        onNavigate={(idx) => {
                          if (canNavigateTo(idx)) {
                            setHighestVisitedIndex(prev => Math.max(prev, idx));
                            setCurrentSlideIndex(idx);
                          }
                        }}
                        theme={theme}
                        tocNumbering={playerConfig.tocNumbering}
                        navigationMode={navigationMode}
                        examPhase={examPhase}
                        examIntroIndex={examIntroIndex}
                        highestVisitedIndex={highestVisitedIndex}
                        canNavigateTo={canNavigateTo}
                        defaultCollapsed={false}
                        variant={phoneTocPlacement === 'rail-left' ? 'gutter-rail' : 'dropdown'}
                        railSide="left"
                        gutterHosted={phoneTocPlacement === 'dropdown-gutter'}
                        dockSafeCorner
                        qcPendingSlideIds={
                          qcReport
                            ? new Set(
                                qcReport.issues
                                  .filter(i => !qcConfirmed.has(i.id) && !qcDeclined.has(i.id))
                                  .map(i => i.slideId)
                              )
                            : undefined
                        }
                        qcResolvedSlideIds={
                          qcReport
                            ? new Set(
                                qcReport.issues
                                  .filter(i => qcConfirmed.has(i.id) || qcDeclined.has(i.id))
                                  .map(i => i.slideId)
                              )
                            : undefined
                        }
                      />
                    </div>
                  )}
                  <div
                    className={cn(
                      "relative flex flex-col flex-1 overflow-hidden min-h-0 min-w-0 h-full w-full",
                      !useScaleTransform && (phoneTocPlacement || (!isPhoneViewport && viewMode === 'mobile'))
                        ? 'items-center justify-center'
                        : undefined,
                      !useScaleTransform && !isPhoneViewport && viewMode === 'mobile' && !phoneTocPlacement ? 'bg-slate-950 gap-2' : undefined,
                      !phoneTocPlacement && useScaleTransform
                        ? (isPhoneViewport ? 'bg-slate-800' : themeStageBg)
                        : undefined,
                      !phoneTocPlacement && !useScaleTransform ? 'bg-white' : undefined,
                      isPhoneViewport && playerConfig.playerResolution === 'full' && !phoneTocPlacement ? 'bg-slate-900' : undefined
                    )}
                  >
                  {measureScaleToFit && (
                    <div
                      ref={scaler.containerRef}
                      className="absolute inset-0 pointer-events-none"
                      aria-hidden
                    />
                  )}
                  {viewMode === 'mobile' && isSandboxMode && !isPhoneViewport && (
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-400/80 shrink-0 pt-2">
                      Development Demo — Mobile Landscape
                    </p>
                  )}

                  {/* Slide frame: 16:9/4:3 scaled into an in-flow full-size host (HDMI
                      scale-up). Absolute centering collapsed the stage to a blank screen. */}
                  <div className={useScaleTransform ? 'relative z-10 flex-1 min-h-0 w-full h-full flex items-center justify-center overflow-hidden' : 'contents'}>
                  <div
                    style={useScaleTransform ? scaler.outerStyle : undefined}
                    className={cn(
                      useScaleTransform
                        ? 'relative z-10'
                        : cn(
                            `theme-${theme}`,
                            "flex flex-col relative z-10",
                            isPhoneViewport
                              ? 'flex-1 overflow-hidden w-full min-h-0'
                              : viewMode === 'desktop'
                                ? 'flex-1 overflow-hidden w-full min-h-0 h-full'
                                : 'shadow-2xl overflow-hidden w-[min(96vw,calc((100vh-7rem)*16/9))] h-[min(calc(100vh-7rem),calc(96vw*9/16))] max-w-[1280px] max-h-[720px] my-2 rounded-[2rem] border-[10px] border-gray-800',
                            theme === 'light' ? 'bg-white' : theme === 'unified' ? 'bg-indigo-950' : 'bg-slate-900'
                          )
                    )}
                  >
                  <div
                    className={cn(
                      useScaleTransform
                        ? cn(
                            `theme-${theme}`,
                            "flex flex-col relative overflow-hidden min-h-0",
                            theme === 'light' ? 'bg-white' : theme === 'unified' ? 'bg-indigo-950' : 'bg-slate-900'
                          )
                        : 'contents'
                    )}
                    style={useScaleTransform ? scaler.frameStyle : undefined}
                  >
                    {/* ── Content zone + accent strip ── */}
                    <div className="flex-1 flex flex-row overflow-hidden min-h-0">
                    {/* Per-module accent strip — flex column, no z-index issues */}
                    {!isFullBleed && (
                      <div
                        className="w-[3px] shrink-0 self-stretch pointer-events-none"
                        style={{ background: `linear-gradient(to bottom, ${slideAccentColor}, ${slideAccentColor}40)` }}
                      />
                    )}
                    <div className="flex-1 relative overflow-hidden flex flex-col min-h-0">
                    {/* ── Full-bleed slide frame ─────────────────────── */}
                    <AnimatePresence initial={false}>
                      <motion.div
                        key={currentSlide?.id || `slide-${currentSlideIndex}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.18 }}
                        className={cn(
                          "w-full min-h-0 relative",
                          isFullBleed
                            ? "absolute inset-0 overflow-hidden"
                            : cn(
                                "flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar",
                                isPhoneViewport
                                  ? 'px-4 pb-6 pt-4'
                                  : 'px-8 md:px-12 pb-4 pt-8 md:pt-12',
                                currentSlide?.backgroundImage
                                  ? 'bg-transparent'
                                  : theme === 'light' ? 'bg-white text-slate-900' : theme === 'unified' ? 'bg-indigo-950 text-slate-100' : 'bg-slate-900 text-white'
                              )
                        )}
                        style={currentSlide?.backgroundImage ? {
                          backgroundImage: `url(${currentSlide.backgroundImage})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        } : undefined}
                      >
                        {!!currentSlide?.backgroundImage && currentSlide?.backgroundDim !== false && (
                          <div className="absolute inset-0 bg-slate-950/50 pointer-events-none z-0" />
                        )}
                        {!isFullBleed && (
                          <div className="w-[120%] h-[120%] absolute -top-[10%] -left-[10%] pointer-events-none opacity-[0.03] mix-blend-overlay"></div>
                        )}
                        <div className={cn(
                          isFullBleed
                            ? "relative z-10 w-full h-full"
                            : "relative z-10 w-full flex flex-col min-h-full"
                        )}>
                          <div
                            className={cn(
                              isFullBleed
                                ? "w-full h-full relative"
                                : "flex-1 w-full max-w-6xl flex flex-col justify-start relative min-h-0",
                              showContentPanel && "slide-ost-stage rounded-[1.75rem] border shadow-sm px-7 py-6",
                            )}
                            style={showContentPanel ? {
                              background: theme === 'light' ? '#ffffff' : theme === 'unified' ? '#1e1b4b' : '#0f172a',
                              borderColor: theme === 'light' ? '#e2e8f0' : 'rgba(148,163,184,0.28)',
                            } : undefined}
                          >
                               <SlideErrorBoundary
                                 slideId={currentSlide?.id}
                                 regenerating={regeneratingSlideId === currentSlide?.id || isRegenSlideRunning}
                                 onRegenerate={
                                   currentSlide && !['cover', 'player-tour', 'course-objectives', 'module-cover', 'module-overview', 'exam-intro', 'mastery-exam', 'exam-results', 'closing'].includes(currentSlide.type as string)
                                     ? () => regenerateBlankSlide(currentSlide)
                                     : undefined
                                 }
                               >
                               {/* Subtle overlay while Edit Slide → Regenerate is in flight */}
                               {isRegenSlideRunning && (
                                 <div
                                   className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/35 backdrop-blur-[1px] pointer-events-none"
                                   aria-live="polite"
                                   aria-busy="true"
                                 >
                                   <div className="flex flex-col items-center gap-2.5 px-5 py-3.5 rounded-2xl bg-slate-900/85 border border-amber-500/25 shadow-lg">
                                     <Loader2 className="w-5 h-5 text-amber-400 animate-spin" />
                                     <p className="text-[11px] font-bold text-amber-200/90 uppercase tracking-wider">Regenerating…</p>
                                     <div className="relative h-1 w-36 rounded-full bg-amber-900/50 overflow-hidden">
                                       <div className="regen-progress-indeterminate bg-amber-400" />
                                     </div>
                                   </div>
                                 </div>
                               )}
                               {/* QA marker for current slide */}
                               {currentSlide?.id && qcReport && (() => {
                                 const pending = qcReport.issues.filter(
                                   i => i.slideId === currentSlide.id && !qcConfirmed.has(i.id) && !qcDeclined.has(i.id)
                                 );
                                 const resolved = qcReport.issues.filter(
                                   i => i.slideId === currentSlide.id && (qcConfirmed.has(i.id) || qcDeclined.has(i.id))
                                 );
                                 if (!pending.length && !resolved.length) return null;
                                 return (
                                   <button
                                     type="button"
                                     onClick={() => {
                                       setQcFocusSlideId(currentSlide.id);
                                       setQcModalOpen(true);
                                     }}
                                     className={`absolute top-3 right-3 z-40 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-lg border ${
                                       pending.length
                                         ? 'bg-red-500/90 border-red-300 text-white'
                                         : 'bg-emerald-500/90 border-emerald-300 text-white'
                                     }`}
                                     title={pending.length ? `${pending.length} QA issue(s)` : 'QA issues resolved'}
                                   >
                                     <Shield className="w-3 h-3" />
                                     {pending.length ? `QA ${pending.length}` : 'QA OK'}
                                   </button>
                                 );
                               })()}
                               {/* Knowledge Check label only — no generic interaction type headers */}
                               {!isFullBleed && ['quiz', 'multiple-choice', 'multiple-answers', 'sorting', 'matching', 'drop-targets'].includes(currentSlide?.type as string) && (
                                 <div className="mb-4">
                                   <p className="text-[10px] font-black uppercase tracking-[0.25em] mb-2" style={{ color: slideAccentColor }}>
                                     Knowledge Check
                                   </p>
                                 </div>
                               )}

                               {/* TITLE / COVER SLIDE — Course Introduction (TOC) */}
                               {(currentSlide?.type === 'title' || currentSlide?.type === 'cover') && (
                                 <div className="w-full h-full">
                                   <CourseTitleSlide
                                     title={currentSlide.title}
                                     description={currentSlide.content || undefined}
                                     verbatimTitle={!!(course as any)?.titleIsAuthored}
                                     coverImage={(currentSlide as any).coverImage || (course as any)?.coverImage || undefined}
                                     theme={theme}
                                     isPreviewMode={!isLearnerPlayer}
                                     hideImagePanel={draftCoverPanelHidden(course, imageMode)}
                                     coverPanelHidden={!!(course as any)?.coverPanelHidden}
                                     coverTitleAlign={resolveCoverTitleAlign((course as any)?.coverTitleAlign)}
                                     isGeneratingCover={!isLearnerPlayer && coverRegenBusy}
                                     regenerating={coverRegenBusy}
                                     hasFloatingCover={
                                       (floatingImagesMap[COVER_SLIDE_ID] || (course as any)?.coverFloatingMedia || []).length > 0
                                     }
                                     onImageUpload={!isLearnerPlayer ? (url) => {
                                       pushUndo();
                                       setCourse((prev: any) => applyCoverMediaPatch(prev, { coverImage: url, coverPanelHidden: false }));
                                       setCourseBg(url);
                                     } : undefined}
                                     onRemove={!isLearnerPlayer ? () => {
                                       pushUndo();
                                       setCourse((prev: any) => applyCoverMediaPatch(prev, { coverImage: undefined, coverPanelHidden: true }));
                                       setCourseBg(null);
                                     } : undefined}
                                     onCrop={!isLearnerPlayer ? (url) => {
                                       pushUndo();
                                       setCourse((prev: any) => applyCoverMediaPatch(prev, { coverImage: url }));
                                       setCourseBg(url);
                                     } : undefined}
                                     onPromoteToFloat={!isLearnerPlayer ? (info) => {
                                       promoteInFlowToFloat(info, null, (s) => ({ ...s, coverImage: undefined }));
                                     } : undefined}
                                     onTitleAlign={!isLearnerPlayer ? (align) => {
                                       pushUndo();
                                       setCourse((prev: any) => applyCoverMediaPatch(prev, { coverTitleAlign: align }));
                                     } : undefined}
                                     onRegenerate={!isLearnerPlayer ? () => { void regenerateCoverImage(); } : undefined}
                                   />
                                 </div>
                               )}

                               {/* CONTENT / KEY-TAKEAWAYS / SUMMARY */}
                               {currentSlide?.type === 'key-takeaways' && (() => {
                                  const objectives = normalizeKeyTakeaways(currentSlide).data?.objectives || [];
                                  const modIdx = course?.modules.findIndex((m: any) => m.slides.some((s: any) => s.id === currentSlide.id)) ?? -1;
                                  const slideModuleNumber = modIdx >= 0 ? modIdx + 1 : undefined;
                                  const isEmpty = objectives.length === 0;
                                  return (
                                    <div className="w-full h-full absolute inset-0">
                                      {isEmpty ? (
                                        <EmptySlideRegenerate
                                          title={currentSlide.title || 'Key Takeaways'}
                                          isRegenerating={regeneratingSlideId === currentSlide.id}
                                          onRegenerate={() => regenerateBlankSlide(currentSlide)}
                                        />
                                      ) : (
                                        <LearningObjectivesSlide
                                          title={currentSlide.title}
                                          objectives={objectives}
                                          theme={theme}
                                          moduleNumber={slideModuleNumber}
                                          accentColor={slideAccentColor}
                                        />
                                      )}
                                    </div>
                                  );
                               })()}

                               {(currentSlide?.type === 'content' || currentSlide?.type === 'summary') && !contentPromisesCarousel(currentSlide) && (() => {
                                 const typeLabel = currentSlide.type === 'summary' ? 'Summary' : 'Overview';
                                 const body = (currentSlide.content || '').trim();
                                 const isEmpty = body.length < 8;
                                 const slideImg = (currentSlide as any).imageUrl || null;
                                 const reserveImage = reserveInFlowImageColumn({
                                   imageUrl: slideImg,
                                   imagePlaceholders: imagePlaceholdersOn && slideGetsImagePlaceholder(currentSlide.type),
                                 });
                                 const sectionGroups = !isEmpty && !reserveImage ? parseOstSectionGroups(body) : null;
                                 const headerBlock = (
                                   <div className="space-y-4 w-full">
                                     <p className="text-[10px] font-black uppercase tracking-[0.25em]" style={{ color: slideAccentColor }}>
                                       {typeLabel}
                                     </p>
                                     <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                   </div>
                                 );
                                 const bodyBlock = isEmpty ? (
                                   <EmptySlideRegenerate
                                     title={currentSlide.title}
                                     isRegenerating={regeneratingSlideId === currentSlide.id}
                                     onRegenerate={() => regenerateBlankSlide(currentSlide)}
                                     compact
                                   />
                                 ) : sectionGroups ? (
                                   <OstSectionGroupsView groups={sectionGroups} theme={theme} />
                                 ) : (
                                   <SlideContent content={sanitizeContent(currentSlide.content)} theme={theme} accentColor={slideAccentColor} hasSideImage={reserveImage} />
                                 );
                                 if (!reserveImage) {
                                   return (
                                     <div className="w-full space-y-4">
                                       {headerBlock}
                                       {bodyBlock}
                                     </div>
                                   );
                                 }
                                 // Header + divider span full width; image sits beside body only (never over the rule)
                                 return (
                                   <div className="w-full space-y-4">
                                     {headerBlock}
                                     <div className="w-full flex flex-row gap-6 items-start">
                                       <div className="min-w-0 flex-1">{bodyBlock}</div>
                                       <div className="relative w-[46%] max-w-[520px] shrink-0 mt-1 group/slideimg">
                                         <InFlowOrPlaceholder
                                           src={slideImg}
                                           showPlaceholder={imagePlaceholdersOn && slideGetsImagePlaceholder(currentSlide.type)}
                                           onFile={!isLearnerPlayer ? (url) => {
                                             pushUndo();
                                             handleUpdateSlideMedia(currentSlide.id, { imageUrl: url });
                                           } : undefined}
                                           imgClassName="max-h-[36rem] w-full bg-transparent"
                                           onRemove={!isLearnerPlayer ? () => {
                                             pushUndo();
                                             handleUpdateSlideMedia(currentSlide.id, { imageUrl: undefined });
                                           } : undefined}
                                           onCrop={!isLearnerPlayer ? (url) => {
                                             pushUndo();
                                             handleUpdateSlideMedia(currentSlide.id, { imageUrl: url });
                                           } : undefined}
                                           onPromoteToFloat={!isLearnerPlayer ? (info) => {
                                             promoteInFlowToFloat(info, null, (s) => ({ ...s, imageUrl: undefined }));
                                           } : undefined}
                                         />
                                       </div>
                                     </div>
                                   </div>
                                 );
                               })()}

                               {isHubMenuSlide(currentSlide) && (
                                 <div className="w-full h-full">
                                   <HubMenuSlide
                                     courseTitle={course?.title || ''}
                                     titleIsAuthored={!!(course as any)?.titleIsAuthored}
                                     imageUrl={(course as any)?.hubImage || null}
                                     visualTheme={(course as any)?.visualTheme}
                                     hubPanelHidden={!!(course as any)?.hubPanelHidden}
                                     hasFloatingHub={
                                       (floatingImagesMap[HUB_SLIDE_ID] || (course as any)?.hubFloatingMedia || []).length > 0
                                     }
                                     isPreviewMode={!isLearnerPlayer}
                                     modules={(course?.modules || []).map((m: any, i: number) => ({
                                       number: i + 1,
                                       title: m.title || `Module ${i + 1}`,
                                       complete: completedModuleNumbers.has(i + 1),
                                     }))}
                                     theme={theme}
                                     accentColor={slideAccentColor}
                                     quizEnabled={examConfig.enabled}
                                     quizUnlocked={modulesComplete}
                                     onSelectModule={(n) => {
                                       const range = moduleIndexRange(allSlides as any, n);
                                       if (!range) return;
                                       setHighestVisitedIndex(prev => Math.max(prev, range.start));
                                       setCurrentSlideIndex(range.start);
                                     }}
                                     onSelectQuiz={() => {
                                       if (!modulesComplete) return;
                                       setHighestVisitedIndex(prev => Math.max(prev, examIntroIndex));
                                       setCurrentSlideIndex(examIntroIndex);
                                     }}
                                     onImageUpload={!isLearnerPlayer ? (url) => {
                                       pushUndo();
                                       setCourse((prev: any) => applyHubMediaPatch(prev, { hubImage: url, hubPanelHidden: false }));
                                     } : undefined}
                                     onRemove={!isLearnerPlayer ? () => {
                                       pushUndo();
                                       setCourse((prev: any) => applyHubMediaPatch(prev, { hubImage: undefined, hubPanelHidden: true }));
                                     } : undefined}
                                     onCrop={!isLearnerPlayer ? (url) => {
                                       pushUndo();
                                       setCourse((prev: any) => applyHubMediaPatch(prev, { hubImage: url }));
                                     } : undefined}
                                     onPromoteToFloat={!isLearnerPlayer ? (info) => {
                                       promoteInFlowToFloat(info, null, (s) => ({ ...s, hubImage: undefined }));
                                     } : undefined}
                                     onPickBackdrop={!isLearnerPlayer ? (url) => {
                                       pushUndo();
                                       setCourse((prev: any) => applyHubMediaPatch(prev, { hubImage: url, hubPanelHidden: false }));
                                     } : undefined}
                                   />
                                 </div>
                               )}
                               {/* PLAYER TOUR SLIDE */}
                               {(currentSlide as any)?.type === 'player-tour' && (
                                 <div className="w-full h-full">
                                   <PlayerTourSlide
                                     theme={theme}
                                     onSkip={() => setCurrentSlideIndex((si: number) => Math.min(allSlides.length - 1, si + 1))}
                                     onShowMe={() => setPlayerTourUnlocked(true)}
                                   />
                                 </div>
                               )}
                               {/* COURSE OBJECTIVES SLIDE — course-level, no module number */}
                               {(currentSlide as any)?.type === 'course-objectives' && (
                                 <div className="w-full h-full">
                                   <CourseObjectivesSlide objectives={(currentSlide as any)._objectives || []} theme={theme} />
                                 </div>
                               )}
                               {/* MODULE OVERVIEW SLIDE */}
                               {(currentSlide as any)?.type === 'module-overview' && (
                                 <div className="w-full h-full">
                                   <ModuleOverviewSlide
                                     moduleNumber={(currentSlide as any)._moduleNumber || 1}
                                     moduleTitle={(currentSlide as any)._moduleTitle || ''}
                                     description={currentSlide.content || undefined}
                                     objectives={(currentSlide as any)._objectives || []}
                                     theme={theme}
                                   />
                                 </div>
                               )}
                               {/* MODULE COVER SLIDE */}
                               {currentSlide?.type === 'module-cover' && (
                                 <div className="w-full h-full">
                                   <ModuleCoverSlide
                                     moduleNumber={(currentSlide as any)._moduleNumber || 1}
                                     moduleTitle={(currentSlide as any)._moduleTitle || currentSlide.title}
                                     description={currentSlide.content || undefined}
                                     theme={theme}
                                   />
                                 </div>
                               )}

                               {/* CLOSING SLIDE */}
                               {currentSlide?.type === 'closing' && (
                                 <div className="w-full h-full">
                                   <ClosingSlide
                                     coverImage={(currentSlide as any).coverImage || courseBg || undefined}
                                     theme={theme}
                                   />
                                 </div>
                               )}

                               {/* QUIZ (multiple-choice / true-false with submit flow) */}
                               {(currentSlide?.type === 'quiz' || (currentSlide?.type as string) === 'multiple-choice' || (currentSlide?.type as string) === 'true-false' || emptyScenarioQuizKind(currentSlide) === 'quiz') && (() => {
                                 const interactions = currentSlide.interactions || [];
                                 const quiz = interactions[0] || currentSlide.data;
                                 const rawQuestions = quizQuestionList(quiz).length ? quizQuestionList(quiz) : quizQuestionList(currentSlide);
                                 const questions = shuffleQuizQuestionOptions(rawQuestions, currentSlide.id);
                                 const seqKey = currentSlide.id + '-seq';
                                 const qIndex = Math.min(Number(quizState[seqKey]?.qIndex || 0), Math.max(0, questions.length - 1));
                                 const currentQ = questions[qIndex];
                                 const qKey = questions.length > 1 ? `${currentSlide.id}-q-${qIndex}` : currentSlide.id;
                                 const qs = quizState[qKey] || { selectedIdx: null, submitted: false };
                                 const seqNav = knowledgeCheckSeqNav({
                                   questionCount: questions.length,
                                   qIndex,
                                   currentSubmitted: !!qs.submitted,
                                 });
                                 const goKcQuestion = (nextIndex: number) => setQuizState(s => ({ ...s, [seqKey]: { qIndex: nextIndex } }));
                                 const kcSeqNavButtons = (seqNav.showPrev || seqNav.showNext) ? (
                                   <div className="flex flex-wrap gap-3">
                                     {seqNav.showPrev && (
                                       <button
                                         type="button"
                                         onClick={() => goKcQuestion(qIndex - 1)}
                                         className={cn(
                                           'inline-flex items-center gap-1 px-6 py-2.5 font-bold rounded-xl transition-all border-2',
                                           theme === 'light'
                                             ? 'bg-white border-slate-300 text-slate-700 hover:border-indigo-400'
                                             : 'bg-slate-800 border-slate-600 text-slate-200 hover:border-indigo-400',
                                         )}
                                       >
                                         <ChevronLeft className="w-4 h-4" />
                                         Previous question
                                       </button>
                                     )}
                                     {seqNav.showNext && (
                                       <button
                                         type="button"
                                         onClick={() => goKcQuestion(qIndex + 1)}
                                         className="inline-flex items-center gap-1 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all"
                                       >
                                         Next question
                                         <ChevronRight className="w-4 h-4" />
                                       </button>
                                     )}
                                   </div>
                                 ) : null;

                                 if (!currentQ) return (
                                   <div className={cn('p-6 rounded-xl border', theme === 'light' ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-amber-900/20 border-amber-600/30 text-amber-300')}>
                                     <AlertCircle className="w-6 h-6 mb-2" />
                                     <p className="font-bold">This question could not be loaded.</p>
                                     <p className="text-sm mt-1 opacity-80">The AI did not generate valid answer options. Use the Edit button to add content manually, or try regenerating the course.</p>
                                   </div>
                                 );

                                 const correctIdx = currentQ.options?.findIndex((o: any) => o.isCorrect || o.correct || o.id === quiz.correctAnswer || o.text === quiz.correctAnswer);
                                 const correctLabel = correctIdx >= 0 ? (currentQ.options[correctIdx]?.text || currentQ.options[correctIdx]?.label || currentQ.options[correctIdx]) : null;
                                 const scenario = currentQ.scenarioText || quizScenarioText(quiz) || quizScenarioText(currentSlide);
                                 const explanation = quizFeedbackText(currentQ.feedback, quiz.feedback);
                                 return (
                                   <div className="space-y-5 w-full">
                                     <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} size="compact" />
                                     {questions.length > 1 && (
                                       <p className={cn('text-xs font-bold uppercase tracking-wider', theme === 'light' ? 'text-indigo-600' : 'text-indigo-400')}>
                                         Question {qIndex + 1} of {questions.length}
                                       </p>
                                     )}
                                     {scenario && (
                                       <div className={cn(
                                         'p-4 rounded-xl border text-base leading-relaxed',
                                         theme === 'light' ? 'bg-amber-50 border-amber-200 text-slate-800' : 'bg-amber-500/10 border-amber-500/30 text-slate-100'
                                       )}>
                                         {scenario}
                                       </div>
                                     )}
                                     <p className={cn('font-bold text-base leading-snug', theme === 'light' ? 'text-slate-800' : 'text-slate-100')}>{currentQ.questionText}</p>
                                     <div className="space-y-3 w-full max-w-4xl">
                                       {currentQ.options.map((opt: any, i: number) => {
                                         const label = opt.text || opt.label || opt;
                                         const isSelected = qs.selectedIdx === i;
                                         const isCorrect = i === correctIdx;
                                         let bg = theme === 'light' ? 'bg-white border-gray-200 text-gray-800 hover:border-indigo-400' : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-indigo-500';
                                         if (qs.submitted) {
                                           if (isCorrect) bg = 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200';
                                           else if (isSelected) bg = 'bg-red-50 border-red-400 text-red-900 dark:bg-red-900/30 dark:text-red-200';
                                         } else if (isSelected) {
                                           bg = theme === 'light' ? 'bg-indigo-50 border-indigo-400 text-indigo-900' : 'bg-indigo-900/30 border-indigo-400 text-indigo-200';
                                         }
                                         return (
                                           <button key={i} disabled={qs.submitted}
                                             onClick={() => setQuizState(s => ({ ...s, [qKey]: { ...qs, selectedIdx: i } }))}
                                             className={cn('w-full flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all font-medium', bg)}
                                           >
                                             <div className={cn('w-5 h-5 rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center', isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-gray-300')}>
                                               {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                                             </div>
                                             <span className="flex-1 leading-snug text-base">{label}</span>
                                             {qs.submitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                                           </button>
                                         );
                                       })}
                                     </div>
                                     {!qs.submitted ? (
                                       <div className="space-y-3">
                                       <button
                                         disabled={qs.selectedIdx === null}
                                         onClick={() => {
                                           setQuizState(s => ({ ...s, [qKey]: { ...qs, submitted: true } }));
                                           if (qIndex >= questions.length - 1) markKcChecked(currentSlide.id);
                                         }}
                                         className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold rounded-xl transition-all"
                                       >Submit Answer</button>
                                       {kcSeqNavButtons}
                                       </div>
                                     ) : (
                                       <div className="space-y-3">
                                       <div className={cn('p-4 rounded-xl font-bold flex flex-col gap-2', qs.selectedIdx === correctIdx ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200')}>
                                         <div className="flex items-center gap-2">
                                           {qs.selectedIdx === correctIdx ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                                           <span>{qs.selectedIdx === correctIdx ? 'Correct! Well done.' : 'Incorrect.'}</span>
                                         </div>
                                         {qs.selectedIdx !== correctIdx && correctLabel && (
                                           <p className="text-sm font-medium">✓ Correct answer: <span className="font-bold">{correctLabel}</span></p>
                                         )}
                                         {explanation && <p className="text-sm font-medium opacity-80">{explanation}</p>}
                                       </div>
                                       {kcSeqNavButtons}
                                       </div>
                                     )}
                                   </div>
                                 );
                               })()}

                               {/* MULTIPLE ANSWERS (multi-select) */}
                               {(currentSlide?.type === 'multiple-answers' || emptyScenarioQuizKind(currentSlide) === 'multiple-answers') && (() => {
                                 const quizRaw = (currentSlide.interactions?.[0]) || currentSlide.data;
                                 const quiz = quizRaw && Array.isArray(quizRaw.options)
                                   ? { ...quizRaw, options: shuffleKnowledgeCheckOptions(optionsWithCorrectFlags(quizRaw.options, quizRaw.correctAnswer), currentSlide.id) }
                                   : quizRaw;
                                 const qKey = currentSlide.id + '-ma';
                                 const maState: { selected: number[]; submitted: boolean } = (quizState as any)[qKey] || { selected: [], submitted: false };
                                 if (!quiz?.options?.length) return <p className={cn('text-sm p-4 rounded-xl', theme === 'light' ? 'text-amber-700 bg-amber-50' : 'text-amber-300 bg-amber-900/20')}>Question data missing.</p>;
                                 const correctIndices: number[] = quiz.options.reduce((acc: number[], o: any, i: number) => (o.isCorrect || o.correct) ? [...acc, i] : acc, []);
                                 const isAllCorrect = maState.submitted && maState.selected.length === correctIndices.length && maState.selected.every((i: number) => correctIndices.includes(i));
                                 const maExplanation = quizFeedbackText(quiz.feedback);
                                 return (
                                   <div className="space-y-5 w-full">
                                     <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} size="compact" />
                                     {(quizScenarioText(quiz) || quizScenarioText(currentSlide)) && (
                                       <div className={cn(
                                         'p-4 rounded-xl border text-base leading-relaxed',
                                         theme === 'light' ? 'bg-amber-50 border-amber-200 text-slate-800' : 'bg-amber-500/10 border-amber-500/30 text-slate-100'
                                       )}>
                                         {quizScenarioText(quiz) || quizScenarioText(currentSlide)}
                                       </div>
                                     )}
                                     <p className={cn('font-bold text-base leading-snug', theme === 'light' ? 'text-slate-800' : 'text-slate-100')}>{alignQuizSelectPrompt(quiz.questionText || quiz.prompt || quiz.question, quiz.options)}</p>
                                     <p className={cn('text-xs font-bold uppercase tracking-wider', theme === 'light' ? 'text-indigo-600' : 'text-indigo-400')}>Select all correct answers</p>
                                     <div className="space-y-2.5 w-full">
                                       {quiz.options.map((opt: any, i: number) => {
                                         const label = opt.text || opt.label || opt;
                                         const isSelected = maState.selected.includes(i);
                                         const isCorrect = correctIndices.includes(i);
                                         let bg = theme === 'light'
                                           ? 'bg-white border-gray-200 text-gray-800 hover:border-indigo-400'
                                           : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-indigo-500';
                                         if (maState.submitted) {
                                           if (isCorrect && isSelected) bg = 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200';
                                           else if (isCorrect && !isSelected) bg = 'bg-emerald-50/50 border-emerald-300 text-emerald-700 border-dashed';
                                           else if (!isCorrect && isSelected) bg = 'bg-red-50 border-red-400 text-red-900 dark:bg-red-900/30 dark:text-red-200';
                                         } else if (isSelected) {
                                           bg = theme === 'light' ? 'bg-indigo-50 border-indigo-400 text-indigo-900' : 'bg-indigo-900/30 border-indigo-400 text-indigo-200';
                                         }
                                         return (
                                           <button key={i} disabled={maState.submitted}
                                             onClick={() => {
                                               const next = maState.selected.includes(i) ? maState.selected.filter((x: number) => x !== i) : [...maState.selected, i];
                                               setQuizState((s: any) => ({ ...s, [qKey]: { ...maState, selected: next } }));
                                             }}
                                             className={cn('w-full flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all font-medium', bg)}
                                           >
                                             <div className={cn('w-5 h-5 rounded border-2 shrink-0 mt-0.5 flex items-center justify-center', isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-gray-300')}>
                                               {isSelected && <div className="w-2.5 h-2.5 bg-white" style={{clipPath:'polygon(20% 50%, 0% 70%, 40% 100%, 100% 20%, 80% 0%, 40% 60%)'}} />}
                                             </div>
                                             <span className="flex-1 leading-snug text-base">{label}</span>
                                             {maState.submitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                                           </button>
                                         );
                                       })}
                                     </div>
                                     {!maState.submitted ? (
                                       <button
                                         disabled={maState.selected.length === 0}
                                         onClick={() => {
                                           setQuizState((s: any) => ({ ...s, [qKey]: { ...maState, submitted: true } }));
                                           markKcChecked(currentSlide.id);
                                         }}
                                         className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold rounded-xl transition-all"
                                       >Submit Answers</button>
                                     ) : (
                                       <div className={cn('p-4 rounded-xl font-bold flex flex-col gap-2', isAllCorrect ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200')}>
                                         <div className="flex items-center gap-2">
                                           {isAllCorrect ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                                           <span>{isAllCorrect ? 'Correct! All answers right.' : 'Not quite — check the highlighted answers.'}</span>
                                         </div>
                                         {maExplanation && <p className="text-sm font-medium opacity-80">{maExplanation}</p>}
                                       </div>
                                     )}
                                   </div>
                                 );
                               })()}

                               {/* EXTERNAL COMPONENTS (zomako + interactions) */}
                               {currentSlide?.type === 'matching' && (() => {
                                  // MatchingActivity expects {items:[{id,content}], targets:[{id,content}]}
                                  // AI may produce {pairs:[{id,term,definition}]} — normalise either format
                                  const rawData = currentSlide.data || currentSlide.interactions?.[0] || {};
                                  const matchingProps = (() => {
                                    if (Array.isArray(rawData.pairs) && rawData.pairs.length > 0) {
                                      const items   = rawData.pairs.map((p: any) => ({ id: p.id + '_item',   content: p.term || p.left || '' }));
                                      const targets = rawData.pairs.map((p: any) => ({ id: p.id + '_target', content: p.definition || p.right || '' }));
                                      const correctAnswers = rawData.correctAnswers ||
                                        Object.fromEntries(rawData.pairs.map((p: any) => [p.id + '_item', p.id + '_target']));
                                      return { items, targets, correctAnswers };
                                    }
                                    if (Array.isArray(rawData.items) && rawData.items.length > 0) {
                                      const items = rawData.items;
                                      const targets = rawData.targets || [];
                                      let correctAnswers = rawData.correctAnswers || {};
                                      if (!correctAnswers || Object.keys(correctAnswers).length === 0) {
                                        const inferred: Record<string, string> = {};
                                        for (const it of items) {
                                          const mid = (it as any).matchId || (it as any).targetId;
                                          if (mid && targets.some((t: any) => t.id === mid)) inferred[it.id] = mid;
                                        }
                                        if (Object.keys(inferred).length === 0) {
                                          for (const it of items) {
                                            if (targets.some((t: any) => t.id === it.id)) inferred[it.id] = it.id;
                                          }
                                        }
                                        if (Object.keys(inferred).length === 0 && items.length === targets.length) {
                                          items.forEach((it: any, i: number) => { inferred[it.id] = targets[i].id; });
                                        }
                                        correctAnswers = inferred;
                                      }
                                      return { items, targets, correctAnswers };
                                    }
                                    return { items: [], targets: [], correctAnswers: {} };
                                  })();
                                  if (!matchingProps.items.length || !matchingProps.targets.length) {
                                    return (
                                      <div className="space-y-6 w-full">
                                        <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} size="compact" />
                                        <EmptySlideRegenerate
                                          title={currentSlide.title}
                                          isRegenerating={regeneratingSlideId === currentSlide.id || isRegenSlideRunning}
                                          onRegenerate={async () => {
                                            setIsRegenSlideRunning(true);
                                            try {
                                              const result = await regenerateSlideData(currentSlide, course?.title ?? '', 'matching', fileSourceConfig());
                                              await applySlideRegenAndAudio(currentSlide, result);
                                              setQcReport(prev => prev ? {
                                                ...prev,
                                                issues: prev.issues.filter(i => !(i.slideId === currentSlide.id && i.type === 'interaction_empty')),
                                              } : null);
                                            } catch (err: any) {
                                              alert(err?.message || 'Regeneration failed');
                                            } finally {
                                              setIsRegenSlideRunning(false);
                                            }
                                          }}
                                        />
                                      </div>
                                    );
                                  }
                                  return (
                                    <div className="space-y-6 w-full">
                                      <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} size="compact" />
                                      <KnowledgeCheckFraming content={currentSlide.content} theme={theme} accentColor={slideAccentColor} />
                                                                             <CustomMatchingActivity
                                        items={matchingProps.items || []}
                                        targets={matchingProps.targets || []}
                                        correctAnswers={matchingProps.correctAnswers || {}}
                                        theme={theme}
                                        onChecked={() => markKcChecked(currentSlide.id)}
                                       />
                                    </div>
                                  );
                               })()}
                               {currentSlide?.type === 'accordion' && (
                                 <div className="space-y-6 w-full">
                                   <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                   <SmartContent content={sanitizeContent(currentSlide.content)} theme={theme} accentColor={slideAccentColor} className={cn('prose max-w-none', theme !== 'light' ? 'prose-invert' : '')} />
                                   <div className={cn(theme === 'dark' || theme === 'unified' ? 'interaction-dark-override' : 'interaction-light-fix')}>
                                     <VerticalTimeline
                                       events={((currentSlide.data || currentSlide.interactions?.[0] || {}).items || []).map((item: any, idx: number) => ({
                                         id: item.id || ('acc-' + idx),
                                         year: item.subtitle || item.category || undefined,
                                         title: item.title || item.label || '',
                                         content: markdownToHtml(item.content || item.description || ''),
                                       }))}
                                       theme={theme}
                                       accentColor={slideAccentColor}
                                       onStepOpen={(id) => markInteractionExplored(currentSlide.id, id)}
                                     />
                                   </div>
                                 </div>
                               )}
                               {currentSlide?.type === 'flashcards' && (
                                 <div className="space-y-6 w-full">
                                   <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                   <SmartContent content={sanitizeContent(currentSlide.content)} theme={theme} accentColor={slideAccentColor} className={cn('prose max-w-none', theme !== 'light' ? 'prose-invert' : '')} />
                                   <FlashcardGrid
                                     cards={currentSlide.data?.cards || currentSlide.interactions?.[0]?.cards || []}
                                     theme={theme}
                                     onCardView={(id) => markInteractionExplored(currentSlide.id, id)}
                                   />
                                 </div>
                               )}
                               {currentSlide?.type === 'timeline' && (
                                   <div className="space-y-4 w-full">
                                     <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                     {currentSlide.content && (
                                       <SlideContent content={sanitizeContent(currentSlide.content)} theme={theme} accentColor={slideAccentColor} />
                                     )}
                                     <HorizontalTimeline
                                       events={((currentSlide.data || currentSlide.interactions?.[0] || {}).events || []).map((ev: any, idx: number) => ({
                                        ...ev,
                                        id: (ev?.id != null && String(ev.id).trim()) ? String(ev.id) : `ev-${idx}`,
                                        content: markdownToHtml(ev.content || ''),
                                      }))}
                                       theme={theme}
                                       accentColor={slideAccentColor}
                                       onEventOpen={(id) => markInteractionExplored(currentSlide.id, id)}
                                     />
                                   </div>
                                 )}

                               {currentSlide?.type === 'sorting' && (
                                  <div className="space-y-6 w-full">
                                     <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} size="compact" />
                                     <KnowledgeCheckFraming content={currentSlide.content} instruction={SORTING_REORDER_HINT} theme={theme} accentColor={slideAccentColor} />
                                     <div className={cn(theme === 'dark' || theme === 'unified' ? 'interaction-dark-override' : 'interaction-light-fix')}>
                                        <CustomSortingActivity items={(currentSlide.data || currentSlide.interactions?.[0] || {}).items || []} correctOrder={(currentSlide.data || currentSlide.interactions?.[0] || {}).correctOrder || []} theme={theme} onChecked={() => markKcChecked(currentSlide.id)} />
                                     </div>
                                  </div>
                               )}
                               {currentSlide?.type === 'wheel-diagram' && (() => {
                                  const wd = currentSlide.data || currentSlide.interactions?.[0] || {};
                                  return (
                                    <div className="space-y-4 w-full">
                                      <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                      <SmartContent content={sanitizeContent(currentSlide.content)} theme={theme} accentColor={slideAccentColor} className={cn('prose max-w-none', theme !== 'light' ? 'prose-invert' : '')} />
                                      <div className="w-full overflow-x-auto" style={{ height: '560px' }}>
                                        <WheelDiagram
                                          centerLabel={wd.centerLabel || currentSlide.title}
                                          centerImage={wd.centerImage}
                                          segments={wd.segments || []}
                                          theme={theme}
                                        />
                                      </div>
                                    </div>
                                  );
                               })()}

                               {/* MERMAID PROCESS DIAGRAM */}
                               {currentSlide?.type === 'diagram' && (() => {
                                  const mermaidCode: string = diagramSourceCode(currentSlide.data);
                                  const caption: string = currentSlide.data?.caption || currentSlide.content || '';
                                  const diagramHidden = !diagramIsSaved(currentSlide.data) && !!(currentSlide.data?.diagramHidden);
                                  const diagramAlign = (currentSlide.data?.diagramAlign as DiagramAlign) || 'center';
                                  const cachedSvg = diagramSavedSvg(currentSlide.data);
                                  return (
                                    <div className="space-y-5 w-full">
                                      <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                      {caption && (
                                        <SmartContent
                                          content={sanitizeContent(caption)}
                                          theme={theme}
                                          className={cn('prose max-w-none text-sm', theme !== 'light' ? 'prose-invert text-slate-400' : 'text-slate-600')}
                                        />
                                      )}
                                      {diagramIsSaved(currentSlide.data) ? (
                                        <DiagramAlignFrame
                                          code={mermaidCode}
                                          cachedSvg={cachedSvg}
                                          theme={theme as any}
                                          align={diagramAlign}
                                          isAuthoring={!isLearnerPlayer}
                                          onRendered={(svg, source) => {
                                            if (!currentSlide?.id || isLearnerPlayer) return;
                                            setCourse(prev => stampDiagramSnapshot(prev, currentSlide.id, svg, source));
                                          }}
                                          onRegenerate={() => {
                                            if (!currentSlide?.id || isLearnerPlayer) return;
                                            const healed = sanitizeMermaidCode(diagramSourceCode(currentSlide.data));
                                            if (!healed) return;
                                            handleUpdateSlideMedia(currentSlide.id, {
                                              data: {
                                                ...(currentSlide.data || {}),
                                                mermaidCode: healed,
                                                code: healed,
                                              },
                                            });
                                          }}
                                          onAlignChange={(align) => {
                                            if (!currentSlide?.id) return;
                                            pushUndo();
                                            handleUpdateSlideMedia(currentSlide.id, {
                                              data: { ...(currentSlide.data || {}), diagramAlign: align },
                                            });
                                          }}
                                          onDelete={() => {
                                            if (!currentSlide?.id) return;
                                            pushUndo();
                                            handleUpdateSlideMedia(currentSlide.id, {
                                              data: clearDiagramSnapshot(currentSlide.data),
                                            });
                                          }}
                                        />
                                      ) : (
                                        <div className={cn(
                                          'rounded-xl p-6 text-sm text-center',
                                          theme === 'light' ? 'bg-amber-50 border border-amber-200 text-amber-700' : 'bg-slate-800/50 border border-amber-700/30 text-amber-400'
                                        )}>
                                          {diagramHidden
                                            ? 'Diagram removed. Use Edit → Regenerate slide or restore Mermaid markup to bring it back.'
                                            : 'No diagram code found. Edit this slide to add Mermaid markup.'}
                                        </div>
                                      )}
                                    </div>
                                  );
                               })()}


                               {currentSlide?.type === 'tabbed-horizontal' && (
                                 <div className="flex flex-col gap-5 w-full min-h-0 flex-1">
                                   <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                   <div className={cn('flex-1 min-h-0', theme === 'dark' || theme === 'unified' ? 'interaction-dark-override' : 'interaction-light-fix')}>
                                     <TabbedHorizontal
                                       tabs={currentSlide.data?.tabs || currentSlide.data?.items || currentSlide.interactions?.[0]?.tabs || currentSlide.interactions?.[0]?.items || []}
                                       theme={theme as any}
                                       skin={currentSlide.data?.tabSkin === 'blocks' ? 'blocks' : 'process'}
                                       wellColor={currentSlide.data?.blocksWellColor}
                                       railColor={currentSlide.data?.processRailColor || currentSlide.data?.railColor}
                                       panelColor={currentSlide.data?.processPanelColor}
                                       showStepLabels={currentSlide.data?.showProcessStepLabels !== false}
                                       introContent={currentSlide.content || ''}
                                       introColor={currentSlide.data?.introColor || (currentSlide.data?.unifyTabColors ? tabAccentHex((currentSlide.data?.tabs || currentSlide.data?.items || [])[0], 0) : undefined)}
                                       introLabelColor={currentSlide.data?.introLabelColor}
                                       introVoiceOver={currentSlide.voiceOverText || currentSlide.narration || ''}
                                       introImageUrl={currentSlide.data?.introImageUrl}
                                       showImagePlaceholder={imagePlaceholdersOn}
                                       onUploadIntroImage={!isLearnerPlayer ? (url) => {
                                         pushUndo();
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: { ...currentSlide.data, introImageUrl: url },
                                         });
                                       } : undefined}
                                       onUploadTabImage={!isLearnerPlayer ? (tabId, url) => {
                                         pushUndo();
                                         const key = currentSlide.data?.tabs ? 'tabs' : 'items';
                                         const list = [...(currentSlide.data?.[key] || [])];
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: {
                                             ...currentSlide.data,
                                             [key]: list.map((t: any) =>
                                               t.id === tabId ? { ...t, imageUrl: url } : t
                                             ),
                                           },
                                         });
                                       } : undefined}
                                       onActiveTabChange={setActiveTabForImages}
                                       highlightTabId={dragOverTabId}
                                       onTabView={(id) => { if (id !== '__intro__') markInteractionExplored(currentSlide.id, id); }}
                                       onTabAudio={handleTabAudio}
                                       onRemoveIntroImage={!isLearnerPlayer ? () => {
                                         pushUndo();
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: { ...currentSlide.data, introImageUrl: undefined },
                                         });
                                       } : undefined}
                                       onRemoveTabImage={!isLearnerPlayer ? (tabId) => {
                                         pushUndo();
                                         const key = currentSlide.data?.tabs ? 'tabs' : 'items';
                                         const list = [...(currentSlide.data?.[key] || [])];
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: {
                                             ...currentSlide.data,
                                             [key]: list.map((t: any) =>
                                               t.id === tabId ? { ...t, imageUrl: undefined } : t
                                             ),
                                           },
                                         });
                                       } : undefined}
                                       onCropIntroImage={!isLearnerPlayer ? (url) => {
                                         pushUndo();
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: { ...currentSlide.data, introImageUrl: url },
                                         });
                                       } : undefined}
                                       onCropTabImage={!isLearnerPlayer ? (tabId, url) => {
                                         pushUndo();
                                         const key = currentSlide.data?.tabs ? 'tabs' : 'items';
                                         const list = [...(currentSlide.data?.[key] || [])];
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: {
                                             ...currentSlide.data,
                                             [key]: list.map((t: any) =>
                                               t.id === tabId ? { ...t, imageUrl: url } : t
                                             ),
                                           },
                                         });
                                       } : undefined}
                                       onPromoteIntroImage={!isLearnerPlayer ? (info) => {
                                         promoteInFlowToFloat(info, '__intro__', (s) => ({
                                           ...s,
                                           data: { ...s.data, introImageUrl: undefined },
                                         }));
                                       } : undefined}
                                       onPromoteTabImage={!isLearnerPlayer ? (tabId, info) => {
                                         promoteInFlowToFloat(info, tabId, (s) => {
                                           const key = s.data?.tabs ? 'tabs' : 'items';
                                           return {
                                             ...s,
                                             data: {
                                               ...s.data,
                                               [key]: (s.data?.[key] || []).map((t: any) =>
                                                 t.id === tabId ? { ...t, imageUrl: undefined } : t
                                               ),
                                             },
                                           };
                                         });
                                       } : undefined}
                                     />
                                   </div>
                                 </div>
                               )}
                               {currentSlide?.type === 'tabbed-vertical' && (
                                 <div className="flex flex-col gap-5 w-full min-h-0 flex-1">
                                   <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                   <div className={cn('flex-1 min-h-0', theme === 'dark' || theme === 'unified' ? 'interaction-dark-override' : 'interaction-light-fix')}>
                                     <TabbedVertical
                                       tabs={currentSlide.data?.tabs || currentSlide.data?.items || currentSlide.interactions?.[0]?.tabs || currentSlide.interactions?.[0]?.items || []}
                                       theme={theme as any}
                                       skin={currentSlide.data?.tabSkin === 'blocks' ? 'blocks' : 'default'}
                                       wellColor={currentSlide.data?.blocksWellColor}
                                       visitedTabIds={exploredBySlide[currentSlide.id] || []}
                                       introContent={currentSlide.content || ''}
                                       introColor={currentSlide.data?.introColor || (currentSlide.data?.unifyTabColors ? tabAccentHex((currentSlide.data?.tabs || currentSlide.data?.items || [])[0], 0) : undefined)}
                                       introLabelColor={currentSlide.data?.introLabelColor}
                                       introVoiceOver={currentSlide.voiceOverText || currentSlide.narration || ''}
                                       introImageUrl={currentSlide.data?.introImageUrl}
                                       showImagePlaceholder={imagePlaceholdersOn}
                                       onUploadIntroImage={!isLearnerPlayer ? (url) => {
                                         pushUndo();
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: { ...currentSlide.data, introImageUrl: url },
                                         });
                                       } : undefined}
                                       onUploadTabImage={!isLearnerPlayer ? (tabId, url) => {
                                         pushUndo();
                                         const key = currentSlide.data?.tabs ? 'tabs' : 'items';
                                         const list = [...(currentSlide.data?.[key] || [])];
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: {
                                             ...currentSlide.data,
                                             [key]: list.map((t: any) =>
                                               t.id === tabId ? { ...t, imageUrl: url } : t
                                             ),
                                           },
                                         });
                                       } : undefined}
                                       onActiveTabChange={setActiveTabForImages}
                                       highlightTabId={dragOverTabId}
                                       onTabView={(id) => { if (id !== '__intro__') markInteractionExplored(currentSlide.id, id); }}
                                       onTabAudio={handleTabAudio}
                                       onRemoveIntroImage={!isLearnerPlayer ? () => {
                                         pushUndo();
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: { ...currentSlide.data, introImageUrl: undefined },
                                         });
                                       } : undefined}
                                       onRemoveTabImage={!isLearnerPlayer ? (tabId) => {
                                         pushUndo();
                                         const key = currentSlide.data?.tabs ? 'tabs' : 'items';
                                         const list = [...(currentSlide.data?.[key] || [])];
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: {
                                             ...currentSlide.data,
                                             [key]: list.map((t: any) =>
                                               t.id === tabId ? { ...t, imageUrl: undefined } : t
                                             ),
                                           },
                                         });
                                       } : undefined}
                                       onCropIntroImage={!isLearnerPlayer ? (url) => {
                                         pushUndo();
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: { ...currentSlide.data, introImageUrl: url },
                                         });
                                       } : undefined}
                                       onCropTabImage={!isLearnerPlayer ? (tabId, url) => {
                                         pushUndo();
                                         const key = currentSlide.data?.tabs ? 'tabs' : 'items';
                                         const list = [...(currentSlide.data?.[key] || [])];
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: {
                                             ...currentSlide.data,
                                             [key]: list.map((t: any) =>
                                               t.id === tabId ? { ...t, imageUrl: url } : t
                                             ),
                                           },
                                         });
                                       } : undefined}
                                       onPromoteIntroImage={!isLearnerPlayer ? (info) => {
                                         promoteInFlowToFloat(info, '__intro__', (s) => ({
                                           ...s,
                                           data: { ...s.data, introImageUrl: undefined },
                                         }));
                                       } : undefined}
                                       onPromoteTabImage={!isLearnerPlayer ? (tabId, info) => {
                                         promoteInFlowToFloat(info, tabId, (s) => {
                                           const key = s.data?.tabs ? 'tabs' : 'items';
                                           return {
                                             ...s,
                                             data: {
                                               ...s.data,
                                               [key]: (s.data?.[key] || []).map((t: any) =>
                                                 t.id === tabId ? { ...t, imageUrl: undefined } : t
                                               ),
                                             },
                                           };
                                         });
                                       } : undefined}
                                     />
                                   </div>
                                 </div>
                               )}
                               {currentSlide?.type === 'folder-explorer' && (
                                  <div className="space-y-6 w-full">
                                    <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                    <SmartContent content={sanitizeContent(currentSlide.content)} theme={theme} accentColor={slideAccentColor} className={cn('prose max-w-none', theme !== 'light' ? 'prose-invert' : '')} />
                                    <div className={cn('overflow-visible', theme === 'dark' || theme === 'unified' ? 'interaction-dark-override' : 'interaction-light-fix')}>
                                      <FolderExplorer items={currentSlide.data?.items || currentSlide.interactions?.[0]?.items || []} />
                                    </div>
                                  </div>
                                )}
                               {(currentSlide?.type === 'carousel-panel' || (currentSlide?.type === 'content' && contentPromisesCarousel(currentSlide))) && (() => {
                                 const carousel = ensureCarouselCards(currentSlide);
                                 return (
                                 <div className="space-y-6 w-full">
                                   <SlideHeader title={carousel.title} theme={theme} accentColor={slideAccentColor} />
                                   <SmartContent content={sanitizeContent(carousel.content)} theme={theme} accentColor={slideAccentColor} className={cn('prose max-w-none', theme !== 'light' ? 'prose-invert' : '')} />
                                   <div className={cn(theme === 'dark' || theme === 'unified' ? 'interaction-dark-override' : 'interaction-light-fix')}>
                                     <CarouselPanel
                                       cards={carousel.data?.cards || carousel.data?.items || []}
                                       onCardView={(id) => markInteractionExplored(currentSlide.id, id)}
                                     />
                                   </div>
                                 </div>
                                 );
                               })()}

                               {/* CLICK & REVEAL INTERACTION */}
                               {currentSlide?.type === 'click-reveal' && (() => {
                                 const cr = resolveClickRevealSlide(currentSlide);
                                 return (
                                   <div className="flex flex-col gap-5 w-full min-h-0 flex-1">
                                     <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                     <ClickRevealInteraction
                                       items={cr.items}
                                       introContent={cr.content}
                                       theme={theme as any}
                                       showImagePlaceholder={imagePlaceholdersOn}
                                       onUploadItemImage={!isLearnerPlayer ? (itemId, url) => {
                                         pushUndo();
                                         const items = (cr.items || []).map((it: any) =>
                                           it.id === itemId ? { ...it, imageUrl: url } : it
                                         );
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: { ...currentSlide.data, items },
                                         });
                                       } : undefined}
                                       onItemReveal={(id) => markInteractionExplored(currentSlide.id, id)}
                                       onRemoveItemImage={!isLearnerPlayer ? (itemId) => {
                                         pushUndo();
                                         const items = (cr.items || []).map((it: any) =>
                                           it.id === itemId ? { ...it, imageUrl: undefined } : it
                                         );
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: { ...currentSlide.data, items },
                                         });
                                       } : undefined}
                                       onCropItemImage={!isLearnerPlayer ? (itemId, url) => {
                                         pushUndo();
                                         const items = (cr.items || []).map((it: any) =>
                                           it.id === itemId ? { ...it, imageUrl: url } : it
                                         );
                                         handleUpdateSlideMedia(currentSlide.id, {
                                           data: { ...currentSlide.data, items },
                                         });
                                       } : undefined}
                                       onPromoteItemImage={!isLearnerPlayer ? (itemId, info) => {
                                         promoteInFlowToFloat(info, null, (s) => ({
                                           ...s,
                                           data: {
                                             ...s.data,
                                             items: (s.data?.items || []).map((it: any) =>
                                               it.id === itemId ? { ...it, imageUrl: undefined } : it
                                             ),
                                           },
                                         }));
                                       } : undefined}
                                     />
                                   </div>
                                 );
                               })()}

                               {currentSlide?.type === 'choice-cards' && (() => {
                                 const healed = ensureChoiceCards(currentSlide);
                                 const ost = collapseChoiceCardsOst(healed.content, healed.data?.prompt);
                                 const cards = healed.data?.cards || healed.data?.items || [];
                                 const mode = inferChoiceCardsMode({ ...healed.data, cards });
                                 const correctCount = (Array.isArray(cards) ? cards : []).filter(
                                   (c: any) => c?.isCorrect === true || c?.accepted === true,
                                 ).length;
                                 const prompt = mode === 'select'
                                   ? ensureSelectChoicePrompt(ost.prompt, correctCount)
                                   : choiceCardsPromptForMode(ost.prompt, mode);
                                 return (
                                 <div className="space-y-6 w-full">
                                   <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                   {ost.content && (
                                     <SmartContent
                                       content={sanitizeContent(ost.content)}
                                       theme={theme}
                                       accentColor={slideAccentColor}
                                       className={cn('prose max-w-none', theme !== 'light' ? 'prose-invert' : '')}
                                     />
                                   )}
                                   <ChoiceCardsInteraction
                                     key={currentSlide.id}
                                     cards={cards}
                                     prompt={prompt}
                                     feedback={healed.data?.feedback || ''}
                                     selectMode={healed.data?.selectMode === 'single' ? 'single' : 'multi'}
                                     mode={mode}
                                     theme={theme as any}
                                     onChecked={() => markInteractionExplored(currentSlide.id, 'choice-cards-check')}
                                     onExplore={(cardId) => markInteractionExplored(currentSlide.id, cardId)}
                                   />
                                 </div>
                                 );
                               })()}

                               {/* EXAM INTRO */}
                               {currentSlide?.type === 'exam-intro' && (
                                 <ExamIntroSlide
                                   examConfig={examConfig}
                                   courseTitle={course?.title}
                                   moduleCount={course?.modules?.length ?? 0}
                                   actualQuestionCount={examQuestions.length}
                                   isGenerating={isGeneratingExam && examQuestions.length === 0}
                                   questionsReady={examQuestions.length > 0}
                                   errorMessage={examError}
                                   lockedReason={hubQuizLocked ? 'Complete every module from the Main Menu to unlock the quiz.' : null}
                                   onAuthorExit={!isLearnerPlayer ? handleAuthorExitQuiz : undefined}
                                   onBegin={async () => {
                                     if (hubQuizLocked) return;
                                     setExamError(null);
                                     if (!course) {
                                       setExamError('Course data is missing. Please reload the preview and try again.');
                                       return;
                                     }

                                     const qIdx = allSlides.findIndex(s => (s as any).id === '__mastery-exam__');
                                     if (qIdx < 0) {
                                       setExamError('Quiz Questions slide is missing. Enable Mastery Quiz in course settings and regenerate.');
                                       return;
                                     }

                                     // Prefer questions already built at course finalize / draft load
                                     let questions = sanitizeMasteryExamQuestions(examQuestions, course, examConfig);
                                     if ((!questions || questions.length === 0) && examGenPromiseRef.current) {
                                       setIsGeneratingExam(true);
                                       try {
                                         questions = sanitizeMasteryExamQuestions(
                                           await examGenPromiseRef.current,
                                           course,
                                           examConfig,
                                         );
                                       } finally {
                                         setIsGeneratingExam(false);
                                         examGenPromiseRef.current = null;
                                       }
                                     }
                                     if (!questions || questions.length === 0) {
                                       if (isLearnerPlayer) {
                                         setExamError('Quiz questions were not included in this review copy.');
                                         return;
                                       }
                                       // Last-resort retry only when pre-build truly failed
                                       setIsGeneratingExam(true);
                                       try {
                                         questions = await generateMasteryExam(course, examConfig);
                                         if (!questions?.length) {
                                           setExamError('No quiz questions could be generated from this course. Try again, or check that slides have content.');
                                           return;
                                         }
                                         setExamQuestions(questions);
                                         setCourse(prev => prev ? { ...prev, examQuestions: questions } : prev);
                                       } catch (err: any) {
                                         console.error('[Mastery Quiz] Generation failed:', err);
                                         setExamError(err?.message || 'Quiz generation failed. Please try again.');
                                         return;
                                       } finally {
                                         setIsGeneratingExam(false);
                                       }
                                     } else if (questions !== examQuestions) {
                                       setExamQuestions(questions);
                                       setCourse(prev => prev ? { ...prev, examQuestions: questions } : prev);
                                     }

                                     setExamSession({
                                       questions,
                                       answers: Object.fromEntries(questions.map(q => [q.id, null])),
                                       currentQuestionIdx: 0,
                                       submitted: false,
                                       score: null,
                                       passed: null,
                                     });
                                     setExamPhase('active');
                                     setHighestVisitedIndex(prev => Math.max(prev, qIdx));
                                     setCurrentSlideIndex(qIdx);
                                   }}
                                 />
                               )}

                               {/* MASTERY EXAM QUESTIONS */}
                               {currentSlide?.type === 'mastery-exam' && (
                                 examPhase === 'active' && (examSession.questions.length > 0 || examQuestions.length > 0) ? (
                                   <div className="w-full h-full min-h-0">
                                   <MasteryExamSlide
                                     questions={examSession.questions.length > 0 ? examSession.questions : examQuestions}
                                     examConfig={examConfig}
                                     sessionState={examSession}
                                     onAuthorExit={!isLearnerPlayer ? handleAuthorExitQuiz : undefined}
                                     onAnswer={(qId, answer) => setExamSession(prev => ({ ...prev, answers: { ...prev.answers, [qId]: answer } }))}
                                     onSubmit={(newState) => {
                                       if (newState.submitted) {
                                         setExamSession(newState);
                                         setExamPhase('complete');
                                         setCurrentSlideIndex(examResultsIndex);
                                         scormReportScore(newState.score ?? 0, newState.passed ?? false);
                                       } else { setExamSession(newState); }
                                     }}
                                   />
                                   </div>
                                 ) : examPhase === 'idle' ? (
                                   <div className="flex flex-col items-center justify-center gap-4 h-full">
                                     <p className="text-slate-700 font-semibold">
                                       {isGeneratingExam && examQuestions.length === 0
                                         ? 'Quiz questions are still being prepared.'
                                         : 'Start the quiz from the Mastery Quiz intro.'}
                                     </p>
                                     <p className="text-slate-500 text-sm text-center max-w-md">
                                       {isGeneratingExam && examQuestions.length === 0
                                         ? 'Return to the intro — Begin Quiz unlocks when the bank is ready. You should not wait on this slide.'
                                         : 'Use the intro screen to begin. Questions are generated with the course, not when you open this page.'}
                                     </p>
                                     <button onClick={() => setCurrentSlideIndex(examIntroIndex)}
                                       className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all">
                                       Go to Quiz Intro
                                     </button>
                                   </div>
                                 ) : null
                               )}


                               {/* EXAM RESULTS */}
                               {currentSlide?.type === 'exam-results' && examPhase === 'complete' && examSession.submitted && (
                                 <ExamResultsSlide
                                   score={examSession.score ?? 0}
                                   passed={examSession.passed ?? false}
                                   passingScore={examConfig.passingScore}
                                   totalQuestions={examSession.questions.length || examQuestions.length}
                                   correctCount={Math.round(((examSession.score ?? 0) / 100) * (examSession.questions.length || examQuestions.length))}
                                   allowRetake={examConfig.allowRetake}
                                   onContinue={() => setCurrentSlideIndex(allSlides.length - 1)}
                                   onRetake={() => {
                                     setExamSession({ questions: examQuestions, answers: Object.fromEntries(examQuestions.map(q => [q.id, null])), currentQuestionIdx: 0, submitted: false, score: null, passed: null });
                                     setExamPhase('active');
                                     setCurrentSlideIndex(examIntroIndex);
                                   }}
                                   onReturnToCourse={() => { setExamPhase('complete'); setCurrentSlideIndex(0); }}
                                   onRestartCourse={() => {
                                     setExamPhase('idle');
                                     setExamSession({ questions: [], answers: {}, currentQuestionIdx: 0, submitted: false, score: null, passed: null });
                                     setHighestVisitedIndex(0);
    setCompletedSlideIds(new Set());
    setCompletedModuleNumbers(new Set());
                                     setCurrentSlideIndex(0);
                                   }}
                                 />
                               )}

                               {/* GAME TEMPLATES */}
                               {currentSlide?.type === 'game-template' && (
                                 <div className="w-full h-full min-h-0 flex-1 flex items-stretch justify-center">
                                   <GameContainer payload={currentSlide.data} />
                                 </div>
                               )}

                               {/* ANY UNHANDLED GENERIC INTERACTION */}
                               {currentSlide?.type === 'hotspot' && (() => {
                                  const hd = currentSlide.data || currentSlide.interactions?.[0] || {};
                                  return (
                                    <div className="space-y-4 w-full">
                                      <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                      <SmartContent content={sanitizeContent(currentSlide.content)} theme={theme} accentColor={slideAccentColor} className={cn('prose max-w-none', theme !== 'light' ? 'prose-invert' : '')} />
                                      <div style={{ minHeight: '320px' }}>
                                        <HotspotInteraction
                                          imageUrl={hd.imageUrl || hd.image || hd.backgroundImage || (currentSlide as any).imageUrl || (currentSlide as any).coverImage}
                                          points={hd.points || hd.hotspots || []}
                                          theme={theme}
                                          editable={!isLearnerPlayer}
                                          onPinOpen={(pinId) => markInteractionExplored(currentSlide.id, pinId)}
                                        />
                                      </div>
                                    </div>
                                  );
                               })()}

                               {['drop-targets', 'memory-match'].includes(currentSlide?.type as string) && (() => {
                                  const raw = currentSlide.data || currentSlide.interactions?.[0] || {};
                                  // Normalize common AI shapes into drop-targets schema
                                  let items = Array.isArray(raw.items) ? raw.items : [];
                                  let categories: string[] = Array.isArray(raw.categories) ? raw.categories.map((c: any) => String(c)) : [];
                                  if (!categories.length && Array.isArray(raw.targets)) {
                                    categories = raw.targets.map((t: any) => String(t.label || t.content || t.id || '')).filter(Boolean);
                                  }
                                  if (!items.length && Array.isArray(raw.pairs)) {
                                    items = raw.pairs.map((p: any, i: number) => ({
                                      id: p.id || `p-${i}`,
                                      content: p.term || p.left || p.content || '',
                                      category: p.definition || p.right || p.category || '',
                                    }));
                                    if (!categories.length) {
                                      categories = Array.from(
                                        new Set(items.map((it: any) => String(it.category || '')).filter(Boolean))
                                      ) as string[];
                                    }
                                  }
                                  // Sequence / single-bin-no-choice → sorting (up/down), not drop bins
                                  const uniqueCats = [...new Set(items.map((it: any) => String(it.category || '').trim()).filter(Boolean))];
                                  const hasDistractors = items.some((it: any) => !String(it.category || '').trim());
                                  const text = `${currentSlide.title || ''} ${currentSlide.content || ''}`;
                                  const sequenceCue = /order|sequence|arrange|phases?|steps?|chronolog|operational order|correct order/i.test(text);
                                  const singleBinNoChoice = uniqueCats.length <= 1 && categories.length <= 1 && !hasDistractors;
                                  if (items.length >= 2 && (sequenceCue || singleBinNoChoice)) {
                                    const sortItems = items.map((it: any, i: number) => ({
                                      id: String(it.id || `s-${i}`),
                                      content: String(it.content || it.text || it.label || ''),
                                    })).filter((it: any) => it.content);
                                    const correctOrder = Array.isArray(raw.correctOrder) && raw.correctOrder.length
                                      ? raw.correctOrder.map(String)
                                      : sortItems.map((it: any) => it.id);
                                    return (
                                      <div className="space-y-6 w-full">
                                        <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                        <KnowledgeCheckFraming content={currentSlide.content} instruction={SORTING_REORDER_HINT} theme={theme} accentColor={slideAccentColor} />
                                        <div className={cn(theme === 'dark' || theme === 'unified' ? 'interaction-dark-override' : 'interaction-light-fix')}>
                                          <CustomSortingActivity items={sortItems} correctOrder={correctOrder} theme={theme} onChecked={() => markKcChecked(currentSlide.id)} />
                                        </div>
                                      </div>
                                    );
                                  }
                                  return (
                                  <div className="space-y-6 w-full">
                                     <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                     <KnowledgeCheckFraming content={currentSlide.content} theme={theme} accentColor={slideAccentColor} />
                                     <div className={cn(theme === 'dark' || theme === 'unified' ? 'interaction-dark-override' : 'interaction-light-fix')}>
                                       <DropTargetsActivity
                                         items={items}
                                         categories={categories}
                                         theme={theme}
                                         onChecked={() => markKcChecked(currentSlide.id)}
                                       />
                                     </div>
                                  </div>
                                  );
                               })()}

                               {currentSlide?.type === 'scenario' && !emptyScenarioQuizKind(currentSlide) && (() => {
                                 const scenarioData = currentSlide.data as ScenarioData | undefined;
                                 if (!scenarioData?.nodes || !scenarioData?.startNodeId) {
                                   return (
                                     <div className="space-y-4 w-full">
                                       <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                       <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-sm flex items-start gap-3">
                                         <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                                         <span>Scenario data is missing. Use <strong>Edit Slide → Regenerate</strong> to rebuild this slide.</span>
                                       </div>
                                     </div>
                                   );
                                 }
                                 return (
                                   <div className="space-y-6 w-full">
                                     <SlideHeader title={currentSlide.title} theme={theme} accentColor={slideAccentColor} />
                                     <ScenarioEngine
                                       data={scenarioData}
                                       theme={theme}
                                       onComplete={() => setScenarioCompleted(true)}
                                     />
                                   </div>
                                 );
                               })()}
                               </SlideErrorBoundary>
                             </div>

                           </div>

                           {/* Slide media tools — Edit/Reset/Upload/Source Image live in the top bar. */}
                           {!isLearnerPlayer && (
                           <div className="absolute top-2 right-2 z-[100] flex flex-wrap max-w-sm justify-end gap-2 shrink-0">
                             {currentSlide?.mediaUrl && (
                               <button 
                                 onClick={() => handleUpdateSlideMedia(currentSlide.id, { mediaUrl: null })}
                                 className="px-3 py-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/20 rounded-lg transition-colors flex items-center gap-2"
                                 title="Remove Media"
                               ><Trash2 className="w-4 h-4"/><span className="text-xs font-bold">Clear</span></button>
                             )}
                           </div>
                           )}

                            {!isLearnerPlayer && (currentSlide?.imagePlaceholder || currentSlide?.mediaUrl) && (
                              <div className="mt-6 flex justify-center">
                              {currentSlide?.mediaUrl ? (
                                <div className="max-w-lg rounded-xl overflow-hidden shadow-xl border border-black/10">
                                  <img 
                                    src={currentSlide.mediaUrl} 
                                    alt={currentSlide.title}
                                    className="w-full h-full object-contain"
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                              ) : (
                                <label
                                  className="inline-flex flex-col items-center gap-2 cursor-pointer group"
                                  title="Click to upload an image or video"
                                >
                                  <input
                                    type="file"
                                    accept="image/*,video/*"
                                    className="sr-only"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      const newImg = floatingFromFile(file, 0, activeTabForImages || null);
                                      pushUndo();
                                      syncFloatingImages(currentSlide.id, [...(floatingImagesMap[currentSlide.id] || []), newImg]);
                                      // Clear the placeholder flag so the dashed box disappears
                                      handleUpdateSlideMedia(currentSlide.id, { imagePlaceholder: false });
                                      e.target.value = '';
                                    }}
                                  />
                                  <div className={cn(
                                    "w-28 h-20 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 transition-all",
                                    "group-hover:border-indigo-400 group-hover:bg-indigo-500/5",
                                    theme === 'light' ? 'border-slate-300 bg-slate-50 text-slate-400' : 'border-slate-600 bg-slate-800/40 text-slate-500'
                                  )}>
                                    <ImageIcon className="w-6 h-6 opacity-50 group-hover:opacity-90 group-hover:text-indigo-400 transition-all" />
                                    <span className="text-[10px] font-bold text-center opacity-70 group-hover:opacity-100 group-hover:text-indigo-400">Click to upload</span>
                                  </div>
                                </label>
                              )}
                              </div>
                            )}

                       {/* Same overlay in preview and SCORM so resized/moved images keep x/y. */}
                       <FloatingImageCanvas
                         images={floatingImagesMap[currentSlide?.id] || currentSlide?.floatingMedia || []}
                         isAuthoring={!isLearnerPlayer}
                         activeTabId={activeTabForImages}
                         onDragOverTab={isLearnerPlayer ? undefined : setDragOverTabId}
                         onChange={(imgs) => {
                           if (isLearnerPlayer || !currentSlide?.id) return;
                           syncFloatingImages(currentSlide.id, imgs);
                         }}
                         onRemove={(id) => {
                           if (isLearnerPlayer || !currentSlide?.id) return;
                           pushUndo();
                           const next = (floatingImagesMap[currentSlide.id] || []).filter(i => i.id !== id);
                           syncFloatingImages(currentSlide.id, next);
                         }}
                         onPinBack={isLearnerPlayer ? undefined : pinFloatBackToFlow}
                         onMediaPlay={() => player.pause()}
                       />
                        </motion.div>
                       </AnimatePresence>

                      {/* Closed captions stay inside the frame only when PlayerBar is also in-frame.
                          Phone scale-to-fit docks CC above the outside PlayerBar instead. */}
                      {!dockPlayerBarOutside && showCC && player.hasAudio && !player.isEnded && (
                        <ClosedCaptionOverlay
                          narrationText={
                            activeTabAudioUrl !== null
                              ? activeTabNarrationText
                              : (currentSlide?.voiceOverText || (currentSlide as any)?.narration || null)
                          }
                          currentTime={player.currentTime}
                          duration={player.duration}
                          isPlaying={player.isPlaying}
                        />
                      )}
                     </div>{/* end inner content */}
                     </div>{/* end accent+content row */}

                    {/* Desktop “mobile bezel” demo keeps controls inside the phone chrome.
                        Real phones dock the bar outside the transformed frame so sticky
                        cannot pin it mid-slide. Desktop HDMI scale-up keeps the bar inside. */}
                    {!dockPlayerBarOutside && (
                    <div className={cn(
                      "w-full z-[100] shrink-0 border-t backdrop-blur-md",
                      theme === 'light' ? 'bg-white/80 border-slate-200' : theme === 'unified' ? 'bg-indigo-950 border-indigo-800' : 'bg-slate-900 border-slate-800'
                    )}>
                      <PlayerBar
                        player={player}
                        currentSlideIndex={currentSlideIndex}
                        totalSlides={allSlides.length}
                        currentSlideTitle={stripSlideTypePrefix(currentSlide?.title ?? '')}
                        onPrev={handlePrev}
                        onNext={handleNext}
                        theme={theme}
                        disableNext={
                          currentSlide?.type === 'exam-intro' ||
                          currentSlide?.type === 'mastery-exam' ||
                          currentSlide?.type === 'exam-results' ||
                          (currentSlide?.type === 'scenario' && !scenarioCompleted) ||
                          (isHubMenuSlide(currentSlide) && hubQuizLocked) ||
                          !isKcCheckSatisfied() ||
                          !isCurrentSlideInteractionsComplete()
                        }
                        disableNextReason={interactionProgressLabel}
                        disablePrev={
                          currentSlide?.type === 'mastery-exam'
                          || currentSlide?.type === 'exam-results'
                          || (isLearnerPlayer && examPhase === 'active' && currentSlide?.type === 'exam-intro')
                        }
                        volume={player.volume}
                        onVolumeChange={player.setVolume}
                        showCC={showCC}
                        onToggleCC={voiceOverEnabled ? () => setShowCC(v => !v) : undefined}
                        narrationGenerating={ttsProgress.isRunning}
                      />
                     </div>
                    )}
                  </div>{/* end inner design frame (or contents) */}
                  </div>{/* end visual outer / slide frame */}
                  </div>{/* end absolute center host (or contents) */}
                  </div>{/* end scale measure stage */}

                  {phoneTocPlacement === 'rail-right' && (
                    <div className="w-[min(26%,11rem)] shrink-0 h-full min-h-0 z-20">
                      <CourseNavSidebar
                        modules={course.modules}
                        currentSlideIndex={currentSlideIndex}
                        allSlides={allSlides}
                        includeModuleOverviewSlides={showModuleOverviewSlides}
                        onNavigate={(idx) => {
                          if (canNavigateTo(idx)) {
                            setHighestVisitedIndex(prev => Math.max(prev, idx));
                            setCurrentSlideIndex(idx);
                          }
                        }}
                        theme={theme}
                        tocNumbering={playerConfig.tocNumbering}
                        navigationMode={navigationMode}
                        examPhase={examPhase}
                        examIntroIndex={examIntroIndex}
                        highestVisitedIndex={highestVisitedIndex}
                        canNavigateTo={canNavigateTo}
                        defaultCollapsed={false}
                        variant="gutter-rail"
                        railSide="right"
                        qcPendingSlideIds={
                          qcReport
                            ? new Set(
                                qcReport.issues
                                  .filter(i => !qcConfirmed.has(i.id) && !qcDeclined.has(i.id))
                                  .map(i => i.slideId)
                              )
                            : undefined
                        }
                        qcResolvedSlideIds={
                          qcReport
                            ? new Set(
                                qcReport.issues
                                  .filter(i => qcConfirmed.has(i.id) || qcDeclined.has(i.id))
                                  .map(i => i.slideId)
                              )
                            : undefined
                        }
                      />
                    </div>
                  )}
                  </div>{/* end bg canvas / gutter row */}

                  {dockPlayerBarOutside && (
                    <>
                      {showCC && player.hasAudio && !player.isEnded && (
                        <ClosedCaptionOverlay
                          placement="docked"
                          narrationText={
                            activeTabAudioUrl !== null
                              ? activeTabNarrationText
                              : (currentSlide?.voiceOverText || (currentSlide as any)?.narration || null)
                          }
                          currentTime={player.currentTime}
                          duration={player.duration}
                          isPlaying={player.isPlaying}
                        />
                      )}
                    <div className={cn(
                      "w-full z-[100] shrink-0 border-t backdrop-blur-md",
                      theme === 'light' ? 'bg-white/80 border-slate-200' : theme === 'unified' ? 'bg-indigo-950 border-indigo-800' : 'bg-slate-900 border-slate-800',
                      isPhoneViewport && 'max-h-[5.5rem]'
                    )}>
                      <PlayerBar
                        player={player}
                        currentSlideIndex={currentSlideIndex}
                        totalSlides={allSlides.length}
                        currentSlideTitle={stripSlideTypePrefix(currentSlide?.title ?? '')}
                        onPrev={handlePrev}
                        onNext={handleNext}
                        theme={theme}
                        disableNext={
                          currentSlide?.type === 'exam-intro' ||
                          currentSlide?.type === 'mastery-exam' ||
                          currentSlide?.type === 'exam-results' ||
                          (currentSlide?.type === 'scenario' && !scenarioCompleted) ||
                          (isHubMenuSlide(currentSlide) && hubQuizLocked) ||
                          !isKcCheckSatisfied() ||
                          !isCurrentSlideInteractionsComplete()
                        }
                        disableNextReason={interactionProgressLabel}
                        disablePrev={
                          currentSlide?.type === 'mastery-exam'
                          || currentSlide?.type === 'exam-results'
                          || (isLearnerPlayer && examPhase === 'active' && currentSlide?.type === 'exam-intro')
                        }
                        volume={player.volume}
                        onVolumeChange={player.setVolume}
                        showCC={showCC}
                        onToggleCC={voiceOverEnabled ? () => setShowCC(v => !v) : undefined}
                        narrationGenerating={ttsProgress.isRunning}
                      />
                    </div>
                    </>
                  )}

                </div>{/* end main slide column */}
              </div>{/* end sidebar+main row */}
              {/* Tour stays inside the player shell (aligned with the toolbar) and only
                  opens in landscape so it never sits on the rotate prompt. */}
              <DevToolbarTourModal
                open={showDevTour && !needsLandscapeForPreview}
                onClose={() => setShowDevTour(false)}
              />
              </div>{/* end preview player shell */}
           </motion.div>
         )}
         </AnimatePresence>


        {/* Source Image Gallery Modal */}
        <AnimatePresence>
          {showImageGalleryForSlide && (
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[150] flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.95 }}
                className="bg-slate-900 rounded-3xl w-full max-w-4xl max-h-[85vh] shadow-2xl overflow-hidden border border-slate-700 flex flex-col"
              >
                <div className="flex items-center justify-between p-6 border-b border-slate-800">
                  <div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                      <span className="text-indigo-400">Source Document Images</span>
                    </h3>
                  </div>
                  <button onClick={() => setShowImageGalleryForSlide(null)} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors">Close</button>
                </div>
                <div className="p-6 overflow-y-auto grid grid-cols-2 md:grid-cols-3 gap-4">
                  {sourceImages.length === 0 ? (
                    <p className="col-span-full text-sm text-slate-400 text-center py-8">
                      No source images extracted from the uploaded file yet.
                    </p>
                  ) : sourceImages.map((img: any, i: number) => (
                    <div 
                      key={i} 
                      onClick={() => {
                        const slideId = showImageGalleryForSlide;
                        if (!slideId) return;
                        // Add to FloatingImageCanvas so it's draggable, resizable, croppable
                        const newImg: FloatingImage = {
                          id: `fi-src-${Date.now()}`,
                          url: img.dataUrl || img.url,
                          x: 40, y: 40, width: 320, height: 240,
                          tabId: activeTabForImages || null,
                        };
                        pushUndo();
                        syncFloatingImages(slideId, [...(floatingImagesMap[slideId] || []), newImg]);
                        // Clear placeholder flag if present
                        handleUpdateSlideMedia(slideId, { imagePlaceholder: false });
                        setShowImageGalleryForSlide(null);
                      }}
                      className="aspect-video bg-slate-800 rounded-xl overflow-hidden cursor-pointer hover:ring-4 hover:ring-indigo-500 transition-all border border-slate-700 group relative"
                    >
                      <img src={img.dataUrl || img.url} alt="Source Document Extracted" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ─── Right Slide-In Edit Drawer ─── */}
        <AnimatePresence>
          {editingSlide && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[110]"
                onClick={() => setEditingSlide(null)}
              />
              {/* Drawer */}
              <motion.div
                initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-slate-900 border-l border-slate-700 shadow-2xl z-[120] flex flex-col"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-800/60 flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                      <Edit3 className="w-4 h-4 text-indigo-400" />
                    </div>
                    <h3 className="text-white font-extrabold text-base">Edit Slide</h3>
                  </div>
                  <button onClick={() => setEditingSlide(null)} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-800 flex-shrink-0">
                  {[
                    { id: 'text', icon: '✏', label: 'Edit Text', activeColor: 'border-indigo-500 text-indigo-300 bg-indigo-500/10' },
                    ...(!slideSkipsNarration(editingSlide) ? [{ id: 'audio', icon: '🎤', label: 'Audio', activeColor: 'border-emerald-500 text-emerald-300 bg-emerald-500/10' }] : []),
                    { id: 'regenerate', icon: '↻', label: 'Regenerate', activeColor: 'border-amber-500 text-amber-300 bg-amber-500/10' },
                  ].map(tab => (
                    <button
                      key={tab.id || `edit-tab-${ti}`}
                      onClick={() => {
                        setEditDrawerTab(tab.id as any);
                        if (tab.id === 'regenerate' && editingSlide) {
                          const n = normalizeRegenSlideType(editingSlide);
                          const plain = n === 'content' || editingSlide.type === 'summary' || editingSlide.type === 'key-takeaways';
                          setRegenNoInteraction(plain);
                          setRegenTargetType(plain ? 'content' : n);
                        }
                      }}
                      className={`flex-1 flex items-center justify-center gap-1 px-2 py-3 text-[11px] sm:text-sm font-bold border-b-2 transition-all ${editDrawerTab === tab.id ? tab.activeColor : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                    >
                      <span>{tab.icon}</span> {tab.label}
                    </button>
                  ))}
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-5 space-y-5">
                  <div className="p-3 rounded-xl border border-slate-700 bg-slate-950 text-[11px] text-slate-300 leading-relaxed">
                    <strong className="text-white">Edit</strong> changes what’s on this slide.&nbsp;
                    <strong className="text-white">Regenerate</strong> asks AI to rebuild the slide (or interaction) from scratch.
                    {editDrawerTab === 'regenerate' ? ' Confirm the type below, then regenerate.' : slideSkipsNarration(editingSlide) ? ' Switch tabs above to edit text or regenerate. Knowledge checks have no narration.' : ' Switch tabs above to edit text, audio, or regenerate.'}
                  </div>
                  {editDrawerTab === 'text' && (
                    <>
                      <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Slide Title</label>
                        <input
                          type="text"
                          value={editingSlide.title || ''}
                          onChange={(e) => {
                            const updated = { ...(editingSlideRef.current ?? editingSlide), title: e.target.value };
                            editingSlideRef.current = updated;
                            setEditingSlide(updated);
                          }}
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-indigo-500 outline-none transition-all font-bold text-sm"
                          placeholder="Slide title..."
                        />
                      </div>
                      {String(editingSlide.id) === '__course-objectives__' ? (
                        <div className="space-y-3">
                          <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Course objectives</label>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Parent fields are terminal objectives; nested fields are enabling objectives. Promote turns an enabling item into its own terminal. Use the arrows to reorder, then Save — no need to regenerate.
                          </p>
                          {(Array.isArray((editingSlide as any)._objectives) ? (editingSlide as any)._objectives : learningObjectives || []).map((obj: any, oi: number) => {
                            const term = typeof obj === 'string' ? obj : (obj?.terminalObjective || '');
                            const enablers: string[] = typeof obj === 'string' ? [] : (obj?.enablingObjectives || []);
                            const readList = () => [...(Array.isArray((editingSlideRef.current as any)?._objectives)
                              ? (editingSlideRef.current as any)._objectives
                              : learningObjectives || [])];
                            const writeList = (list: any[]) => {
                              const updated = { ...(editingSlideRef.current ?? editingSlide), _objectives: list };
                              editingSlideRef.current = updated;
                              setEditingSlide(updated);
                            };
                            const asGroup = (item: any) => typeof item === 'string'
                              ? { terminalObjective: item, enablingObjectives: [] as string[] }
                              : { terminalObjective: item?.terminalObjective || '', enablingObjectives: [...(item?.enablingObjectives || [])] };
                            return (
                              <div key={oi} className="rounded-xl border border-slate-700 bg-slate-950 p-3 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <ObjectiveReorderButtons
                                      index={oi}
                                      count={readList().length}
                                      label={`terminal objective ${oi + 1}`}
                                      onMove={(from, to) => writeList(moveArrayItem(readList(), from, to))}
                                    />
                                    <label className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Objective {oi + 1} (parent)</label>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => writeList(readList().filter((_, idx) => idx !== oi))}
                                    className="text-[10px] font-bold text-slate-500 hover:text-red-400"
                                  >
                                    Remove
                                  </button>
                                </div>
                                <textarea
                                  rows={2}
                                  value={term}
                                  onChange={(e) => {
                                    const list = readList();
                                    const prev = list[oi];
                                    list[oi] = typeof prev === 'string'
                                      ? e.target.value
                                      : { ...(prev || {}), terminalObjective: e.target.value, enablingObjectives: enablers };
                                    writeList(list);
                                  }}
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
                                  placeholder="Terminal objective…"
                                />
                                {enablers.map((en, ei) => (
                                  <div key={ei} className="flex items-start gap-1.5">
                                    <ObjectiveReorderButtons
                                      index={ei}
                                      count={enablers.length}
                                      label={`enabling objective ${ei + 1}`}
                                      onMove={(from, to) => {
                                        const list = readList();
                                        const prev = asGroup(list[oi]);
                                        list[oi] = { ...prev, enablingObjectives: moveArrayItem(prev.enablingObjectives, from, to) };
                                        writeList(list);
                                      }}
                                    />
                                    <input
                                      value={en}
                                      onChange={(e) => {
                                        const list = readList();
                                        const prev = asGroup(list[oi]);
                                        const nextEn = [...(prev.enablingObjectives || [])];
                                        nextEn[ei] = e.target.value;
                                        list[oi] = { ...prev, enablingObjectives: nextEn };
                                        writeList(list);
                                      }}
                                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 outline-none focus:border-indigo-500"
                                      placeholder={`Enabling objective ${ei + 1}`}
                                    />
                                    <button
                                      type="button"
                                      title="Promote to parent objective"
                                      onClick={() => {
                                        const list = readList();
                                        const prev = asGroup(list[oi]);
                                        const text = String(prev.enablingObjectives[ei] || '').trim();
                                        const nextEn = prev.enablingObjectives.filter((_, idx) => idx !== ei);
                                        list[oi] = { ...prev, enablingObjectives: nextEn };
                                        if (text) {
                                          list.splice(oi + 1, 0, { terminalObjective: text, enablingObjectives: [] });
                                        }
                                        writeList(list);
                                      }}
                                      className="shrink-0 px-1.5 py-1 text-[9px] font-bold uppercase tracking-wide text-indigo-300 hover:text-indigo-100"
                                    >
                                      Promote
                                    </button>
                                    <button
                                      type="button"
                                      title="Remove enabling objective"
                                      onClick={() => {
                                        const list = readList();
                                        const prev = asGroup(list[oi]);
                                        list[oi] = { ...prev, enablingObjectives: prev.enablingObjectives.filter((_, idx) => idx !== ei) };
                                        writeList(list);
                                      }}
                                      className="shrink-0 p-1 text-slate-500 hover:text-red-400"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                                <div className="flex flex-wrap gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const list = readList();
                                      const prev = asGroup(list[oi]);
                                      list[oi] = { ...prev, enablingObjectives: [...prev.enablingObjectives, ''] };
                                      writeList(list);
                                    }}
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-indigo-300"
                                  >
                                    <Plus className="w-3 h-3" /> Add enabling
                                  </button>
                                  {enablers.some(e => String(e).trim()) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const list = readList();
                                        const prev = asGroup(list[oi]);
                                        const promoted = prev.enablingObjectives
                                          .map(e => String(e).trim())
                                          .filter(Boolean)
                                          .map(text => ({ terminalObjective: text, enablingObjectives: [] as string[] }));
                                        list[oi] = { ...prev, enablingObjectives: [] };
                                        list.splice(oi + 1, 0, ...promoted);
                                        writeList(list);
                                      }}
                                      className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-300 hover:text-indigo-100"
                                    >
                                      Promote all enablings
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => {
                              const list = [...(Array.isArray((editingSlideRef.current as any)?._objectives)
                                ? (editingSlideRef.current as any)._objectives
                                : learningObjectives || [])];
                              list.push({ terminalObjective: '', enablingObjectives: [] });
                              const updated = { ...(editingSlideRef.current ?? editingSlide), _objectives: list };
                              editingSlideRef.current = updated;
                              setEditingSlide(updated);
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-300 hover:text-indigo-100"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add parent objective
                          </button>
                        </div>
                      ) : isQuizKnowledgeCheckType(editingSlide.type) ? null : isMasteryExamType(editingSlide.type) ? null : isKeyTakeawaysType(editingSlide.type) ? null : isDiagramType(editingSlide.type) ? null : (
                      <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest flex items-center justify-between">
                          <span>
                            {(editingSlide.type === 'tabbed-horizontal')
                              ? <>Overview <span className="normal-case font-normal text-slate-600">(before steps)</span></>
                              : (editingSlide.type === 'tabbed-vertical')
                              ? <>Instruction <span className="normal-case font-normal text-slate-600">(Instruction tab)</span></>
                              : <>On-Screen Text <span className="normal-case font-normal text-slate-600">(Rich Text)</span></>}
                          </span>
                        </label>
                        {editingSlide.type === 'tabbed-horizontal' && (
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            This is the Overview panel. Each step’s heading and body are edited in the list below — that is the text you see after clicking a numbered step.
                          </p>
                        )}
                        {editingSlide.type === 'tabbed-vertical' && (
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            This is the Intro panel only. Each tab’s heading and body are edited in the list below — that is the text you see after clicking a tab on the slide.
                          </p>
                        )}
                        <RichTextEditor
                          key={editingSlide.id}
                          value={coerceOstText(editingSlide.content)}
                          onChange={(html) => {
                            const updated = {
                              ...(editingSlideRef.current ?? editingSlide),
                              content: sanitizeOstText(html),
                            };
                            editingSlideRef.current = updated;
                            setEditingSlide(updated);
                          }}
                          placeholder="Slide content... Use the toolbar for bold, italic, colors, and lists."
                        />
                      </div>
                      )}
                      {(editingSlide.type === 'tabbed-horizontal' || editingSlide.type === 'tabbed-vertical') && (() => {
                        const listKey = Array.isArray(editingSlide.data?.tabs) ? 'tabs' : 'items';
                        const tabs: any[] = editingSlide.data?.[listKey] || [];
                        const unify = !!editingSlide.data?.unifyTabColors;
                        const introHex = String(editingSlide.data?.introColor || TAB_INTRO_DEFAULT_HEX);
                        const introTitleHex = String(editingSlide.data?.introLabelColor || '');
                        const unifiedHex = unify
                          ? (editingSlide.data?.introColor || tabs[0]?.color || TAB_ACCENT_HEX[0])
                          : (tabs[0]?.color || TAB_ACCENT_HEX[0]);
                        const patchTabs = (nextTabs: any[], extraData?: Record<string, unknown>) => {
                          const base = editingSlideRef.current ?? editingSlide;
                          const updated = {
                            ...base,
                            data: { ...(base.data || {}), [listKey]: nextTabs, ...extraData },
                          };
                          editingSlideRef.current = updated;
                          setEditingSlide(updated);
                        };
                        const TitleDots = ({
                          value,
                          onPick,
                        }: { value?: string; onPick: (hex: string) => void }) => (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] text-slate-500 font-bold uppercase">Title text</span>
                            {TAB_TITLE_HEX.map(preset => (
                              <button
                                key={preset}
                                type="button"
                                title={preset === '#ffffff' ? 'White' : preset === '#e2e8f0' ? 'Light gray' : 'Black'}
                                onClick={() => onPick(preset)}
                                className={cn(
                                  'w-5 h-5 rounded-full border-2',
                                  String(value || '').toLowerCase() === preset ? 'border-white' : 'border-slate-600'
                                )}
                                style={{ background: preset }}
                              />
                            ))}
                            <span className="text-[10px] text-slate-600">Auto-contrast if unset</span>
                          </div>
                        );
                        const ColorDots = ({
                          value,
                          onPick,
                          size = 'sm',
                        }: { value: string; onPick: (hex: string) => void; size?: 'sm' | 'md' }) => (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] text-slate-500 font-bold uppercase">Color</span>
                            {TAB_ACCENT_HEX.map(preset => (
                              <button
                                key={preset}
                                type="button"
                                title={preset === '#64748b' ? 'Gray' : preset === '#0f172a' ? 'Black' : preset}
                                onClick={() => onPick(preset)}
                                className={cn(
                                  size === 'md' ? 'w-6 h-6' : 'w-5 h-5',
                                  'rounded-full border-2',
                                  String(value).toLowerCase() === preset ? 'border-white' : 'border-transparent'
                                )}
                                style={{ background: preset }}
                              />
                            ))}
                            <input
                              type="color"
                              value={value || '#6366f1'}
                              onChange={(e) => onPick(e.target.value)}
                              className={cn(size === 'md' ? 'w-7 h-7' : 'w-6 h-6', 'rounded cursor-pointer bg-transparent border-0 p-0')}
                              title="Custom color"
                            />
                          </div>
                        );
                        const tabSkin = editingSlide.data?.tabSkin === 'blocks' ? 'blocks' : 'default';
                        const isBlocksSkin = tabSkin === 'blocks';
                        return (
                          <div className="space-y-3 pt-1">
                            <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                              {editingSlide.type === 'tabbed-horizontal' ? 'Step headings & bodies' : 'Tab headings & bodies'}
                            </label>
                            {(editingSlide.type === 'tabbed-vertical' || editingSlide.type === 'tabbed-horizontal') && (
                              <div className="rounded-xl border border-slate-700 bg-slate-950 p-3 space-y-2">
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                  {editingSlide.type === 'tabbed-horizontal' ? 'Process layout' : 'Tab layout'}
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => patchTabs(tabs, { tabSkin: editingSlide.type === 'tabbed-horizontal' ? 'process' : 'default' })}
                                    className={cn(
                                      'px-3 py-2 rounded-lg border text-xs font-bold transition-all',
                                      tabSkin !== 'blocks'
                                        ? 'border-indigo-400 bg-indigo-500/15 text-indigo-200'
                                        : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
                                    )}
                                  >
                                    Classic
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => patchTabs(tabs, { tabSkin: 'blocks' })}
                                    className={cn(
                                      'px-3 py-2 rounded-lg border text-xs font-bold transition-all',
                                      tabSkin === 'blocks'
                                        ? 'border-indigo-400 bg-indigo-500/15 text-indigo-200'
                                        : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
                                    )}
                                  >
                                    Blocks
                                  </button>
                                </div>
                                <p className="text-[11px] text-slate-500 leading-relaxed">
                                  {editingSlide.type === 'tabbed-horizontal'
                                    ? 'Classic uses the pale blue Click & Reveal canvas with black text, and a light step bar (indigo numbered circles). Blocks is a darker reading area. Same interaction — switch back anytime.'
                                    : 'Classic is the current rounded tabs. Blocks uses a dark (or colored) reading area beside the tabs. Same interaction — switch back anytime.'}
                                </p>
                                {editingSlide.type === 'tabbed-horizontal' && !isBlocksSkin && (
                                  <div className="space-y-2 pt-1">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Content canvas</p>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      {PROCESS_PANEL_PRESETS.map(hex => (
                                        <button
                                          key={hex}
                                          type="button"
                                          title={hex}
                                          onClick={() => patchTabs(tabs, { processPanelColor: hex, tabSkin: 'process' })}
                                          className={cn(
                                            'w-5 h-5 rounded-full border-2',
                                            String(editingSlide.data?.processPanelColor || PROCESS_PANEL_DEFAULT).toLowerCase() === hex
                                              ? 'border-white'
                                              : 'border-transparent'
                                          )}
                                          style={{ background: hex }}
                                        />
                                      ))}
                                      <input
                                        type="color"
                                        value={editingSlide.data?.processPanelColor || PROCESS_PANEL_DEFAULT}
                                        onChange={(e) => patchTabs(tabs, { processPanelColor: e.target.value, tabSkin: 'process' })}
                                        className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                                        title="Custom canvas color"
                                      />
                                    </div>
                                    <p className="text-[11px] text-slate-500 leading-relaxed">
                                      Default is the same pale blue as Click &amp; Reveal cards, with black text. The step bar below stays independent.
                                    </p>
                                  </div>
                                )}
                                {editingSlide.type === 'tabbed-horizontal' && (
                                  <div className="space-y-2 pt-1">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Step bar color</p>
                                    <ColorDots
                                      value={String(editingSlide.data?.processRailColor || '#f1f5f9')}
                                      onPick={(hex) => patchTabs(tabs, { processRailColor: hex })}
                                    />
                                    <p className="text-[11px] text-slate-500 leading-relaxed">
                                      Classic default is light gray. Pick indigo, teal, or any color if this module should match a stronger accent.
                                    </p>
                                  </div>
                                )}
                                {editingSlide.type === 'tabbed-horizontal' && (
                                  <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={editingSlide.data?.showProcessStepLabels !== false}
                                      onChange={(e) => patchTabs(tabs, { showProcessStepLabels: e.target.checked })}
                                      className="mt-0.5 w-4 h-4 rounded border-slate-600 text-indigo-500"
                                    />
                                    <span className="text-[11px] text-slate-300 leading-relaxed">
                                      Show STEP 01, STEP 02 labels. Turn off when the circles are topics or places, not a sequence.
                                    </span>
                                  </label>
                                )}
                                {tabSkin === 'blocks' && (
                                  <div className="space-y-2 pt-1">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Content well</p>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      {BLOCKS_WELL_PRESETS.map(hex => (
                                        <button
                                          key={hex}
                                          type="button"
                                          title={hex}
                                          onClick={() => patchTabs(tabs, { blocksWellColor: hex })}
                                          className={cn(
                                            'w-6 h-6 rounded-full border-2',
                                            String(editingSlide.data?.blocksWellColor || BLOCKS_WELL_DEFAULT).toLowerCase() === hex
                                              ? 'border-white scale-110'
                                              : 'border-slate-600'
                                          )}
                                          style={{ background: hex }}
                                        />
                                      ))}
                                      <input
                                        type="color"
                                        value={editingSlide.data?.blocksWellColor || BLOCKS_WELL_DEFAULT}
                                        onChange={(e) => patchTabs(tabs, { blocksWellColor: e.target.value })}
                                        className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                                        title="Custom well color"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-700 bg-slate-950 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={unify}
                                onChange={(e) => {
                                  const on = e.target.checked;
                                  const hex = unifiedHex;
                                  patchTabs(
                                    tabs.map((t: any) => (on ? { ...t, color: hex } : t)),
                                    { unifyTabColors: on, introColor: on ? hex : introHex }
                                  );
                                }}
                                className="mt-0.5 w-4 h-4 rounded border-slate-600 text-indigo-500"
                              />
                              <span className="text-[11px] text-slate-300 leading-relaxed">
                                Use one color for every selected tab{editingSlide.type === 'tabbed-vertical' ? ' — including Instruction' : ''} — instead of a different color per tab.
                              </span>
                            </label>
                            {unify && (
                              <div className="space-y-2 px-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">All tabs</span>
                                {TAB_ACCENT_HEX.map(hex => (
                                  <button
                                    key={hex}
                                    type="button"
                                    title={hex === '#64748b' ? 'Gray' : hex === '#0f172a' ? 'Black' : hex}
                                    onClick={() => patchTabs(tabs.map((t: any) => ({ ...t, color: hex })), { unifyTabColors: true, introColor: hex })}
                                    className={cn(
                                      'w-6 h-6 rounded-full border-2 transition-transform',
                                      String(unifiedHex).toLowerCase() === hex ? 'border-white scale-110' : 'border-transparent'
                                    )}
                                    style={{ background: hex }}
                                  />
                                ))}
                                <input
                                  type="color"
                                  value={unifiedHex}
                                  onChange={(e) => patchTabs(tabs.map((t: any) => ({ ...t, color: e.target.value })), { unifyTabColors: true, introColor: e.target.value })}
                                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                                  title="Custom color"
                                />
                                </div>
                                <TitleDots
                                  value={introTitleHex}
                                  onPick={(hex) => patchTabs(tabs.map((t: any) => ({ ...t, labelColor: hex })), { introLabelColor: hex })}
                                />
                              </div>
                            )}
                            {!unify && (
                              <div className="rounded-xl border border-slate-700 bg-slate-950 p-3 space-y-2">
                                <p className="text-sm font-bold text-white">{editingSlide.type === 'tabbed-vertical' ? 'Instruction' : 'Overview'}</p>
                                <p className="text-[11px] text-slate-500">Fill of the {editingSlide.type === 'tabbed-vertical' ? 'Instruction' : 'Overview'} tab. Title text is separate so dark fills stay readable.</p>
                                <ColorDots
                                  value={introHex}
                                  onPick={(hex) => patchTabs(tabs, { introColor: hex })}
                                />
                                <TitleDots
                                  value={introTitleHex}
                                  onPick={(hex) => patchTabs(tabs, { introLabelColor: hex })}
                                />
                              </div>
                            )}
                            {tabs.length === 0 ? (
                              <p className="text-xs text-slate-500">No tabs yet — use Regenerate to rebuild this interaction.</p>
                            ) : tabs.map((tab: any, ti: number) => {
                              const hex = tabAccentHex(tab, ti);
                              return (
                                <div key={tab.id || ti} className="rounded-xl border border-slate-700 bg-slate-950 p-3 space-y-2">
                                  <input
                                    value={tab.label || ''}
                                    onChange={(e) => {
                                      const next = [...tabs];
                                      next[ti] = { ...next[ti], label: e.target.value };
                                      patchTabs(next);
                                    }}
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-bold text-white outline-none focus:border-indigo-500"
                                    placeholder={`Tab ${ti + 1} heading`}
                                  />
                                  {!unify && (
                                    <>
                                    <ColorDots
                                      value={hex}
                                      onPick={(preset) => {
                                        const next = [...tabs];
                                        next[ti] = { ...next[ti], color: preset };
                                        patchTabs(next);
                                      }}
                                    />
                                    <TitleDots
                                      value={tab.labelColor}
                                      onPick={(preset) => {
                                        const next = [...tabs];
                                        next[ti] = { ...next[ti], labelColor: preset };
                                        patchTabs(next);
                                      }}
                                    />
                                    </>
                                  )}
                                  <RichTextEditor
                                    key={`${editingSlide.id}-${tab.id || ti}-ost`}
                                    value={coerceOstText(tab.content)}
                                    onChange={(html) => {
                                      const next = [...tabs];
                                      next[ti] = { ...next[ti], content: sanitizeOstText(html) };
                                      patchTabs(next);
                                    }}
                                    placeholder="On-screen text for this tab…"
                                    minRows={4}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                      {(editingSlide.type === 'click-reveal' || editingSlide.type === 'accordion') && (() => {
                        const items: any[] = editingSlide.data?.items || [];
                        return (
                          <div className="space-y-3">
                            <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Click &amp; Reveal items</label>
                            {items.length === 0 ? (
                              <p className="text-xs text-slate-500">No items yet — use Regenerate to rebuild this interaction.</p>
                            ) : items.map((it, ii) => (
                              <div key={it.id || ii} className="rounded-xl border border-slate-700 bg-slate-950 p-3 space-y-2">
                                <input
                                  value={it.term || it.label || ''}
                                  onChange={(e) => {
                                    const base = editingSlideRef.current ?? editingSlide;
                                    const next = [...(base.data?.items || items)];
                                    next[ii] = { ...next[ii], term: e.target.value, label: e.target.value };
                                    const updated = {
                                      ...base,
                                      data: { ...(base.data || {}), items: next },
                                    };
                                    editingSlideRef.current = updated;
                                    setEditingSlide(updated);
                                  }}
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-bold text-white outline-none focus:border-indigo-500"
                                  placeholder={`Item ${ii + 1} title`}
                                />
                                <RichTextEditor
                                  key={`${editingSlide.id}-${it.id || ii}-def`}
                                  value={coerceOstText(it.definition || it.content)}
                                  onChange={(html) => {
                                    const sanitized = sanitizeOstText(html);
                                    const base = editingSlideRef.current ?? editingSlide;
                                    const next = [...(base.data?.items || items)];
                                    next[ii] = { ...next[ii], definition: sanitized, content: sanitized };
                                    const updated = {
                                      ...base,
                                      data: { ...(base.data || {}), items: next },
                                    };
                                    editingSlideRef.current = updated;
                                    setEditingSlide(updated);
                                  }}
                                  placeholder="Short bullets shown on reveal (one per line). Put spoken explanation in Narration, not here."
                                  minRows={3}
                                />
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                      <EditSlideItemFields
                        slide={editingSlide}
                        getSlide={() => editingSlideRef.current ?? editingSlide}
                        onPatch={(updated) => {
                          const prev = editingSlideRef.current ?? editingSlide;
                          const merged = {
                            ...prev,
                            ...updated,
                            data: { ...(prev?.data || {}), ...(updated?.data || {}) },
                          };
                          editingSlideRef.current = merged;
                          setEditingSlide(merged);
                        }}
                      />
                    </>
                  )}


                  {editDrawerTab === 'audio' && slideSkipsNarration(editingSlide) && (
                    <div className="p-3 bg-slate-800/60 border border-slate-700 rounded-xl text-xs text-slate-300">
                      Knowledge checks have no spoken narration — same as Mastery Quiz questions. Learners read the task on screen.
                    </div>
                  )}
                  {editDrawerTab === 'audio' && !slideSkipsNarration(editingSlide) && (
                    <>
                      <div className="p-3 bg-emerald-900/20 border border-emerald-700/30 rounded-xl text-xs text-emerald-300 space-y-1.5">
                        <p><strong>ISD Best Practice:</strong> Narration should <em>expand</em> on what's on screen — never read line-by-line. Aim for conversational, explanatory language.</p>
                        <p className="text-amber-200/90"><strong>Note:</strong> Editing this script does not change the spoken audio until you click <em>Regenerate audio</em> below (or Edit → Regenerate all narration). Use <em>Save</em> before refreshing so your draft is not lost.</p>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest flex items-center justify-between gap-2">
                          <span>Main Slide Audio Narration</span>
                          <span className="flex items-center gap-2 shrink-0">
                            {voiceOverEnabled && isTabbedNarrationType(editingSlide.type) && (
                              <button
                                type="button"
                                disabled={!!regenSlideId}
                                onClick={async () => {
                                  const live = editingSlideRef.current ?? editingSlide;
                                  const mainText = (live.voiceOverText || live.narration || '').trim();
                                  if (!mainText) {
                                    alert('No narration text for the main slide.');
                                    return;
                                  }
                                  setRegenSlideId(`main:${live.id}`);
                                  try {
                                    const { generateSlideTTS: genTTS, urlToDataUrl, formatTtsErrorForUser } = await import('./services/ttsService');
                                    let durable = await genTTS(mainText, { voice: ttsVoice as any });
                                    try { durable = await urlToDataUrl(durable); } catch { /* keep blob url */ }
                                    const stamped = stampSpokenClip({ ...live, voiceOverText: mainText }, durable, mainText);
                                    void stashAudioUrl(`slide:${live.id}`, durable);
                                    editingSlideRef.current = stamped;
                                    setEditingSlide(stamped);
                                    handleUpdateSlideMedia(live.id, stampSpokenClip({}, durable, mainText));
                                    showDraftMessage('Main slide audio regenerated ✓');
                                  } catch (err: any) {
                                    showDraftMessage(formatTtsErrorForUser(err));
                                  } finally {
                                    setRegenSlideId(null);
                                  }
                                }}
                                className="normal-case text-[10px] font-bold text-emerald-300 hover:text-emerald-100 disabled:opacity-50"
                              >
                                {regenSlideId === `main:${editingSlide.id}`
                                  ? 'Generating…'
                                  : (editingSlide.type === 'tabbed-horizontal'
                                    ? 'Generate Overview audio'
                                    : 'Generate Instruction audio')}
                              </button>
                            )}
                            <span className={`normal-case font-normal ${voiceOverEnabled ? 'text-emerald-400' : 'text-slate-600'}`}>
                              {voiceOverEnabled ? '🔊 Voice-Over Enabled' : '🔇 Voice-Over Off'}
                            </span>
                          </span>
                        </label>
                        <textarea
                          rows={8}
                          value={editingSlide.voiceOverText || ''}
                          onChange={(e) => {
                            const updated = { ...(editingSlideRef.current ?? editingSlide), voiceOverText: e.target.value };
                            editingSlideRef.current = updated;
                            setEditingSlide(updated);
                          }}
                          className="w-full bg-slate-950 border border-emerald-700/40 rounded-xl px-4 py-3 text-emerald-100 focus:border-emerald-500 outline-none transition-all font-medium resize-none text-sm leading-relaxed"
                          placeholder="Write the narration script here. The AI voice will read this text while the slide is displayed..."
                        />
                        {(() => {
                          const words = (editingSlide.voiceOverText || '').split(/\s+/).filter(Boolean).length;
                          const secs = Math.round((words / 130) * 60);
                          const mins = Math.floor(secs / 60);
                          const remainSecs = secs % 60;
                           return (
                             <div className="flex items-center gap-4 text-xs text-slate-500">
                               <span>{words} words</span>
                               <span>•</span>
                               <span>~{mins > 0 ? `${mins}m ` : ''}{remainSecs}s read time @ 130 wpm</span>
                             </div>
                           );
                         })()}
                       </div>
                       {(editingSlide.type === 'tabbed-horizontal' || editingSlide.type === 'tabbed-vertical') && (() => {
                         const tabs: any[] = editingSlide.data?.tabs || editingSlide.data?.items || [];
                         if (!tabs.length) return null;
                         const listKey = Array.isArray(editingSlide.data?.tabs) ? 'tabs' : 'items';
                         return (
                           <div className="space-y-3 pt-2 border-t border-slate-800">
                             <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                               Per-tab interaction audio
                             </p>
                             {tabs.map((tab: any, ti: number) => (
                               <div key={tab.id || ti} className="space-y-1.5">
                                 <div className="flex items-center justify-between gap-2">
                                 <label className="text-xs font-bold text-emerald-300/90">
                                   Tab: {tab.label || `Tab ${ti + 1}`}
                                 </label>
                                 {voiceOverEnabled && (
                                   <button
                                     type="button"
                                     disabled={!!regenSlideId}
                                     onClick={async () => {
                                       const live = editingSlideRef.current ?? editingSlide;
                                       const key = Array.isArray(live.data?.tabs) ? 'tabs' : 'items';
                                       const liveTabs: any[] = [...(live.data?.[key] || [])];
                                       const text = String(liveTabs[ti]?.voiceOverText || '').trim();
                                       if (!text) {
                                         alert('No narration text for this tab.');
                                         return;
                                       }
                                       const tabKey = `tab:${liveTabs[ti]?.id || ti}`;
                                       setRegenSlideId(tabKey);
                                       try {
                                         const { generateSlideTTS: genTTS, urlToDataUrl, formatTtsErrorForUser } = await import('./services/ttsService');
                                         let durable = await genTTS(text, { voice: ttsVoice as any });
                                         try { durable = await urlToDataUrl(durable); } catch { /* keep blob url */ }
                                         liveTabs[ti] = stampSpokenClip({ ...liveTabs[ti], voiceOverText: text }, durable, text);
                                         void stashAudioUrl(`tab:${live.id}:${key}:${liveTabs[ti].id}`, durable);
                                         const updated = { ...live, data: { ...(live.data || {}), [key]: liveTabs } };
                                         editingSlideRef.current = updated;
                                         setEditingSlide(updated);
                                         setCourse(prev => {
                                           if (!prev) return prev;
                                           return {
                                             ...prev,
                                             modules: prev.modules.map((m: any) => ({
                                               ...m,
                                               slides: m.slides.map((s: any) =>
                                                 s.id === live.id ? { ...s, data: updated.data } : s
                                               ),
                                             })),
                                           };
                                         });
                                         if (activeTabForImages && String(liveTabs[ti].id) === String(activeTabForImages)) {
                                           setActiveTabAudioUrl(durable);
                                           setActiveTabNarrationText(text);
                                         }
                                         showDraftMessage(`Audio regenerated for “${liveTabs[ti].label || `Tab ${ti + 1}`}” ✓`);
                                       } catch (err: any) {
                                         showDraftMessage(formatTtsErrorForUser(err));
                                       } finally {
                                         setRegenSlideId(null);
                                       }
                                     }}
                                     className="shrink-0 text-[10px] font-bold text-emerald-300 hover:text-emerald-100 disabled:opacity-50"
                                   >
                                     {regenSlideId === `tab:${tab.id || ti}` ? 'Generating…' : 'Generate this tab'}
                                   </button>
                                 )}
                                 </div>
                                 <textarea
                                   rows={3}
                                   value={tab.voiceOverText || ''}
                                   onChange={(e) => {
                                     const live = editingSlideRef.current ?? editingSlide;
                                     const key = Array.isArray(live.data?.tabs) ? 'tabs' : 'items';
                                     const liveTabs = live.data?.[key] || [];
                                     const nextTabs = liveTabs.map((t: any, i: number) =>
                                       i === ti ? { ...t, voiceOverText: e.target.value } : t
                                     );
                                     const updated = {
                                       ...live,
                                       data: { ...(live.data || {}), [key]: nextTabs },
                                     };
                                     editingSlideRef.current = updated;
                                     setEditingSlide(updated);
                                   }}
                                   className="w-full bg-slate-950 border border-emerald-700/30 rounded-xl px-3 py-2 text-emerald-100/90 focus:border-emerald-500 outline-none text-sm resize-none"
                                   placeholder={`Narration when learner opens “${tab.label || `Tab ${ti + 1}`}”…`}
                                 />
                               </div>
                             ))}
                           </div>
                         );
                       })()}
                        {/* Per-slide voice picker + regenerate */}
                        {voiceOverEnabled && (
                          <div className="space-y-3 pt-1">
                            <div className="flex items-center gap-2">
                               <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest shrink-0">Voice</label>
                               <select
                                 value={ttsVoice}
                                 onChange={e => setTtsVoice(e.target.value)}
                                 className="flex-1 bg-slate-950 border border-emerald-700/40 rounded-lg px-3 py-1.5 text-emerald-200 text-xs font-bold outline-none focus:border-emerald-500 transition-all"
                               >
                                 <option value="alloy">Alloy — Neutral / Balanced</option>
                                 {canUseAllVoices(userPlan) && (
                                   <>
                                     <option value="echo">Echo — Male / Measured</option>
                                     <option value="fable">Fable — Male / Warm</option>
                                     <option value="onyx">Onyx — Male / Deep</option>
                                     <option value="nova">Nova — Female / Bright</option>
                                     <option value="shimmer">Shimmer — Female / Soft</option>
                                   </>
                                 )}
                               </select>
                               {/* Ear preview button — previews the currently selected voice */}
                               <button
                                 onClick={() => previewVoice(ttsVoice)}
                                 disabled={!!previewingVoice}
                                 title={`Preview ${ttsVoice} voice`}
                                 className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center bg-slate-800 hover:bg-emerald-700/40 border border-slate-700 hover:border-emerald-600 text-slate-400 hover:text-emerald-300 transition-all disabled:cursor-wait"
                               >
                                 {previewingVoice === ttsVoice
                                   ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                   : <Ear className="w-3.5 h-3.5" />
                                 }
                               </button>
                             </div>
                            <button
                              disabled={regenSlideId === editingSlide?.id}
                              onClick={async () => {
                                if (!editingSlide) return;
                                if (slideSkipsNarration(editingSlide)) {
                                  showDraftMessage('Knowledge checks have no narration — same as Mastery Quiz questions.');
                                  return;
                                }
                                const mainText = (editingSlide.voiceOverText || editingSlide.narration || editingSlide.content || '').trim();
                                const listKey = Array.isArray(editingSlide.data?.tabs)
                                  ? 'tabs'
                                  : Array.isArray(editingSlide.data?.items)
                                    ? 'items'
                                    : null;
                                const tabs: any[] = listKey ? [...(editingSlide.data?.[listKey] || [])] : [];
                                const tabJobs = tabs
                                  .map((t, i) => ({ t, i, text: (t?.voiceOverText || '').trim() }))
                                  .filter(j => j.text);
                                if (!mainText && !tabJobs.length) {
                                  alert('No narration text to regenerate.');
                                  return;
                                }
                                setRegenSlideId(editingSlide.id);
                                try {
                                  const { generateSlideTTS: genTTS, urlToDataUrl, formatTtsErrorForUser } = await import('./services/ttsService');
                                  const toDurable = async (blobUrl: string) => {
                                    try { return await urlToDataUrl(blobUrl); } catch { return blobUrl; }
                                  };
                                  let nextSlide = { ...editingSlide };
                                  const synthetic = isSyntheticSlideId(editingSlide.id);

                                  if (mainText) {
                                    showDraftMessage('Generating main slide audio…');
                                    const blobUrl = await genTTS(mainText, { voice: ttsVoice as any });
                                    const durable = await toDurable(blobUrl);
                                    nextSlide = stampSpokenClip(nextSlide, durable, mainText);
                                    void stashAudioUrl(
                                      synthetic ? `synth:${editingSlide.id}` : `slide:${editingSlide.id}`,
                                      durable,
                                    );
                                    if (synthetic) {
                                      // Injected slides are not in course.modules — persist via syntheticAudioMap
                                      setSyntheticAudioMap(prev => ({ ...prev, [editingSlide.id]: durable }));
                                      setSyntheticSlideOverrides(prev => ({
                                        ...prev,
                                        [editingSlide.id]: {
                                          ...(prev[editingSlide.id] || {}),
                                          content: nextSlide.content,
                                          voiceOverText: mainText,
                                        },
                                      }));
                                    } else {
                                      handleUpdateSlideMedia(editingSlide.id, stampSpokenClip({}, durable, mainText));
                                    }
                                  }
                                  if (!synthetic && listKey && tabJobs.length) {
                                    const nextTabs = [...tabs];
                                    for (let n = 0; n < tabJobs.length; n++) {
                                      const job = tabJobs[n];
                                      showDraftMessage(`Generating tab audio ${n + 1}/${tabJobs.length}…`);
                                      const tabUrl = await toDurable(await genTTS(job.text, { voice: ttsVoice as any }));
                                      nextTabs[job.i] = stampSpokenClip(nextTabs[job.i], tabUrl, job.text);
                                      void stashAudioUrl(
                                        `tab:${editingSlide.id}:${listKey}:${job.t.id}`,
                                        tabUrl,
                                      );
                                      await new Promise(r => setTimeout(r, 200));
                                    }
                                    nextSlide = {
                                      ...nextSlide,
                                      data: { ...(nextSlide.data || {}), [listKey]: nextTabs },
                                    };
                                    setCourse(prev => {
                                      if (!prev) return prev;
                                      return {
                                        ...prev,
                                        modules: prev.modules.map((m: any) => ({
                                          ...m,
                                          slides: m.slides.map((s: any) =>
                                            s.id === editingSlide.id
                                              ? { ...s, voiceOverUrl: nextSlide.voiceOverUrl ?? s.voiceOverUrl, data: nextSlide.data }
                                              : s
                                          ),
                                        })),
                                      };
                                    });
                                  }
                                  editingSlideRef.current = nextSlide;
                                  setEditingSlide(nextSlide);
                                  showDraftMessage('Audio regenerated for all narration sections ✓');
                                } catch (err: any) {
                                  showDraftMessage(formatTtsErrorForUser(err));
                                } finally {
                                  setRegenSlideId(null);
                                }
                              }}
                              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700/20 border border-emerald-600/40 text-emerald-300 font-bold text-xs hover:bg-emerald-700/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {regenSlideId === editingSlide?.id ? (
                                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating audio…</>
                              ) : (
                                <><Mic className="w-3.5 h-3.5" /> Regenerate Audio for this Slide</>
                              )}
                            </button>
                          </div>
                        )}
                        {/* Audio URL if available */}
                        {(editingSlide?.voiceOverUrl || editingSlide?.audioUrl || (editingSlide?.id && syntheticAudioMap[editingSlide.id])) && (
                          <div className="p-3 bg-slate-800 rounded-xl border border-slate-700">
                            <p className="text-xs text-emerald-400 font-bold">✅ Audio ready for this slide</p>
                          </div>
                        )}
                      </>
                    )}

                  {editDrawerTab === 'regenerate' && editingSlide && (() => {
                    const slideId = String(editingSlide.id || '');
                    const isCoverOrTitle =
                      slideId === '__cover__' ||
                      editingSlide.type === 'cover' ||
                      editingSlide.type === 'title';
                    const isSynthetic = slideId.startsWith('__');
                    const intendedType = normalizeRegenSlideType(editingSlide);
                    const isKc =
                      KNOWLEDGE_CHECK_TYPES.has(editingSlide.type as string) ||
                      KNOWLEDGE_CHECK_TYPES.has(intendedType) ||
                      /^knowledge\s*check/i.test(String(editingSlide.title || '')) ||
                      ['matching', 'sorting', 'drop-targets', 'quiz', 'multiple-answers', 'true-false'].includes(intendedType);
                    const contentOptions = [
                      { id: 'content', label: 'Plain content' },
                      { id: 'diagram', label: 'Diagram' },
                      { id: 'tabbed-horizontal', label: 'Process' },
                      { id: 'tabbed-vertical', label: 'Tabs (Vertical)' },
                      { id: 'click-reveal', label: 'Click & Reveal' },
                      { id: 'choice-cards', label: 'Choice cards' },
                      { id: 'flashcards', label: 'Flashcards' },
                      { id: 'timeline', label: 'Timeline' },
                      { id: 'carousel-panel', label: 'Carousel' },
                      { id: 'hotspot', label: 'Hotspot' },
                    ];
                    const kcOptions = [
                      { id: 'matching', label: 'Matching' },
                      { id: 'sorting', label: 'Sorting' },
                      { id: 'drop-targets', label: 'Drop Targets' },
                      { id: 'quiz', label: 'Multiple Choice' },
                      { id: 'multiple-answers', label: 'Multiple Answers' },
                      { id: 'true-false', label: 'True / False' },
                    ];
                    const primaryOptions = isKc ? kcOptions : contentOptions;
                    const secondaryOptions = isKc ? contentOptions : kcOptions;
                    const effectiveType = regenNoInteraction ? 'content' : regenTargetType;

                    if (isCoverOrTitle) {
                      return (
                        <div className="space-y-4">
                          <div className="p-3 bg-amber-900/20 border border-amber-700/30 rounded-xl text-xs text-amber-200 leading-relaxed">
                            This is the course title slide. Title layout (bold subject / lighter subtitle) is applied automatically from the course title — edit the title under <strong>Edit Text</strong>, then regenerate the cover image here if you want a new visual.
                          </div>
                          <button
                            disabled={isRegenSlideRunning || isGeneratingImages}
                            onClick={() => {
                              if (!editingSlide || !course) return;
                              const slideSnapshot = editingSlide;
                              editingSlideRef.current = null;
                              setEditingSlide(null);
                              const nextTitle = (slideSnapshot.title || course.title || '').trim();
                              pushUndo();
                              setCourse((prev: any) => prev ? {
                                ...prev,
                                title: nextTitle || prev.title,
                                description: (slideSnapshot.content || prev.description || '').trim() || prev.description,
                              } : prev);
                              void regenerateCoverImage({
                                title: nextTitle || course.title || 'Course',
                                description: slideSnapshot.content || course.description || '',
                              });
                            }}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm transition-all disabled:opacity-50"
                          >
                            {isRegenSlideRunning || isGeneratingImages ? (
                              <><Loader2 className="w-4 h-4 animate-spin" /> Regenerating…</>
                            ) : (
                              <><RefreshCw className="w-4 h-4" /> Regenerate Cover Image</>
                            )}
                          </button>
                          {(isRegenSlideRunning || isGeneratingImages) && (
                            <div className="relative h-1.5 w-full rounded-full bg-amber-900/40 overflow-hidden" aria-hidden>
                              <div className="regen-progress-indeterminate bg-amber-400" />
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (isSynthetic) {
                      return (
                        <div className="space-y-4">
                          <div className="p-3 bg-amber-900/20 border border-amber-700/30 rounded-xl text-xs text-amber-200 leading-relaxed">
                            This is a <strong className="text-amber-100">system slide</strong> (objectives, module overview, player tour, etc.).
                            It can’t be rebuilt as Tabs, Click &amp; Reveal, or a knowledge check.
                            Use <strong className="text-white">Edit Text</strong> or <strong className="text-white">Audio</strong> to change this slide.
                            Open a regular content or knowledge-check slide to regenerate interactions.
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-4">
                        <div className="p-3 bg-amber-900/20 border border-amber-700/30 rounded-xl text-xs text-amber-200 leading-relaxed">
                          Regenerates only this slide’s on-screen text, narration script, and spoken audio. Other slides stay as they are. You’ll get a confirm prompt before it runs.
                        </div>
                        <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-700 bg-slate-950 cursor-pointer">
                          <div>
                            <p className="text-sm font-bold text-white">No interaction</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">Simple bullet-point content slide</p>
                          </div>
                          <input
                            type="checkbox"
                            checked={regenNoInteraction}
                            onChange={e => {
                              setRegenNoInteraction(e.target.checked);
                              if (e.target.checked) setRegenTargetType('content');
                            }}
                            className="w-4 h-4 rounded border-slate-600 text-amber-500"
                          />
                        </label>
                        {!regenNoInteraction && (
                          <>
                            <div className="space-y-2">
                              <p className="text-[11px] font-extrabold text-yellow-300 uppercase tracking-widest">
                                {isKc ? 'Knowledge check type' : 'Interactive element'}
                              </p>
                              <div className="grid grid-cols-2 gap-2">
                                {primaryOptions.map(opt => (
                                  <button
                                    key={opt.id || `regen-primary-${opt.label}`}
                                    type="button"
                                    onClick={() => setRegenTargetType(opt.id)}
                                    className={cn(
                                      'px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition-all',
                                      regenTargetType === opt.id
                                        ? 'border-amber-500 bg-amber-500/10 text-amber-200'
                                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500'
                                    )}
                                  >
                                    {opt.label}
                                    {intendedType === opt.id && regenTargetType !== opt.id ? (
                                      <span className="block text-[9px] font-normal text-slate-500 mt-0.5">current</span>
                                    ) : null}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-2">
                              <p className="text-[11px] font-extrabold text-yellow-300 uppercase tracking-widest">
                                {isKc ? 'Or switch to interactive element' : 'Or switch to knowledge check'}
                              </p>
                              <div className="grid grid-cols-2 gap-2">
                                {secondaryOptions.map(opt => (
                                  <button
                                    key={opt.id || `regen-secondary-${opt.label}`}
                                    type="button"
                                    onClick={() => setRegenTargetType(opt.id)}
                                    className={cn(
                                      'px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition-all',
                                      regenTargetType === opt.id
                                        ? 'border-amber-500 bg-amber-500/10 text-amber-200'
                                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500'
                                    )}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </>
                        )}
                        <button
                          disabled={isRegenSlideRunning}
                          onClick={() => {
                            if (!editingSlide || !course) return;
                            if (isSynthetic) {
                              showDraftMessage('This system slide can’t be regenerated as an interaction. Edit its text under Edit Text, or use Media tools for audio.');
                              return;
                            }
                            const slideSnapshot = editingSlide;
                            const courseTitle = course.title ?? '';
                            const typeToBuild = effectiveType;
                            pendingSlideRegenRef.current = async () => {
                              setIsRegenSlideRunning(true);
                              try {
                                const result = await regenerateSlideData(
                                  slideSnapshot,
                                  courseTitle,
                                  typeToBuild,
                                  fileSourceConfig()
                                );
                                await applySlideRegenAndAudio(slideSnapshot, result);
                                setQcReport(prev => prev ? {
                                  ...prev,
                                  issues: prev.issues.filter(i =>
                                    !(i.slideId === slideSnapshot.id && (i.type === 'interaction_empty' || i.fixActions?.includes('regenerate')))
                                  ),
                                } : null);
                                editingSlideRef.current = null;
                                setEditingSlide(null);
                                showDraftMessage(
                                  isTabOrientationSwap(slideSnapshot, typeToBuild)
                                    ? 'Tab layout switched — existing content kept ✓'
                                    : 'Slide regenerated. Narration and audio were also rebuilt ✓'
                                );
                              } catch (err: any) {
                                console.error('[Edit Slide] Regenerate failed:', err);
                                showDraftMessage(REGEN_KEEP_SLIDE_MESSAGE);
                              } finally {
                                setIsRegenSlideRunning(false);
                              }
                            };
                            setRegenConfirmOpen(true);
                          }}
                          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm transition-all disabled:opacity-50"
                        >
                          {isRegenSlideRunning ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Regenerating…</>
                          ) : (
                            <><RefreshCw className="w-4 h-4" /> Regenerate This Slide</>
                          )}
                        </button>
                        {isRegenSlideRunning && (
                          <div className="relative h-1.5 w-full rounded-full bg-amber-900/40 overflow-hidden" aria-hidden>
                            <div className="regen-progress-indeterminate bg-amber-400" />
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  </div>

                {/* Footer */}
                <div className="px-5 py-4 border-t border-slate-800 bg-slate-800/40 flex gap-3 flex-shrink-0">
                  <button
                    onClick={() => { editingSlideRef.current = null; editingSlideSourceRef.current = null; setEditingSlide(null); }}
                    className="flex-1 px-4 py-2.5 rounded-xl border-2 border-white/80 bg-white text-slate-900 font-bold text-sm hover:bg-slate-100 transition-all shadow-sm"
                  >
                    Cancel
                  </button>
                  {editDrawerTab !== 'regenerate' && (
                  <button
                    onClick={() => {
                      if (editingSlideRef.current) {
                        const latest = {
                          ...editingSlideRef.current,
                          content: sanitizeOstText(String(editingSlideRef.current.content || '')),
                        };
                        editingSlideRef.current = latest;
                        pushUndo();
                        if (isSyntheticSlideId(latest.id)) {
                          // Cover / module title / overview / tour / objectives are injected — not in course.modules
                          setSyntheticSlideOverrides(prev => ({
                            ...prev,
                            [latest.id]: { content: latest.content, voiceOverText: latest.voiceOverText },
                          }));
                          setCourse((prev: any) => applySyntheticChromeSave(prev, latest));
                          if (String(latest.id) === COVER_SLIDE_ID) {
                            const nextTitle = String(latest.title || '').trim();
                            if (nextTitle) setCourseTitle(nextTitle);
                          }
                          if (latest.voiceOverUrl) {
                            setSyntheticAudioMap(prev => ({ ...prev, [latest.id]: latest.voiceOverUrl as string }));
                          }
                          if (latest.id === '__course-objectives__' && Array.isArray((latest as any)._objectives)) {
                            const cleaned = ((latest as any)._objectives as any[])
                              .map((obj: any) => {
                                if (typeof obj === 'string') {
                                  const t = obj.trim();
                                  return t ? t : null;
                                }
                                const term = String(obj?.terminalObjective || '').trim();
                                const en = (obj?.enablingObjectives || [])
                                  .map((e: string) => String(e || '').trim())
                                  .filter(Boolean);
                                if (!term && !en.length) return null;
                                return { terminalObjective: term, enablingObjectives: en };
                              })
                              .filter(Boolean);
                            const plan = planObjectiveModuleSync(
                              learningObjectives,
                              cleaned,
                              course?.modules?.length || 0,
                            );
                            if (needsObjectiveSyncPrompt(plan)) {
                              setObjectiveSyncPending({ cleaned, plan });
                            } else {
                              commitCourseObjectives(cleaned, null, null);
                            }
                          }
                          if (isMasteryExamType(latest.type) && Array.isArray((latest as any)._examQuestions)) {
                            const qs = persistMasteryExamQuestions((latest as any)._examQuestions);
                            if (qs.length) {
                              setExamQuestions(qs);
                              setCourse(prev => prev ? { ...prev, examQuestions: qs } : prev);
                              setExamSession(prev => ({
                                ...prev,
                                questions: qs,
                                answers: Object.fromEntries(qs.map(q => [q.id, prev.answers?.[q.id] ?? null])),
                                submitted: false,
                                score: null,
                                passed: null,
                              }));
                            }
                          }
                        } else {
                          if (isQuizKnowledgeCheckType(latest.type)) {
                            setQuizState((s: any) => {
                              const next = { ...s };
                              delete next[latest.id];
                              delete next[`${latest.id}-ma`];
                              delete next[`${latest.id}-seq`];
                              Object.keys(next).forEach((k) => {
                                if (k.startsWith(`${latest.id}-q-`)) delete next[k];
                              });
                              return next;
                            });
                          }
                          setCourse((prevCourse: any) => {
                            if (!prevCourse) return prevCourse;
                            const slideToSave = sanitizeInteractionOstOnSave(latest);
                            const source = editingSlideSourceRef.current;
                            let hits = 0;
                            const next = {
                              ...prevCourse,
                              modules: prevCourse.modules.map((m: any) => ({
                                ...m,
                                slides: m.slides.map((s: any) => {
                                  if (source && s === source) {
                                    hits += 1;
                                    return slideToSave;
                                  }
                                  return s;
                                }),
                              })),
                            };
                            if (hits === 1) return next;
                            return {
                              ...prevCourse,
                              modules: prevCourse.modules.map((m: any) => ({
                                ...m,
                                slides: m.slides.map((s: any) =>
                                  slidesMatchId(s.id, slideToSave.id) ? slideToSave : s
                                ),
                              })),
                            };
                          });
                        }
                        editingSlideSourceRef.current = null;
                      }
                      setEditingSlide(null);
                    }}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Save Changes
                  </button>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>


        {/* Settings Modal */}
        <AnimatePresence>
          {showSettings && course && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[130] flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.95 }}
                className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col"
              >
                <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                  <h3 className="text-xl font-bold">Course Settings</h3>
                  <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-gray-100 rounded-full">Close</button>
                </div>
                <div className="p-6 space-y-6">
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Visual Theme</h4>
                    <div className="grid grid-cols-3 gap-2">
                       {['light', 'dark', 'unified'].map((t) => (
                         <button key={t} onClick={() => setTheme(t as any)} className={`py-2 rounded-lg text-sm font-bold border transition-all ${theme === t ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                           {t.charAt(0).toUpperCase() + t.slice(1)}
                         </button>
                       ))}
                    </div>
                  </div>
                </div>
                <div className="p-6 bg-gray-50 flex justify-end">
                  <button onClick={() => setShowSettings(false)} className="bg-indigo-600 text-white px-8 py-2 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all">Done</button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <WelcomeTourModal
          open={showWelcomeTour}
          onClose={() => {
            dismissWelcomeTourForSession();
            setShowWelcomeTour(false);
          }}
        />

        {/* ★ Player Properties Modal ★ */}
        <AnimatePresence>
          {showUploadPathModal && (pendingUploadFile || uploadedFile) && (
            <UploadPathModal
              fileName={(pendingUploadFile || uploadedFile)!.name}
              onConfirm={confirmUploadPath}
              onCancel={cancelUploadPath}
              onViewCourseSettings={viewCourseSettingsFromUploadPath}
              sourceMode={sourceMode}
              onSourceModeChange={setSourceMode}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showPlayerProperties && step !== 'player-properties' && (
            <PlayerPropertiesModal
              variant="modal"
              config={{
                ...playerConfig,
                navigationMode,
                examPresentationMode: examConfig.presentationMode,
                showQuestionMap: examConfig.showQuestionMap !== false,
              }}
              onChange={applyPlayerConfig}
              onClose={closePlayerPropertiesModal}
            />
          )}
        </AnimatePresence>


        {/* Interaction Preview Modal */}

        <AnimatePresence>
          {previewModalOption && (
             <div className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewModalOption(null)}>
               <motion.div 
                  onClick={(e) => e.stopPropagation()}
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="bg-slate-900 w-full max-w-4xl max-h-[85vh] rounded-2xl shadow-2xl border border-slate-700 flex flex-col overflow-hidden"
               >
                 <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 block">
                    <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded bg-indigo-500/20 flex items-center justify-center">
                          <Eye className="w-4 h-4 text-indigo-400" />
                       </div>
                       <h3 className="font-bold text-white text-lg">Preview: {previewModalOption}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        title={previewModalViewMode === 'desktop' ? 'Switch to mobile landscape' : 'Switch to desktop'}
                        onClick={() => setPreviewModalViewMode(previewModalViewMode === 'desktop' ? 'mobile' : 'desktop')}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                          previewModalViewMode === 'mobile'
                            ? 'border-cyan-600/50 bg-cyan-500/10 text-cyan-300'
                            : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {previewModalViewMode === 'desktop' ? <Monitor className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                        {previewModalViewMode === 'desktop' ? 'Desktop' : 'Mobile'}
                      </button>
                      <button onClick={() => setPreviewModalOption(null)} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                 </div>
                 <div className={cn(
                   "flex-1 overflow-y-auto p-8 bg-white custom-scrollbar theme-light interaction-light-fix InteractionPreviewBodyWrapper",
                   previewModalViewMode === 'mobile' && "flex items-center justify-center bg-slate-100"
                 )}>
                     <div className={cn(
                       previewModalViewMode === 'mobile'
                         ? "w-[min(96vw,calc((100vh-8rem)*16/9))] h-[min(calc(100vh-8rem),calc(96vw*9/16))] max-w-[1280px] max-h-[720px] overflow-x-visible overflow-y-auto rounded-[2rem] border-[10px] border-slate-300 bg-white shadow-2xl p-3"
                         : "w-full min-h-[420px] flex flex-wrap items-start justify-center gap-6 py-6 px-2"
                     )}>
                         {previewModalOption === 'Multiple Choice' && <MultipleChoicePreview />}
                         {previewModalOption === 'Multiple Answers' && <MultipleAnswersPreviewDemo />}
                         {previewModalOption === 'Hotspot' && <HotspotPreview />}
                         {previewModalOption === 'Flashcards' && (
                           <div className="w-full max-w-3xl">
                              <FlashcardGrid cards={[
                                 { front: 'What is phishing?', back: 'A social engineering attack using disguised messages to steal credentials or spread malware.' },
                                 { front: 'What is multi-factor authentication?', back: 'A security method requiring two or more verification factors: something you know, have, or are.' },
                                 { front: 'What does "need-to-know" principle mean?', back: 'Limiting access to sensitive information only to those who need it to perform their job.' }
                              ]} theme="light" />
                           </div>
                         )}
                         {previewModalOption === 'Matching' && <MatchingPreview />}
                         {previewModalOption === 'Timeline' && <TimelinePreview />}
                         {previewModalOption === 'Sorting' && <SortingPreview />}
                         {previewModalOption === 'Drop Targets' && <DropTargetsPreview />}
                         {previewModalOption === 'Scenario' && (
                           <div className="w-full max-w-2xl">
                             <ScenarioPreview />
                           </div>
                         )}
                         {previewModalOption === 'Click & Reveal' && (
                           <div className="w-full max-w-5xl">
                             <ClickRevealInteraction
                               theme="light"
                               introContent={"- Small molecules become repeating units\n- Comonomers tune density and toughness\n- Catalysts start and steer the reaction"}
                               items={[
                                 { id: '1', term: 'Phishing', definition: 'A social engineering attack that uses disguised emails or messages to steal credentials or install malware.' },
                                 { id: '2', term: 'Multi-factor authentication', definition: 'A security method requiring two or more verification factors — something you know, have, or are.' },
                                 { id: '3', term: 'Need-to-know principle', definition: 'Limiting access to sensitive information only to people who need it to perform their job.' },
                               ]}
                             />
                           </div>
                         )}
                         {previewModalOption === 'Choice cards' && (
                           <div className="w-full max-w-2xl">
                             <ChoiceCardsInteraction
                               theme="light"
                               mode="select"
                               selectMode="multi"
                               prompt="If demand increases suddenly, which outcomes could improve—and which could become harder to manage?"
                               feedback="Supply chain decisions work across all four measures. When demand surges, cost pressures and inventory needs typically rise."
                               cards={[
                                 { id: 'c1', label: 'Cost', body: 'Spend on transport, storage, labor, and materials.', isCorrect: true },
                                 { id: 'c2', label: 'Service', body: 'Ability to meet the promise to the customer.', isCorrect: true },
                                 { id: 'c3', label: 'Inventory', body: 'Stock held to protect availability and continuity.', isCorrect: true },
                                 { id: 'c4', label: 'Risk', body: 'Exposure to disruption, quality, compliance, and change.', isCorrect: true },
                               ]}
                             />
                           </div>
                         )}
                         {previewModalOption === 'Process' && (
                            <div className="w-full max-w-2xl">
                              <TabbedHorizontal theme="light" tabs={[
                                { id: '1', label: 'Overview', content: 'Welcome to this interactive learning module. Use the tabs to navigate between sections. Each section builds on the previous one to support progressive mastery.' },
                                { id: '2', label: 'Key Concepts', content: 'This section covers the essential principles and frameworks. Take time to understand each before moving on.' },
                                { id: '3', label: 'Practice', content: 'Apply what you have learned through real-world scenarios and hands-on exercises.' },
                                { id: '4', label: 'Summary', content: 'Review the key takeaways from this module and test your knowledge with a quick knowledge check.' },
                              ]} />
                            </div>
                         )}
                         {previewModalOption === 'Tabs (Vertical)' && (
                            <div className="w-full max-w-2xl">
                              <TabbedVertical theme="light" tabs={[
                                { id: '1', label: 'Introduction', icon: '📖', content: 'This section introduces the core framework. Use the vertical navigation on the left to jump between areas. Each tab covers a distinct concept.' },
                                { id: '2', label: 'Core Skills', icon: '⚡', content: 'These are the essential skills needed for mastery. Review each carefully and take notes on areas where you may need practice.' },
                                { id: '3', label: 'Application', icon: '🔧', content: 'Apply the concepts through real-world scenarios. The exercises here reinforce your understanding with practical examples.' },
                                { id: '4', label: 'Assessment', icon: '✅', content: 'Test your knowledge with a comprehensive review. Aim for 80% or above to demonstrate topic mastery.' },
                              ]} />
                            </div>
                         )}
                         {previewModalOption === 'Folder Explorer' && (
                             <div className="w-full max-w-2xl overflow-visible">
                               <FolderExplorer folderLabel="Department Policies" items={[
                                 { id: 'f1', title: 'HR Policies', previewText: 'Human Resources', content: 'Updated remote work guidelines effective Q2.\n\nCore hours: 10AM - 3PM EST\nPTO accrual: 1.5 days/month\nAnnual carry-over: up to 5 days' },
                                 { id: 'f2', title: 'IT Security', previewText: 'Technology', content: 'Password policy: Minimum 12 characters, must include uppercase, number, and symbol.\n\nMFA required for all corporate accounts.\nVPN required for remote access.' },
                                 { id: 'f3', title: 'Finance', previewText: 'Compliance', content: 'Expense reimbursement policy: Submit within 30 days of expense.\n\nRequires manager approval for amounts over $500.\nReceipts required for all items over $25.' },
                                 { id: 'f4', title: 'Legal', previewText: 'Contracts', content: 'All external contracts must be reviewed by legal counsel before signing. NDAs are required for all vendor relationships.' },
                               ]} />
                             </div>
                          )}
                         {previewModalOption === 'Carousel Panel' && (
                            <div className="w-full max-w-2xl">
                              <CarouselPanel theme="light" cards={[
                                { id: 'c1', label: 'Discover', description: 'Gather requirements, understand learner needs, and analyze existing content to identify key learning gaps.', color: CAROUSEL_CARD_HEX[0], expandedContent: 'During the discovery phase, we use surveys, interviews, and performance data to build a clear picture of what learners already know and what they need to learn.' },
                                { id: 'c2', label: 'Design', description: 'Develop the instructional design blueprint including objectives, module structure, and interaction types.', color: CAROUSEL_CARD_HEX[1], expandedContent: 'In the design phase, we create storyboards, wireframes, and learning maps that guide the content authoring process.' },
                                { id: 'c3', label: 'Develop', description: 'Build the actual course content, interactions, assessments, and media elements.', color: CAROUSEL_CARD_HEX[2], expandedContent: 'Development transforms the design documents into a fully functional eLearning experience using tools like NexCourse AI.' },
                                { id: 'c4', label: 'Deliver', description: 'Deploy the course to your LMS and roll it out to your learner audience.', color: CAROUSEL_CARD_HEX[3], expandedContent: 'During delivery, we ensure SCORM compliance, LMS compatibility, and learner access before launch.' },
                              ]} />
                            </div>
                         )}

                         {/* ===== GAMIFICATION TEMPLATE PREVIEWS ===== */}
                         {(['Knowledge Board (Jeopardy)', 'Millionaire Challenge', 'Ranked Survey (Family Feud)', 'Digital Escape Room', 'Spin the Wheel', 'Price Estimator'].includes(previewModalOption || '')) && (
                            <GamePreview option={previewModalOption || ''} />
                         )}
                     </div>
                  </div>
                </motion.div>
              </div>
           )}
         </AnimatePresence>

      {/* ── Trial Expiry Interstitial ── */}
      <AnimatePresence>
        {isTrialExpired && (
          <motion.div
            className="fixed inset-0 z-[500] flex items-center justify-center"
            style={{ backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          >
            <motion.div
              className="bg-slate-900 border border-slate-700 rounded-2xl p-8 max-w-md w-full mx-4 text-center shadow-2xl"
              initial={{ scale: 0.88, y: 24 }} animate={{ scale: 1, y: 0 }}
            >
              <div className="w-14 h-14 rounded-full bg-amber-500/15 flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⏳</span>
              </div>
              <h2 className="text-white font-bold text-xl mb-2">Your trial has ended</h2>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                Your trial access to NexCourse AI has expired. Get in touch to continue building
                world-class interactive courses.
              </p>
              <div className="flex flex-col gap-3">
                <a
                  href="mailto:support@nexcourse.ai?subject=Trial%20Upgrade%20Request"
                  className="block w-full px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-colors text-sm"
                >
                  Contact Us to Upgrade
                </a>
                <button
                  onClick={signOut}
                  className="w-full px-6 py-2 text-slate-400 hover:text-white text-sm"
                >
                  Sign Out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Trial Export Blocked Modal ── */}
      <AnimatePresence>
        {showTrialExportModal && (
          <motion.div
            className="fixed inset-0 z-[400] flex items-center justify-center"
            style={{ backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowTrialExportModal(false)}
          >
            <motion.div
              className="bg-slate-900 border border-slate-700 rounded-2xl p-7 max-w-sm w-full mx-4 text-center shadow-2xl"
              initial={{ scale: 0.9, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="w-12 h-12 rounded-full bg-indigo-500/15 flex items-center justify-center mx-auto mb-4">
                <Download className="w-6 h-6 text-indigo-400" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">Export Available in Full Version</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                SCORM export is available in the full NexCourse AI platform. Your courses are saved
                and will be ready to export once you upgrade.
              </p>
              <div className="flex flex-col gap-2">
                <a
                  href="mailto:support@nexcourse.ai?subject=NexCourse%20AI%20Upgrade"
                  className="block w-full px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-colors text-sm"
                >
                  Contact Us to Upgrade
                </a>
                <button
                  onClick={() => setShowTrialExportModal(false)}
                  className="w-full px-5 py-2 text-slate-500 hover:text-slate-300 text-sm"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Admin Invite Panel ── */}
      <AnimatePresence>
        {showTrialInvitePanel && isAdmin && (
          <TrialInvitePanel
            onClose={() => setShowTrialInvitePanel(false)}
            apiBase={import.meta.env.VITE_API_BASE ?? ''}
            accessToken={adminToken}
          />
        )}
      </AnimatePresence>

      {/* Global status toast — Drafts panel is often closed, so preview actions need visible feedback */}
      <AnimatePresence>
        {draftSaveMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[10100] max-w-lg w-[min(92vw,32rem)] pointer-events-none"
            role="status"
            aria-live="polite"
          >
            <div className={cn(
              'rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md flex items-center gap-2',
              isSavingDraft || /saving|updating|overwriting|generating/i.test(draftSaveMessage)
                ? 'bg-slate-900/95 border-indigo-500/40 text-indigo-100'
                : /fail|error|cannot|can’t|quota|not found/i.test(draftSaveMessage)
                  ? 'bg-amber-950/95 border-amber-600/40 text-amber-100'
                  : /eligible|skipped|system slide/i.test(draftSaveMessage)
                    ? 'bg-slate-900/95 border-slate-600 text-slate-100'
                    : 'bg-emerald-950/95 border-emerald-600/40 text-emerald-100'
            )}>
              {(isSavingDraft || /saving|updating|overwriting|generating/i.test(draftSaveMessage)) && (
                <Loader2 className="w-4 h-4 shrink-0 animate-spin text-indigo-300" />
              )}
              {draftSaveMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Status toasts sit above Add content / Edit / Generate Images overlays */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[10100] flex flex-col-reverse gap-3 items-stretch pointer-events-none w-[min(20rem,calc(100vw-2rem))]">
        <div className="pointer-events-auto">
          <TTSProgressToast
            layout="inline"
            progress={ttsProgress}
            onDismiss={clearTTSProgress}
            onRequestStop={() => setStopJobKind('audio')}
            onRetry={() => void retryMissingNarration()}
          />
        </div>
        <div className="pointer-events-auto">
          <ImageProgressToast
            layout="inline"
            progress={imageProgress}
            onDismiss={clearImageProgress}
            onRequestStop={() => setStopJobKind('images')}
          />
        </div>
      </div>

      {!isLearnerPlayer && (
        <>
      {(() => {
        const copy = objectiveSyncPending ? objectiveSyncDialogCopy(objectiveSyncPending.plan) : null;
        return (
      <ConfirmDialog
        open={!!objectiveSyncPending && !!copy}
        title={copy?.title || ''}
        body={copy?.body || ''}
        primaryLabel={copy?.primaryLabel || 'Continue'}
        secondaryLabel={copy?.secondaryLabel}
        cancelLabel={copy?.cancelLabel || 'Objectives slide only'}
        onPrimary={() => {
          if (!objectiveSyncPending || !copy) return;
          commitCourseObjectives(objectiveSyncPending.cleaned, copy.primaryChoice, objectiveSyncPending.plan);
        }}
        onSecondary={() => {
          if (!objectiveSyncPending || !copy) return;
          commitCourseObjectives(objectiveSyncPending.cleaned, copy.secondaryChoice, objectiveSyncPending.plan);
        }}
        onCancel={() => {
          if (!objectiveSyncPending) return;
          commitCourseObjectives(objectiveSyncPending.cleaned, 'objectives-only', objectiveSyncPending.plan);
        }}
      />
        );
      })()}

      <ConfirmDialog
        open={deleteConfirmOpen}
        title="Delete this slide?"
        body={
          currentSlide
            ? `“${stripSlideTypePrefix(String(currentSlide.title || 'Untitled'))}” will be removed from the course. Other slides are not changed. Use Undo if you want it back.`
            : 'This slide will be removed from the course.'
        }
        primaryLabel="Delete slide"
        cancelLabel="Cancel"
        onPrimary={handleDeleteCurrentSlide}
        onCancel={() => setDeleteConfirmOpen(false)}
      />

      <AddContentModal
        open={addContentOpen}
        busy={isAddingContent}
        defaultProcessShowStepLabels={processShowStepLabels}
        currentSlideTitle={stripSlideTypePrefix(String(currentSlide?.title || ''))}
        currentIsChrome={isChromePlayerSlide(currentSlide)}
        afterInsertLabel={
          moduleIndexFromVirtualSlideId(currentSlide?.id) != null
            ? 'Start of this module'
            : isChromePlayerSlide(currentSlide)
              ? 'This module (existing slides stay put)'
              : undefined
        }
        onClose={() => { if (!isAddingContent) setAddContentOpen(false); }}
        onGenerate={(form) => void handleGenerateAddedContent(form)}
      />
        </>
      )}

      <ReviewLinkModal
        open={showReviewLinkModal}
        busy={reviewLinkBusy}
        error={reviewLinkError}
        createdUrl={reviewLinkUrl}
        createdExpiresAt={reviewLinkExpiresAt}
        onClose={() => setShowReviewLinkModal(false)}
        onCreate={handleCreateReviewLink}
      />

      <ConfirmDialog
        open={storyboardConfirmOpen}
        title="This looks like a storyboard"
        body="Build from the specified learner screens and scripts, or treat the file as lecture source and redesign it into a course."
        primaryLabel="Follow storyboard"
        secondaryLabel="Treat as lecture source"
        cancelLabel="Cancel"
        onPrimary={() => {
          const pending = pendingStoryboardAnalysisRef.current;
          pendingStoryboardAnalysisRef.current = null;
          setStoryboardConfirmOpen(false);
          if (!pending) return;
          const fileKey = `${pending.file.name}:${pending.file.size}:${pending.file.lastModified}`;
          storyboardDecisionForFileRef.current = fileKey;
          setSourceMode('storyboard');
          void runAnalysis(pending.file, pending.path, pending.settingsOverride, {
            sourceMode: 'storyboard',
            extractedText: pending.text,
          });
        }}
        onSecondary={() => {
          const pending = pendingStoryboardAnalysisRef.current;
          pendingStoryboardAnalysisRef.current = null;
          setStoryboardConfirmOpen(false);
          if (!pending) return;
          const fileKey = `${pending.file.name}:${pending.file.size}:${pending.file.lastModified}`;
          storyboardDecisionForFileRef.current = fileKey;
          setSourceMode('raw');
          void runAnalysis(pending.file, pending.path, pending.settingsOverride, {
            sourceMode: 'raw',
            extractedText: pending.text,
          });
        }}
        onCancel={() => {
          pendingStoryboardAnalysisRef.current = null;
          setStoryboardConfirmOpen(false);
          setIsAnalyzing(false);
          setAnalyzeError(null);
          setUploadedFile(null);
          setExtractedFileText('');
          setSourceMode('raw');
          storyboardDecisionForFileRef.current = null;
          setProgress(0);
          clearColdStartCountdown();
        }}
      />

      <ConfirmDialog
        open={!!qcAudioConfirm}
        title="Regenerate spoken audio?"
        body={
          qcAudioConfirm
            ? `These QA fixes change the narration script on ${qcAudioConfirm.slideIds.length} slide${qcAudioConfirm.slideIds.length === 1 ? '' : 's'}. Spoken audio will be rebuilt so it matches the new wording.`
            : ''
        }
        primaryLabel="Apply and regenerate audio"
        cancelLabel="Cancel"
        onPrimary={() => {
          const pending = qcAudioConfirm;
          setQcAudioConfirm(null);
          if (pending) void applyQcConfirmedFixes(pending.ids, pending.options, pending.slideIds);
        }}
        onCancel={() => setQcAudioConfirm(null)}
      />

      <ConfirmDialog
        open={regenConfirmOpen}
        title="Regenerate this slide?"
        body="This rebuilds on-screen text, the narration script, and the spoken audio for this slide only. Other slides are not changed. You can still edit the new text afterward."
        primaryLabel="Regenerate slide"
        cancelLabel="Cancel"
        busy={isRegenSlideRunning}
        onPrimary={() => {
          const run = pendingSlideRegenRef.current;
          pendingSlideRegenRef.current = null;
          setRegenConfirmOpen(false);
          void run?.();
        }}
        onCancel={() => {
          if (isRegenSlideRunning) return;
          pendingSlideRegenRef.current = null;
          setRegenConfirmOpen(false);
        }}
      />

      <ConfirmDialog
        open={leavePreviewOpen}
        title="Leave course development?"
        body="Drafts are not autosaved. Leave only if you already saved, or you may lose edits on this course."
        primaryLabel="Leave"
        cancelLabel="Stay"
        onPrimary={() => {
          setLeavePreviewOpen(false);
          const fn = leavePreviewConfirmRef.current;
          leavePreviewConfirmRef.current = null;
          fn?.();
        }}
        onCancel={() => {
          setLeavePreviewOpen(false);
          leavePreviewConfirmRef.current = null;
        }}
      />

      <GenerateImagesDialog
        open={imagePickOpen}
        mode="pick"
        groups={imagePickGroups}
        selectedSlideIds={imageSelectedSlideIds}
        onToggleSlide={(slideId) => {
          setImageSelectedSlideIds(prev => (
            prev.includes(slideId) ? prev.filter(id => id !== slideId) : [...prev, slideId]
          ));
        }}
        onToggleAll={(on) => {
          setImageSelectedSlideIds(on ? imagePickGroups.map(g => g.slideId) : []);
          if (imagePickCoverMissing) setImageCoverSelected(on);
        }}
        coverOption={imagePickCoverMissing ? { selected: imageCoverSelected } : null}
        onToggleCover={() => setImageCoverSelected(v => !v)}
        selectedPictureCount={
          imagePickJobs.filter(j => imageSelectedSlideIds.includes(j.slideId)).length
          + (imagePickCoverMissing && imageCoverSelected ? 1 : 0)
        }
        onPrimary={confirmGenerateImagesFromPicker}
        onCancel={() => setImagePickOpen(false)}
      />

      <GenerateImagesDialog
        open={stopJobKind === 'images'}
        mode="stop"
        groups={imageRunGroups}
        selectedSlideIds={imageRunGroups.map(g => g.slideId)}
        onToggleSlide={() => {}}
        onToggleAll={() => {}}
        coverOption={imageRunCover ? { selected: true, status: imageJobStatus.cover } : null}
        jobStatus={imageJobStatus}
        selectedPictureCount={imageRunGroups.reduce((n, g) => n + g.jobs.length, 0) + (imageRunCover ? 1 : 0)}
        onPrimary={() => {
          imageGenTokenRef.current += 1;
          setImageProgress(prev => ({
            ...prev,
            stopping: true,
            isRunning: true,
          }));
          setImageJobStatus(prev => {
            const next = { ...prev };
            for (const [key, status] of Object.entries(next)) {
              if (status === 'pending') next[key] = 'skipped';
            }
            return next;
          });
          setStopJobKind(null);
        }}
        onCancel={() => setStopJobKind(null)}
      />

      <ConfirmDialog
        open={stopJobKind === 'audio'}
        title="Stop generating narration?"
        body="Audio already recorded will stay. No further narration will be generated."
        primaryLabel="Stop"
        cancelLabel="Keep going"
        onPrimary={() => {
          cancelTTS();
          setStopJobKind(null);
        }}
        onCancel={() => setStopJobKind(null)}
      />

      </main>
    </div>
  );
}


// Extracted to avoid React Hook Rules Violation for conditional rendering in preview modal
function MultipleAnswersPreviewDemo() {
  const maOpts = ['Rabbit', 'Dog', 'Cat', 'Apple'];
  const correctSet = [0, 1, 2];
  const [maSelected, setMaSelected] = React.useState<number[]>([]);
  const [maSubmitted, setMaSubmitted] = React.useState(false);
  const isAllCorrect = maSubmitted && maSelected.length === 3 && maSelected.every(i => correctSet.includes(i));

  return (
    <div className="space-y-3 max-w-lg w-full mx-auto">
      <p className="text-slate-900 font-bold text-lg mb-1">Which of the following are animals?</p>
      <p className="text-indigo-600 text-xs font-bold uppercase tracking-wider mb-3">Select all correct answers</p>
      {maOpts.map((opt, i) => {
        const isSelected = maSelected.includes(i);
        const isCorrect = correctSet.includes(i);
        let cls = 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-700';
        if (maSubmitted) {
          if (isCorrect && isSelected) cls = 'border-emerald-500 bg-emerald-50 text-emerald-800';
          else if (isCorrect) cls = 'border-emerald-400/60 text-emerald-700 border-dashed bg-transparent';
          else if (isSelected) cls = 'border-red-400 bg-red-50 text-red-700';
        } else if (isSelected) cls = 'border-indigo-500 bg-indigo-50 text-indigo-800';
        return (
          <div key={i} onClick={() => !maSubmitted && setMaSelected(s => s.includes(i) ? s.filter(x => x !== i) : [...s, i])}
            className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${cls}`}>
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-slate-300'}`}>
              {isSelected && <div className="w-2.5 h-2.5 bg-white rounded-sm" />}
            </div>
            <span className="text-sm font-medium">{opt}</span>
            {maSubmitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-auto shrink-0" />}
          </div>
        );
      })}
      {!maSubmitted ? (
        <button onClick={() => setMaSubmitted(true)} disabled={maSelected.length === 0}
          className="mt-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold rounded-xl text-sm transition-all">
          Submit Answers
        </button>
      ) : (
        <div className={`mt-2 p-3 rounded-xl font-bold text-sm flex items-center gap-2 ${isAllCorrect ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
          {isAllCorrect ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {isAllCorrect ? 'Correct! Rabbit, Dog, and Cat are animals.' : 'Not quite — only Rabbit, Dog, and Cat are animals.'}
        </div>
      )}
    </div>
  );
}



