export interface User {
  uid: string;
  email: string;
  photoURL?: string;
  displayName: string;
  dailyGoal: number;
  streakDays: number;
  lastStudyDate: string | null;
  createdAt?: string | null;
}

export interface LessonSummary {
  id: number;
  level: number;
  slug: string;
  order: number;
  unit: string;
  title: string;
  titleZh: string;
  description: string;
  topics: string[];
  vocabCount: number;
  grammarCount: number;
  writingCharCount: number;
  progress?: {
    vocabMastered: number;
    vocabLearning: number;
    grammarMastered: number;
    charsMastered: number;
    completionPercent: number;
  };
}

export interface VocabItem {
  id: string;
  no: number;
  hanzi: string;
  hanziOfficial?: string;
  traditional: string;
  pinyin: string;
  pinyinNumbered: string;
  level: number;
  pos: string;
  posEn?: string[];
  vi: string;
  en: string;
  exampleZh: string;
  examplePinyin: string;
  exampleEn: string;
  exampleCloze: string;
  hsk2Level: number | null;
  change: 'new' | 'same' | 'level_up' | 'level_down' | string;
  topicTags?: string[];
  register?: string;
  tonePattern?: string;
  toneSandhiSurface?: string;
  hasNeutralTone?: boolean;
  hasErhua?: boolean;
  chars?: string[];
  lessonId: number | null;
  status: 'new' | 'learning' | 'mastered';
  repetitions?: number;
  intervalDays?: number;
  lapses?: number;
  nextReviewAt?: string | null;
  bookmarked: boolean;
}

export interface GrammarExample {
  zh: string;
  pinyin: string;
  en: string;
}

export interface GrammarExercise {
  prompt: string;
  options: string[];
  answer: string;
  explanation_vi: string;
}

export interface GrammarPoint {
  id: string;
  code: string;
  order: number;
  level: number;
  lessonId: number | null;
  category: string;
  title: string;
  titleRaw: string;
  formula: string;
  explanationVi: string;
  tipsVi: string;
  rawPdfNotes?: string;
  examples: GrammarExample[];
  exercise: GrammarExercise | null;
  status: 'new' | 'studying' | 'mastered';
  notes: string;
  bookmarked: boolean;
}

export interface CharRelatedWord {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  level: number;
}

export interface HanziChar {
  char: string;
  pinyin: string[];
  charLevel: number;
  writingLevel: number | null;
  radical: string;
  strokeCount: number;
  words: CharRelatedWord[];
  lessonId: number | null;
  practicedCount: number;
  quizPassed: boolean;
  mastered: boolean;
  bookmarked: boolean;
}

export interface FlashcardItem {
  id: string;
  no: number;
  hanzi: string;
  traditional: string;
  pinyin: string;
  pinyinNumbered: string;
  level: number;
  pos: string;
  vi: string;
  en: string;
  exampleZh: string;
  examplePinyin: string;
  exampleEn: string;
  exampleCloze: string;
  tonePattern: string;
  lessonId: number | null;
  change: string;
  srs: {
    status: string;
    repetitions: number;
    intervalDays: number;
    easeFactor: number;
    lapses: number;
    nextReviewAt: string | null;
  };
}

export interface QuizOption {
  value: string;
  label: string;
  sublabel?: string;
}

export interface QuizQuestion {
  qid: string;
  type: 'vocab' | 'cloze' | 'listening' | 'grammar' | 'reorder';
  section: string;
  vocabId?: string;
  grammarId?: string;
  grammarCode?: string;
  prompt: string;
  promptPinyin?: string;
  promptSub?: string;
  audioText?: string;
  hidePromptText?: boolean;
  options?: QuizOption[];
  tokens?: string[];
  answer: string;
  answerChunks?: string[];
  explanation: string;
}

export interface LevelProgressSummary {
  level: number;
  lessonsTotal: number;
  vocabTotal: number;
  vocabNewIn30: number;
  grammarTotal: number;
  charsReadTotal: number;
  writingCharsTotal: number;
  charsTarget: number;
  vocabMastered: number;
  vocabLearning: number;
  grammarMastered: number;
  charsMastered: number;
  completionPercent: number;
}

export interface OverviewData {
  authenticated: boolean;
  selectedLevel: number;
  byLevel: LevelProgressSummary[];
  totals: {
    vocabTotal: number;
    vocabLevel: number;
    vocabLevelNewIn30: number;
    vocabLevel3: number;
    vocabNewIn30: number;
    grammarTotal: number;
    grammarLevel: number;
    grammarLevel3: number;
    charsTotal: number;
    charsReadLevel: number;
    writingCharsLevel: number;
    charsTargetLevel: number;
    writingCharsTotal: number;
    writingCharsLevel3: number;
    lessonsTotal: number;
    lessonsLevel: number;
  };
  progress: {
    vocabMastered: number;
    vocabLearning: number;
    vocabMasteredL3: number;
    vocabLearningL3: number;
    vocabMasteredAll: number;
    grammarMastered: number;
    grammarMasteredL3: number;
    grammarMasteredAll: number;
    charsMastered: number;
    charsMasteredL3: number;
    charsMasteredAll: number;
    dueFlashcards: number;
    bookmarksCount: number;
    todayActions: number;
    dailyGoal: number;
    streakDays: number;
  };
  heatmap: Array<{ date: string; actions: number; reviews: number; quizzes: number }>;
  recommendedLesson: {
    id: number;
    level: number;
    slug: string;
    order: number;
    unit: string;
    title: string;
    titleZh: string;
    description: string;
    vocabCount: number;
    grammarCount: number;
    writingCharCount: number;
    masteredVocab: number;
  } | null;
  recentAttempts: Array<{
    id: string;
    mode: string;
    level: number;
    lesson_id: number | null;
    total_questions: number;
    correct_count: number;
    score_percent: number;
    duration_seconds: number;
    created_at: string;
  }>;
}
