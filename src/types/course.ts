export interface TerminalObjectiveGroup {
  terminalObjective: string;
  enablingObjectives: string[];
}

export interface CourseOutline {
  title: string;
  /** Author typed this cover title in Edit Slide — skip shorten/lead-in rewrite. */
  titleIsAuthored?: boolean;
  /** Course Introduction title: left (default), center, or right. */
  coverTitleAlign?: 'left' | 'center' | 'right';
  description: string;
  learningObjectives: (string | TerminalObjectiveGroup)[];
  modules: Module[];
  settings?: CourseSettings;
  visualTheme?: string;
  imageMode?: string;
  imagePlaceholders?: boolean;
  examConfig?: ExamConfig;
  navigationMode?: NavigationMode;
  /** Persisted Main Menu still from the theme archive (or an author crop/upload). */
  hubImage?: string;
  hubPanelHidden?: boolean;
  hubFloatingMedia?: FloatingImage[];
}

export interface CourseSettings {
  voiceOverEnabled: boolean;
  soundEffectsEnabled: boolean;
  theme: 'light' | 'dark' | 'unified';
  pathway?: 'corporate' | 'game';
}

export interface LearningObjective {
  audience: string;
  behavior: string;
  condition: string;
  degree?: string;
}

export interface Module {
  id: string;
  title: string;
  slides: Slide[];
}

export type SlideType = 
  | 'title'
  | 'content' 
  | 'key-takeaways'
  | 'summary'
  | 'quiz' 
  | 'interaction' 
  | 'intro' 
  | 'outro' 
  | 'accordion' 
  | 'flashcards' 
  | 'timeline' 
  | 'sorting' 
  | 'matching'
  | 'hotspot'
  | 'game-template'
  | 'exam-intro'
  | 'mastery-exam'
  | 'exam-results'
  | 'scenario'
  | 'diagram'
  // Virtual / synthetic slide types (cast via `as any` in JSX, listed here for type safety)
  | 'cover'
  | 'module-cover'
  | 'module-overview'
  | 'course-objectives'
  | 'player-tour'
  | 'closing'
  | 'multiple-answers'
  | 'wheel-diagram'
  | 'tabbed-horizontal'
  | 'tabbed-vertical'
  | 'folder-explorer'
  | 'carousel-panel'
  | 'click-reveal'
  | 'choice-cards';

export interface FloatingImage {
  id: string;
  url: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /**
   * When set on a tabbed slide, the image only appears while that tab is active.
   * null/undefined = slide-level (visible on every tab / intro).
   */
  tabId?: string | null;
  /** Defaults to image. Video floats use native controls unless trimmed. */
  kind?: 'image' | 'video';
  /** Inclusive start (seconds) when the author trimmed the clip. */
  clipStart?: number;
  /** Exclusive end (seconds) when the author trimmed the clip. */
  clipEnd?: number;
}

export interface Slide {
  id: string;
  title: string;
  type: SlideType;
  /** 0-based enabling objective this teaching slide covers within its module */
  enablingIndex?: number;
  content: string;
  narration?: string;
  mediaPrompt?: string;
  mediaUrl?: string | null;
  floatingMedia?: FloatingImage[];
  imagePlaceholder?: boolean;
  /** AI-generated banner image data URL for title/cover slides */
  coverImage?: string;
  /** Optional full-bleed photo behind the slide canvas */
  backgroundImage?: string;
  /** Dark overlay so on-screen text and interaction wells stay readable */
  backgroundDim?: boolean;
  /** Solid card behind title and on-screen text (default on when a backdrop is set) */
  backgroundPanel?: boolean;
  voiceOverText?: string;
  voiceOverUrl?: string;
  interactions?: Interaction[];
  data?: any; // For complex interaction data
}

export interface AccordionItem {
  id: string;
  title: string;
  content: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface TimelineEvent {
  id: string;
  year: string;
  title: string;
  content: string;
}

export interface SortableItem {
  id: string;
  content: string;
}

export interface MatchItem {
  id: string;
  content: string;
  matchId: string;
}

export interface MatchTarget {
  id: string;
  content: string;
}

export interface DraggableItem {
  id: string;
  content: string;
}

export interface DropTarget {
  id: string;
  accepts: string[];
  label: string;
}


export interface Interaction {
  type: 'choice'  | 'hotspot';
  question: string;
  options: string[];
  correctAnswer: string | number;
  feedback: string;
  // Extended interaction data for complex types (cards, tabs, items etc.)
  [key: string]: any;
}

// ─── Mastery Quiz + Navigation ────────────────────────────────────────────────

export type ExamPresentationMode = 'one-at-a-time' | 'scroll-all';
export type NavigationMode = 'free' | 'linear' | 'restricted' | 'hub';

export interface ExamQuestion {
  id: string;
  type: 'mc' | 'ma' | 'tf';
  question: string;
  /** TF always uses ['True', 'False'] */
  options: string[];
  /** Index (MC/TF) or indices array (MA) */
  correctAnswer: number | number[];
  explanation?: string;
  moduleIndex?: number;
}

export type ExamQuestionType = 'mc' | 'ma' | 'tf' | 'sorting' | 'matching' | 'drop-targets';

export interface ExamConfig {
  enabled: boolean;
  passingScore: number;                     // 0-100, default 70
  questionMode: 'total' | 'per-module';
  questionCount: number;
  allowRetake: boolean;
  /** Mastery Quiz question/activity types */
  questionTypes: ExamQuestionType[];
  presentationMode: ExamPresentationMode;   // default 'one-at-a-time'
  /** Question map card. Default on for both presentation modes. */
  showQuestionMap?: boolean;
  /** How many in-module Knowledge Checks to generate */
  knowledgeCheckMode?: 'total' | 'per-module';
  knowledgeCheckCount?: number;
  /** In-module Knowledge Check question/activity types */
  knowledgeCheckQuestionTypes?: ExamQuestionType[];
}

/** When Linear/Restricted: require exploring interactions before Next */
export type RequireInteractionsComplete = boolean;

export interface ExamSessionState {
  questions: ExamQuestion[];
  answers: Record<string, number | number[] | null>;
  currentQuestionIdx: number;
  submitted: boolean;
  score: number | null;
  passed: boolean | null;
}
