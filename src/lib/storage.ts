import type {
  AiProvider,
  AiSettings,
  Document,
  DocumentCategory,
  DocumentFileType,
  DocumentSourceType,
  ReaderLayoutSettings,
  ReaderNote,
  SentenceNote,
  StepwiseModuleStatus,
  WordContext,
  Settings,
  TermAnnotation,
  WordEntry,
  WritingPracticeReview,
} from '../types';
import { computeDocumentStats } from './articleStats';

/** 简单的 djb2 哈希算法，用于内容去重 */
function computeContentHash(content: string): string {
  let hash = 5381;
  const normalized = content.replace(/\s+/g, ' ').trim().toLowerCase();
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 33) ^ normalized.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

import { sanitizeAnalysisContent } from './analysisSanitizer';
import { clearImportedDictionary, readImportedDictionary, saveImportedDictionary } from './dictionary/importedDictionary';
import type { DictionaryEntry } from './dictionary/types';
import { getVocabularyPatchFromLocalDictionary, getVocabularyPatchFromLocalDictionaryAsync } from './localDictionary';
import {
  analysisPurposeToLegacyMode,
  legacyDetailLevelToOutputDepth,
  legacyModeToAnalysisPurpose,
  outputDepthToLegacyDetailLevel,
} from './readingModeCompat';

const STORAGE_KEYS = {
  articles: 'deepread.articles',
  vocabulary: 'deepread.vocabulary',
  currentArticleId: 'deepread.currentArticleId',
  openaiApiKey: 'deepread.openaiApiKey',
  aiSettings: 'deepread.aiSettings',
  sentenceNotes: 'deepread.sentenceNotes',
  readerNotes: 'deepread.readerNotes',
  termAnnotations: 'deepread.termAnnotations',
  writingPracticeReviews: 'deepread.writingPracticeReviews',
  readerSettings: 'deepread.readerSettings',
  readerLayout: 'deepread.readerLayout',
  closeReadingConfirmations: 'deepread.closeReadingConfirmations',
} as const;

type CloseReadingConfirmations = {
  detailedConfirmed: boolean;
};

const DEFAULT_READER_SETTINGS: Settings = {
  fontSize: 'medium',
  lineHeight: 'comfortable',
  theme: 'auto',
  globalFontSize: 'medium',
  interfaceDensity: 'comfortable',
  pageMargin: 'normal',
  closeReadingDefaultCollapsed: true,
  translationMode: 'ai',
  analysisPurpose: 'comprehension',
  outputDepth: 'deep',
  closeReadingDetailLevel: 'detailed',
  closeReadingMode: 'close_reading',
  wordsPerPage: 20,
  autoPronounceOnLookup: true,
  speechVoiceLang: 'default',
};

const DEFAULT_READER_LAYOUT: ReaderLayoutSettings = {
  leftWidth: 256,
  rightWidth: 420,
};
const READER_RIGHT_PANEL_MIN_WIDTH = 340;
const getReaderRightPanelMaxWidth = () => {
  if (typeof window === 'undefined') {
    return 960;
  }

  return Math.max(READER_RIGHT_PANEL_MIN_WIDTH, Math.floor(window.innerWidth * 0.5));
};

export const DEFAULT_AI_SETTINGS: Record<AiProvider, AiSettings> = {
  openai: {
    provider: 'openai',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  deepseek: {
    provider: 'deepseek',
    apiKey: '',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  glm: {
    provider: 'glm',
    apiKey: '',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4-flash',
  },
  custom: {
    provider: 'custom',
    apiKey: '',
    baseUrl: '',
    model: '',
  },
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function readArray<T>(key: string): T[] {
  const value = readJson<unknown>(key, []);
  return Array.isArray(value) ? (value as T[]) : [];
}

function isAiProvider(value: unknown): value is AiProvider {
  return value === 'openai' || value === 'deepseek' || value === 'glm' || value === 'custom';
}

function normalizeLegacyCategory(value: unknown): DocumentCategory | undefined {
  if (value === 'IELTS' || value === 'ielts') {
    return 'ielts';
  }

  if (value === 'article' || value === 'novel' || value === 'academic' || value === 'custom') {
    return value;
  }

  return undefined;
}

function normalizeSourceType(value: unknown): DocumentSourceType {
  if (value === 'sample' || value === 'pasted' || value === 'imported' || value === 'manual') {
    return value;
  }

  return 'manual';
}

function normalizeFileType(value: unknown): DocumentFileType {
  if (value === 'markdown') {
    return 'markdown';
  }

  return 'text';
}

/** Shared title sanitization used by both sidebar and Reader heading. */
function isTitleBodyText(title: string, content?: string): boolean {
  const cleaned = title.trim();
  if (!cleaned) return false;
  if (cleaned.includes('\n')) return true;
  const wordCount = cleaned.split(/\s+/).length;
  const hasSentenceEnder = /[.!?…]$/.test(cleaned);
  const clauseCount = (cleaned.match(/[,;:—]/g) ?? []).length;
  // Sentence-ending punctuation + reasonably long
  if (hasSentenceEnder && cleaned.length > 40) return true;
  // Multiple clauses and long
  if (clauseCount >= 2 && wordCount > 10) return true;
  // Many function words + long — likely a sentence, not a title
  if (wordCount > 8 && cleaned.length > 60) return true;
  if (wordCount > 12) return true;
  if (cleaned.length > 200) return true;
  // Cross-check: title appears verbatim at start of content
  if (content && content.trimStart().toLowerCase().startsWith(cleaned.toLowerCase())) return true;
  return false;
}

/** Unified display title: used by sidebar and Reader heading.
 *  Falls back through originalTitle -> first line of content -> 'Untitled Article'. */
export function getDocumentDisplayTitle(doc: { title?: string; originalTitle?: string; content?: string }): string {
  const title = (doc.title ?? '').trim();
  const originalTitle = (doc.originalTitle ?? '').trim();
  const content = doc.content ?? '';

  // Clean title: use it directly
  if (title && !isTitleBodyText(title, content)) return title;

  // Title is contaminated — try originalTitle
  if (originalTitle && !isTitleBodyText(originalTitle, content)) return originalTitle;

  // Both contaminated — try to extract a short title from originalTitle
  if (originalTitle && originalTitle.length <= 80) return originalTitle;

  // Last resort: try first line of content (if short enough)
  const firstLine = content.trimStart().split(/\n/)[0]?.trim() ?? '';
  if (firstLine && !isTitleBodyText(firstLine) && firstLine.length <= 80) return firstLine;

  return 'Untitled Article';
}

/** Detect and fix titles that are actually body text (first sentence contamination). */
function repairDocumentTitle(title: string | undefined, content: string): string {
  if (!title) return 'Untitled Article';
  const contentStart = content.trimStart().replace(/\s+/g, ' ').slice(0, 50);
  const titlePrefix = title.replace(/\s+/g, ' ').slice(0, 30);
  // Title too long and content starts with (or is very similar to) title → contamination
  if (title.length > 40 && contentStart.includes(titlePrefix)) return 'Untitled Article';
  if (title.length > 80 && content.trimStart().startsWith(title.slice(0, 40))) return 'Untitled Article';
  // Title has sentence-ending punctuation and is suspiciously long → body text
  if (/[.!?…]$/.test(title) && title.length > 40) return 'Untitled Article';
  // Title appears verbatim at start of content → clear contamination
  if (title.length > 30 && content.trimStart().startsWith(title)) return 'Untitled Article';
  // Title has multiple clauses and is very long → body text
  const clauseCount = (title.match(/[,;:—]/g) ?? []).length;
  const wordCount = title.split(/\s+/).length;
  if (clauseCount >= 2 && wordCount > 10) return 'Untitled Article';
  if (wordCount > 15) return 'Untitled Article';
  return title;
}

function normalizeDocument(article: Partial<Document>): Document {
  const content = article.content ?? '';
  const stats = computeDocumentStats(content);
  const compactPreview = content.replace(/\s+/g, ' ').trim();
  const autoPreview = compactPreview.length > 160 ? `${compactPreview.slice(0, 160)}...` : compactPreview;
  const preview = article.preview && article.preview.trim().length > 0 ? article.preview : autoPreview;

  const paragraphs =
    Array.isArray(article.paragraphs) && article.paragraphs.filter(Boolean).length > 0
      ? article.paragraphs.map((paragraph) => String(paragraph).trim()).filter(Boolean)
      : undefined;

  const category = normalizeLegacyCategory(article.category) ?? 'article';
  const tags = Array.isArray(article.tags) ? article.tags.map((tag) => String(tag).trim()).filter(Boolean) : [];
  const sourceType = normalizeSourceType(article.sourceType);
  const fileType = normalizeFileType(article.fileType);

  const wordCount = typeof article.wordCount === 'number' && !Number.isNaN(article.wordCount) ? article.wordCount : stats.wordCount;
  const sentenceCount =
    typeof article.sentenceCount === 'number' && !Number.isNaN(article.sentenceCount) ? article.sentenceCount : stats.sentenceCount;
  const paragraphCount =
    typeof article.paragraphCount === 'number' && !Number.isNaN(article.paragraphCount) ? article.paragraphCount : stats.paragraphCount;

  const readingProgressRaw = article.readingProgress;
  const readingProgress =
    typeof readingProgressRaw === 'number' && !Number.isNaN(readingProgressRaw)
      ? Math.min(100, Math.max(0, Math.round(readingProgressRaw)))
      : undefined;

  const readingTimeRaw = article.readingTimeMinutes;
  const readingTimeMinutes =
    typeof readingTimeRaw === 'number' && !Number.isNaN(readingTimeRaw) ? Math.max(0, Math.round(readingTimeRaw)) : undefined;

  return {
    id: article.id ?? `article_${Date.now()}`,
    title: repairDocumentTitle(article.title?.trim(), content),
    originalTitle: article.originalTitle ?? article.title?.trim() ?? undefined,
    author: article.author,
    source: article.source,
    preview,
    content,
    category,
    paragraphs,
    wordCount,
    sentenceCount,
    paragraphCount,
    sourceType,
    fileType,
    tags: tags.length > 0 ? tags : undefined,
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    lastOpenedAt: article.lastOpenedAt,
    lastReadSentenceId: article.lastReadSentenceId,
    lastReadParagraphIndex:
      typeof article.lastReadParagraphIndex === 'number' && !Number.isNaN(article.lastReadParagraphIndex)
        ? article.lastReadParagraphIndex
        : undefined,
    readingProgress,
    readingTimeMinutes,
    contentHash: article.contentHash ?? computeContentHash(content),
  };
}

function normalizeWordEntry(entry: Partial<WordEntry>): WordEntry {
  const status =
    entry.status === 'mastered' ||
    entry.status === 'learning' ||
    entry.status === 'needs_review' ||
    entry.status === 'ignored' ||
    entry.status === 'new'
      ? entry.status
      : 'learning';

  const dictionaryPatch = getVocabularyPatchFromLocalDictionary(entry.word ?? '');
  const arrayOrPatch = <T,>(current: T[] | undefined, patch: T[] | undefined): T[] | undefined => {
    if (Array.isArray(current)) {
      return current;
    }
    return patch;
  };

  return {
    ...dictionaryPatch,
    ...entry,
    id: entry.id ?? `word_${Date.now()}`,
    word: entry.word ?? '',
    lemma: entry.lemma ?? dictionaryPatch.lemma,
    pronunciation: entry.pronunciation ?? dictionaryPatch.pronunciation ?? entry.phonetic,
    phonetic: entry.phonetic ?? dictionaryPatch.phonetic ?? entry.pronunciation,
    audioUrl: entry.audioUrl ?? dictionaryPatch.audioUrl,
    partOfSpeech: entry.partOfSpeech ?? dictionaryPatch.partOfSpeech,
    meaningCn: entry.meaningCn ?? dictionaryPatch.meaningCn,
    meaningEn: entry.meaningEn ?? dictionaryPatch.meaningEn,
    definitions: arrayOrPatch(entry.definitions, dictionaryPatch.definitions),
    contextualHints: arrayOrPatch(entry.contextualHints, dictionaryPatch.contextualHints),
    definition: entry.definition ?? dictionaryPatch.definition ?? '',
    examples: Array.isArray(entry.examples) && entry.examples.length > 0 ? entry.examples : dictionaryPatch.examples ?? [],
    collocations: Array.isArray(entry.collocations) ? entry.collocations : dictionaryPatch.collocations,
    synonyms: Array.isArray(entry.synonyms) ? entry.synonyms : dictionaryPatch.synonyms,
    antonyms: arrayOrPatch(entry.antonyms, dictionaryPatch.antonyms),
    ieltsReplacements: arrayOrPatch(entry.ieltsReplacements, dictionaryPatch.ieltsReplacements),
    wordFamily: arrayOrPatch(entry.wordFamily, dictionaryPatch.wordFamily),
    level: entry.level ?? dictionaryPatch.level,
    dictionarySource: entry.dictionarySource ?? dictionaryPatch.dictionarySource,
    dictionaryLicense: entry.dictionaryLicense ?? dictionaryPatch.dictionaryLicense,
    dictionaryAttribution: entry.dictionaryAttribution ?? dictionaryPatch.dictionaryAttribution,
    tags: Array.isArray(entry.tags) ? entry.tags : dictionaryPatch.tags,
    difficulty: entry.difficulty ?? dictionaryPatch.difficulty ?? 'intermediate',
    addedAt: new Date(entry.addedAt ?? new Date().toISOString()),
    sourceArticleId: entry.sourceArticleId ?? entry.articleId,
    sourceSentence: entry.sourceSentence ?? entry.sourceText,
    selectedText: entry.selectedText ?? entry.word,
    reviewCount:
      typeof entry.reviewCount === 'number' && Number.isFinite(entry.reviewCount)
        ? Math.max(0, Math.round(entry.reviewCount))
        : undefined,
    reviewStreak:
      typeof entry.reviewStreak === 'number' && Number.isFinite(entry.reviewStreak)
        ? Math.max(0, Math.round(entry.reviewStreak))
        : undefined,
    lastReviewedAt: typeof entry.lastReviewedAt === 'string' ? entry.lastReviewedAt : undefined,
    nextReviewAt: typeof entry.nextReviewAt === 'string' ? entry.nextReviewAt : undefined,
    status,
  };
}

function isStepwiseModuleStatus(value: unknown): value is StepwiseModuleStatus {
  return value === 'idle' || value === 'loading' || value === 'success' || value === 'failed';
}

function normalizeStepwiseStatus(raw: unknown): SentenceNote['stepwiseStatus'] | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  return {
    sentenceStructure: isStepwiseModuleStatus(obj.sentenceStructure) ? obj.sentenceStructure : 'idle',
    senseCoreGrammar: isStepwiseModuleStatus(obj.senseCoreGrammar) ? obj.senseCoreGrammar : 'idle',
    ieltsSynonym: isStepwiseModuleStatus(obj.ieltsSynonym) ? obj.ieltsSynonym : 'idle',
    writingTransferPractice: isStepwiseModuleStatus(obj.writingTransferPractice) ? obj.writingTransferPractice : 'idle',
  };
}

function normalizeSentenceNote(note: Partial<SentenceNote>): SentenceNote {
  const status =
    note.status === 'mastered' ||
    note.status === 'learning' ||
    note.status === 'needs_review' ||
    note.status === 'ignored' ||
    note.status === 'new'
      ? note.status
      : 'learning';

  const rawAnalysis = note.analysis ?? '';
  const analysis = rawAnalysis ? sanitizeAnalysisContent(rawAnalysis) : '';

  return {
    ...note,
    id: note.id ?? `sentence_${Date.now()}`,
    sentenceId: note.sentenceId,
    sentence: note.sentence ?? '',
    analysis,
    analysisDetailLevel:
      note.analysisDetailLevel === 'concise' ||
      note.analysisDetailLevel === 'standard' ||
      note.analysisDetailLevel === 'detailed' ||
      note.analysisDetailLevel === 'exam'
        ? note.analysisDetailLevel
        : undefined,
    analysisMode:
      note.analysisMode === 'close_reading' ||
      note.analysisMode === 'deep_sentence' ||
      note.analysisMode === 'ielts_reading' ||
      note.analysisMode === 'writing_transfer' ||
      note.analysisMode === 'ielts_reading_writing_coach'
        ? note.analysisMode
        : undefined,
    analysisPurpose:
      note.analysisPurpose === 'comprehension' ||
      note.analysisPurpose === 'grammar' ||
      note.analysisPurpose === 'ielts_reading' ||
      note.analysisPurpose === 'writing_transfer' ||
      note.analysisPurpose === 'ielts_reading_writing_coach' ||
      note.analysisPurpose === 'custom_note'
        ? note.analysisPurpose
        : undefined,
    outputDepth:
      note.outputDepth === 'quick' ||
      note.outputDepth === 'standard' ||
      note.outputDepth === 'deep' ||
      note.outputDepth === 'full' ||
      note.outputDepth === 'stepwise'
        ? note.outputDepth
        : undefined,
    analysisVersion: typeof note.analysisVersion === 'string' ? note.analysisVersion : undefined,
    analysisGeneratedAt: note.analysisGeneratedAt,
    analysisEditedAt: note.analysisEditedAt,
    analysisEditedManually: note.analysisEditedManually === true,
    analysisModel: note.analysisModel,
    analysisProvider: note.analysisProvider,
    sentenceStructure: note.sentenceStructure,
    sentenceStructureStatus:
      note.sentenceStructureStatus === 'loading' ||
      note.sentenceStructureStatus === 'success' ||
      note.sentenceStructureStatus === 'failed' ||
      note.sentenceStructureStatus === 'idle'
        ? note.sentenceStructureStatus
        : note.sentenceStructure
          ? 'success'
          : undefined,
    sentenceStructureError: typeof note.sentenceStructureError === 'string' ? note.sentenceStructureError : undefined,
    stepwiseSections: note.stepwiseSections && typeof note.stepwiseSections === 'object' ? note.stepwiseSections : undefined,
    stepwiseStatus: normalizeStepwiseStatus(note.stepwiseStatus),
    stepwiseErrors: note.stepwiseErrors && typeof note.stepwiseErrors === 'object' ? note.stepwiseErrors as SentenceNote['stepwiseErrors'] : undefined,
    sourceArticleId: note.sourceArticleId ?? '',
    sourceArticleTitle: note.sourceArticleTitle ?? 'Unknown article',
    createdAt: note.createdAt ?? new Date().toISOString(),
    reviewCount:
      typeof note.reviewCount === 'number' && Number.isFinite(note.reviewCount)
        ? Math.max(0, Math.round(note.reviewCount))
        : undefined,
    reviewStreak:
      typeof note.reviewStreak === 'number' && Number.isFinite(note.reviewStreak)
        ? Math.max(0, Math.round(note.reviewStreak))
        : undefined,
    lastReviewedAt: typeof note.lastReviewedAt === 'string' ? note.lastReviewedAt : undefined,
    nextReviewAt: typeof note.nextReviewAt === 'string' ? note.nextReviewAt : undefined,
    tags: Array.isArray(note.tags) ? note.tags : [],
    status,
  };
}

function normalizeReaderNote(note: Partial<ReaderNote>): ReaderNote {
  const styleType: ReaderNote['styleType'] =
    note.styleType === 'note' || note.noteType === 'note' ? 'note'
    : note.styleType === 'highlight' || note.noteType === 'highlight' ? 'highlight'
    : 'bold';
  const text = note.selectedText ?? note.text ?? '';

  return {
    id: note.id ?? `reader_note_${Date.now()}`,
    articleId: note.articleId ?? '',
    sentenceId: note.sentenceId,
    text,
    selectedText: text,
    note: note.note ?? '',
    noteType: styleType,
    styleType,
    highlightColor: note.highlightColor,
    startOffset: typeof note.startOffset === 'number' ? note.startOffset : undefined,
    endOffset: typeof note.endOffset === 'number' ? note.endOffset : undefined,
    createdAt: note.createdAt ?? new Date().toISOString(),
    updatedAt: note.updatedAt,
  };
}

function normalizeTermAnnotation(annotation: Partial<TermAnnotation>): TermAnnotation {
  const selectedText = annotation.selectedText ?? '';
  const now = new Date().toISOString();

  return {
    id: annotation.id ?? `term_annotation_${Date.now()}`,
    sourceArticleId: annotation.sourceArticleId ?? '',
    sourceArticleTitle: annotation.sourceArticleTitle,
    sentenceId: annotation.sentenceId,
    sentence: annotation.sentence ?? '',
    selectedText,
    startOffset: typeof annotation.startOffset === 'number' ? annotation.startOffset : undefined,
    endOffset: typeof annotation.endOffset === 'number' ? annotation.endOffset : undefined,
    phonetic: annotation.phonetic,
    ipa: annotation.ipa,
    pronunciation: annotation.pronunciation,
    aiExplanation: annotation.aiExplanation ?? '',
    provider: annotation.provider,
    model: annotation.model,
    createdAt: annotation.createdAt ?? now,
    updatedAt: annotation.updatedAt,
  };
}

function normalizeWritingPracticeReview(review: Partial<WritingPracticeReview>): WritingPracticeReview {
  const now = new Date().toISOString();

  return {
    id: review.id ?? `writing_practice_${Date.now()}`,
    articleId: review.articleId,
    sentenceId: review.sentenceId,
    sectionTitle: review.sectionTitle ?? '轮到你仿写',
    prompt: review.prompt ?? '',
    userAnswer: review.userAnswer ?? '',
    review: review.review ?? '',
    provider: review.provider,
    model: review.model,
    createdAt: review.createdAt ?? now,
    updatedAt: review.updatedAt,
  };
}

function normalizeReaderSettings(settings: Partial<Settings> | null): Settings {
  const fontSize =
    settings?.fontSize === 'small' ||
    settings?.fontSize === 'large' ||
    settings?.fontSize === 'extraLarge'
      ? settings.fontSize
      : DEFAULT_READER_SETTINGS.fontSize;
  const lineHeight = settings?.lineHeight === 'spacious' ? 'spacious' : DEFAULT_READER_SETTINGS.lineHeight;
  const theme = settings?.theme === 'light' || settings?.theme === 'dark' || settings?.theme === 'auto' ? settings.theme : DEFAULT_READER_SETTINGS.theme;
  const translationMode = settings?.translationMode === 'local' ? 'local' : DEFAULT_READER_SETTINGS.translationMode;
  const closeReadingDetailLevel =
    settings?.closeReadingDetailLevel === 'concise' ||
    settings?.closeReadingDetailLevel === 'standard' ||
    settings?.closeReadingDetailLevel === 'detailed' ||
    settings?.closeReadingDetailLevel === 'exam'
      ? settings.closeReadingDetailLevel
      : DEFAULT_READER_SETTINGS.closeReadingDetailLevel;
  const closeReadingMode =
    settings?.closeReadingMode === 'deep_sentence' ||
    settings?.closeReadingMode === 'ielts_reading' ||
    settings?.closeReadingMode === 'writing_transfer' ||
    settings?.closeReadingMode === 'ielts_reading_writing_coach' ||
    settings?.closeReadingMode === 'close_reading'
      ? settings.closeReadingMode
      : DEFAULT_READER_SETTINGS.closeReadingMode;

  const analysisPurpose =
    settings?.analysisPurpose === 'comprehension' ||
    settings?.analysisPurpose === 'grammar' ||
    settings?.analysisPurpose === 'ielts_reading' ||
    settings?.analysisPurpose === 'writing_transfer' ||
    settings?.analysisPurpose === 'ielts_reading_writing_coach' ||
    settings?.analysisPurpose === 'custom_note'
      ? settings.analysisPurpose
      : legacyModeToAnalysisPurpose(closeReadingMode);

  const outputDepth =
    settings?.outputDepth === 'quick' ||
    settings?.outputDepth === 'standard' ||
    settings?.outputDepth === 'deep' ||
    settings?.outputDepth === 'full' ||
    settings?.outputDepth === 'stepwise'
      ? settings.outputDepth
      : legacyDetailLevelToOutputDepth(closeReadingDetailLevel);

  const syncedLegacyMode = analysisPurposeToLegacyMode(analysisPurpose);
  const syncedLegacyDetail = outputDepthToLegacyDetailLevel(outputDepth);

  const globalFontSize =
    settings?.globalFontSize === 'small' ||
    settings?.globalFontSize === 'medium' ||
    settings?.globalFontSize === 'large' ||
    settings?.globalFontSize === 'extraLarge'
      ? settings.globalFontSize
      : DEFAULT_READER_SETTINGS.globalFontSize;

  const interfaceDensity =
    settings?.interfaceDensity === 'comfortable' ||
    settings?.interfaceDensity === 'compact' ||
    settings?.interfaceDensity === 'spacious'
      ? settings.interfaceDensity
      : DEFAULT_READER_SETTINGS.interfaceDensity;

  const pageMargin =
    settings?.pageMargin === 'narrow' || settings?.pageMargin === 'wide'
      ? settings.pageMargin
      : DEFAULT_READER_SETTINGS.pageMargin;

  const closeReadingDefaultCollapsed =
    typeof settings?.closeReadingDefaultCollapsed === 'boolean'
      ? settings.closeReadingDefaultCollapsed
      : DEFAULT_READER_SETTINGS.closeReadingDefaultCollapsed;

  const autoPronounceOnLookup =
    typeof settings?.autoPronounceOnLookup === 'boolean'
      ? settings.autoPronounceOnLookup
      : DEFAULT_READER_SETTINGS.autoPronounceOnLookup;

  const speechVoiceLang =
    settings?.speechVoiceLang === 'en-US' || settings?.speechVoiceLang === 'en-GB' || settings?.speechVoiceLang === 'default'
      ? settings.speechVoiceLang
      : DEFAULT_READER_SETTINGS.speechVoiceLang;

  return {
    fontSize,
    lineHeight,
    theme,
    globalFontSize,
    interfaceDensity,
    pageMargin,
    closeReadingDefaultCollapsed,
    translationMode,
    analysisPurpose,
    outputDepth,
    closeReadingMode: syncedLegacyMode,
    closeReadingDetailLevel: syncedLegacyDetail,
    wordsPerPage: typeof settings?.wordsPerPage === 'number' ? settings.wordsPerPage : DEFAULT_READER_SETTINGS.wordsPerPage,
    autoPronounceOnLookup,
    speechVoiceLang,
  };
}

function normalizeReaderLayout(layout: Partial<ReaderLayoutSettings> | null): ReaderLayoutSettings {
  return {
    leftWidth: typeof layout?.leftWidth === 'number' ? Math.min(Math.max(layout.leftWidth, 200), 420) : DEFAULT_READER_LAYOUT.leftWidth,
    rightWidth: typeof layout?.rightWidth === 'number'
      ? Math.min(Math.max(layout.rightWidth, READER_RIGHT_PANEL_MIN_WIDTH), getReaderRightPanelMaxWidth())
      : DEFAULT_READER_LAYOUT.rightWidth,
  };
}

function normalizeAiSettings(settings: Partial<AiSettings> | null): AiSettings {
  const provider = isAiProvider(settings?.provider) ? settings.provider : 'openai';
  const defaults = DEFAULT_AI_SETTINGS[provider];

  return {
    provider,
    apiKey: settings?.apiKey ?? '',
    baseUrl: settings?.baseUrl ?? defaults.baseUrl,
    model: settings?.model ?? defaults.model,
  };
}

export const storage = {
  getArticles(): Document[] {
    return readArray<Partial<Document>>(STORAGE_KEYS.articles)
      .map(normalizeDocument)
      .filter((article) => article.content.trim().length > 0 || article.title !== 'Untitled article');
  },

  saveArticles(articles: Document[]): void {
    writeJson(STORAGE_KEYS.articles, articles);
  },

  updateArticleById(id: string, patch: Partial<Document>): Document | null {
    const articles = storage.getArticles();
    const index = articles.findIndex((article) => article.id === id);

    if (index === -1) {
      return null;
    }

    const merged: Document = {
      ...articles[index],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    const normalized = normalizeDocument(merged);
    const next = [...articles];
    next[index] = normalized;
    storage.saveArticles(next);
    return normalized;
  },

  /** 仅更新最近打开时间，不修改 updatedAt（避免干扰「最近添加」排序） */
  touchArticleLastOpened(id: string): void {
    const raw = readArray<Partial<Document>>(STORAGE_KEYS.articles);
    const index = raw.findIndex((article) => article.id === id);

    if (index === -1) {
      return;
    }

    const next = [...raw];
    next[index] = { ...next[index], lastOpenedAt: new Date().toISOString() };
    writeJson(STORAGE_KEYS.articles, next);
  },

  addArticle(article: Document): void {
    storage.saveArticles([normalizeDocument(article), ...storage.getArticles()]);
  },

  removeArticle(id: string): Document[] {
    const remainingArticles = storage.getArticles().filter((article) => article.id !== id);
    storage.saveArticles(remainingArticles);
    return remainingArticles;
  },

  initializeArticles(mockArticles: Document[]): Document[] {
    const hasStoredArticles = localStorage.getItem(STORAGE_KEYS.articles) !== null;
    const existingArticles = storage.getArticles();

    if (hasStoredArticles) {
      return existingArticles;
    }

    storage.saveArticles(mockArticles);
    return mockArticles;
  },

  getVocabulary(): WordEntry[] {
    return readArray<Partial<WordEntry>>(STORAGE_KEYS.vocabulary)
      .map(normalizeWordEntry)
      .filter((word) => word.word.trim().length > 0);
  },

  saveVocabulary(vocabulary: WordEntry[]): void {
    writeJson(STORAGE_KEYS.vocabulary, vocabulary);
  },

  async addWordEntry(params: {
    word: string;
    definition: string;
    articleId: string;
    sourceText: string;
    sourceSentenceId?: string;
    sourceArticleTitle?: string;
    contextualMeaning?: string;
    sourceType?: WordEntry['sourceType'];
    dictionaryProvider?: string;
    aiContextMetadata?: WordEntry['aiContextMetadata'];
  }): Promise<WordEntry> {
    const dictionaryPatch = await getVocabularyPatchFromLocalDictionaryAsync(params.word);
    const vocabulary = storage.getVocabulary();
    const normalizedWord = params.word.trim().toLowerCase();
    const isAiContext = params.sourceType === 'ai_context' || Boolean(params.contextualMeaning);

    // Build context object for this lookup/save
    const newContext: WordContext = {
      id: `ctx_${Date.now()}`,
      sourceType: isAiContext ? 'ai_context' : 'local_dictionary',
      articleId: params.articleId,
      sentenceId: params.sourceSentenceId,
      selectedText: params.word,
      sourceSentence: params.sourceText,
      aiContextExplanation: isAiContext ? params.contextualMeaning : undefined,
      aiContextMetadata: isAiContext ? params.aiContextMetadata : undefined,
      createdAt: new Date().toISOString(),
    };

    // Check for existing entry with same word
    const existingIdx = vocabulary.findIndex((w) => w.word.trim().toLowerCase() === normalizedWord);
    if (existingIdx >= 0) {
      const existing = vocabulary[existingIdx];
      const contexts = [...(existing.contexts ?? [])];

      // Check if a context with the same sentence already exists
      // Match by: same sentenceId AND same selectedText (case-insensitive)
      // Fallback for legacy entries without sentenceId: match by sourceSentence + selectedText
      const sameContextIdx = contexts.findIndex((c) => {
        const sameSentence = c.sentenceId === newContext.sentenceId || c.sourceSentence === newContext.sourceSentence;
        const sameText = c.selectedText.toLowerCase() === newContext.selectedText.toLowerCase();
        return sameSentence && sameText;
      });

      if (sameContextIdx >= 0) {
        // Update existing context (keep id/createdAt, and never erase AI content with a later local lookup).
        const previousContext = contexts[sameContextIdx];
        contexts[sameContextIdx] = {
          ...previousContext,
          ...newContext,
          id: previousContext.id,
          sourceType: isAiContext ? 'ai_context' : previousContext.sourceType,
          aiContextExplanation: isAiContext ? params.contextualMeaning : previousContext.aiContextExplanation,
          aiContextMetadata: isAiContext ? (params.aiContextMetadata ?? previousContext.aiContextMetadata) : previousContext.aiContextMetadata,
          createdAt: previousContext.createdAt,
          updatedAt: new Date().toISOString(),
        };
      } else {
        // Push new context — different sentence, keep both
        contexts.push(newContext);
      }

      const merged: WordEntry = {
        ...existing,
        ...dictionaryPatch,
        id: existing.id,
        word: existing.word,
        definition: dictionaryPatch.definition ?? (!isAiContext ? params.definition : existing.definition),
        contextualMeaning: isAiContext ? params.contextualMeaning : existing.contextualMeaning,
        aiExplanation: isAiContext ? params.contextualMeaning : existing.aiExplanation,
        sourceType: isAiContext ? 'ai_context' : (existing.sourceType || 'local_dictionary'),
        sourceText: params.sourceText || existing.sourceText,
        sourceSentence: params.sourceText || existing.sourceSentence,
        aiContextMetadata: isAiContext ? (params.aiContextMetadata ?? existing.aiContextMetadata) : existing.aiContextMetadata,
        dictionaryProvider: existing.dictionaryProvider || params.dictionaryProvider || dictionaryPatch.dictionaryProvider,
        contexts,
        updatedAt: new Date().toISOString(),
      };
      vocabulary[existingIdx] = merged;
      storage.saveVocabulary(vocabulary);
      return merged;
    }

    // No existing entry: create new one
    const entry: WordEntry = {
      ...dictionaryPatch,
      id: `word_${Date.now()}`,
      word: params.word,
      definition: dictionaryPatch.definition ?? (isAiContext ? '' : params.definition),
      pronunciation: dictionaryPatch.pronunciation ?? '',
      examples: dictionaryPatch.examples?.length ? dictionaryPatch.examples : (isAiContext ? [] : [params.sourceText]),
      difficulty: dictionaryPatch.difficulty ?? 'intermediate',
      addedAt: new Date(),
      articleId: params.articleId,
      sourceArticleId: params.articleId,
      sourceArticleTitle: params.sourceArticleTitle,
      sourceText: params.sourceText,
      sourceSentence: params.sourceText,
      selectedText: params.word,
      contextualMeaning: params.contextualMeaning,
      aiExplanation: params.contextualMeaning,
      sourceType: params.sourceType ?? (params.contextualMeaning ? 'ai_context' : 'local_dictionary'),
      dictionaryProvider: params.dictionaryProvider ?? dictionaryPatch.dictionaryProvider,
      aiContextMetadata: params.aiContextMetadata,
      contexts: [newContext],
      status: 'new',
    };

    storage.saveVocabulary([entry, ...vocabulary]);
    return entry;
  },

  removeWordEntry(id: string): void {
    storage.saveVocabulary(storage.getVocabulary().filter((word) => word.id !== id));
  },

  clearVocabulary(): void {
    storage.saveVocabulary([]);
  },

  getSentenceNotes(): SentenceNote[] {
    return readArray<Partial<SentenceNote>>(STORAGE_KEYS.sentenceNotes)
      .map(normalizeSentenceNote)
      .filter((note) => note.sentence.trim().length > 0 || (note.analysis ?? '').trim().length > 0);
  },

  saveSentenceNote(note: SentenceNote): void {
    storage.saveSentenceNotes([note, ...storage.getSentenceNotes()]);
  },

  saveSentenceNotes(notes: SentenceNote[]): void {
    writeJson(STORAGE_KEYS.sentenceNotes, notes);
  },

  deleteSentenceNote(id: string): void {
    storage.saveSentenceNotes(storage.getSentenceNotes().filter((note) => note.id !== id));
  },

  clearSentenceNotes(): void {
    storage.saveSentenceNotes([]);
  },

  getReaderNotes(): ReaderNote[] {
    return readArray<Partial<ReaderNote>>(STORAGE_KEYS.readerNotes)
      .map(normalizeReaderNote)
      .filter((note) => note.articleId.trim().length > 0 && note.text.trim().length > 0);
  },

  saveReaderNote(note: ReaderNote): void {
    const existingNotes = storage.getReaderNotes();
    const hasPosition = typeof note.startOffset === 'number' && typeof note.endOffset === 'number';

    const hasDuplicate = existingNotes.some((existingNote) => {
      if (existingNote.articleId !== note.articleId) return false;
      if (existingNote.sentenceId !== note.sentenceId) return false;

      if (
        hasPosition &&
        typeof existingNote.startOffset === 'number' &&
        typeof existingNote.endOffset === 'number'
      ) {
        return (
          existingNote.startOffset === note.startOffset &&
          existingNote.endOffset === note.endOffset &&
          existingNote.noteType === note.noteType
        );
      }

      return (
        existingNote.text.trim().toLowerCase() === note.text.trim().toLowerCase() &&
        existingNote.noteType === note.noteType
      );
    });

    if (hasDuplicate) {
      return;
    }

    writeJson(STORAGE_KEYS.readerNotes, [note, ...existingNotes]);
  },

  saveReaderNotes(notes: ReaderNote[]): void {
    writeJson(STORAGE_KEYS.readerNotes, notes.map(normalizeReaderNote));
  },

  deleteReaderNote(id: string): void {
    storage.saveReaderNotes(storage.getReaderNotes().filter((note) => note.id !== id));
  },

  clearReaderNotes(): void {
    storage.saveReaderNotes([]);
  },

  getTermAnnotations(): TermAnnotation[] {
    return readArray<Partial<TermAnnotation>>(STORAGE_KEYS.termAnnotations)
      .map(normalizeTermAnnotation)
      .filter((annotation) => annotation.sourceArticleId.trim().length > 0 && annotation.selectedText.trim().length > 0);
  },

  saveTermAnnotations(annotations: TermAnnotation[]): void {
    writeJson(STORAGE_KEYS.termAnnotations, annotations.map(normalizeTermAnnotation));
  },

  upsertTermAnnotation(annotation: TermAnnotation): TermAnnotation {
    const normalized = normalizeTermAnnotation(annotation);
    const annotations = storage.getTermAnnotations();
    const existing = annotations.find((item) => {
      const exactRange =
        typeof item.startOffset === 'number' &&
        typeof item.endOffset === 'number' &&
        typeof normalized.startOffset === 'number' &&
        typeof normalized.endOffset === 'number' &&
        item.startOffset === normalized.startOffset &&
        item.endOffset === normalized.endOffset;

      return (
        item.sourceArticleId === normalized.sourceArticleId &&
        item.sentenceId === normalized.sentenceId &&
        (exactRange || item.selectedText.trim().toLowerCase() === normalized.selectedText.trim().toLowerCase())
      );
    });

    const next = existing
      ? annotations.map((item) => (item.id === existing.id ? { ...existing, ...normalized, id: existing.id, updatedAt: new Date().toISOString() } : item))
      : [normalized, ...annotations];

    storage.saveTermAnnotations(next);
    return existing ? next.find((item) => item.id === existing.id)! : normalized;
  },

  clearTermAnnotations(): void {
    storage.saveTermAnnotations([]);
  },

  getWritingPracticeReviews(): WritingPracticeReview[] {
    return readArray<Partial<WritingPracticeReview>>(STORAGE_KEYS.writingPracticeReviews)
      .map(normalizeWritingPracticeReview)
      .filter((review) => review.sectionTitle.trim().length > 0 && review.userAnswer.trim().length > 0);
  },

  saveWritingPracticeReviews(reviews: WritingPracticeReview[]): void {
    writeJson(STORAGE_KEYS.writingPracticeReviews, reviews.map(normalizeWritingPracticeReview));
  },

  upsertWritingPracticeReview(review: WritingPracticeReview): WritingPracticeReview {
    const normalized = normalizeWritingPracticeReview(review);
    const reviews = storage.getWritingPracticeReviews();
    const existing = reviews.find((item) => item.id === normalized.id);

    const nextReview = existing
      ? { ...existing, ...normalized, id: existing.id, createdAt: existing.createdAt, updatedAt: new Date().toISOString() }
      : normalized;

    const next = existing
      ? reviews.map((item) => (item.id === existing.id ? nextReview : item))
      : [nextReview, ...reviews];

    storage.saveWritingPracticeReviews(next);
    return nextReview;
  },

  getCloseReadingConfirmations(): CloseReadingConfirmations {
    const confirmations = readJson<Partial<CloseReadingConfirmations> | null>(STORAGE_KEYS.closeReadingConfirmations, null);

    return {
      detailedConfirmed: confirmations?.detailedConfirmed === true,
    };
  },

  saveCloseReadingConfirmations(confirmations: CloseReadingConfirmations): void {
    writeJson(STORAGE_KEYS.closeReadingConfirmations, confirmations);
  },

  getReaderSettings(): Settings {
    return normalizeReaderSettings(readJson<Partial<Settings> | null>(STORAGE_KEYS.readerSettings, null));
  },

  saveReaderSettings(settings: Settings): void {
    writeJson(STORAGE_KEYS.readerSettings, normalizeReaderSettings(settings));
  },

  getReaderLayout(): ReaderLayoutSettings {
    return normalizeReaderLayout(readJson<Partial<ReaderLayoutSettings> | null>(STORAGE_KEYS.readerLayout, null));
  },

  saveReaderLayout(layout: ReaderLayoutSettings): void {
    writeJson(STORAGE_KEYS.readerLayout, normalizeReaderLayout(layout));
  },

  getCurrentArticleId(): string | null {
    return localStorage.getItem(STORAGE_KEYS.currentArticleId);
  },

  saveCurrentArticleId(id: string): void {
    if (!id) {
      localStorage.removeItem(STORAGE_KEYS.currentArticleId);
      return;
    }

    localStorage.setItem(STORAGE_KEYS.currentArticleId, id);
  },

  clearCurrentArticleId(): void {
    localStorage.removeItem(STORAGE_KEYS.currentArticleId);
  },

  getApiKey(): string {
    return localStorage.getItem(STORAGE_KEYS.openaiApiKey) ?? '';
  },

  saveApiKey(apiKey: string): void {
    localStorage.setItem(STORAGE_KEYS.openaiApiKey, apiKey);
  },

  clearApiKey(): void {
    localStorage.removeItem(STORAGE_KEYS.openaiApiKey);
  },

  getDefaultAiSettings(provider: AiProvider): AiSettings {
    return { ...DEFAULT_AI_SETTINGS[provider] };
  },

  getAiSettings(): AiSettings {
    const existingSettings = readJson<Partial<AiSettings> | null>(STORAGE_KEYS.aiSettings, null);

    if (existingSettings) {
      return normalizeAiSettings(existingSettings);
    }

    const legacyApiKey = storage.getApiKey();
    const migratedSettings = {
      ...DEFAULT_AI_SETTINGS.openai,
      apiKey: legacyApiKey,
    };

    if (legacyApiKey) {
      storage.saveAiSettings(migratedSettings);
    }

    return migratedSettings;
  },

  saveAiSettings(settings: AiSettings): void {
    writeJson(STORAGE_KEYS.aiSettings, normalizeAiSettings(settings));
  },

  clearAiSettings(): void {
    localStorage.removeItem(STORAGE_KEYS.aiSettings);
    storage.clearApiKey();
  },

  getImportedDictionary(): DictionaryEntry[] {
    return readImportedDictionary();
  },

  saveImportedDictionary(entries: DictionaryEntry[]): void {
    saveImportedDictionary(entries);
  },

  clearImportedDictionary(): void {
    clearImportedDictionary();
  },
};
