import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { MouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Bold, BookOpen, Check, ChevronDown, ChevronUp, Copy, FilePlus, Highlighter, Languages, MessageSquare, PanelLeftClose, PanelLeftOpen, RefreshCw, RotateCcw, Sparkles, Trash2, Volume2, X } from 'lucide-react';

import { DeepReadAnalysisCard } from '../components/DeepReadAnalysisCard';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { DeepReadToolbarAction } from '../components/DeepReadSentenceToolbar';
import { MarkdownContent } from '../components/MarkdownContent';
import { analyzeSentence, explainTermInSentence, generateIeltsReadingSynonym, generateSenseCoreGrammar, generateSentenceStructure, generateWritingTransferPractice, isLikelyUnsupportedStructureModel, parseSenseGroupsFromRaw, translateText } from '../lib/ai';
import { sanitizeAnalysisContent } from '../lib/analysisSanitizer';
import { createLocalTranslationHint, formatLocalDictionaryEntry, lookupLocalTermDetailed, lookupLocalTermDetailedAsync, sanitizePhoneticDisplay } from '../lib/localDictionary';
import { getDocumentDisplayTitle, storage } from '../lib/storage';
import { isPronunciationPlaybackSupported, isSpeechSupported, playWordPronunciation, speakSentence } from '../lib/speech';
import { splitIntoSentences } from '../lib/text';
import { splitDictionaryLines } from '../lib/dictionary/formatDictionaryDisplay';
import { mockDocuments } from '../mocks/data';
import type {
  AnalysisPurpose,
  CloseReadingDetailLevel,
  CloseReadingMode,
  Document,
  OutputDepth,
  ReaderLayoutSettings,
  ReaderNote,
  SentenceNote,
  SentenceStructure,
  SentenceStructureStatus,
  Settings,
  StepwiseErrors,
  StepwiseSectionData,
  StepwiseStatus,
  TermAnnotation,
  WordEntry,
} from '../types';
import { resolveReaderPurposeDepth, syncLegacyFieldsFromPurposeDepth } from '../lib/readingModeCompat';
import { APP_VERSION } from '../lib/version';
import { READER_DISPLAY_CHANGED_EVENT } from '../lib/displaySettings';
import {
  clampFloatingLayout,
  getSafeArea,
  nudgeToAvoidCollision,
  resolveDockPosition,
  resolveFloatingPosition,
  type FloatingRect,
} from '../lib/floatingPosition';


type SentenceItem = {
  id: string;
  text: string;
  paragraphText: string;
  paragraphIndex: number;
  sentenceIndex: number;
  savedNote?: SentenceNote;
};

type TextRange = {
  start: number;
  end: number;
};

type SentenceToken = {
  text: string;
  start: number;
  end: number;
  type: 'word' | 'punctuation' | 'space';
};

type PanelState =
  | { type: 'idle' }
  | {
      type: 'sentence';
      text: string;
      translation?: string;
      localTranslationHint?: string;
      analysis?: string;
      analysisPurpose?: AnalysisPurpose;
      outputDepth?: OutputDepth;
      analysisVersion?: string;
      analysisDetailLevel?: CloseReadingDetailLevel;
      analysisMode?: CloseReadingMode;
      analysisGeneratedAt?: string;
      analysisEditedAt?: string;
      analysisEditedManually?: boolean;
      analysisModel?: string;
      analysisProvider?: string;
      sentenceStructure?: SentenceStructure | null;
      sentenceStructureStatus?: SentenceStructureStatus;
      sentenceStructureError?: string;
      stepwiseSections?: StepwiseSectionData;
      stepwiseStatus?: StepwiseStatus;
      stepwiseErrors?: StepwiseErrors;
      saved: boolean;
    }
  | { type: 'term'; term: string; explanation: string; source: 'local' | 'ai' }
  | { type: 'loading'; text: string; message: string }
  | { type: 'error'; text: string; message: string; action?: 'analysis' }
  | { type: 'cancelled'; text: string; message: string }
  | { type: 'added'; text: string; message: string };

type DragTarget = 'left' | 'right' | null;
type NoteDraft = {
  selectedText: string;
  range?: TextRange;
  note: string;
  editingId?: string;
} | null;

type TermAnnotationRange = {
  annotation: TermAnnotation;
  range: TextRange;
};

type ReaderNoteRange = {
  note: ReaderNote;
  range: TextRange;
};

type ReaderConfirmDialogState = {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
};

type HighlightPosition = 'first' | 'middle' | 'last' | 'single' | 'none';

type TermPopoverState = {
  term: string;
  explanation: string;
  source: 'local' | 'ai';
  activeTab?: 'local' | 'ai';
  sentence: string;
  phonetic?: string;
  ipa?: string;
  pronunciation?: string;
  annotation?: TermAnnotation;
  provider?: string;
  attribution?: string;
  model?: string;
  generatedAt?: string;
  localLookup?: ReturnType<typeof lookupLocalTermDetailed>;
  aiExplanation?: string;
  aiAnnotation?: TermAnnotation;
  aiProvider?: string;
  aiModel?: string;
  aiGeneratedAt?: string;
};

const READER_LEFT_SIDEBAR_COLLAPSED_KEY = 'deepread.readerLeftSidebarCollapsed';
const READER_RIGHT_PANEL_MIN_WIDTH = 340;
const getReaderRightPanelMaxWidth = () => Math.max(READER_RIGHT_PANEL_MIN_WIDTH, Math.floor(window.innerWidth * 0.5));
const TERM_POPOVER_SESSION_SIZE_KEY = 'deepread.termPopoverSessionSize';
const DICTIONARY_POPOVER_PREFS_KEY = 'deepread.dictionaryPopoverPrefs';

type TermPopoverLayout = { top: number; left: number; width: number; height: number };

function getTermPopoverSafeArea() {
  if (typeof window === 'undefined') {
    return { top: 8, left: 8, right: 8, bottom: 8 };
  }

  const pad = 8;
  const chromeSelectors = [
    '[data-app-topbar="true"]',
  ];
  const safeTop = chromeSelectors.reduce((currentTop, selector) => {
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) {
      return currentTop;
    }
    const rect = element.getBoundingClientRect();
    const isVisible = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    if (!isVisible) {
      return currentTop;
    }
    return Math.max(currentTop, Math.ceil(rect.bottom + pad));
  }, pad);

  return {
    top: Math.min(safeTop, window.innerHeight - pad),
    left: pad,
    right: Math.max(pad, window.innerWidth - pad),
    bottom: Math.max(pad, window.innerHeight - pad),
  };
}

function readTermPopoverProtectedChromeRects(): FloatingRect[] {
  if (typeof window === 'undefined') {
    return [];
  }

  return ['[data-app-topbar="true"]'].flatMap((selector) => {
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) {
      return [];
    }
    const rect = element.getBoundingClientRect();
    const isVisible = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    return isVisible ? [{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }] : [];
  });
}

function getTermPopoverSizeLimits(source: TermPopoverState['source'] = 'ai') {
  const safeArea = typeof window === 'undefined' ? null : getTermPopoverSafeArea();
  const availableWidth = safeArea ? Math.max(240, safeArea.right - safeArea.left) : 640;
  const availableHeight = safeArea ? Math.max(220, safeArea.bottom - safeArea.top) : 720;

  if (typeof window === 'undefined') {
    return source === 'local'
      ? { minW: 360, minH: 260, maxW: 520, maxH: 560 }
      : { minW: 380, minH: 320, maxW: 640, maxH: 800 };
  }

  if (source === 'local') {
    const maxW = Math.min(560, availableWidth);
    const maxH = Math.min(window.innerHeight * 0.72, availableHeight);
    return {
      minW: Math.min(340, maxW),
      minH: Math.min(240, maxH),
      maxW,
      maxH,
    };
  }

  const maxW = Math.min(640, availableWidth);
  const maxH = Math.min(window.innerHeight - 80, availableHeight);
  return {
    minW: Math.min(380, maxW),
    minH: Math.min(320, maxH),
    maxW,
    maxH,
  };
}

function readTermPopoverSessionSize(): Pick<TermPopoverLayout, 'width' | 'height'> | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = sessionStorage.getItem(TERM_POPOVER_SESSION_SIZE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { width?: unknown; height?: unknown };
    if (typeof parsed.width !== 'number' || typeof parsed.height !== 'number') {
      return null;
    }
    const limits = getTermPopoverSizeLimits('ai');
    if (
      parsed.width < limits.minW ||
      parsed.width > limits.maxW ||
      parsed.height < limits.minH ||
      parsed.height > limits.maxH
    ) {
      return null;
    }
    return { width: parsed.width, height: parsed.height };
  } catch {
    return null;
  }
}

function writeTermPopoverSessionSize(size: Pick<TermPopoverLayout, 'width' | 'height'>): void {
  try {
    sessionStorage.setItem(TERM_POPOVER_SESSION_SIZE_KEY, JSON.stringify(size));
  } catch {
    /* ignore quota */
  }
}

function readDictionaryPopoverPrefs(): Pick<TermPopoverLayout, 'width' | 'height'> | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = localStorage.getItem(DICTIONARY_POPOVER_PREFS_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { width?: unknown; height?: unknown };
    if (typeof parsed.width !== 'number' || typeof parsed.height !== 'number') {
      return null;
    }
    const limits = getTermPopoverSizeLimits('local');
    return {
      width: Math.min(limits.maxW, Math.max(limits.minW, parsed.width)),
      height: Math.min(limits.maxH, Math.max(limits.minH, parsed.height)),
    };
  } catch {
    return null;
  }
}

function writeDictionaryPopoverPrefs(size: Pick<TermPopoverLayout, 'width' | 'height'>): void {
  try {
    localStorage.setItem(DICTIONARY_POPOVER_PREFS_KEY, JSON.stringify(size));
  } catch {
    /* ignore quota */
  }
}

function getTermPopoverDefaultDimensions(source: TermPopoverState['source'] = 'ai'): Pick<TermPopoverLayout, 'width' | 'height'> {
  if (typeof window === 'undefined') {
    return source === 'local' ? { width: 420, height: 360 } : { width: 460, height: 480 };
  }

  if (source === 'local') {
    const fromPrefs = readDictionaryPopoverPrefs();
    if (fromPrefs) {
      return fromPrefs;
    }
    const limits = getTermPopoverSizeLimits('local');
    return {
      width: Math.max(limits.minW, Math.min(420, limits.maxW)),
      height: Math.max(limits.minH, Math.min(340, Math.floor(window.innerHeight * 0.58), limits.maxH)),
    };
  }

  const fromSession = readTermPopoverSessionSize();
  if (fromSession) {
    return fromSession;
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxAllowedW = Math.min(560, vw - 32);
  const width = Math.max(420, Math.min(maxAllowedW, 460));
  const maxContentH = Math.min(480, vh * 0.72, vh - 80);
  const height = Math.max(320, Math.min(maxContentH, getTermPopoverSizeLimits('ai').maxH));
  return { width, height };
}

function clampTermPopoverLayout(layout: TermPopoverLayout, source: TermPopoverState['source'] = 'ai'): TermPopoverLayout {
  const { minW, minH, maxW, maxH } = getTermPopoverSizeLimits(source);
  const w = Math.min(maxW, Math.max(minW, layout.width));
  const h = Math.min(maxH, Math.max(minH, layout.height));
  
  const safeBounds = getTermPopoverSafeArea();
  const protectedRects = readTermPopoverProtectedChromeRects();
  
  const clamped = clampFloatingLayout(
    { top: layout.top, left: layout.left, width: w, height: h },
    { bounds: safeBounds, protectedRects }
  );

  return { top: clamped.top, left: clamped.left, width: clamped.width, height: clamped.height };
}

function clampTermPopoverFast(layout: TermPopoverLayout, bounds: { top: number; left: number; right: number; bottom: number }): TermPopoverLayout {
  const maxLeft = Math.max(bounds.left, bounds.right - layout.width);
  const maxTop = Math.max(bounds.top, bounds.bottom - layout.height);
  return {
    ...layout,
    left: Math.max(bounds.left, Math.min(layout.left, maxLeft)),
    top: Math.max(bounds.top, Math.min(layout.top, maxTop)),
  };
}

/** Read the selected term's client rects from the DOM (for overlap checking during scroll). */
function readSelectedTermClientRects(range: TextRange | null, paperEl: HTMLElement | null): FloatingRect[] {
  if (!paperEl || !range) return [];

  // Try the browser selection first
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
    const anchor = paperEl.querySelector<HTMLElement>('[data-reader-active-sentence="true"]');
    if (anchor && anchor.contains(sel.anchorNode)) {
      const selRects = sel.getRangeAt(0).getClientRects();
      const rects: FloatingRect[] = [];
      for (let i = 0; i < selRects.length; i++) {
        const r = selRects[i]!;
        if (r.width < 0.5 && r.height < 0.5) continue;
        rects.push({ top: r.top, left: r.left, width: r.width, height: r.height });
      }
      if (rects.length > 0) return rects;
    }
  }

  // Fallback: use data-start/data-end spans
  const anchor = paperEl.querySelector<HTMLElement>('[data-reader-active-sentence="true"]');
  if (!anchor) return [];
  const spans = anchor.querySelectorAll<HTMLElement>('[data-start][data-end]');
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let found = false;
  spans.forEach((node) => {
    const start = Number.parseInt(node.dataset.start ?? '', 10);
    const end = Number.parseInt(node.dataset.end ?? '', 10);
    if (Number.isNaN(start) || Number.isNaN(end) || start >= range.end || end <= range.start) return;
    found = true;
    const domRects = node.getClientRects();
    for (let i = 0; i < domRects.length; i++) {
      const r = domRects[i]!;
      if (r.width < 0.5 && r.height < 0.5) continue;
      minX = Math.min(minX, r.left);
      minY = Math.min(minY, r.top);
      maxX = Math.max(maxX, r.right);
      maxY = Math.max(maxY, r.bottom);
    }
  });
  if (found) {
    return [{ top: minY, left: minX, width: maxX - minX, height: maxY - minY }];
  }
  return [];
}

type AutoSaveStatus = 'idle' | 'created' | 'updated';
type ClearSelectedTermReason =
  | 'esc'
  | 'cancel-button'
  | 'other-sentence'
  | 'reader-empty-area'
  | 'article-change'
  | 'completed-action'
  | 'empty-selection';

type CloseReadingAnalyzeOptions = {
  force?: boolean;
  skipCostConfirm?: boolean;
  skipOverwriteConfirm?: boolean;
};

const closeReadingModeDescriptions: Record<OutputDepth, string> = {
  quick: '要点为主，生成更快',
  standard: '日常精读篇幅',
  deep: '更细更长，生成较慢',
  full: '尽量完整，token 消耗最高',
  stepwise: '4 步分步精读，token 消耗最高',
};

const analysisPurposeUi: Array<{ value: AnalysisPurpose; label: string }> = [
  { value: 'comprehension', label: '精读理解' },
  { value: 'grammar', label: '长难句语法' },
  { value: 'ielts_reading', label: '雅思阅读' },
  { value: 'writing_transfer', label: '写作迁移' },
  { value: 'ielts_reading_writing_coach', label: '雅思读写迁移' },
  { value: 'custom_note', label: '自定义讲义' },
];

const outputDepthUi: Array<{ value: OutputDepth; label: string }> = [
  { value: 'quick', label: '快速' },
  { value: 'standard', label: '标准' },
  { value: 'deep', label: '深入' },
  { value: 'full', label: '完整' },
  { value: 'stepwise', label: '超深度分步' },
];

const SENTENCE_STRUCTURE_TIMEOUT_MS = 20_000;
const SENTENCE_STRUCTURE_RETRY_TIMEOUT_MS = 25_000;

type StepwisePipelineModule = 'sentenceStructure' | 'senseCoreGrammar' | 'ieltsSynonym' | 'writingTransferPractice';

function logStepwiseModuleStart(module: StepwisePipelineModule) {
  if (!import.meta.env.DEV) {
    return;
  }
  console.log('[Stepwise module start]', { module });
}

function logStepwiseModuleResult(
  module: StepwisePipelineModule,
  status: StepwiseStatus[StepwisePipelineModule],
  contentLength: number,
  parsed: boolean,
) {
  if (!import.meta.env.DEV) {
    return;
  }
  console.log('[Stepwise module result]', {
    module,
    status,
    contentLength,
    parsed,
  });
}

function formatErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '句子主干结构生成失败。';
}

function createAnalysisMetadata(settings: Settings) {
  const aiSettings = storage.getAiSettings();
  const { purpose, depth } = resolveReaderPurposeDepth(settings);
  const synced = syncLegacyFieldsFromPurposeDepth(purpose, depth);

  return {
    analysisPurpose: purpose,
    outputDepth: depth,
    analysisDetailLevel: synced.closeReadingDetailLevel,
    analysisMode: synced.closeReadingMode,
    analysisGeneratedAt: new Date().toISOString(),
    analysisModel: aiSettings.model || undefined,
    analysisProvider: aiSettings.provider || undefined,
    analysisVersion: APP_VERSION,
  };
}

function getMockTranslation(text: string): string {
  const dictionary: Record<string, string> = {
    'artificial intelligence': '人工智能',
    'machine learning': '机器学习',
    'rapidly transforming': '正在迅速改变',
    'the world': '这个世界',
    'climate change': '气候变化',
    'global warming': '全球变暖',
    'learning effectively': '有效学习',
  };

  return dictionary[text.toLowerCase()] ?? `模拟翻译：${text}`;
}

function getParagraphs(article: Document): string[] {
  if (article.paragraphs && article.paragraphs.length > 0) {
    return article.paragraphs.map((paragraph) => paragraph.trim()).filter(Boolean);
  }

  return article.content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function createSentenceNote(params: {
  sentenceId: string;
  sentence: string;
  sourceArticle: Document;
  translation?: string;
  localTranslationHint?: string;
  analysis?: string;
  analysisPurpose?: AnalysisPurpose;
  outputDepth?: OutputDepth;
  analysisVersion?: string;
  analysisDetailLevel?: CloseReadingDetailLevel;
  analysisMode?: CloseReadingMode;
  analysisGeneratedAt?: string;
  analysisEditedAt?: string;
  analysisEditedManually?: boolean;
  analysisModel?: string;
  analysisProvider?: string;
  sentenceStructure?: SentenceStructure | null;
  sentenceStructureStatus?: SentenceStructureStatus;
  sentenceStructureError?: string;
  stepwiseSections?: StepwiseSectionData;
  stepwiseStatus?: StepwiseStatus;
  stepwiseErrors?: StepwiseErrors;
}): SentenceNote {
  return {
    id: `sentence_${Date.now()}`,
    sentenceId: params.sentenceId,
    sentence: params.sentence,
    translation: params.translation,
    localTranslationHint: params.localTranslationHint,
    analysis: params.analysis,
    analysisPurpose: params.analysisPurpose,
    outputDepth: params.outputDepth,
    analysisVersion: params.analysisVersion,
    analysisDetailLevel: params.analysisDetailLevel,
    analysisMode: params.analysisMode,
    analysisGeneratedAt: params.analysisGeneratedAt,
    analysisEditedAt: params.analysisEditedAt,
    analysisEditedManually: params.analysisEditedManually,
    analysisModel: params.analysisModel,
    analysisProvider: params.analysisProvider,
    sentenceStructure: params.sentenceStructure ?? undefined,
    sentenceStructureStatus: params.sentenceStructureStatus,
    sentenceStructureError: params.sentenceStructureError,
    stepwiseSections: params.stepwiseSections,
    stepwiseStatus: params.stepwiseStatus,
    stepwiseErrors: params.stepwiseErrors,
    sourceArticleId: params.sourceArticle.id,
    sourceArticleTitle: params.sourceArticle.title,
    createdAt: new Date().toISOString(),
    tags: [],
    status: 'new',
  };
}

function hasRetainableSentenceNoteContent(note: Pick<SentenceNote, 'translation' | 'localTranslationHint'>): boolean {
  return Boolean(note.translation?.trim() || note.localTranslationHint?.trim());
}

function createReaderNote(params: {
  articleId: string;
  sentenceId: string;
  text: string;
  noteType: ReaderNote['noteType'];
  range?: TextRange;
  note?: string;
  highlightColor?: ReaderNote['highlightColor'];
}): ReaderNote {
  const now = new Date().toISOString();

  return {
    id: `reader_note_${Date.now()}`,
    articleId: params.articleId,
    sentenceId: params.sentenceId,
    text: params.text,
    selectedText: params.text,
    note: params.note,
    noteType: params.noteType,
    styleType: params.noteType === 'note' ? 'note' : params.noteType === 'highlight' ? 'highlight' : 'bold',
    startOffset: params.range?.start,
    endOffset: params.range?.end,
    highlightColor: params.highlightColor,
    createdAt: now,
    updatedAt: now,
  };
}

const NOTE_TYPE_LABELS: Record<ReaderNote['noteType'], string> = {
  bold: '重点',
  highlight: '高亮',
  note: '笔记',
};

const HIGHLIGHT_COLORS = [
  { color: 'yellow', btnClass: 'inline-flex items-center rounded-md border border-amber-200/70 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-200 dark:hover:bg-amber-950/40', iconClass: 'text-amber-500', title: '黄色荧光笔' },
  { color: 'green', btnClass: 'inline-flex items-center rounded-md border border-emerald-200/70 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/40 dark:bg-emerald-950/20 dark:text-emerald-200 dark:hover:bg-emerald-950/40', iconClass: 'text-emerald-500', title: '绿色荧光笔' },
  { color: 'pink', btnClass: 'inline-flex items-center rounded-md border border-rose-200/70 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-800 hover:bg-rose-100 dark:border-rose-800/40 dark:bg-rose-950/20 dark:text-rose-200 dark:hover:bg-rose-950/40', iconClass: 'text-rose-500', title: '粉色荧光笔' },
  { color: 'blue', btnClass: 'inline-flex items-center rounded-md border border-sky-200/70 bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-800 hover:bg-sky-100 dark:border-sky-800/40 dark:bg-sky-950/20 dark:text-sky-200 dark:hover:bg-sky-950/40', iconClass: 'text-sky-500', title: '蓝色荧光笔' },
] as const;

const HIGHLIGHT_BG_MAP: Record<string, string> = {
  yellow: 'rgba(250,204,21,0.48)',
  green: 'rgba(134,239,172,0.48)',
  pink: 'rgba(249,168,212,0.48)',
  blue: 'rgba(147,197,253,0.48)',
};

function getNoteVisualProps(
  matchingNotes: ReaderNote[],
  highlightPosition: HighlightPosition = 'none',
): { noteClassName: string; highlightStyle: React.CSSProperties | undefined } {
  const boldNote = matchingNotes.find((n) => n.noteType === 'bold');
  const highlightNote = matchingNotes.find((n) => n.noteType === 'highlight');
  const userNote = matchingNotes.find((n) => n.noteType === 'note');

  const effectiveHighlightNote = highlightNote;

  const noteClassName = [
    boldNote ? 'reader-inline-note' : '',
    effectiveHighlightNote ? `reader-highlight-${effectiveHighlightNote.highlightColor || 'yellow'}` : '',
    userNote ? 'reader-inline-user-note' : '',
  ]
    .filter(Boolean)
    .join(' ');

  let highlightStyle: React.CSSProperties | undefined;
  if (effectiveHighlightNote) {
    const radius = '0.375rem';
    const borderRadius =
      highlightPosition === 'first'
        ? `${radius} 0 0 ${radius}`
        : highlightPosition === 'middle'
          ? '0'
          : highlightPosition === 'last'
            ? `0 ${radius} ${radius} 0`
            : radius;

    highlightStyle = {
      backgroundColor: HIGHLIGHT_BG_MAP[effectiveHighlightNote.highlightColor || 'yellow'] || HIGHLIGHT_BG_MAP.yellow,
      borderRadius,
    };
  }

  return { noteClassName, highlightStyle };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenizeSentence(sentence: string): SentenceToken[] {
  const tokens: SentenceToken[] = [];
  const tokenPattern = /(\s+|[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*|[^\sA-Za-z0-9])/g;
  let match: RegExpExecArray | null;

  while ((match = tokenPattern.exec(sentence)) !== null) {
    const text = match[0];
    const start = match.index;
    const end = start + text.length;
    const type = /^\s+$/.test(text)
      ? 'space'
      : /^[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*$/.test(text)
        ? 'word'
        : 'punctuation';

    tokens.push({ text, start, end, type });
  }

  return tokens;
}

function normalizeRange(range: TextRange): TextRange {
  return {
    start: Math.min(range.start, range.end),
    end: Math.max(range.start, range.end),
  };
}

function trimRangeWhitespace(sentence: string, range: TextRange): TextRange | null {
  const normalized = normalizeRange(range);
  let start = Math.max(0, Math.min(sentence.length, normalized.start));
  let end = Math.max(start, Math.min(sentence.length, normalized.end));

  while (start < end && /\s/.test(sentence[start] ?? '')) {
    start += 1;
  }

  while (end > start && /\s/.test(sentence[end - 1] ?? '')) {
    end -= 1;
  }

  return end > start ? { start, end } : null;
}

function rangesOverlap(a: TextRange, b: TextRange) {
  const normalizedA = normalizeRange(a);
  const normalizedB = normalizeRange(b);

  return normalizedA.start < normalizedB.end && normalizedB.start < normalizedA.end;
}

function findTextRanges(sentence: string, searchText: string): TextRange[] {
  const trimmedText = searchText.trim();

  if (!trimmedText) {
    return [];
  }

  const ranges: TextRange[] = [];
  const pattern = new RegExp(escapeRegExp(trimmedText), 'gi');
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(sentence)) !== null) {
    ranges.push({ start: match.index, end: match.index + match[0].length });
  }

  return ranges;
}

function getReaderNoteRanges(sentence: string, notes: ReaderNote[]): ReaderNoteRange[] {
  return notes.flatMap((note) => {
    const hasStoredRange = typeof note.startOffset === 'number' && typeof note.endOffset === 'number' && note.endOffset > note.startOffset;
    const ranges = hasStoredRange
      ? [{ start: note.startOffset!, end: note.endOffset! }]
      : findTextRanges(sentence, note.selectedText);

    return ranges
      .map((range) => trimRangeWhitespace(sentence, range))
      .filter((range): range is TextRange => Boolean(range))
      .map((range) => ({ note, range }));
  });
}

function getTermAnnotationRanges(sentence: string, annotations: TermAnnotation[]): TermAnnotationRange[] {
  return annotations.flatMap((annotation) => {
    const hasStoredRange =
      typeof annotation.startOffset === 'number' &&
      typeof annotation.endOffset === 'number' &&
      annotation.endOffset > annotation.startOffset;
    const ranges = hasStoredRange
      ? [{ start: annotation.startOffset!, end: annotation.endOffset! }]
      : findTextRanges(sentence, annotation.selectedText);

    return ranges
      .map((range) => trimRangeWhitespace(sentence, range))
      .filter((range): range is TextRange => Boolean(range))
      .map((range) => ({ annotation, range }));
  });
}

function getHighlightMatchForToken(tokenRange: TextRange, noteRanges: ReaderNoteRange[]): ReaderNoteRange | undefined {
  return noteRanges.find(({ note, range }) => note.noteType === 'highlight' && rangesOverlap(tokenRange, range));
}

function isSameHighlightSegment(a?: ReaderNoteRange, b?: ReaderNoteRange): boolean {
  if (!a || !b) {
    return false;
  }

  return (
    a.note.id === b.note.id &&
    a.range.start === b.range.start &&
    a.range.end === b.range.end &&
    (a.note.highlightColor || 'yellow') === (b.note.highlightColor || 'yellow')
  );
}

function getRawHighlightMatchForToken(
  sentenceTokens: SentenceToken[],
  tokenIndex: number,
  noteRanges: ReaderNoteRange[],
): ReaderNoteRange | undefined {
  const token = sentenceTokens[tokenIndex];
  if (!token) {
    return undefined;
  }

  return getHighlightMatchForToken({ start: token.start, end: token.end }, noteRanges);
}

function getRenderableHighlightMatchForToken(
  sentenceTokens: SentenceToken[],
  tokenIndex: number,
  noteRanges: ReaderNoteRange[],
): ReaderNoteRange | undefined {
  const token = sentenceTokens[tokenIndex];
  const currentMatch = getRawHighlightMatchForToken(sentenceTokens, tokenIndex, noteRanges);
  if (!token || !currentMatch) {
    return undefined;
  }

  if (token.type === 'word') {
    return currentMatch;
  }

  const prevMatch = getRawHighlightMatchForToken(sentenceTokens, tokenIndex - 1, noteRanges);
  const nextMatch = getRawHighlightMatchForToken(sentenceTokens, tokenIndex + 1, noteRanges);

  return isSameHighlightSegment(currentMatch, prevMatch) && isSameHighlightSegment(currentMatch, nextMatch)
    ? currentMatch
    : undefined;
}

function getVisualNotesForToken(
  matchingNotes: ReaderNote[],
  sentenceTokens: SentenceToken[],
  tokenIndex: number,
  noteRanges: ReaderNoteRange[],
): ReaderNote[] {
  const highlightMatch = getRenderableHighlightMatchForToken(sentenceTokens, tokenIndex, noteRanges);

  return matchingNotes.filter((note) => note.noteType !== 'highlight' || note.id === highlightMatch?.note.id);
}

function getHighlightPositionForToken(
  sentenceTokens: SentenceToken[],
  tokenIndex: number,
  noteRanges: ReaderNoteRange[],
): HighlightPosition {
  const currentMatch = getRenderableHighlightMatchForToken(sentenceTokens, tokenIndex, noteRanges);
  if (!currentMatch) {
    return 'none';
  }

  const prevMatch = getRenderableHighlightMatchForToken(sentenceTokens, tokenIndex - 1, noteRanges);
  const nextMatch = getRenderableHighlightMatchForToken(sentenceTokens, tokenIndex + 1, noteRanges);
  const continuesFromPrev = isSameHighlightSegment(currentMatch, prevMatch);
  const continuesToNext = isSameHighlightSegment(currentMatch, nextMatch);

  if (continuesFromPrev && continuesToNext) return 'middle';
  if (continuesFromPrev) return 'last';
  if (continuesToNext) return 'first';
  return 'single';
}

function parsePhoneticFromAiContent(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) {
    return '';
  }

  const ipaSection = trimmed.match(/##\s*音标\s*([\s\S]*?)(?=\n##\s+[^\s#]|\n##\s*$|$)/i);
  const searchIn = ipaSection?.[1]?.trim() ? ipaSection[1] : trimmed;

  const noStable = searchIn.match(/无稳定\s*IPA[^。\n]*/i) ?? searchIn.match(/(?:无法|难以)给出[^。\n]{0,56}IPA[^。\n]*/i);
  if (noStable?.[0]) {
    return noStable[0].trim();
  }

  const lineMatch = searchIn.match(/(?:音标|IPA|pronunciation|phonetic)\s*[:：]\s*(\/[^/\n]{2,120}\/|\[[^\]\n]{2,120}\])/i);
  if (lineMatch?.[1]) {
    return lineMatch[1].trim();
  }

  const slash = searchIn.match(/\/[^/\n]{2,120}\//);
  if (slash?.[0]) {
    return slash[0].trim();
  }

  const bracket = searchIn.match(/\[[^\]\n]{2,120}\]/);
  return bracket?.[0]?.trim() ?? '';
}

function resolveTermPhonetic(params: {
  term: string;
  annotation?: TermAnnotation | null;
  aiExplanation?: string;
}) {
  const termLower = params.term.trim().toLowerCase();
  const vocabularyEntry = storage.getVocabulary().find((word) => word.word.trim().toLowerCase() === termLower);
  const localLookup = lookupLocalTermDetailed(params.term);
  const parsedFromAi = params.aiExplanation ? parsePhoneticFromAiContent(params.aiExplanation) : '';
  const phonetic =
    sanitizePhoneticDisplay(params.annotation?.phonetic) ||
    sanitizePhoneticDisplay(params.annotation?.ipa) ||
    sanitizePhoneticDisplay(params.annotation?.pronunciation) ||
    sanitizePhoneticDisplay(parsedFromAi) ||
    sanitizePhoneticDisplay(vocabularyEntry?.phonetic) ||
    sanitizePhoneticDisplay(vocabularyEntry?.ipa) ||
    sanitizePhoneticDisplay(vocabularyEntry?.pronunciation) ||
    sanitizePhoneticDisplay(localLookup.entry?.phonetic) ||
    '';

  return {
    phonetic: phonetic || undefined,
    ipa: params.annotation?.ipa?.trim() || (parsedFromAi ? parsedFromAi : vocabularyEntry?.ipa?.trim()) || undefined,
    pronunciation: params.annotation?.pronunciation ?? vocabularyEntry?.pronunciation,
  };
}

function termPopoverPhoneticDisplay(popover: TermPopoverState): string {
  const fromFields = popover.phonetic?.trim() || popover.ipa?.trim() || popover.pronunciation?.trim();
  if (fromFields) {
    // Sanitize phonetic to filter out garbage like URLs
    const sanitized = sanitizePhoneticDisplay(fromFields);
    if (sanitized) return sanitized;
  }
  const parsed = parsePhoneticFromAiContent(popover.explanation);
  if (parsed) {
    const sanitized = sanitizePhoneticDisplay(parsed);
    if (sanitized) return sanitized;
  }
  return '';
}

function truncateTermPreview(term: string) {
  return term.length > 34 ? `${term.slice(0, 34)}...` : term;
}

function sourceBadgeLabel(provider?: string) {
  return provider?.toLowerCase().includes('import') ? 'Imported' : 'Built-in';
}

function ChipList({ items }: { items?: string[] }) {
  const clean = (items ?? []).map((item) => item.trim()).filter(Boolean);
  if (!clean.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {clean.map((item) => (
        <span key={item} className="rounded-full border border-slate-200/70 bg-white/70 px-2 py-1 text-[11px] font-medium text-slate-600 dark:border-white/10 dark:bg-white/[0.055] dark:text-slate-300">
          {item}
        </span>
      ))}
    </div>
  );
}

// ── Dictionary text cleaning utilities ──

/** Convert literal "\\n" strings to real newlines, then normalize whitespace. */
function LocalDictionaryContent({ popover }: { popover: TermPopoverState }) {
  const [isSentenceExpanded, setIsSentenceExpanded] = useState(false);
  const lookup = popover.localLookup;
  const entry = lookup?.entry ?? null;
  const phonetic = termPopoverPhoneticDisplay(popover);

  // Support tags
  const supportTags: string[] = [];
  if (entry?.level) supportTags.push(`Level: ${entry.level}`);
  if (entry?.tags) supportTags.push(...entry.tags);

  return (
    <div className="dictionary-lookup-card">
      {/* Sentence context (compact) */}
      <div className="dictionary-lookup-context">
        <p className={isSentenceExpanded ? 'dictionary-lookup-context-text' : 'dictionary-lookup-context-text line-clamp-1'} title={popover.sentence}>
          {popover.sentence}
        </p>
        {popover.sentence.length > 96 ? (
          <button type="button" onClick={() => setIsSentenceExpanded((current) => !current)} className="dictionary-lookup-context-toggle">
            {isSentenceExpanded ? '收起句子' : '展开句子'}
          </button>
        ) : null}
      </div>

      <div className="reader-term-popover-body dictionary-lookup-body calm-scrollbar">
        {!entry ? (
          <div className="dictionary-lookup-empty">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-50">本地词典未收录</p>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              {lookup?.query || popover.term}
              {lookup?.normalizedQuery && lookup.normalizedQuery !== (lookup?.query || popover.term).toLowerCase()
                ? `（标准化：${lookup.normalizedQuery}）`
                : ''}
              {lookup?.lemma ? `，原形：${lookup.lemma}` : ''}
              {lookup?.provider ? ` · ${lookup.provider}` : ''}
            </p>
            <button
              type="button"
              className="btn-accent mt-3 px-3 py-1.5 text-xs"
              onClick={() => {
                const tabBtns = document.querySelectorAll<HTMLButtonElement>('.reader-term-popover-tab');
                tabBtns.forEach((btn) => { if (btn.textContent?.includes('AI')) btn.click(); });
              }}
            >
              <Sparkles className="mr-1 h-3.5 w-3.5" />
              切换到 AI 语境
            </button>
          </div>
        ) : (
          <>
            {/* Hero card: word + phonetics + primary POS */}
            <section className="dictionary-lookup-hero">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight text-slate-950 dark:text-slate-50">{entry.word || lookup?.displayWord || popover.term}</h3>
                {entry.partOfSpeech ? (
                  <span className="vocab-detail-pos">
                    {entry.partOfSpeech}
                  </span>
                ) : null}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500">
                {lookup?.query && lookup.query.toLowerCase() !== (entry.word || '').toLowerCase() ? <span>查询：{lookup.query}</span> : null}
                {entry.lemma && entry.lemma !== entry.word ? <span>原形：{entry.lemma}</span> : null}
              </div>
              {phonetic !== '暂无音标' ? (
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{phonetic}</p>
              ) : null}
            </section>

            <hr className="dictionary-lookup-section-divider" />
            
            {/* NEW: Display by POS groups if available */}
            {entry.posGroups && entry.posGroups.length > 0 ? (
              <>
                {entry.posGroups.map((group, idx) => (
                  <section key={idx} className="dictionary-lookup-section">
                    <p className="dictionary-lookup-section-title">
                      {group.pos.toUpperCase()} 释义
                    </p>
                    
                    {/* Chinese definitions for this POS */}
                    {group.chineseDefinitions.length > 0 && (
                      <div className="mb-2">
                        <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-500">中文</p>
                        <ul className="space-y-0.5">
                          {group.chineseDefinitions.map((def, i) => (
                            <li key={i} className="dictionary-lookup-example">{def}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {/* English definitions for this POS */}
                    {group.englishDefinitions.length > 0 && (
                      <div>
                        <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-500">英文</p>
                        <ul className="space-y-0.5">
                          {group.englishDefinitions.map((def, i) => (
                            <li key={i} className="dictionary-lookup-example">{def}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>
                ))}
              </>
            ) : (
              /* Legacy display for entries without POS groups - show combined meanings */
              <>
                {entry.meaningCn ? (
                  <section className="dictionary-lookup-section">
                    <p className="dictionary-lookup-section-title">释义</p>
                    <ul className="space-y-0.5">
                      {splitDictionaryLines(entry.meaningCn).map((line, i) => (
                        <li key={i} className="dictionary-lookup-example">{line}</li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {entry.meaningEn ? (
                  <section className="dictionary-lookup-section">
                    <p className="dictionary-lookup-section-title">英文释义</p>
                    <ul className="space-y-0.5">
                      {splitDictionaryLines(entry.meaningEn).map((line, i) => (
                        <li key={i} className="dictionary-lookup-example">{line}</li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </>
            )}

            <hr className="dictionary-lookup-section-divider" />
            
            {/* Extended info: word family, tags, examples, synonyms/antonyms */}
            {(entry.wordFamily ?? []).length > 0 || (entry.examples ?? []).length > 0 || 
             (entry.collocations ?? []).length > 0 || (entry.synonyms ?? []).length > 0 || 
             (entry.antonyms ?? []).length > 0 || supportTags.length > 0 ? (
              <section className="dictionary-lookup-section">
                <p className="dictionary-lookup-section-title">拓展信息</p>
                
                {/* Word Family */}
                {entry.wordFamily?.length ? (
                  <div className="mb-2">
                    <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-500">词形变化</p>
                    <ChipList items={entry.wordFamily} />
                  </div>
                ) : null}
                
                {/* Examples */}
                {entry.examples?.length ? (
                  <div className="mb-2">
                    <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-500">例句</p>
                    <ul className="space-y-0.5">
                      {entry.examples.slice(0, 3).map((ex, i) => (
                        <li key={i} className="dictionary-lookup-example text-xs">{ex}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                
                {/* Collocations */}
                {entry.collocations?.length ? (
                  <div className="mb-2">
                    <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-500">常见搭配</p>
                    <ChipList items={entry.collocations} />
                  </div>
                ) : null}
                
                {/* Synonyms */}
                {entry.synonyms?.length ? (
                  <div className="mb-2">
                    <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-500">同义词</p>
                    <ChipList items={entry.synonyms} />
                  </div>
                ) : null}
                
                {/* Antonyms */}
                {entry.antonyms?.length ? (
                  <div className="mb-2">
                    <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-500">反义词</p>
                    <ChipList items={entry.antonyms} />
                  </div>
                ) : null}
                
                {/* Tags */}
                {supportTags.length > 0 ? (
                  <div>
                    <p className="mb-1 text-[10px] text-slate-400 dark:text-slate-500">标签</p>
                    <ChipList items={supportTags} />
                  </div>
                ) : null}
              </section>
            ) : null}

            <hr className="dictionary-lookup-section-divider" />
            {/* Source attribution */}
            {(entry.source || entry.license || entry.attribution || popover.provider) ? (
              <section className="dictionary-lookup-section text-[10px] text-slate-400 dark:text-slate-500">
                {popover.provider ? (
                  <p className="mb-0.5">
                    <span className="reader-term-popover-source-badge">{sourceBadgeLabel(popover.provider)}</span>
                  </p>
                ) : null}
                {entry.source ? <p>来源：{entry.source}</p> : null}
                {entry.license ? <p>License：{entry.license}</p> : null}
                {entry.attribution ? <p>{entry.attribution}</p> : null}
              </section>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function AiContextContent({
  popover,
  isExplainingTerm,
  onGenerate,
}: {
  popover: TermPopoverState;
  isExplainingTerm: boolean;
  onGenerate: () => void;
}) {
  const [isSentenceExpanded, setIsSentenceExpanded] = useState(false);
  const aiExplanation = popover.aiExplanation || (popover.source === 'ai' ? popover.explanation : '');
  const hasAiExplanation = aiExplanation.trim().length > 0;
  const aiProvider = popover.aiProvider || popover.provider;
  const aiModel = popover.aiModel || popover.model;
  const aiGeneratedAt = popover.aiGeneratedAt || popover.generatedAt;

  if (!hasAiExplanation) {
    return (
      <div className="dictionary-lookup-card">
        <div className="dictionary-lookup-empty">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-50">尚未生成 AI 语境解释</p>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            AI 将基于当前句子 "{popover.sentence.length > 64 ? `${popover.sentence.slice(0, 64)}...` : popover.sentence}" 解释 "{popover.term}" 的含义和用法。
          </p>
          <button type="button" onClick={onGenerate} disabled={isExplainingTerm} className="btn-accent mt-4 px-4 py-2 text-sm">
            <Sparkles className="mr-1.5 h-4 w-4" />
            {isExplainingTerm ? '生成中...' : '生成 AI 语境解释'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dictionary-lookup-card">
      <div className="dictionary-lookup-context">
        <p className={isSentenceExpanded ? 'dictionary-lookup-context-text' : 'dictionary-lookup-context-text line-clamp-1'} title={popover.sentence}>
          {popover.sentence}
        </p>
        {popover.sentence.length > 96 ? (
          <button type="button" onClick={() => setIsSentenceExpanded((current) => !current)} className="dictionary-lookup-context-toggle">
            {isSentenceExpanded ? '收起句子' : '展开句子'}
          </button>
        ) : null}
      </div>
      <div className="reader-term-popover-body calm-scrollbar">
        <div className="vocab-md-body max-w-none text-sm leading-relaxed text-slate-800 dark:text-slate-200">
          <MarkdownContent content={aiExplanation} />
        </div>
      </div>
      <div className="reader-term-popover-meta">
        {aiProvider ? <span>{aiProvider}</span> : null}
        {aiModel ? <span>{aiModel}</span> : null}
        {aiGeneratedAt ? <span>{new Date(aiGeneratedAt).toLocaleString('zh-CN')}</span> : null}
        {popover.attribution ? <span>{popover.attribution}</span> : null}
      </div>
    </div>
  );
}

function InlineSentenceToolbar({
  actions,
  onClose,
}: {
  actions: DeepReadToolbarAction[];
  onClose: () => void;
}) {
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const handleActionClick = async (action: DeepReadToolbarAction) => {
    if (action.disabled || action.loading || loadingAction) {
      return;
    }

    setLoadingAction(action.id);
    try {
      await action.onClick();
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <span
      data-interactive="true"
      className="reader-inline-toolbar"
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => event.stopPropagation()}
    >
      {actions.map((action) =>
        action.variant === 'status' ? (
          <span
            key={action.id}
            role="status"
            className={`reader-inline-toolbar-button reader-inline-toolbar-button-${action.color ?? 'blue'} reader-inline-toolbar-button--status`}
          >
            <span className="reader-inline-toolbar-icon">{action.icon}</span>
            <span>{action.label}</span>
          </span>
        ) : (
          <button
            key={action.id}
            type="button"
            onClick={() => void handleActionClick(action)}
            disabled={action.disabled || Boolean(loadingAction)}
            className={`reader-inline-toolbar-button reader-inline-toolbar-button-${action.color ?? 'blue'}`}
          >
            <span className="reader-inline-toolbar-icon">
              {loadingAction === action.id ? <Sparkles className="h-3.5 w-3.5 animate-pulse" /> : action.icon}
            </span>
            <span>{action.label}</span>
          </button>
        ),
      )}
      <button
        type="button"
        onClick={onClose}
        className="reader-inline-toolbar-close"
        aria-label="取消"
      >
        <X className="h-3.5 w-3.5" />
        <span>取消</span>
      </button>
    </span>
  );
}

function TermExplanationPopover({
  popover,
  layout,
  isExplainingTerm,
  termVocabularyStatus,
  onCopy,
  onSaveTerm,
  onGenerateAi,
  onClose,
  onResetPosition,
  onDragStart,
  onResizeStart,
  onMarkImportant,
  onAddNote,
  onClearTerm,
}: {
  popover: TermPopoverState;
  layout: TermPopoverLayout;
  isExplainingTerm: boolean;
  termVocabularyStatus: {
    local: boolean;
    aiContext: boolean;
  };
  onCopy: () => void;
  onSaveTerm: (sourceType: 'local' | 'ai') => void;
  onGenerateAi: () => void;
  onClose: () => void;
  onResetPosition: () => void;
  onMarkImportant?: () => void;
  onAddNote?: () => void;
  onClearTerm?: () => void;
  onDragStart: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onResizeStart: (event: ReactPointerEvent<HTMLButtonElement>) => void;
}) {
  // The component is keyed by term+sentence so userTab resets on popover identity change.
  // When parent updates activeTab on the same popover, it takes effect because userTab is still null.
  const [userTab, setUserTab] = useState<'local' | 'ai' | null>(null);
  const activeTab: 'local' | 'ai' = userTab ?? popover.activeTab ?? 'local';

  const handleTabChange = useCallback((tab: 'local' | 'ai') => {
    setUserTab(tab);
  }, []);

  const phonetic = termPopoverPhoneticDisplay(popover);
  const pronunciationAudioUrl =
    popover.localLookup?.entry?.audioUrl ||
    storage.getVocabulary().find((word) => word.word.trim().toLowerCase() === popover.term.trim().toLowerCase())?.audioUrl;
  const hasAiExplanation = !!(popover.aiExplanation || (popover.source === 'ai' && popover.explanation?.trim()));
  const activeTabAlreadySaved = activeTab === 'ai' ? termVocabularyStatus.aiContext : termVocabularyStatus.local;
  const canSaveActiveTab = activeTab === 'local' || hasAiExplanation;

  // Auto-pronounce on popover open (once per term)
  const autoPronouncedRef = useRef<string>('');
  useEffect(() => {
    // Only auto-pronounce if setting is enabled and term hasn't been pronounced yet
    const settings = storage.getReaderSettings();
    if (!settings.autoPronounceOnLookup) return;
    if (autoPronouncedRef.current === popover.term) return;

    autoPronouncedRef.current = popover.term;

    const phonetic = popover.phonetic || popover.ipa || popover.pronunciation;
    void playWordPronunciation(popover.term, pronunciationAudioUrl, phonetic);

    return () => {
      // Don't stop speech on unmount - let it finish playing
    };
  }, [popover.term, pronunciationAudioUrl, popover.phonetic, popover.ipa, popover.pronunciation]);

  const handleSpeakWord = useCallback(() => {
    const phonetic = popover.phonetic || popover.ipa || popover.pronunciation;
    void playWordPronunciation(popover.term, pronunciationAudioUrl, phonetic);
  }, [popover.term, popover.phonetic, popover.ipa, popover.pronunciation, pronunciationAudioUrl]);



  return (
    <div
      data-term-popover="true"
      data-interactive="true"
      className="reader-term-popover reader-term-popover--framed relative reader-term-popover--local"
      style={{
        position: 'fixed',
        top: layout.top,
        left: layout.left,
        width: layout.width,
        height: layout.height,
        zIndex: 70,
      }}
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      {/* Header with tabs */}
      <div className="reader-term-popover-head flex-col gap-1.5" onPointerDown={onDragStart} title="拖拽移动">
        {/* Top row: tabs + term info + actions */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => handleTabChange('local')}
              className={`reader-term-popover-tab ${activeTab === 'local' ? 'reader-term-popover-tab--active' : ''}`}
            >
              本地词典
            </button>
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => handleTabChange('ai')}
              className={`reader-term-popover-tab ${activeTab === 'ai' ? 'reader-term-popover-tab--active' : ''}`}
            >
              AI 语境
            </button>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={onResetPosition} className="reader-term-popover-icon-btn" aria-label="重置位置">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={onClose} className="reader-term-popover-icon-btn" aria-label="关闭">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        {/* Bottom row: term chip + phonetic + source badge */}
        <div className="flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <div className="reader-term-popover-chip" title={popover.term}>
            {truncateTermPreview(popover.term)}
          </div>
          {isPronunciationPlaybackSupported() ? (
            <button type="button" onClick={handleSpeakWord} className="reader-term-popover-speaker-btn" aria-label="播放发音" title="播放发音">
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <span className="reader-term-popover-phonetic">{phonetic}</span>
        </div>
      </div>

      {/* Body */}
      {activeTab === 'local' ? (
        <LocalDictionaryContent popover={popover} />
      ) : (
        <AiContextContent
          popover={popover}
          isExplainingTerm={isExplainingTerm}
          onGenerate={onGenerateAi}
        />
      )}

      {/* Footer */}
      <div className="reader-term-popover-footer">
        <div className="reader-term-popover-actions">
          <Button type="button" onClick={onCopy} variant="soft" size="sm" className="px-2.5 py-1.5 text-xs">
            <Copy className="mr-1 h-3.5 w-3.5" />
            <span className="reader-term-action-label">复制</span>
          </Button>
          {activeTabAlreadySaved ? (
            <span className="reader-term-popover-vocab-status" role="status">已收录</span>
          ) : canSaveActiveTab ? (
            <Button type="button" onClick={() => onSaveTerm(activeTab)} variant="success" size="sm" className="px-2.5 py-1.5 text-xs">
              <BookOpen className="mr-1 h-3.5 w-3.5" />
              <span className="reader-term-action-label">生词</span>
            </Button>
          ) : null}
          {activeTab === 'ai' && !hasAiExplanation ? (
            <Button type="button" onClick={onGenerateAi} disabled={isExplainingTerm} variant="soft" size="sm" className="px-2.5 py-1.5 text-xs">
              <Sparkles className="mr-1 h-3.5 w-3.5" />
              <span className="reader-term-action-label">{isExplainingTerm ? '生成中' : 'AI'}</span>
            </Button>
          ) : null}
          {activeTab === 'ai' && hasAiExplanation ? (
            <Button type="button" onClick={onGenerateAi} disabled={isExplainingTerm} variant="soft" size="sm" className="px-2.5 py-1.5 text-xs">
              <RefreshCw className="mr-1 h-3.5 w-3.5" />
              <span className="reader-term-action-label">{isExplainingTerm ? '生成中' : '重试'}</span>
            </Button>
          ) : null}
          {onMarkImportant ? (
            <Button type="button" onClick={onMarkImportant} variant="ghost" size="sm" className="px-2 py-1 text-xs">
              <Highlighter className="mr-1 h-3.5 w-3.5" />
              <span className="reader-term-action-label">重点</span>
            </Button>
          ) : null}
          {onAddNote ? (
            <Button type="button" onClick={onAddNote} variant="ghost" size="sm" className="px-2 py-1 text-xs">
              <MessageSquare className="mr-1 h-3.5 w-3.5" />
              <span className="reader-term-action-label">笔记</span>
            </Button>
          ) : null}
          {onClearTerm ? (
            <Button type="button" onClick={onClearTerm} variant="ghost" size="sm" className="px-2 py-1 text-xs text-slate-400">
              <X className="mr-1 h-3.5 w-3.5" />
              <span className="reader-term-action-label">取消</span>
            </Button>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        className="reader-term-popover-resize"
        aria-label="拖拽调整卡片大小"
        onPointerDown={onResizeStart}
      />
    </div>
  );
}

export function Reader() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [articles, setArticles] = useState<Document[]>(() => storage.initializeArticles(mockDocuments));
  const sortedArticles = articles;
  const [selectedDocId, setSelectedDocId] = useState(() => {
    return searchParams.get('doc') ?? storage.getCurrentArticleId() ?? articles[0]?.id ?? '';
  });
  const [sentenceNotes, setSentenceNotes] = useState<SentenceNote[]>(() => storage.getSentenceNotes());
  const [readerNotes, setReaderNotes] = useState<ReaderNote[]>(() => storage.getReaderNotes());
  const [termAnnotations, setTermAnnotations] = useState<TermAnnotation[]>(() => storage.getTermAnnotations());
  const [activeSentenceId, setActiveSentenceId] = useState<string | null>(null);
  const [hoveredSentenceId, setHoveredSentenceId] = useState<string | null>(null);
  const [panelState, setPanelState] = useState<PanelState>({ type: 'idle' });
  const [termPopover, setTermPopover] = useState<TermPopoverState | null>(null);
  const [termPopoverLayout, setTermPopoverLayout] = useState<TermPopoverLayout | null>(null);
  const [isTermPopoverManual, setIsTermPopoverManual] = useState(false);
  const [vocabRev, setVocabRev] = useState(0);
  const [selectedTermText, setSelectedTermText] = useState('');
  const [selectedTermSentenceId, setSelectedTermSentenceId] = useState<string | null>(null);
  const [selectedTermRange, setSelectedTermRange] = useState<TextRange | null>(null);
  const [isSelectingTerm, setIsSelectingTerm] = useState(false);
  const [termSelectionAnchorIndex, setTermSelectionAnchorIndex] = useState<number | null>(null);
  const [termSelectionFocusIndex, setTermSelectionFocusIndex] = useState<number | null>(null);
  const [termSelectionAnchorEndIndex, setTermSelectionAnchorEndIndex] = useState<number | null>(null);
  const [termExplanation, setTermExplanation] = useState('');
  const [noteDraft, setNoteDraft] = useState<NoteDraft>(null);
  const [selectedReaderNoteId, setSelectedReaderNoteId] = useState<string | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<AutoSaveStatus>('idle');
  const [notice, setNotice] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<ReaderConfirmDialogState>({
    open: false,
    message: '',
    onConfirm: () => {},
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [costConfirmDepth, setCostConfirmDepth] = useState<OutputDepth | null>(null);
  const [currentSentenceCollapsed, setCurrentSentenceCollapsed] = useState(false);
  const [currentSentenceSelection, setCurrentSentenceSelection] = useState<{ range: TextRange; text: string } | null>(null);
  const [currentSentenceShowToolbar, setCurrentSentenceShowToolbar] = useState(false);
  const currentSentenceSelectionAnchorRef = useRef<number | null>(null);
  const currentSentenceSelectionEndRef = useRef<number | null>(null);
  const isSelectingCurrentSentenceRef = useRef(false);
  const lastCurrentSentenceTokenRef = useRef<string | null>(null);
  const currentSentenceContainerRef = useRef<HTMLDivElement | null>(null);
  const [isExplainingTerm, setIsExplainingTerm] = useState(false);
  const [readerSettings, setReaderSettings] = useState<Settings>(() => storage.getReaderSettings());
  const [layout, setLayout] = useState<ReaderLayoutSettings>(() => storage.getReaderLayout());
  const [isLeftSidebarCollapsed, setIsLeftSidebarCollapsed] = useState(() => localStorage.getItem(READER_LEFT_SIDEBAR_COLLAPSED_KEY) === 'true');
  const [dragTarget, setDragTarget] = useState<DragTarget>(null);
  const activeAnalyzeControllerRef = useRef<AbortController | null>(null);
  const activeStructureControllerRef = useRef<AbortController | null>(null);
  const lastAnalyzeOptionsRef = useRef<CloseReadingAnalyzeOptions | null>(null);
  const selectedTermRangeRef = useRef<TextRange | null>(null);
  const selectedTermSentenceIdRef = useRef<string | null>(null);
  const isSelectingTermRef = useRef(false);
  const termSelectionAnchorIndexRef = useRef<number | null>(null);
  const termSelectionAnchorEndIndexRef = useRef<number | null>(null);
  const lastHoveredTokenRef = useRef<string | null>(null);
  const readerPaperRef = useRef<HTMLDivElement | null>(null);
  const readerRightPanelRef = useRef<HTMLDivElement | null>(null);
  const paragraphSentencesRef = useRef<SentenceItem[][]>([]);
  const progressSaveTimerRef = useRef<number | null>(null);
  const scrollRestoredForArticleRef = useRef<string | null>(null);
  const termPopoverLayoutRef = useRef<TermPopoverLayout | null>(null);
  const termPopoverSourceRef = useRef<TermPopoverState['source']>('ai');
  const isTermPopoverManualRef = useRef(false);
  const lastTermPopoverKeyRef = useRef<string | null>(null);
  const dockLastStableRef = useRef<FloatingRect | null>(null);
  const generatingForSentenceIdRef = useRef<string | null>(null);
  const isFirstActivationTokenClickRef = useRef(false);
  const switchingArticleRef = useRef(false);
  const restoreScrollTimerRef = useRef<number | null>(null);
  const currentArticleIdRef = useRef(selectedDocId);
  const pendingUrlArticleIdRef = useRef<string | null>(null);
  const hasTermPopover = Boolean(termPopover);
  const [aiHighlightSpans, setAiHighlightSpans] = useState<Array<{ text: string; kind: string }>>([]);
  const closeConfirmDialog = useCallback(() => {
    setConfirmDialog({ open: false, message: '', onConfirm: () => {} });
  }, []);
  const handleStructureHighlight = useCallback(
    (spans: Array<{ text: string; kind: string }>) => {
      setAiHighlightSpans(spans);
    },
    [],
  );

  useEffect(() => {
    currentArticleIdRef.current = selectedDocId;
  }, [selectedDocId]);

  useEffect(() => {
    if (import.meta.env.DEV) {
      const depth = readerSettings.outputDepth;
      console.log('[OutputDepth Reader]', {
        currentDepth: depth,
        isStepwise: depth === 'stepwise',
        source: 'reader-settings-state',
      });
    }
  }, [readerSettings.outputDepth]);

  useEffect(() => {
    termPopoverLayoutRef.current = termPopoverLayout;
  }, [termPopoverLayout]);

  useEffect(() => {
    termPopoverSourceRef.current = termPopover?.source ?? 'ai';
  }, [termPopover?.source]);

  useEffect(() => {
    isTermPopoverManualRef.current = isTermPopoverManual;
  }, [isTermPopoverManual]);

  useEffect(() => {
    const syncReaderSettingsFromStorage = () => {
      const next = storage.getReaderSettings();
      if (import.meta.env.DEV) {
        console.log('[OutputDepth Reader sync]', {
          currentDepth: next.outputDepth,
          isStepwise: next.outputDepth === 'stepwise',
          source: 'storage-sync-event',
        });
      }
      setReaderSettings(next);
    };
    window.addEventListener(READER_DISPLAY_CHANGED_EVENT, syncReaderSettingsFromStorage);
    return () => window.removeEventListener(READER_DISPLAY_CHANGED_EVENT, syncReaderSettingsFromStorage);
  }, []);

  const selectedDoc = useMemo(() => {
    return articles.find((article) => article.id === selectedDocId) ?? articles[0] ?? null;
  }, [articles, selectedDocId]);

  const noteBySentenceKey = useMemo(() => {
    const notes = new Map<string, SentenceNote>();

    for (const note of sentenceNotes) {
      if (note.sentenceId) {
        notes.set(note.sentenceId, note);
      }
      notes.set(`${note.sourceArticleId}::${note.sentence}`, note);
    }

    return notes;
  }, [sentenceNotes]);

  const paragraphSentences = useMemo(() => {
    if (!selectedDoc) {
      return [];
    }

    return getParagraphs(selectedDoc).map((paragraph, paragraphIndex) => {
      return splitIntoSentences(paragraph).map((sentence, sentenceIndex): SentenceItem => {
        const id = `${selectedDoc.id}-${paragraphIndex}-${sentenceIndex}`;
        return {
          id,
          text: sentence,
          paragraphText: paragraph,
          paragraphIndex,
          sentenceIndex,
          savedNote: noteBySentenceKey.get(id) ?? noteBySentenceKey.get(`${selectedDoc.id}::${sentence}`),
        };
      });
    });
  }, [noteBySentenceKey, selectedDoc]);

  useLayoutEffect(() => {
    paragraphSentencesRef.current = paragraphSentences;
  }, [paragraphSentences]);

  const persistReadingProgress = useCallback(
    (sentenceId: string, paragraphIndex: number) => {
      if (!selectedDoc || switchingArticleRef.current) {
        return;
      }

      const articleIdAtSchedule = currentArticleIdRef.current;
      if (!articleIdAtSchedule || selectedDoc.id !== articleIdAtSchedule) {
        return;
      }

      window.clearTimeout(progressSaveTimerRef.current ?? 0);
      progressSaveTimerRef.current = window.setTimeout(() => {
        if (currentArticleIdRef.current !== articleIdAtSchedule || !sentenceId.startsWith(`${articleIdAtSchedule}-`)) {
          progressSaveTimerRef.current = null;
          return;
        }

        const flat = paragraphSentencesRef.current.flat();
        const index = flat.findIndex((sentence) => sentence.id === sentenceId);
        if (index < 0) {
          progressSaveTimerRef.current = null;
          return;
        }

        const total = flat.length;
        const readingProgress = total > 0 ? Math.min(100, Math.max(0, Math.round(((index + 1) / total) * 100))) : 0;
        storage.updateArticleById(articleIdAtSchedule, {
          lastReadSentenceId: sentenceId,
          lastReadParagraphIndex: paragraphIndex,
          readingProgress,
        });
        setArticles(storage.getArticles());
        progressSaveTimerRef.current = null;
      }, 400);
    },
    [selectedDoc],
  );

  const scheduleProgressFromScroll = useCallback(() => {
    if (!selectedDoc || switchingArticleRef.current) {
      return;
    }

    const paper = readerPaperRef.current;
    if (!paper) {
      return;
    }

    const paperRect = paper.getBoundingClientRect();
    const focusY = paperRect.top + paper.clientHeight * 0.22;
    let best: { id: string; paragraphIndex: number; distance: number } | null = null;

    const elements = Array.from(paper.querySelectorAll<HTMLElement>('[data-sentence-id]'));
    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      if (rect.bottom < paperRect.top + 4 || rect.top > paperRect.bottom - 4) {
        continue;
      }

      const midY = (rect.top + rect.bottom) / 2;
      const distance = Math.abs(midY - focusY);
      const id = element.dataset.sentenceId;
      if (!id) {
        continue;
      }

      const paragraphIndex = Number.parseInt(element.dataset.paragraphIndex ?? '0', 10);

      if (!best || distance < best.distance) {
        best = {
          id,
          paragraphIndex: Number.isNaN(paragraphIndex) ? 0 : paragraphIndex,
          distance,
        };
      }
    }

    if (!best) {
      return;
    }

    persistReadingProgress(best.id, best.paragraphIndex);
  }, [persistReadingProgress, selectedDoc]);

  const activeSentence = useMemo(() => {
    return paragraphSentences.flat().find((sentence) => sentence.id === activeSentenceId) ?? null;
  }, [activeSentenceId, paragraphSentences]);

  const activeSentenceContext = useMemo(() => {
    if (!activeSentence) {
      return {
        previousSentence: '',
        nextSentence: '',
      };
    }

    const flatSentences = paragraphSentences.flat();
    const activeIndex = flatSentences.findIndex((sentence) => sentence.id === activeSentence.id);

    return {
      previousSentence: activeIndex > 0 ? flatSentences[activeIndex - 1]?.text ?? '' : '',
      nextSentence: activeIndex >= 0 ? flatSentences[activeIndex + 1]?.text ?? '' : '',
    };
  }, [activeSentence, paragraphSentences]);

  const readerNotesBySentenceId = useMemo(() => {
    const notes = new Map<string, ReaderNote[]>();

    for (const note of readerNotes) {
      if (!note.sentenceId) {
        continue;
      }

      notes.set(note.sentenceId, [...(notes.get(note.sentenceId) ?? []), note]);
    }

    return notes;
  }, [readerNotes]);

  const activeSentenceTokens = useMemo(() => {
    return activeSentence ? tokenizeSentence(activeSentence.text) : [];
  }, [activeSentence]);

  const activeSentenceNoteRanges = useMemo(() => {
    if (!activeSentence) {
      return [];
    }

    const notes = readerNotesBySentenceId.get(activeSentence.id) ?? [];
    return getReaderNoteRanges(activeSentence.text, notes);
  }, [activeSentence, readerNotesBySentenceId]);

  const activeReaderNotes = useMemo(() => {
    if (!activeSentence || !selectedDoc) {
      return [];
    }

    return readerNotes.filter((note) => {
      return (
        note.articleId === selectedDoc.id &&
        (note.sentenceId === activeSentence.id || (!note.sentenceId && activeSentence.text.includes(note.text)))
      );
    });
  }, [activeSentence, readerNotes, selectedDoc]);

  const selectedReaderNote = useMemo(() => {
    return readerNotes.find((note) => note.id === selectedReaderNoteId) ?? null;
  }, [readerNotes, selectedReaderNoteId]);

  const termAnnotationsBySentenceId = useMemo(() => {
    const annotations = new Map<string, TermAnnotation[]>();

    for (const annotation of termAnnotations) {
      if (!annotation.sentenceId) {
        continue;
      }

      annotations.set(annotation.sentenceId, [...(annotations.get(annotation.sentenceId) ?? []), annotation]);
    }

    return annotations;
  }, [termAnnotations]);

  const upsertSentenceNote = useCallback((params: {
    sentence: SentenceItem;
    translation?: string;
    localTranslationHint?: string;
    analysis?: string;
    analysisPurpose?: AnalysisPurpose;
    outputDepth?: OutputDepth;
    analysisVersion?: string;
    analysisDetailLevel?: CloseReadingDetailLevel;
    analysisMode?: CloseReadingMode;
    analysisGeneratedAt?: string;
    analysisEditedAt?: string;
    analysisEditedManually?: boolean;
    analysisModel?: string;
    analysisProvider?: string;
    sentenceStructure?: SentenceStructure | null;
    sentenceStructureStatus?: SentenceStructureStatus;
    sentenceStructureError?: string;
    stepwiseSections?: StepwiseSectionData;
    stepwiseStatus?: StepwiseStatus;
    stepwiseErrors?: StepwiseErrors;
  }) => {
    if (!selectedDoc) {
      return null;
    }

    const existingNotes = storage.getSentenceNotes();
    const existingNote = existingNotes.find((note) => {
      return (
        note.sentenceId === params.sentence.id ||
        (note.sourceArticleId === selectedDoc.id && note.sentence === params.sentence.text)
      );
    });

    const nextNote: SentenceNote = existingNote
      ? {
          ...existingNote,
          sentenceId: params.sentence.id,
          translation: params.translation ?? existingNote.translation,
          localTranslationHint: params.localTranslationHint ?? existingNote.localTranslationHint,
          analysis: params.analysis ?? existingNote.analysis,
          analysisPurpose: params.analysisPurpose ?? existingNote.analysisPurpose,
          outputDepth: params.outputDepth ?? existingNote.outputDepth,
          analysisVersion: params.analysisVersion ?? existingNote.analysisVersion,
          analysisDetailLevel: params.analysisDetailLevel ?? existingNote.analysisDetailLevel,
          analysisMode: params.analysisMode ?? existingNote.analysisMode,
          analysisGeneratedAt: params.analysisGeneratedAt ?? existingNote.analysisGeneratedAt,
          analysisEditedAt: params.analysisEditedAt ?? existingNote.analysisEditedAt,
          analysisEditedManually: params.analysisEditedManually ?? existingNote.analysisEditedManually,
          analysisModel: params.analysisModel ?? existingNote.analysisModel,
          analysisProvider: params.analysisProvider ?? existingNote.analysisProvider,
          sentenceStructure: params.sentenceStructure ?? existingNote.sentenceStructure,
          sentenceStructureStatus: params.sentenceStructureStatus ?? existingNote.sentenceStructureStatus,
          sentenceStructureError: params.sentenceStructureError ?? existingNote.sentenceStructureError,
          stepwiseSections: params.stepwiseSections ?? existingNote.stepwiseSections,
          stepwiseStatus: params.stepwiseStatus ?? existingNote.stepwiseStatus,
          stepwiseErrors: params.stepwiseErrors ?? existingNote.stepwiseErrors,
          sourceArticleTitle: selectedDoc.title,
        }
      : createSentenceNote({
          sentenceId: params.sentence.id,
          sentence: params.sentence.text,
          sourceArticle: selectedDoc,
          translation: params.translation,
          localTranslationHint: params.localTranslationHint,
          analysis: params.analysis,
          analysisPurpose: params.analysisPurpose,
          outputDepth: params.outputDepth,
          analysisVersion: params.analysisVersion,
          analysisDetailLevel: params.analysisDetailLevel,
          analysisMode: params.analysisMode,
          analysisGeneratedAt: params.analysisGeneratedAt,
          analysisEditedAt: params.analysisEditedAt,
          analysisEditedManually: params.analysisEditedManually,
          analysisModel: params.analysisModel,
          analysisProvider: params.analysisProvider,
          sentenceStructure: params.sentenceStructure,
          sentenceStructureStatus: params.sentenceStructureStatus,
          sentenceStructureError: params.sentenceStructureError,
          stepwiseSections: params.stepwiseSections,
          stepwiseStatus: params.stepwiseStatus,
          stepwiseErrors: params.stepwiseErrors,
        });

    const nextNotes = existingNote
      ? existingNotes.map((note) => (note.id === existingNote.id ? nextNote : note))
      : [nextNote, ...existingNotes];

    storage.saveSentenceNotes(nextNotes);
    setSentenceNotes(nextNotes);
    return nextNote;
  }, [selectedDoc]);

  useEffect(() => {
    if (selectedDoc?.id) {
      storage.saveCurrentArticleId(selectedDoc.id);
    }
  }, [selectedDoc?.id]);

  useEffect(() => {
    if (!selectedDoc?.id) {
      return;
    }

    storage.touchArticleLastOpened(selectedDoc.id);
    queueMicrotask(() => {
      setArticles(storage.getArticles());
    });
  }, [selectedDoc?.id]);

  useLayoutEffect(() => {
    if (!selectedDoc) {
      return;
    }

    const articleId = selectedDoc.id;
    const sentenceId = selectedDoc.lastReadSentenceId;

    if (!sentenceId) {
      readerPaperRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      scrollRestoredForArticleRef.current = articleId;
      return;
    }

    if (scrollRestoredForArticleRef.current === articleId) {
      return;
    }

    const escaped =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(sentenceId)
        : sentenceId.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

    const run = () => {
      if (currentArticleIdRef.current !== articleId) {
        return;
      }
      const element = readerPaperRef.current?.querySelector(`[data-sentence-id="${escaped}"]`);
      element?.scrollIntoView({ block: 'center', behavior: 'auto' });
      scrollRestoredForArticleRef.current = articleId;
    };

    requestAnimationFrame(() => {
      requestAnimationFrame(run);
    });
    // 仅在切换文章 id 时恢复滚动；避免 lastReadSentenceId 更新导致反复滚动
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDoc?.id]);

  useEffect(() => {
    const paper = readerPaperRef.current;
    if (!paper) {
      return;
    }

    let ticking = false;
    const onScroll = () => {
      if (ticking) {
        return;
      }

      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        scheduleProgressFromScroll();
      });
    };

    paper.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      paper.removeEventListener('scroll', onScroll);
    };
  }, [scheduleProgressFromScroll, selectedDoc?.id]);

  useEffect(() => {
    if (!selectedDoc?.id) {
      return;
    }

    const articleId = selectedDoc.id;
    const handle = window.setInterval(() => {
      if (document.visibilityState !== 'visible') {
        return;
      }

      const latest = storage.getArticles().find((article) => article.id === articleId);
      if (!latest) {
        return;
      }

      storage.updateArticleById(articleId, { readingTimeMinutes: (latest.readingTimeMinutes ?? 0) + 1 });
      setArticles(storage.getArticles());
    }, 60_000);

    return () => {
      window.clearInterval(handle);
    };
  }, [selectedDoc?.id]);

  useEffect(() => {
    return () => {
      if (progressSaveTimerRef.current) {
        window.clearTimeout(progressSaveTimerRef.current);
      }

      activeAnalyzeControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!dragTarget) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      setLayout((currentLayout) => {
        const nextLayout =
          dragTarget === 'left'
            ? { ...currentLayout, leftWidth: Math.min(Math.max(event.clientX, 200), 420) }
            : {
                ...currentLayout,
                rightWidth: Math.min(
                  Math.max(window.innerWidth - event.clientX, READER_RIGHT_PANEL_MIN_WIDTH),
                  getReaderRightPanelMaxWidth(),
                ),
              };

        storage.saveReaderLayout(nextLayout);
        return nextLayout;
      });
    };

    const handlePointerUp = () => setDragTarget(null);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragTarget]);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2500);
  };

  const toggleLeftSidebarCollapsed = useCallback(() => {
    setIsLeftSidebarCollapsed((current) => {
      const next = !current;
      localStorage.setItem(READER_LEFT_SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
  }, []);

  const clearSelectedTerm = useCallback((reason: ClearSelectedTermReason) => {
    void reason;
    selectedTermRangeRef.current = null;
    selectedTermSentenceIdRef.current = null;
    isSelectingTermRef.current = false;
    termSelectionAnchorIndexRef.current = null;
    termSelectionAnchorEndIndexRef.current = null;
    lastHoveredTokenRef.current = null;
    setSelectedTermText('');
    setSelectedTermSentenceId(null);
    setSelectedTermRange(null);
    setIsSelectingTerm(false);
    setTermSelectionAnchorIndex(null);
    setTermSelectionFocusIndex(null);
    setTermSelectionAnchorEndIndex(null);
  }, []);

  const restoreSentencePanel = useCallback((sentence: SentenceItem) => {
    if (sentence.savedNote) {
      setPanelState({
        type: 'sentence',
        text: sentence.text,
        translation: sentence.savedNote.translation,
        localTranslationHint: sentence.savedNote.localTranslationHint,
        analysis: sentence.savedNote.analysis,
        analysisPurpose: sentence.savedNote.analysisPurpose,
        outputDepth: sentence.savedNote.outputDepth,
        analysisVersion: sentence.savedNote.analysisVersion,
        analysisDetailLevel: sentence.savedNote.analysisDetailLevel,
        analysisMode: sentence.savedNote.analysisMode,
        analysisGeneratedAt: sentence.savedNote.analysisGeneratedAt,
        analysisEditedAt: sentence.savedNote.analysisEditedAt,
        analysisEditedManually: sentence.savedNote.analysisEditedManually,
        analysisModel: sentence.savedNote.analysisModel,
        analysisProvider: sentence.savedNote.analysisProvider,
        sentenceStructure: sentence.savedNote.sentenceStructure,
        sentenceStructureStatus: sentence.savedNote.sentenceStructureStatus,
        sentenceStructureError: sentence.savedNote.sentenceStructureError,
        stepwiseSections: sentence.savedNote.stepwiseSections,
        stepwiseStatus: sentence.savedNote.stepwiseStatus,
        stepwiseErrors: sentence.savedNote.stepwiseErrors,
        saved: Boolean(sentence.savedNote.analysis),
      });
      return;
    }

    setPanelState({ type: 'sentence', text: sentence.text, saved: false });
  }, []);

  const closeTermPopover = useCallback(() => {
    setTermPopover(null);
    setTermPopoverLayout(null);
    termPopoverLayoutRef.current = null;
    setIsTermPopoverManual(false);
    isTermPopoverManualRef.current = false;
    lastTermPopoverKeyRef.current = null;
    lastAutoLookupKeyRef.current = null;
  }, []);

  const closeTermLayer = useCallback((reason: ClearSelectedTermReason) => {
    clearSelectedTerm(reason);
    setTermExplanation('');
    closeTermPopover();
    if (activeSentence) {
      restoreSentencePanel(activeSentence);
    } else {
      setPanelState({ type: 'idle' });
    }
  }, [activeSentence, clearSelectedTerm, closeTermPopover, restoreSentencePanel]);

  const generateStructureWithTimeout = useCallback(async (sentence: SentenceItem, parentSignal?: AbortSignal, customTimeoutMs?: number) => {
    const structureController = new AbortController();
    activeStructureControllerRef.current = structureController;
    let timeoutId: number | undefined;
    const timeoutMs = customTimeoutMs ?? SENTENCE_STRUCTURE_TIMEOUT_MS;

    const abortFromParent = () => structureController.abort();
    parentSignal?.addEventListener('abort', abortFromParent, { once: true });

    if (import.meta.env.DEV) {
      const aiSettings = storage.getAiSettings();
      console.log('[SentenceStructure request]', {
        provider: aiSettings.provider,
        model: aiSettings.model,
        isVisionModel: isLikelyUnsupportedStructureModel(aiSettings),
        shouldSkip: isLikelyUnsupportedStructureModel(aiSettings),
        statusBefore: undefined,
        sentenceId: sentence.id,
        usingCachedStatus: false,
        timeoutMs,
      });
    }

    try {
      timeoutId = window.setTimeout(() => {
        structureController.abort();
      }, timeoutMs);

      return await generateSentenceStructure({
        sentence: sentence.text,
        previousSentence: activeSentenceContext.previousSentence,
        nextSentence: activeSentenceContext.nextSentence,
        articleContext: sentence.paragraphText,
        articleTitle: selectedDoc?.title,
        signal: structureController.signal,
      });
    } catch (error) {
      if (structureController.signal.aborted && !parentSignal?.aborted) {
        throw new Error(`句子主干结构生成超时（${Math.round(timeoutMs / 1000)} 秒）。`, { cause: error });
      }
      throw error;
    } finally {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      parentSignal?.removeEventListener('abort', abortFromParent);
      if (activeStructureControllerRef.current === structureController) {
        activeStructureControllerRef.current = null;
      }
    }
  }, [activeSentenceContext.nextSentence, activeSentenceContext.previousSentence, selectedDoc]);

  const showTermToolsForSelection = useCallback((term?: string) => {
    const targetTerm = term?.trim() || selectedTermText.trim();

    if (!targetTerm) {
      return;
    }

    closeTermPopover();
    if (activeSentence) {
      restoreSentencePanel(activeSentence);
    }
  }, [activeSentence, closeTermPopover, restoreSentencePanel, selectedTermText]);

  const setStableTermSelection = useCallback((sentence: SentenceItem, range: TextRange) => {
    const normalizedRange = normalizeRange(range);
    const nextText = sentence.text.slice(normalizedRange.start, normalizedRange.end).trim();

    if (!nextText) {
      clearSelectedTerm('empty-selection');
      return;
    }

    setSelectedTermText(nextText);
    selectedTermRangeRef.current = normalizedRange;
    selectedTermSentenceIdRef.current = sentence.id;
    setSelectedTermSentenceId(sentence.id);
    setSelectedTermRange(normalizedRange);
  }, [clearSelectedTerm]);

  const activateSentence = useCallback(
    (sentence: SentenceItem) => {
      setActiveSentenceId(sentence.id);
      closeTermPopover();
      setNotice('');
      setAutoSaveStatus('idle');
      restoreSentencePanel(sentence);
      persistReadingProgress(sentence.id, sentence.paragraphIndex);
    },
    [closeTermPopover, persistReadingProgress, restoreSentencePanel],
  );

  const handleArticleChange = useCallback((articleId: string, options?: { syncUrl?: boolean }) => {
    const targetArticleId = articleId.trim();
    if (!targetArticleId) {
      return;
    }

    switchingArticleRef.current = true;
    if (restoreScrollTimerRef.current) {
      window.clearTimeout(restoreScrollTimerRef.current);
      restoreScrollTimerRef.current = null;
    }
    if (progressSaveTimerRef.current) {
      window.clearTimeout(progressSaveTimerRef.current);
      progressSaveTimerRef.current = null;
    }

    currentArticleIdRef.current = targetArticleId;
    pendingUrlArticleIdRef.current = options?.syncUrl === false ? null : targetArticleId;
    scrollRestoredForArticleRef.current = null;
    activeAnalyzeControllerRef.current?.abort();
    setSelectedDocId(targetArticleId);
    storage.saveCurrentArticleId(targetArticleId);
    if (options?.syncUrl !== false) {
      navigate(`/reader?doc=${encodeURIComponent(targetArticleId)}`, { replace: true });
    }
    setActiveSentenceId(null);
    setPanelState({ type: 'idle' });
    clearSelectedTerm('article-change');
    closeTermPopover();
    setTermExplanation('');
    setNoteDraft(null);
    setSelectedReaderNoteId(null);
    setNotice('');

    // 延迟恢复进度写入，防止滚动恢复期间产生脏数据
    restoreScrollTimerRef.current = window.setTimeout(() => {
      switchingArticleRef.current = false;
      restoreScrollTimerRef.current = null;
    }, 800);
  }, [clearSelectedTerm, closeTermPopover, navigate]);

  const handleDeleteCurrentArticle = () => {
    if (!selectedDoc || !window.confirm(`确定删除文章「${selectedDoc.title}」吗？`)) {
      return;
    }

    const remainingArticles = storage.removeArticle(selectedDoc.id);
    const nextArticleId = remainingArticles[0]?.id ?? '';

    if (progressSaveTimerRef.current) {
      window.clearTimeout(progressSaveTimerRef.current);
      progressSaveTimerRef.current = null;
    }

    activeAnalyzeControllerRef.current?.abort();
    currentArticleIdRef.current = nextArticleId;
    pendingUrlArticleIdRef.current = nextArticleId || null;
    scrollRestoredForArticleRef.current = null;
    setArticles(remainingArticles);
    setSelectedDocId(nextArticleId);
    setActiveSentenceId(null);
    setPanelState({ type: 'idle' });
    clearSelectedTerm('article-change');
    closeTermPopover();
    setAutoSaveStatus('idle');

    if (nextArticleId) {
      storage.saveCurrentArticleId(nextArticleId);
      navigate(`/reader?doc=${encodeURIComponent(nextArticleId)}`, { replace: true });
    } else {
      storage.clearCurrentArticleId();
      navigate('/reader', { replace: true });
    }
  };

  const routeDocId = searchParams.get('doc') ?? '';

  useEffect(() => {
    if (!routeDocId) {
      return;
    }

    if (!articles.some((article) => article.id === routeDocId)) {
      return;
    }

    if (pendingUrlArticleIdRef.current) {
      if (routeDocId === pendingUrlArticleIdRef.current) {
        pendingUrlArticleIdRef.current = null;
      } else {
        return;
      }
    }

    if (routeDocId === currentArticleIdRef.current || routeDocId === selectedDocId) {
      return;
    }

    handleArticleChange(routeDocId, { syncUrl: false });
  }, [routeDocId, articles, selectedDocId, handleArticleChange]);

  const handleSentenceClick = (sentence: SentenceItem, event: MouseEvent<HTMLSpanElement>) => {
    const noteTarget = event.target as HTMLElement | null;
    const clickedNoteId = noteTarget?.dataset.readerNoteId;

    if (clickedNoteId) {
      activateSentence(sentence);
      setSelectedReaderNoteId(clickedNoteId);
      setNoteDraft(null);
      clearSelectedTerm('other-sentence');
      closeTermPopover();
      return;
    }

    activateSentence(sentence);
    closeTermPopover();
    if (activeSentenceId !== sentence.id) {
      clearSelectedTerm('other-sentence');
    }
    setTermExplanation('');
    setNoteDraft(null);
    setSelectedReaderNoteId(null);
  };

  const updateTermPopoverPosition = useCallback((range?: TextRange | null, options?: { preserveSize?: boolean; source?: TermPopoverState['source']; forceRecalc?: boolean }) => {
    if (typeof window === 'undefined') {
      return;
    }

    // 如果是手动拖拽或 resize，且不是强制重新计算，只做 clamp
    if (isTermPopoverManualRef.current && termPopoverLayoutRef.current && !options?.forceRecalc) {
      setTermPopoverLayout(clampFloatingLayout(termPopoverLayoutRef.current));
      return;
    }

    const source = options?.source ?? termPopoverSourceRef.current;
    const { width, height } =
      options?.preserveSize && termPopoverLayoutRef.current
        ? {
            width: termPopoverLayoutRef.current.width,
            height: termPopoverLayoutRef.current.height,
          }
        : getTermPopoverDefaultDimensions(source);

    const anchor = readerPaperRef.current?.querySelector<HTMLElement>('[data-reader-active-sentence="true"]');
    const anchorRect = anchor?.getBoundingClientRect();
    const dockEl = document.querySelector<HTMLElement>('.reader-action-dock-inner');
    const dockRect = dockEl?.getBoundingClientRect();

    // Try to get the exact DOM rect of the selection (most accurate)
    let selectedRect: FloatingRect | null = null;
    if (typeof window !== 'undefined' && range) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && !sel.isCollapsed && anchor && anchor.contains(sel.anchorNode)) {
        const selRects = sel.getRangeAt(0).getClientRects();
        if (selRects.length > 0) {
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          for (let i = 0; i < selRects.length; i++) {
            const r = selRects[i]!;
            if (r.width < 0.5 && r.height < 0.5) continue;
            minX = Math.min(minX, r.left);
            minY = Math.min(minY, r.top);
            maxX = Math.max(maxX, r.right);
            maxY = Math.max(maxY, r.bottom);
          }
          if (Number.isFinite(minX)) {
            selectedRect = { top: minY, left: minX, width: maxX - minX, height: maxY - minY };
          }
        }
      }
    }

    // Fallback: use data-start/data-end spans
    if (!selectedRect && anchor && range) {
      const spans = anchor.querySelectorAll<HTMLElement>('[data-start][data-end]');
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      let found = false;
      spans.forEach((node) => {
        const start = Number.parseInt(node.dataset.start ?? '', 10);
        const end = Number.parseInt(node.dataset.end ?? '', 10);
        if (Number.isNaN(start) || Number.isNaN(end) || start >= range.end || end <= range.start) {
          return;
        }
        found = true;
        const domRects = node.getClientRects();
        for (let i = 0; i < domRects.length; i += 1) {
          const r = domRects[i]!;
          if (r.width < 0.5 && r.height < 0.5) continue;
          minX = Math.min(minX, r.left);
          minY = Math.min(minY, r.top);
          maxX = Math.max(maxX, r.right);
          maxY = Math.max(maxY, r.bottom);
        }
      });
      if (found) {
        selectedRect = { top: minY, left: minX, width: maxX - minX, height: maxY - minY };
      }
    }

    // Use selected rect, sentence anchor, or viewport center as final anchor
    const finalAnchor = selectedRect || anchorRect;
    if (!finalAnchor) {
      // No anchor at all — center in safe area
      const safeArea = getSafeArea(8);
      const layout: TermPopoverLayout = {
        left: Math.max(safeArea.left, (safeArea.left + safeArea.right) / 2 - width / 2),
        top: Math.max(safeArea.top, (safeArea.top + safeArea.bottom) / 2 - height / 2),
        width,
        height,
      };
      setTermPopoverLayout(clampTermPopoverLayout(layout, source));
      termPopoverLayoutRef.current = layout;
      return;
    }

    // Build avoidRects: keep the popover off controls and the selected term, but allow
    // partial sentence overlap so lookup stays close and doesn't jump around.
    const avoidRects: FloatingRect[] = [];
    if (dockRect && dockRect.width > 0 && dockRect.height > 0) {
      avoidRects.push({ top: dockRect.top, left: dockRect.left, width: dockRect.width, height: dockRect.height });
    }

    // Explicitly avoid the selected term rect (double protection)
    if (finalAnchor && finalAnchor.width > 0 && finalAnchor.height > 0) {
      avoidRects.push({
        top: finalAnchor.top - 20,
        left: finalAnchor.left - 20,
        width: finalAnchor.width + 40,
        height: finalAnchor.height + 40,
      });
    }

    const readerBodyEl = readerPaperRef.current;
    const readerBodyBounds = readerBodyEl
      ? (() => {
          const r = readerBodyEl.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        })()
      : null;

    let layout = resolveFloatingPosition({
      anchorRect: finalAnchor,
      floatingSize: { width, height },
      bounds: getTermPopoverSafeArea(),
      protectedRects: readTermPopoverProtectedChromeRects(),
      avoidRects,
      gap: 24,
      readerBodyBounds,
    });

    if (selectedRect) {
      const safeBounds = getTermPopoverSafeArea();
      layout = nudgeToAvoidCollision(layout, {
        top: selectedRect.top - 28,
        left: selectedRect.left - 28,
        width: selectedRect.width + 56,
        height: selectedRect.height + 56,
      }, safeBounds, 18);
    }

    setTermPopoverLayout(layout);
    termPopoverLayoutRef.current = layout;
  }, []);

  const openTermPopover = useCallback(
    (popover: TermPopoverState, range?: TextRange | null) => {
      const key = `${popover.term}\u0001${popover.sentence ?? ''}`;
      const isNewKey = lastTermPopoverKeyRef.current !== key;
      
      if (isNewKey) {
        isTermPopoverManualRef.current = false;
        setIsTermPopoverManual(false);
      }
      
      lastTermPopoverKeyRef.current = key;
      setTermPopover(popover);

      // 彻底冻结本地查词 Popover：仅在首次打开或重置位置时计算，之后滚动/resize 只做 clamp
      if (popover.source === 'local') {
        if (isNewKey && !isTermPopoverManualRef.current) {
          // 首次打开：计算初始位置
          updateTermPopoverPosition(range ?? selectedTermRangeRef.current, { source: popover.source });
          window.requestAnimationFrame(() => updateTermPopoverPosition(range ?? selectedTermRangeRef.current, { source: popover.source }));
        }
        // 非首次打开（比如从 AI 切换到 local）：保持当前位置，不重新计算
      } else if (!isTermPopoverManualRef.current) {
        // AI 解释仍保持一定的跟随性
        updateTermPopoverPosition(range ?? selectedTermRangeRef.current, { source: popover.source });
      }
    },
    [updateTermPopoverPosition],
  );

  const resetReaderSelection = useCallback(() => {
    // NEVER abort AI generation — only explicit cancel button can do that
    if (!generatingForSentenceIdRef.current) {
      activeAnalyzeControllerRef.current?.abort();
    }
    clearSelectedTerm('reader-empty-area');
    closeTermPopover();
    setTermExplanation('');
    // Don't clear active sentence or panel state during generation
    if (!generatingForSentenceIdRef.current) {
      setActiveSentenceId(null);
      setPanelState({ type: 'idle' });
    }
    setNoteDraft(null);
    setSelectedReaderNoteId(null);
    setNotice('');
  }, [clearSelectedTerm, closeTermPopover]);

  const handleReaderPaperMouseDown = useCallback((event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;

    if (!target || !readerPaperRef.current?.contains(target)) {
      return;
    }

    const tagName = target.tagName.toLowerCase();
    if (
      tagName === 'input' ||
      tagName === 'textarea' ||
      tagName === 'select' ||
      target.isContentEditable ||
      target.closest('[data-reader-sentence="true"]') ||
      target.closest('[data-interactive="true"]') ||
      target.closest('[data-term-popover="true"]') ||
      target.closest('.reader-action-dock')
    ) {
      return;
    }

    resetReaderSelection();
  }, [resetReaderSelection]);

  const handleTermPopoverDragStart = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button')) {
      return;
    }
    const layout = termPopoverLayoutRef.current;
    if (!layout) {
      return;
    }
    const popoverEl = event.currentTarget.closest('[data-term-popover="true"]') as HTMLElement | null;

    event.preventDefault();
    isTermPopoverManualRef.current = true;
    setIsTermPopoverManual(true);
    const startX = event.clientX;
    const startY = event.clientY;
    const startPos = { ...layout };
    const dragBounds = getTermPopoverSafeArea();
    let frame = 0;
    let latestEvent: PointerEvent | null = null;
    document.body.style.userSelect = 'none';
    popoverEl?.classList.add('reader-term-popover--moving');

    const handleMove = (moveEvent: PointerEvent) => {
      latestEvent = moveEvent;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const currentEvent = latestEvent;
        if (!currentEvent) return;
        const next = clampTermPopoverFast({
          ...startPos,
          left: startPos.left + currentEvent.clientX - startX,
          top: startPos.top + currentEvent.clientY - startY,
        }, dragBounds);
        termPopoverLayoutRef.current = next;
        if (popoverEl) {
          popoverEl.style.transform = `translate3d(${next.left - startPos.left}px, ${next.top - startPos.top}px, 0)`;
        }
      });
    };

    const handleUp = () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
      const next = termPopoverLayoutRef.current;
      document.body.style.userSelect = '';
      if (next) {
        if (popoverEl) {
          popoverEl.style.transform = '';
          popoverEl.style.left = `${next.left}px`;
          popoverEl.style.top = `${next.top}px`;
          window.requestAnimationFrame(() => {
            popoverEl.classList.remove('reader-term-popover--moving');
          });
        }
        setTermPopoverLayout(next);
      }
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  }, []);

  const handleTermPopoverResizeStart = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const layout = termPopoverLayoutRef.current;
    if (!layout) {
      return;
    }

    const startX = event.clientX;
    const startY = event.clientY;
    const startW = layout.width;
    const startH = layout.height;
    const resizeBounds = getTermPopoverSafeArea();
    const source = termPopoverSourceRef.current;
    const resizeLimits = getTermPopoverSizeLimits(source);
    const maxWidthFromLeft = Math.max(resizeLimits.minW, resizeBounds.right - layout.left);
    const maxHeightFromTop = Math.max(resizeLimits.minH, resizeBounds.bottom - layout.top);
    const resizeHandle = event.currentTarget;
    const popoverEl = resizeHandle.closest('[data-term-popover="true"]') as HTMLElement | null;
    let frame = 0;
    let latestEvent: PointerEvent | null = null;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'nwse-resize';
    try {
      resizeHandle.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }

    const handleMove = (moveEvent: PointerEvent) => {
      latestEvent = moveEvent;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const currentEvent = latestEvent;
        if (!currentEvent) return;
        const dw = currentEvent.clientX - startX;
        const dh = currentEvent.clientY - startY;
        isTermPopoverManualRef.current = true;
        setIsTermPopoverManual(true);
        const next = {
          ...layout,
          width: Math.min(resizeLimits.maxW, maxWidthFromLeft, Math.max(resizeLimits.minW, startW + dw)),
          height: Math.min(resizeLimits.maxH, maxHeightFromTop, Math.max(resizeLimits.minH, startH + dh)),
        };
        termPopoverLayoutRef.current = next;
        if (popoverEl) {
          popoverEl.style.top = `${next.top}px`;
          popoverEl.style.left = `${next.left}px`;
          popoverEl.style.width = `${next.width}px`;
          popoverEl.style.height = `${next.height}px`;
        }
      });
    };

    const handleUp = (upEvent: PointerEvent) => {
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      try {
        resizeHandle.releasePointerCapture(upEvent.pointerId);
      } catch {
        /* ignore */
      }
      const cur = termPopoverLayoutRef.current;
      if (cur) {
        setTermPopoverLayout(cur);
        if (source === 'ai') {
          writeTermPopoverSessionSize({ width: cur.width, height: cur.height });
        } else {
          writeDictionaryPopoverPrefs({ width: cur.width, height: cur.height });
        }
        termPopoverLayoutRef.current = cur;
      }
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  }, []);

  const resetTermPopoverPosition = useCallback(() => {
    isTermPopoverManualRef.current = false;
    setIsTermPopoverManual(false);
    updateTermPopoverPosition(selectedTermRangeRef.current ?? selectedTermRange, { preserveSize: true, source: termPopover?.source ?? 'ai', forceRecalc: true });
  }, [selectedTermRange, termPopover?.source, updateTermPopoverPosition]);

  const openTermAnnotation = useCallback((sentence: SentenceItem, annotation: TermAnnotation) => {
    activateSentence(sentence);
    const range =
      typeof annotation.startOffset === 'number' && typeof annotation.endOffset === 'number'
        ? { start: annotation.startOffset, end: annotation.endOffset }
        : findTextRanges(sentence.text, annotation.selectedText)[0];

    if (range) {
      setStableTermSelection(sentence, range);
    } else {
      setSelectedTermText(annotation.selectedText);
      selectedTermSentenceIdRef.current = sentence.id;
      setSelectedTermSentenceId(sentence.id);
      setSelectedTermRange(null);
      selectedTermRangeRef.current = null;
    }

    setSelectedReaderNoteId(null);
    setNoteDraft(null);
    setTermExplanation(annotation.aiExplanation);
    const phoneticInfo = resolveTermPhonetic({ term: annotation.selectedText, annotation, aiExplanation: annotation.aiExplanation });
    const hydratedAnnotation = phoneticInfo.phonetic && !annotation.phonetic
      ? storage.upsertTermAnnotation({ ...annotation, ...phoneticInfo })
      : annotation;
    if (hydratedAnnotation !== annotation) {
      setTermAnnotations(storage.getTermAnnotations());
    }
    openTermPopover({
      term: hydratedAnnotation.selectedText,
      explanation: hydratedAnnotation.aiExplanation,
      source: 'ai',
      sentence: hydratedAnnotation.sentence || sentence.text,
      annotation: hydratedAnnotation,
      ...phoneticInfo,
      provider: hydratedAnnotation.provider,
      model: hydratedAnnotation.model,
      generatedAt: hydratedAnnotation.updatedAt ?? hydratedAnnotation.createdAt,
    }, range);
  }, [activateSentence, openTermPopover, setStableTermSelection]);

  const handleTermPointerDown = (sentence: SentenceItem, token: SentenceToken, event: ReactPointerEvent<HTMLSpanElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (token.type !== 'word') {
      return;
    }

    const currentRange = selectedTermRangeRef.current ?? selectedTermRange;
    const isSameSelectedTerm =
      selectedTermSentenceIdRef.current === sentence.id &&
      currentRange?.start === token.start &&
      currentRange?.end === token.end;

    if (isSameSelectedTerm) {
      clearSelectedTerm('cancel-button');
      closeTermPopover();
      setTermExplanation('');
      setIsSelectingTerm(false);
      isSelectingTermRef.current = false;
      return;
    }

    window.getSelection()?.removeAllRanges();
    activateSentence(sentence);
    if (activeSentenceId !== sentence.id) {
      isFirstActivationTokenClickRef.current = true;
      // Clear all stale term selection state from previous sentence
      selectedTermRangeRef.current = null;
      selectedTermSentenceIdRef.current = null;
      termSelectionAnchorIndexRef.current = null;
      termSelectionAnchorEndIndexRef.current = null;
      setSelectedTermText('');
      setSelectedTermRange(null);
      setSelectedTermSentenceId(null);
      closeTermPopover();
      return;
    }
    const sentenceElement = event.currentTarget.closest('[data-reader-sentence="true"]') as HTMLElement | null;
    sentenceElement?.setPointerCapture?.(event.pointerId);
    setNoteDraft(null);
    setSelectedReaderNoteId(null);
    setNotice('');
    closeTermPopover();
    setIsSelectingTerm(true);
    lastHoveredTokenRef.current = `${token.start}-${token.end}`;
    isSelectingTermRef.current = true;
    termSelectionAnchorIndexRef.current = token.start;
    termSelectionAnchorEndIndexRef.current = token.end;
    setTermSelectionAnchorIndex(token.start);
    setTermSelectionFocusIndex(token.end);
    setTermSelectionAnchorEndIndex(token.end);
    setStableTermSelection(sentence, { start: token.start, end: token.end });
    setTermExplanation('');
  };

  const handleTermPointerMove = (sentence: SentenceItem, event: ReactPointerEvent<HTMLSpanElement>) => {
    const anchorIndex = termSelectionAnchorIndexRef.current ?? termSelectionAnchorIndex;
    const anchorEndIndex = termSelectionAnchorEndIndexRef.current ?? termSelectionAnchorEndIndex;

    const selectionSentenceId = selectedTermSentenceIdRef.current ?? selectedTermSentenceId;

    if (!isSelectingTermRef.current || selectionSentenceId !== sentence.id || anchorIndex === null || anchorEndIndex === null) {
      return;
    }

    const target = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
    const tokenElement = target?.closest('[data-token-type="word"]') as HTMLElement | null;

    if (!tokenElement || !event.currentTarget.contains(tokenElement)) {
      return;
    }

    const tokenStart = Number(tokenElement.dataset.start);
    const tokenEnd = Number(tokenElement.dataset.end);
    const tokenKey = `${tokenStart}-${tokenEnd}`;

    if (!Number.isFinite(tokenStart) || !Number.isFinite(tokenEnd) || lastHoveredTokenRef.current === tokenKey) {
      return;
    }

    lastHoveredTokenRef.current = tokenKey;

    const focusIndex = tokenStart < anchorIndex ? tokenStart : tokenEnd;
    const nextRange = tokenStart < anchorIndex
      ? { start: focusIndex, end: anchorEndIndex }
      : { start: anchorIndex, end: focusIndex };

    setTermSelectionFocusIndex(focusIndex);
    setStableTermSelection(sentence, nextRange);
  };

  const handleTermPointerUp = (sentence: SentenceItem, event: ReactPointerEvent<HTMLSpanElement>) => {
    event.preventDefault();
    event.stopPropagation();
    isSelectingTermRef.current = false;
    lastHoveredTokenRef.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsSelectingTerm(false);

    const range = selectedTermRangeRef.current ?? selectedTermRange;

    if (range) {
      setStableTermSelection(sentence, range);
      showTermToolsForSelection(sentence.text.slice(range.start, range.end));
    }
  };

  const handleTermDoubleClick = (sentence: SentenceItem, token: SentenceToken, event: MouseEvent<HTMLSpanElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (token.type !== 'word') {
      return;
    }

    setIsSelectingTerm(false);
    isSelectingTermRef.current = false;
    setStableTermSelection(sentence, { start: token.start, end: token.end });
    showTermToolsForSelection(sentence.text.slice(token.start, token.end));
  };

  const handleTranslate = useCallback(async () => {
    if (!activeSentence || isTranslating) {
      return;
    }

    if (activeSentence.savedNote?.translation) {
      setPanelState({
        type: 'sentence',
        text: activeSentence.text,
        translation: activeSentence.savedNote.translation,
        localTranslationHint: activeSentence.savedNote.localTranslationHint,
        analysis: activeSentence.savedNote.analysis,
        analysisPurpose: activeSentence.savedNote.analysisPurpose,
        outputDepth: activeSentence.savedNote.outputDepth,
        analysisVersion: activeSentence.savedNote.analysisVersion,
        analysisDetailLevel: activeSentence.savedNote.analysisDetailLevel,
        analysisMode: activeSentence.savedNote.analysisMode,
        analysisGeneratedAt: activeSentence.savedNote.analysisGeneratedAt,
        analysisEditedAt: activeSentence.savedNote.analysisEditedAt,
        analysisEditedManually: activeSentence.savedNote.analysisEditedManually,
        analysisModel: activeSentence.savedNote.analysisModel,
        analysisProvider: activeSentence.savedNote.analysisProvider,
        sentenceStructure: activeSentence.savedNote.sentenceStructure,
        sentenceStructureStatus: activeSentence.savedNote.sentenceStructureStatus,
        sentenceStructureError: activeSentence.savedNote.sentenceStructureError,
        saved: Boolean(activeSentence.savedNote.analysis),
      });
      return;
    }

    if (readerSettings.translationMode === 'local') {
      const localTranslationHint = activeSentence.savedNote?.localTranslationHint ?? createLocalTranslationHint(activeSentence.text);
      const note = upsertSentenceNote({ sentence: activeSentence, localTranslationHint });

      setPanelState({
        type: 'sentence',
        text: activeSentence.text,
        translation: note?.translation,
        localTranslationHint,
        analysis: note?.analysis,
        analysisPurpose: note?.analysisPurpose,
        outputDepth: note?.outputDepth,
        analysisVersion: note?.analysisVersion,
        analysisDetailLevel: note?.analysisDetailLevel,
        analysisMode: note?.analysisMode,
        analysisGeneratedAt: note?.analysisGeneratedAt,
        analysisEditedAt: note?.analysisEditedAt,
        analysisEditedManually: note?.analysisEditedManually,
        analysisModel: note?.analysisModel,
        analysisProvider: note?.analysisProvider,
        sentenceStructure: note?.sentenceStructure,
        sentenceStructureStatus: note?.sentenceStructureStatus,
        sentenceStructureError: note?.sentenceStructureError,
        saved: Boolean(note?.analysis),
      });
      showNotice('已使用本地词义辅助，不调用 AI。');
      return;
    }

    setIsTranslating(true);
    setNotice('');
    setPanelState({
      type: 'loading',
      text: activeSentence.text,
      message: '正在翻译当前句子...',
    });

    try {
      const translation = await translateText(activeSentence.text, selectedDoc?.content);
      const note = upsertSentenceNote({ sentence: activeSentence, translation });
      setPanelState({
        type: 'sentence',
        text: activeSentence.text,
        translation,
        localTranslationHint: note?.localTranslationHint,
        analysis: note?.analysis,
        analysisPurpose: note?.analysisPurpose,
        outputDepth: note?.outputDepth,
        analysisVersion: note?.analysisVersion,
        analysisDetailLevel: note?.analysisDetailLevel,
        analysisMode: note?.analysisMode,
        analysisGeneratedAt: note?.analysisGeneratedAt,
        analysisEditedAt: note?.analysisEditedAt,
        analysisEditedManually: note?.analysisEditedManually,
        analysisModel: note?.analysisModel,
        analysisProvider: note?.analysisProvider,
        sentenceStructure: note?.sentenceStructure,
        sentenceStructureStatus: note?.sentenceStructureStatus,
        sentenceStructureError: note?.sentenceStructureError,
        saved: Boolean(note?.analysis),
      });
      showNotice('翻译已保存，下次点击该句会直接复用。');
    } catch (error) {
      setPanelState({
        type: 'error',
        text: activeSentence.text,
        message: error instanceof Error ? error.message : '翻译失败，请稍后重试。',
      });
    } finally {
      setIsTranslating(false);
    }
  }, [activeSentence, isTranslating, readerSettings.translationMode, selectedDoc, upsertSentenceNote]);

  const confirmCloseReadingCost = useCallback((depth: OutputDepth, skipCostConfirm?: boolean) => {
    if (skipCostConfirm || depth === 'quick' || depth === 'standard') {
      return true;
    }

    const confirmations = storage.getCloseReadingConfirmations();

    if (depth === 'deep' && confirmations.detailedConfirmed) {
      return true;
    }

    setCostConfirmDepth(depth);
    return false;
  }, []);

  const handleCancelAnalyze = useCallback(() => {
    activeAnalyzeControllerRef.current?.abort();
    activeStructureControllerRef.current?.abort();
  }, []);

  const handleAnalyze = useCallback(async (options: CloseReadingAnalyzeOptions = {}) => {
    if (!activeSentence || isAnalyzing) {
      return;
    }

    if (activeSentence.savedNote?.analysis && !options.force) {
      setPanelState({
        type: 'sentence',
        text: activeSentence.text,
        translation: activeSentence.savedNote.translation,
        localTranslationHint: activeSentence.savedNote.localTranslationHint,
        analysis: activeSentence.savedNote.analysis,
        analysisPurpose: activeSentence.savedNote.analysisPurpose,
        outputDepth: activeSentence.savedNote.outputDepth,
        analysisVersion: activeSentence.savedNote.analysisVersion,
        analysisDetailLevel: activeSentence.savedNote.analysisDetailLevel,
        analysisMode: activeSentence.savedNote.analysisMode,
        analysisGeneratedAt: activeSentence.savedNote.analysisGeneratedAt,
        analysisModel: activeSentence.savedNote.analysisModel,
        analysisProvider: activeSentence.savedNote.analysisProvider,
        sentenceStructure: activeSentence.savedNote.sentenceStructure,
        sentenceStructureStatus: activeSentence.savedNote.sentenceStructureStatus,
        sentenceStructureError: activeSentence.savedNote.sentenceStructureError,
        stepwiseSections: activeSentence.savedNote.stepwiseSections,
        stepwiseStatus: activeSentence.savedNote.stepwiseStatus,
        stepwiseErrors: activeSentence.savedNote.stepwiseErrors,
        saved: true,
      });
      return;
    }

    if (activeSentence.savedNote?.analysis && options.force && !options.skipOverwriteConfirm) {
      const shouldOverwrite = window.confirm('这句已经保存过精读分析。确定重新生成并覆盖旧分析吗？');

      if (!shouldOverwrite) {
        return;
      }
    }

    const { purpose, depth } = resolveReaderPurposeDepth(readerSettings);

    if (!confirmCloseReadingCost(depth, options.skipCostConfirm)) {
      return;
    }

    const abortController = new AbortController();
    activeAnalyzeControllerRef.current = abortController;
    generatingForSentenceIdRef.current = activeSentence.id;
    lastAnalyzeOptionsRef.current = {
      force: options.force,
      skipCostConfirm: depth !== 'full',
      skipOverwriteConfirm: true,
    };
    setIsAnalyzing(true);
    setNotice('');
    setPanelState({
      type: 'loading',
      text: activeSentence.text,
      message: '正在生成详细精读，句子主干会在后台补全...',
    });

    try {
      const sentenceForGeneration = activeSentence;
      let generatedSentenceStructure: SentenceStructure | null = null;
      let sentenceStructureError: string | undefined;

      const analysisMetadata = createAnalysisMetadata(readerSettings);
      const hadSentenceNote = Boolean(activeSentence.savedNote);

      if (import.meta.env.DEV) {
        const willRunStepwise = depth === 'stepwise';
        console.log('[Stepwise pipeline]', {
          enabled: willRunStepwise,
          depth,
          purpose,
          willRunStepwise,
          willRunLegacyCloseReading: !willRunStepwise,
        });
        console.log('[OutputDepth Reader]', {
          currentDepth: depth,
          isStepwise: depth === 'stepwise',
          source: 'handleAnalyze',
        });
      }

      if (depth === 'stepwise') {
        // ── Stepwise pipeline ──
        const stepwiseSectionData: StepwiseSectionData = {};
        const stepwiseStatus: StepwiseStatus = {
          sentenceStructure: 'loading',
          senseCoreGrammar: 'idle',
          ieltsSynonym: 'idle',
          writingTransferPractice: 'idle',
        };
        const stepwiseErrors: StepwiseErrors = {};

        const commonInput = {
          sentence: activeSentence.text,
          previousSentence: activeSentenceContext.previousSentence,
          nextSentence: activeSentenceContext.nextSentence,
          paragraphText: activeSentence.paragraphText,
          articleTitle: selectedDoc?.title,
          signal: abortController.signal,
        };

        // Step 1/4: Sentence structure
        logStepwiseModuleStart('sentenceStructure');
        setPanelState({
          type: 'loading',
          text: activeSentence.text,
          message: '第 1/4 步：正在生成句子主干结构...',
        });
        try {
          generatedSentenceStructure = await generateStructureWithTimeout(sentenceForGeneration, abortController.signal);
          stepwiseStatus.sentenceStructure = 'success';
        } catch (err) {
          stepwiseStatus.sentenceStructure = 'failed';
          stepwiseErrors.sentenceStructure = formatErrorMessage(err);
          if (!abortController.signal.aborted && import.meta.env.DEV) {
            console.warn('[Stepwise] sentenceStructure failed.', err);
          }
        }
        logStepwiseModuleResult(
          'sentenceStructure',
          stepwiseStatus.sentenceStructure,
          generatedSentenceStructure ? JSON.stringify(generatedSentenceStructure).length : 0,
          Boolean(generatedSentenceStructure),
        );

        // Step 2/4: Sense groups + core meaning + grammar
        if (!abortController.signal.aborted) {
          logStepwiseModuleStart('senseCoreGrammar');
          setPanelState({
            type: 'loading',
            text: activeSentence.text,
            message: '第 2/4 步：正在生成意群拆分+核心意思+语法拆解...',
          });
          stepwiseStatus.senseCoreGrammar = 'loading';
          try {
            stepwiseSectionData.senseGroupsMarkdown = await generateSenseCoreGrammar(commonInput);
            stepwiseSectionData.senseGroups = parseSenseGroupsFromRaw(stepwiseSectionData.senseGroupsMarkdown);
            stepwiseStatus.senseCoreGrammar = 'success';
          } catch (err) {
            stepwiseStatus.senseCoreGrammar = 'failed';
            stepwiseErrors.senseCoreGrammar = formatErrorMessage(err);
            if (!abortController.signal.aborted && import.meta.env.DEV) {
              console.warn('[Stepwise] senseCoreGrammar failed.', err);
            }
          }
          logStepwiseModuleResult(
            'senseCoreGrammar',
            stepwiseStatus.senseCoreGrammar,
            stepwiseSectionData.senseGroupsMarkdown?.length ?? 0,
            Boolean(stepwiseSectionData.senseGroups && stepwiseSectionData.senseGroups.length > 0),
          );
          if (import.meta.env.DEV && stepwiseSectionData.senseGroups) {
            const groups = stepwiseSectionData.senseGroups;
            const allFields = ['englishFragment', 'chineseMeaning', 'function', 'readingTip', 'logicRelation'] as const;
            const missingFields: string[] = [];
            for (const g of groups) {
              for (const f of allFields) {
                if (!g[f] || g[f].trim().length === 0) {
                  missingFields.push(`${f} (group ${groups.indexOf(g) + 1})`);
                }
              }
            }
            console.log('[SenseGroups parse]', {
              rawLength: stepwiseSectionData.senseGroupsMarkdown?.length ?? 0,
              groupCount: groups.length,
              firstGroup: groups[0] ?? null,
              missingFields: missingFields.length > 0 ? missingFields : 'none',
            });
          }
        }

        // Step 3/4: IELTS reading + synonym
        if (!abortController.signal.aborted) {
          logStepwiseModuleStart('ieltsSynonym');
          setPanelState({
            type: 'loading',
            text: activeSentence.text,
            message: '第 3/4 步：正在生成雅思阅读重点+同义替换...',
          });
          stepwiseStatus.ieltsSynonym = 'loading';
          try {
            stepwiseSectionData.ieltsReadingFocusMarkdown = await generateIeltsReadingSynonym(commonInput);
            stepwiseStatus.ieltsSynonym = 'success';
          } catch (err) {
            stepwiseStatus.ieltsSynonym = 'failed';
            stepwiseErrors.ieltsSynonym = formatErrorMessage(err);
            if (!abortController.signal.aborted && import.meta.env.DEV) {
              console.warn('[Stepwise] ieltsSynonym failed.', err);
            }
          }
          logStepwiseModuleResult(
            'ieltsSynonym',
            stepwiseStatus.ieltsSynonym,
            stepwiseSectionData.ieltsReadingFocusMarkdown?.length ?? 0,
            stepwiseStatus.ieltsSynonym === 'success',
          );
        }

        // Step 4/4: Writing transfer + templates + practice
        if (!abortController.signal.aborted) {
          logStepwiseModuleStart('writingTransferPractice');
          setPanelState({
            type: 'loading',
            text: activeSentence.text,
            message: '第 4/4 步：正在生成写作迁移+句式模板+仿写任务...',
          });
          stepwiseStatus.writingTransferPractice = 'loading';
          try {
            stepwiseSectionData.writingTransferMarkdown = await generateWritingTransferPractice(commonInput);
            stepwiseStatus.writingTransferPractice = 'success';
          } catch (err) {
            stepwiseStatus.writingTransferPractice = 'failed';
            stepwiseErrors.writingTransferPractice = formatErrorMessage(err);
            if (!abortController.signal.aborted && import.meta.env.DEV) {
              console.warn('[Stepwise] writingTransferPractice failed.', err);
            }
          }
          logStepwiseModuleResult(
            'writingTransferPractice',
            stepwiseStatus.writingTransferPractice,
            stepwiseSectionData.writingTransferMarkdown?.length ?? 0,
            stepwiseStatus.writingTransferPractice === 'success',
          );
        }

        // Assemble combined analysis markdown
        const analysisParts: string[] = [];
        if (stepwiseSectionData.senseGroupsMarkdown) {
          analysisParts.push(`<!-- stepwise:senseCoreGrammar -->\n${stepwiseSectionData.senseGroupsMarkdown}`);
        }
        if (stepwiseSectionData.ieltsReadingFocusMarkdown) {
          analysisParts.push(`<!-- stepwise:ieltsSynonym -->\n${stepwiseSectionData.ieltsReadingFocusMarkdown}`);
        }
        if (stepwiseSectionData.writingTransferMarkdown) {
          analysisParts.push(`<!-- stepwise:writingTransferPractice -->\n${stepwiseSectionData.writingTransferMarkdown}`);
        }
        const analysis = analysisParts.length > 0
          ? sanitizeAnalysisContent(analysisParts.join('\n\n---\n\n'))
          : '';

        const allFailed = analysisParts.length === 0 && stepwiseStatus.sentenceStructure === 'failed';

        if (abortController.signal.aborted) {
          // Save partial results before bailing
          upsertSentenceNote({
            sentence: activeSentence,
            translation: activeSentence.savedNote?.translation,
            localTranslationHint: activeSentence.savedNote?.localTranslationHint,
            analysis,
            sentenceStructure: generatedSentenceStructure,
            sentenceStructureStatus: generatedSentenceStructure ? 'success' : 'failed',
            sentenceStructureError,
            stepwiseSections: stepwiseSectionData,
            stepwiseStatus,
            stepwiseErrors,
            ...analysisMetadata,
          });
          return;
        }

        if (allFailed) {
          throw new Error('超深度分步精读所有模块都失败了。请检查 AI Provider 设置后重试。');
        }

        const updatedNote = upsertSentenceNote({
          sentence: activeSentence,
          translation: activeSentence.savedNote?.translation,
          localTranslationHint: activeSentence.savedNote?.localTranslationHint,
          analysis,
          sentenceStructure: generatedSentenceStructure,
          sentenceStructureStatus: generatedSentenceStructure ? 'success' : 'failed',
          sentenceStructureError,
          stepwiseSections: stepwiseSectionData,
          stepwiseStatus,
          stepwiseErrors,
          ...analysisMetadata,
        });

        setPanelState({
          type: 'sentence',
          text: activeSentence.text,
          translation: updatedNote?.translation ?? activeSentence.savedNote?.translation,
          localTranslationHint: updatedNote?.localTranslationHint ?? activeSentence.savedNote?.localTranslationHint,
          analysis,
          analysisPurpose: updatedNote?.analysisPurpose ?? analysisMetadata.analysisPurpose,
          outputDepth: updatedNote?.outputDepth ?? analysisMetadata.outputDepth,
          analysisVersion: updatedNote?.analysisVersion ?? analysisMetadata.analysisVersion,
          analysisDetailLevel: updatedNote?.analysisDetailLevel ?? analysisMetadata.analysisDetailLevel,
          analysisMode: updatedNote?.analysisMode ?? analysisMetadata.analysisMode,
          analysisGeneratedAt: updatedNote?.analysisGeneratedAt ?? analysisMetadata.analysisGeneratedAt,
          analysisModel: updatedNote?.analysisModel ?? analysisMetadata.analysisModel,
          analysisProvider: updatedNote?.analysisProvider ?? analysisMetadata.analysisProvider,
          sentenceStructure: generatedSentenceStructure,
          sentenceStructureStatus: generatedSentenceStructure ? 'success' : 'failed',
          sentenceStructureError,
          stepwiseSections: stepwiseSectionData,
          stepwiseStatus,
          stepwiseErrors,
          saved: true,
        });

        setAutoSaveStatus(hadSentenceNote ? 'updated' : 'created');
        const successCount = [
          stepwiseStatus.sentenceStructure,
          stepwiseStatus.senseCoreGrammar,
          stepwiseStatus.ieltsSynonym,
          stepwiseStatus.writingTransferPractice,
        ].filter((s) => s === 'success').length;
        showNotice(
          `超深度分步精读完成：${successCount}/4 模块成功${
            successCount < 4 ? '，失败模块可单独重试' : ''
          }`,
        );
      } else {
        // ── Original single-prompt path (non-stepwise) ──
        let structureSettled = false;

        const structurePromise = generateStructureWithTimeout(sentenceForGeneration, abortController.signal)
          .then((structure) => {
            structureSettled = true;
            generatedSentenceStructure = structure;
            return { status: 'fulfilled' as const, value: structure };
          })
          .catch((structureError: unknown) => {
            structureSettled = true;
            sentenceStructureError = formatErrorMessage(structureError);
            if (!abortController.signal.aborted && import.meta.env.DEV) {
              console.warn('[SentenceStructure API] failed; continuing close reading without structure JSON.', structureError);
            }
            return { status: 'rejected' as const, reason: structureError };
          });

        const analysisRaw = await analyzeSentence({
          text: activeSentence.text,
          previousSentence: activeSentenceContext.previousSentence,
          nextSentence: activeSentenceContext.nextSentence,
          paragraphText: activeSentence.paragraphText,
          articleTitle: selectedDoc?.title,
          analysisPurpose: purpose,
          outputDepth: depth,
          signal: abortController.signal,
        });

        if (import.meta.env.DEV) {
          const hasFence = /```\s*sentenceStructure/.test(analysisRaw);
          console.log('[AI markdown raw] hasSentenceStructureFence:', hasFence);
          console.log('[AI markdown raw] preview:', analysisRaw.slice(0, 500));
        }

        const analysisClean = analysisRaw.replace(/```\s*sentenceStructure\s*\n[\s\S]*?\n\s*```\n?/g, '');
        const analysis = sanitizeAnalysisContent(analysisClean);

        if (import.meta.env.DEV) {
          const hasFence = /```\s*sentenceStructure/.test(analysis);
          console.log('[AI sanitized] hasSentenceStructureFence:', hasFence);
          console.log('[AI sanitized] sentenceStructure prop:', !!generatedSentenceStructure);
        }

        const updatedNote = upsertSentenceNote({
          sentence: activeSentence,
          translation: activeSentence.savedNote?.translation,
          localTranslationHint: activeSentence.savedNote?.localTranslationHint,
          analysis,
          sentenceStructure: generatedSentenceStructure,
          sentenceStructureStatus: generatedSentenceStructure ? 'success' : structureSettled ? 'failed' : 'loading',
          sentenceStructureError,
          ...analysisMetadata,
        });

        const initialStructureStatus: SentenceStructureStatus = generatedSentenceStructure
          ? 'success'
          : structureSettled
            ? 'failed'
            : 'loading';

        setPanelState({
          type: 'sentence',
          text: activeSentence.text,
          translation: updatedNote?.translation ?? activeSentence.savedNote?.translation,
          localTranslationHint: updatedNote?.localTranslationHint ?? activeSentence.savedNote?.localTranslationHint,
          analysis,
          analysisPurpose: updatedNote?.analysisPurpose ?? analysisMetadata.analysisPurpose,
          outputDepth: updatedNote?.outputDepth ?? analysisMetadata.outputDepth,
          analysisVersion: updatedNote?.analysisVersion ?? analysisMetadata.analysisVersion,
          analysisDetailLevel: updatedNote?.analysisDetailLevel ?? analysisMetadata.analysisDetailLevel,
          analysisMode: updatedNote?.analysisMode ?? analysisMetadata.analysisMode,
          analysisGeneratedAt: updatedNote?.analysisGeneratedAt ?? analysisMetadata.analysisGeneratedAt,
          analysisModel: updatedNote?.analysisModel ?? analysisMetadata.analysisModel,
          analysisProvider: updatedNote?.analysisProvider ?? analysisMetadata.analysisProvider,
          sentenceStructure: generatedSentenceStructure,
          sentenceStructureStatus: initialStructureStatus,
          sentenceStructureError,
          saved: true,
        });

        setAutoSaveStatus(hadSentenceNote ? 'updated' : 'created');
        showNotice(
          generatedSentenceStructure
            ? (hadSentenceNote ? '已更新句子库' : '已自动保存到句子库')
            : initialStructureStatus === 'loading'
              ? '已生成精读；句子主干结构正在后台生成。'
              : '已生成精读；句子主干结构可稍后重试。',
        );

        void structurePromise.then((result) => {
          if (abortController.signal.aborted) {
            return;
          }

          const nextStatus: SentenceStructureStatus = result.status === 'fulfilled' ? 'success' : 'failed';
          const nextStructure = result.status === 'fulfilled' ? result.value : null;
          const nextError = result.status === 'fulfilled' ? undefined : formatErrorMessage(result.reason);
          const note = upsertSentenceNote({
            sentence: sentenceForGeneration,
            sentenceStructure: nextStructure,
            sentenceStructureStatus: nextStatus,
            sentenceStructureError: nextError,
          });

          setPanelState((current) => {
            if (current.type !== 'sentence' || current.text !== sentenceForGeneration.text) {
              return current;
            }
            return {
              ...current,
              sentenceStructure: nextStructure ?? current.sentenceStructure,
              sentenceStructureStatus: nextStatus,
              sentenceStructureError: nextError,
              saved: Boolean(note?.analysis ?? current.analysis),
            };
          });

          if (result.status === 'fulfilled') {
            showNotice('句子主干结构已生成');
          }
        });
      }
    } catch (error) {
      if (abortController.signal.aborted) {
        setPanelState({
          type: 'cancelled',
          text: activeSentence.text,
          message: '已取消生成',
        });
        return;
      }

      setPanelState({
        type: 'error',
        text: activeSentence.text,
        message: error instanceof Error ? error.message : 'AI 精读失败，请稍后重试。',
        action: 'analysis',
      });
    } finally {
      if (activeAnalyzeControllerRef.current === abortController) {
        activeAnalyzeControllerRef.current = null;
      }
      generatingForSentenceIdRef.current = null;
      setIsAnalyzing(false);
    }
  }, [activeSentence, activeSentenceContext.nextSentence, activeSentenceContext.previousSentence, confirmCloseReadingCost, generateStructureWithTimeout, isAnalyzing, readerSettings, selectedDoc?.title, upsertSentenceNote]);

  const handleRetrySentenceStructure = useCallback(async () => {
    if (!activeSentence) {
      return;
    }

    const aiSettings = storage.getAiSettings();

    if (import.meta.env.DEV) {
      console.log('[SentenceStructure retry]', {
        provider: aiSettings.provider,
        model: aiSettings.model,
        previousStatus: panelState.type === 'sentence' ? panelState.sentenceStructureStatus : activeSentence.savedNote?.sentenceStructureStatus,
        previousError: panelState.type === 'sentence' ? panelState.sentenceStructureError : activeSentence.savedNote?.sentenceStructureError,
        willClearOldStatus: true,
        willCallApi: !isLikelyUnsupportedStructureModel(aiSettings),
      });
    }

    activeStructureControllerRef.current?.abort();
    setPanelState((current) => current.type === 'sentence' && current.text === activeSentence.text
      ? {
          ...current,
          sentenceStructureStatus: 'loading',
          sentenceStructureError: undefined,
        }
      : current);
    upsertSentenceNote({
      sentence: activeSentence,
      sentenceStructureStatus: 'loading',
      sentenceStructureError: undefined,
    });
    showNotice('正在重新生成句子主干结构...');

    try {
      const structure = await generateStructureWithTimeout(activeSentence, undefined, SENTENCE_STRUCTURE_RETRY_TIMEOUT_MS);
      const note = upsertSentenceNote({
        sentence: activeSentence,
        sentenceStructure: structure,
        sentenceStructureStatus: 'success',
        sentenceStructureError: undefined,
      });

      setPanelState((current) => current.type === 'sentence' && current.text === activeSentence.text
        ? {
            ...current,
            sentenceStructure: structure,
            sentenceStructureStatus: 'success',
            sentenceStructureError: undefined,
            saved: Boolean(note?.analysis ?? current.analysis),
          }
        : current);
      showNotice('句子主干结构已生成');
    } catch (error) {
      const message = formatErrorMessage(error);
      upsertSentenceNote({
        sentence: activeSentence,
        sentenceStructureStatus: 'failed',
        sentenceStructureError: message,
      });
      setPanelState((current) => current.type === 'sentence' && current.text === activeSentence.text
        ? {
            ...current,
            sentenceStructureStatus: 'failed',
            sentenceStructureError: message,
          }
        : current);
      if (import.meta.env.DEV) {
        console.warn('[SentenceStructure retry] failed.', error);
      }
      showNotice('句子主干结构生成失败，可稍后重试。');
    }
  }, [activeSentence, generateStructureWithTimeout, panelState, upsertSentenceNote]);

  const handleConfirmCost = useCallback(() => {
    const depth = costConfirmDepth;
    setCostConfirmDepth(null);
    if (!depth) return;
    if (depth === 'deep') {
      const confirmations = storage.getCloseReadingConfirmations();
      storage.saveCloseReadingConfirmations({ ...confirmations, detailedConfirmed: true });
    }
    void handleAnalyze({ skipCostConfirm: true });
  }, [costConfirmDepth, handleAnalyze]);

  const handleCancelCostConfirm = useCallback(() => {
    setCostConfirmDepth(null);
  }, []);

  const handleRetryAnalyze = useCallback(() => {
    void handleAnalyze(lastAnalyzeOptionsRef.current ?? { skipCostConfirm: true, skipOverwriteConfirm: true });
  }, [handleAnalyze]);

  // Stepwise module retry handlers
  const getStepwiseCommonInput = useCallback(() => ({
    sentence: activeSentence?.text ?? '',
    previousSentence: activeSentenceContext.previousSentence,
    nextSentence: activeSentenceContext.nextSentence,
    paragraphText: activeSentence?.paragraphText,
    articleTitle: selectedDoc?.title,
  }), [activeSentence, activeSentenceContext.nextSentence, activeSentenceContext.previousSentence, selectedDoc]);

  const handleRetrySenseCoreGrammar = useCallback(async () => {
    if (!activeSentence || panelState.type !== 'sentence') return;
    const curSections = panelState.stepwiseSections ?? {};
    const curStatus = panelState.stepwiseStatus ?? { sentenceStructure: 'idle', senseCoreGrammar: 'idle', ieltsSynonym: 'idle', writingTransferPractice: 'idle' };
    const curErrors = panelState.stepwiseErrors ?? {};

    const nextStatus = { ...curStatus, senseCoreGrammar: 'loading' as const };
    setPanelState((c) => c.type === 'sentence' ? { ...c, stepwiseStatus: nextStatus, stepwiseErrors: { ...curErrors, senseCoreGrammar: undefined } } : c);
    showNotice('正在重试意群+核心意思+语法拆解...');

    try {
      const raw = await generateSenseCoreGrammar(getStepwiseCommonInput());
      const groups = parseSenseGroupsFromRaw(raw);
      const nextSections = { ...curSections, senseGroupsMarkdown: raw, senseGroups: groups };
      const finalStatus = { ...nextStatus, senseCoreGrammar: 'success' as const };

      // Re-assemble analysis
      const parts: string[] = [];
      if (nextSections.senseGroupsMarkdown) parts.push(`<!-- stepwise:senseCoreGrammar -->\n${nextSections.senseGroupsMarkdown}`);
      if (nextSections.ieltsReadingFocusMarkdown) parts.push(`<!-- stepwise:ieltsSynonym -->\n${nextSections.ieltsReadingFocusMarkdown}`);
      if (nextSections.writingTransferMarkdown) parts.push(`<!-- stepwise:writingTransferPractice -->\n${nextSections.writingTransferMarkdown}`);
      const analysis = parts.length > 0 ? sanitizeAnalysisContent(parts.join('\n\n---\n\n')) : '';

      const note = upsertSentenceNote({
        sentence: activeSentence,
        analysis,
        stepwiseSections: nextSections,
        stepwiseStatus: finalStatus,
        stepwiseErrors: curErrors,
      });
      setPanelState((c) => c.type === 'sentence' ? {
        ...c, analysis, stepwiseSections: nextSections, stepwiseStatus: finalStatus,
        stepwiseErrors: curErrors, saved: Boolean(note?.analysis ?? c.analysis),
      } : c);
      showNotice('意群+核心意思+语法拆解已更新');
    } catch (err) {
      const errMsg = formatErrorMessage(err);
      const finalStatus = { ...nextStatus, senseCoreGrammar: 'failed' as const };
      const finalErrors = { ...curErrors, senseCoreGrammar: errMsg };
      upsertSentenceNote({ sentence: activeSentence, stepwiseStatus: finalStatus, stepwiseErrors: finalErrors });
      setPanelState((c) => c.type === 'sentence' ? { ...c, stepwiseStatus: finalStatus, stepwiseErrors: finalErrors } : c);
      showNotice('意群模块重试失败');
    }
  }, [activeSentence, panelState, getStepwiseCommonInput, upsertSentenceNote]);

  const handleRetryIeltsSynonym = useCallback(async () => {
    if (!activeSentence || panelState.type !== 'sentence') return;
    const curSections = panelState.stepwiseSections ?? {};
    const curStatus = panelState.stepwiseStatus ?? { sentenceStructure: 'idle', senseCoreGrammar: 'idle', ieltsSynonym: 'idle', writingTransferPractice: 'idle' };
    const curErrors = panelState.stepwiseErrors ?? {};

    const nextStatus = { ...curStatus, ieltsSynonym: 'loading' as const };
    setPanelState((c) => c.type === 'sentence' ? { ...c, stepwiseStatus: nextStatus, stepwiseErrors: { ...curErrors, ieltsSynonym: undefined } } : c);
    showNotice('正在重试雅思阅读+同义替换...');

    try {
      const raw = await generateIeltsReadingSynonym(getStepwiseCommonInput());
      const nextSections = { ...curSections, ieltsReadingFocusMarkdown: raw };
      const finalStatus = { ...nextStatus, ieltsSynonym: 'success' as const };

      const parts: string[] = [];
      if (nextSections.senseGroupsMarkdown) parts.push(`<!-- stepwise:senseCoreGrammar -->\n${nextSections.senseGroupsMarkdown}`);
      if (nextSections.ieltsReadingFocusMarkdown) parts.push(`<!-- stepwise:ieltsSynonym -->\n${nextSections.ieltsReadingFocusMarkdown}`);
      if (nextSections.writingTransferMarkdown) parts.push(`<!-- stepwise:writingTransferPractice -->\n${nextSections.writingTransferMarkdown}`);
      const analysis = parts.length > 0 ? sanitizeAnalysisContent(parts.join('\n\n---\n\n')) : '';

      const note = upsertSentenceNote({
        sentence: activeSentence,
        analysis,
        stepwiseSections: nextSections,
        stepwiseStatus: finalStatus,
        stepwiseErrors: curErrors,
      });
      setPanelState((c) => c.type === 'sentence' ? {
        ...c, analysis, stepwiseSections: nextSections, stepwiseStatus: finalStatus,
        stepwiseErrors: curErrors, saved: Boolean(note?.analysis ?? c.analysis),
      } : c);
      showNotice('雅思阅读+同义替换已更新');
    } catch (err) {
      const errMsg = formatErrorMessage(err);
      const finalStatus = { ...nextStatus, ieltsSynonym: 'failed' as const };
      const finalErrors = { ...curErrors, ieltsSynonym: errMsg };
      upsertSentenceNote({ sentence: activeSentence, stepwiseStatus: finalStatus, stepwiseErrors: finalErrors });
      setPanelState((c) => c.type === 'sentence' ? { ...c, stepwiseStatus: finalStatus, stepwiseErrors: finalErrors } : c);
      showNotice('雅思阅读模块重试失败');
    }
  }, [activeSentence, panelState, getStepwiseCommonInput, upsertSentenceNote]);

  const handleRetryWritingTransfer = useCallback(async () => {
    if (!activeSentence || panelState.type !== 'sentence') return;
    const curSections = panelState.stepwiseSections ?? {};
    const curStatus = panelState.stepwiseStatus ?? { sentenceStructure: 'idle', senseCoreGrammar: 'idle', ieltsSynonym: 'idle', writingTransferPractice: 'idle' };
    const curErrors = panelState.stepwiseErrors ?? {};

    const nextStatus = { ...curStatus, writingTransferPractice: 'loading' as const };
    setPanelState((c) => c.type === 'sentence' ? { ...c, stepwiseStatus: nextStatus, stepwiseErrors: { ...curErrors, writingTransferPractice: undefined } } : c);
    showNotice('正在重试写作迁移+模板+仿写...');

    try {
      const raw = await generateWritingTransferPractice(getStepwiseCommonInput());
      const nextSections = { ...curSections, writingTransferMarkdown: raw };
      const finalStatus = { ...nextStatus, writingTransferPractice: 'success' as const };

      const parts: string[] = [];
      if (nextSections.senseGroupsMarkdown) parts.push(`<!-- stepwise:senseCoreGrammar -->\n${nextSections.senseGroupsMarkdown}`);
      if (nextSections.ieltsReadingFocusMarkdown) parts.push(`<!-- stepwise:ieltsSynonym -->\n${nextSections.ieltsReadingFocusMarkdown}`);
      if (nextSections.writingTransferMarkdown) parts.push(`<!-- stepwise:writingTransferPractice -->\n${nextSections.writingTransferMarkdown}`);
      const analysis = parts.length > 0 ? sanitizeAnalysisContent(parts.join('\n\n---\n\n')) : '';

      const note = upsertSentenceNote({
        sentence: activeSentence,
        analysis,
        stepwiseSections: nextSections,
        stepwiseStatus: finalStatus,
        stepwiseErrors: curErrors,
      });
      setPanelState((c) => c.type === 'sentence' ? {
        ...c, analysis, stepwiseSections: nextSections, stepwiseStatus: finalStatus,
        stepwiseErrors: curErrors, saved: Boolean(note?.analysis ?? c.analysis),
      } : c);
      showNotice('写作迁移+模板+仿写已更新');
    } catch (err) {
      const errMsg = formatErrorMessage(err);
      const finalStatus = { ...nextStatus, writingTransferPractice: 'failed' as const };
      const finalErrors = { ...curErrors, writingTransferPractice: errMsg };
      upsertSentenceNote({ sentence: activeSentence, stepwiseStatus: finalStatus, stepwiseErrors: finalErrors });
      setPanelState((c) => c.type === 'sentence' ? { ...c, stepwiseStatus: finalStatus, stepwiseErrors: finalErrors } : c);
      showNotice('写作迁移模块重试失败');
    }
  }, [activeSentence, panelState, getStepwiseCommonInput, upsertSentenceNote]);

  useEffect(() => {
    if (!isSelectingTerm) {
      return;
    }

    const handleWindowMouseUp = () => {
      isSelectingTermRef.current = false;
      setIsSelectingTerm(false);

      const range = selectedTermRangeRef.current ?? selectedTermRange;

      if (activeSentence && range) {
        setStableTermSelection(activeSentence, range);
        showTermToolsForSelection(activeSentence.text.slice(range.start, range.end));
      }
    };

    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => window.removeEventListener('mouseup', handleWindowMouseUp);
  }, [activeSentence, isSelectingTerm, selectedTermRange, setStableTermSelection, showTermToolsForSelection]);

  const handleSaveSentenceNote = useCallback(() => {
    if (!activeSentence || panelState.type !== 'sentence') {
      return;
    }

    const analysis = panelState.analysis ? sanitizeAnalysisContent(panelState.analysis) : panelState.analysis;
    const note = upsertSentenceNote({
      sentence: activeSentence,
      translation: panelState.translation,
      localTranslationHint: panelState.localTranslationHint,
      analysis,
      analysisPurpose: panelState.analysisPurpose ?? resolveReaderPurposeDepth(readerSettings).purpose,
      outputDepth: panelState.outputDepth ?? resolveReaderPurposeDepth(readerSettings).depth,
      analysisVersion: panelState.analysisVersion,
      analysisDetailLevel: panelState.analysisDetailLevel ?? readerSettings.closeReadingDetailLevel,
      analysisMode: panelState.analysisMode ?? readerSettings.closeReadingMode,
      analysisGeneratedAt: panelState.analysisGeneratedAt ?? new Date().toISOString(),
      analysisModel: panelState.analysisModel ?? storage.getAiSettings().model,
      analysisProvider: panelState.analysisProvider ?? storage.getAiSettings().provider,
      sentenceStructure: panelState.sentenceStructure,
      sentenceStructureStatus: panelState.sentenceStructureStatus,
      sentenceStructureError: panelState.sentenceStructureError,
      stepwiseSections: panelState.type === 'sentence' ? panelState.stepwiseSections : undefined,
      stepwiseStatus: panelState.type === 'sentence' ? panelState.stepwiseStatus : undefined,
      stepwiseErrors: panelState.type === 'sentence' ? panelState.stepwiseErrors : undefined,
    });

    setPanelState({
      type: 'sentence',
      text: activeSentence.text,
      translation: note?.translation,
      localTranslationHint: note?.localTranslationHint,
      analysis: note?.analysis,
      analysisPurpose: note?.analysisPurpose,
      outputDepth: note?.outputDepth,
      analysisVersion: note?.analysisVersion,
      analysisDetailLevel: note?.analysisDetailLevel,
      analysisMode: note?.analysisMode,
      analysisGeneratedAt: note?.analysisGeneratedAt,
      analysisEditedAt: note?.analysisEditedAt,
      analysisEditedManually: note?.analysisEditedManually,
      analysisModel: note?.analysisModel,
      analysisProvider: note?.analysisProvider,
      sentenceStructure: note?.sentenceStructure,
      sentenceStructureStatus: note?.sentenceStructureStatus,
      sentenceStructureError: note?.sentenceStructureError,
      stepwiseSections: note?.stepwiseSections,
      stepwiseStatus: note?.stepwiseStatus,
      stepwiseErrors: note?.stepwiseErrors,
      saved: true,
    });
    setAutoSaveStatus(panelState.analysis ? 'updated' : 'created');
    showNotice(panelState.analysis ? '已更新句子库' : '已保存到句子库');
  }, [activeSentence, panelState, readerSettings, upsertSentenceNote]);

  const handleSaveEditedAnalysis = useCallback((analysis: string) => {
    if (!activeSentence) {
      return;
    }

    const editedAt = new Date().toISOString();
    const cleanedAnalysis = analysis ? sanitizeAnalysisContent(analysis) : analysis;
    const note = upsertSentenceNote({
      sentence: activeSentence,
      translation: panelState.type === 'sentence' ? panelState.translation : activeSentence.savedNote?.translation,
      localTranslationHint: panelState.type === 'sentence' ? panelState.localTranslationHint : activeSentence.savedNote?.localTranslationHint,
      analysis: cleanedAnalysis,
      analysisPurpose: panelState.type === 'sentence'
        ? panelState.analysisPurpose ?? activeSentence.savedNote?.analysisPurpose ?? resolveReaderPurposeDepth(readerSettings).purpose
        : activeSentence.savedNote?.analysisPurpose ?? resolveReaderPurposeDepth(readerSettings).purpose,
      outputDepth: panelState.type === 'sentence'
        ? panelState.outputDepth ?? activeSentence.savedNote?.outputDepth ?? resolveReaderPurposeDepth(readerSettings).depth
        : activeSentence.savedNote?.outputDepth ?? resolveReaderPurposeDepth(readerSettings).depth,
      analysisVersion: panelState.type === 'sentence' ? panelState.analysisVersion : activeSentence.savedNote?.analysisVersion,
      analysisDetailLevel: panelState.type === 'sentence'
        ? panelState.analysisDetailLevel ?? readerSettings.closeReadingDetailLevel
        : activeSentence.savedNote?.analysisDetailLevel ?? readerSettings.closeReadingDetailLevel,
      analysisMode: panelState.type === 'sentence'
        ? panelState.analysisMode ?? readerSettings.closeReadingMode
        : activeSentence.savedNote?.analysisMode ?? readerSettings.closeReadingMode,
      analysisGeneratedAt: panelState.type === 'sentence'
        ? panelState.analysisGeneratedAt ?? activeSentence.savedNote?.analysisGeneratedAt ?? editedAt
        : activeSentence.savedNote?.analysisGeneratedAt ?? editedAt,
      analysisEditedAt: editedAt,
      analysisEditedManually: true,
      analysisModel: panelState.type === 'sentence' ? panelState.analysisModel : activeSentence.savedNote?.analysisModel,
      analysisProvider: panelState.type === 'sentence' ? panelState.analysisProvider : activeSentence.savedNote?.analysisProvider,
      sentenceStructure: panelState.type === 'sentence' ? panelState.sentenceStructure : activeSentence.savedNote?.sentenceStructure,
      sentenceStructureStatus: panelState.type === 'sentence' ? panelState.sentenceStructureStatus : activeSentence.savedNote?.sentenceStructureStatus,
      sentenceStructureError: panelState.type === 'sentence' ? panelState.sentenceStructureError : activeSentence.savedNote?.sentenceStructureError,
      stepwiseSections: panelState.type === 'sentence' ? panelState.stepwiseSections : activeSentence.savedNote?.stepwiseSections,
      stepwiseStatus: panelState.type === 'sentence' ? panelState.stepwiseStatus : activeSentence.savedNote?.stepwiseStatus,
      stepwiseErrors: panelState.type === 'sentence' ? panelState.stepwiseErrors : activeSentence.savedNote?.stepwiseErrors,
    });

    setPanelState({
      type: 'sentence',
      text: activeSentence.text,
      translation: note?.translation,
      localTranslationHint: note?.localTranslationHint,
      analysis: note?.analysis,
      analysisPurpose: note?.analysisPurpose,
      outputDepth: note?.outputDepth,
      analysisVersion: note?.analysisVersion,
      analysisDetailLevel: note?.analysisDetailLevel,
      analysisMode: note?.analysisMode,
      analysisGeneratedAt: note?.analysisGeneratedAt,
      analysisEditedAt: note?.analysisEditedAt,
      analysisEditedManually: note?.analysisEditedManually,
      analysisModel: note?.analysisModel,
      analysisProvider: note?.analysisProvider,
      sentenceStructure: note?.sentenceStructure,
      sentenceStructureStatus: note?.sentenceStructureStatus,
      sentenceStructureError: note?.sentenceStructureError,
      stepwiseSections: note?.stepwiseSections,
      stepwiseStatus: note?.stepwiseStatus,
      stepwiseErrors: note?.stepwiseErrors,
      saved: true,
    });
    setAutoSaveStatus('updated');
    showNotice('已保存修改');
  }, [activeSentence, panelState, readerSettings, upsertSentenceNote]);

  const handleClearCurrentAnalysis = useCallback(() => {
    if (!activeSentence || !selectedDoc) {
      return;
    }

    setConfirmDialog({
      open: true,
      title: '清空精读正文',
      message: '确定清空当前句子的精读正文吗？翻译、笔记、生词与重点标记会保留。',
      confirmLabel: '清空精读',
      danger: true,
      onConfirm: () => {
        closeConfirmDialog();

    const editedAt = new Date().toISOString();
    const translation = panelState.type === 'sentence' ? panelState.translation : activeSentence.savedNote?.translation;
    const localTranslationHint = panelState.type === 'sentence' ? panelState.localTranslationHint : activeSentence.savedNote?.localTranslationHint;
    const shouldKeepSentenceNote = hasRetainableSentenceNoteContent({ translation, localTranslationHint });

    const existingNotes = storage.getSentenceNotes();
    const existingNote = existingNotes.find((note) => {
      return (
        note.id === activeSentence.savedNote?.id ||
        note.sentenceId === activeSentence.id ||
        (note.sourceArticleId === selectedDoc.id && note.sentence === activeSentence.text)
      );
    });

    if (!shouldKeepSentenceNote) {
      const nextNotes = existingNote
        ? existingNotes.filter((note) => note.id !== existingNote.id)
        : existingNotes;

      storage.saveSentenceNotes(nextNotes);
      setSentenceNotes(nextNotes);
      setPanelState({ type: 'sentence', text: activeSentence.text, saved: false });
      setAutoSaveStatus('idle');
      showNotice('已清空精读并移出句子库');
      return;
    }

    const note: SentenceNote = existingNote
      ? {
          ...existingNote,
          sentenceId: activeSentence.id,
          sentence: activeSentence.text,
          translation,
          localTranslationHint,
          analysis: '',
          analysisPurpose: undefined,
          outputDepth: undefined,
          analysisVersion: undefined,
          analysisDetailLevel: undefined,
          analysisMode: undefined,
          analysisGeneratedAt: undefined,
          analysisEditedAt: editedAt,
          analysisEditedManually: true,
          analysisModel: undefined,
          analysisProvider: undefined,
          sentenceStructure: undefined,
          sentenceStructureStatus: undefined,
          sentenceStructureError: undefined,
          stepwiseSections: undefined,
          stepwiseStatus: undefined,
          stepwiseErrors: undefined,
          sourceArticleTitle: selectedDoc.title,
        }
      : createSentenceNote({
          sentenceId: activeSentence.id,
          sentence: activeSentence.text,
          sourceArticle: selectedDoc,
          translation,
          localTranslationHint,
          analysis: '',
          analysisEditedAt: editedAt,
          analysisEditedManually: true,
        });

    const nextNotes = existingNote
      ? existingNotes.map((item) => (item.id === existingNote.id ? note : item))
      : [note, ...existingNotes];

    storage.saveSentenceNotes(nextNotes);
    setSentenceNotes(nextNotes);

    setPanelState({
      type: 'sentence',
      text: activeSentence.text,
      translation: note.translation,
      localTranslationHint: note.localTranslationHint,
      analysis: '',
      analysisEditedAt: note.analysisEditedAt,
      analysisEditedManually: note.analysisEditedManually,
      stepwiseSections: undefined,
      stepwiseStatus: undefined,
      stepwiseErrors: undefined,
      saved: true,
    });
    setAutoSaveStatus('updated');
    showNotice('已清空精读正文');
      },
    });
  }, [activeSentence, closeConfirmDialog, panelState, selectedDoc]);

  const handleAddTerm = useCallback(async (term?: string, sourceOverride?: 'local' | 'ai') => {
    if (!activeSentence || !selectedDoc) {
      return;
    }

    const targetTerm = term?.trim() || selectedTermText.trim();

    if (!targetTerm) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    const sourceTypeFromOverride = sourceOverride ?? (termPopover?.source === 'ai' ? 'ai' : 'local');
    const isAiContext = sourceTypeFromOverride === 'ai';

    const aiExplanation = termPopover?.aiExplanation || (termPopover?.source === 'ai' ? termPopover.explanation : '');
    const contextualMeaning = isAiContext
      ? (aiExplanation || termExplanation)
      : (termExplanation && !termExplanation.includes('本地词典') ? termExplanation : undefined);

    const sourceType: WordEntry['sourceType'] = isAiContext ? 'ai_context' : 'local_dictionary';
    const dictionaryProvider = isAiContext
      ? 'ai'
      : termPopover?.provider || termPopover?.localLookup?.provider;

    await storage.addWordEntry({
      word: targetTerm,
      definition: contextualMeaning || getMockTranslation(targetTerm),
      articleId: selectedDoc.id,
      sourceArticleTitle: selectedDoc.title,
      sourceText: activeSentence.text,
      sourceSentenceId: activeSentence.id,
      contextualMeaning,
      sourceType,
      dictionaryProvider,
      aiContextMetadata: isAiContext ? {
        provider: termPopover?.aiModel || termPopover?.model ? `AI (${termPopover.aiModel || termPopover.model})` : 'AI',
        model: termPopover?.aiModel || termPopover?.model,
        generatedAt: termPopover?.aiGeneratedAt || termPopover?.generatedAt || new Date().toISOString(),
      } : undefined,
    });

    setPanelState({
      type: 'added',
      text: targetTerm,
      message: '已加入生词本，可在 Vocabulary 页面查看。',
    });
    showNotice('已加入生词本');
    setVocabRev((n) => n + 1);
  }, [activeSentence, selectedDoc, selectedTermText, termExplanation, termPopover]);

  const handleCurrentSentencePointerDown = useCallback((
    sentence: SentenceItem,
    token: SentenceToken,
    event: ReactPointerEvent<HTMLSpanElement>,
  ) => {
    if (token.type !== 'word') return;
    event.preventDefault();
    event.stopPropagation();

    window.getSelection()?.removeAllRanges();
    currentSentenceSelectionAnchorRef.current = token.start;
    currentSentenceSelectionEndRef.current = token.end;
    isSelectingCurrentSentenceRef.current = true;
    lastCurrentSentenceTokenRef.current = `${token.start}-${token.end}`;
    setCurrentSentenceSelection({
      range: { start: token.start, end: token.end },
      text: sentence.text.slice(token.start, token.end),
    });
    setCurrentSentenceShowToolbar(false);
  }, []);

  const lastPointerMoveTimeRef = useRef(0);

  const handleCurrentSentencePointerMove = useCallback((
    sentence: SentenceItem,
    event: ReactPointerEvent<HTMLSpanElement>,
  ) => {
    const anchor = currentSentenceSelectionAnchorRef.current;
    if (!isSelectingCurrentSentenceRef.current || anchor === null) return;

    const now = Date.now();
    if (now - lastPointerMoveTimeRef.current < 50) return;
    lastPointerMoveTimeRef.current = now;

    const target = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
    const tokenEl = target?.closest('[data-cs-token="word"]') as HTMLElement | null;
    if (!tokenEl) return;

    const tokenStart = Number(tokenEl.dataset.start);
    const tokenEnd = Number(tokenEl.dataset.end);
    const tokenKey = `${tokenStart}-${tokenEnd}`;

    if (!Number.isFinite(tokenStart) || !Number.isFinite(tokenEnd) || lastCurrentSentenceTokenRef.current === tokenKey) return;

    lastCurrentSentenceTokenRef.current = tokenKey;

    const range = tokenStart < anchor
      ? { start: tokenStart, end: anchor }
      : { start: anchor, end: tokenEnd };

    setCurrentSentenceSelection({
      range,
      text: sentence.text.slice(range.start, range.end),
    });
  }, []);

  const handleCurrentSentencePointerUp = useCallback(() => {
    isSelectingCurrentSentenceRef.current = false;
    lastCurrentSentenceTokenRef.current = null;

    const sel = currentSentenceSelectionAnchorRef.current !== null
      ? { anchor: currentSentenceSelectionAnchorRef.current, end: currentSentenceSelectionEndRef.current }
      : null;

    if (sel && sel.anchor !== sel.end) {
      // Multi-word selection, toolbar will be shown
    }
    setCurrentSentenceShowToolbar(true);
  }, []);

  const annotateCurrentSentence = useCallback((
    noteType: ReaderNote['noteType'],
    highlightColor?: ReaderNote['highlightColor'],
  ) => {
    if (!activeSentence || !selectedDoc || !currentSentenceSelection) return;

    const { range, text } = currentSentenceSelection;
    if (!text.trim() || !range) return;

    const existingNotes = storage.getReaderNotes();
    // For highlight notes, also check highlightColor to allow toggling same color
    const duplicate = existingNotes.find(n =>
      n.articleId === selectedDoc.id &&
      n.sentenceId === activeSentence.id &&
      n.startOffset === range.start &&
      n.endOffset === range.end &&
      n.noteType === noteType &&
      (noteType !== 'highlight' || n.highlightColor === highlightColor),
    );
    const label = NOTE_TYPE_LABELS[noteType];
    if (duplicate) {
      storage.deleteReaderNote(duplicate.id);
      setReaderNotes(storage.getReaderNotes());
      setCurrentSentenceShowToolbar(false);
      setCurrentSentenceSelection(null);
      showNotice(`已取消${label}标记`);
      return;
    }

    storage.saveReaderNote(createReaderNote({
      articleId: selectedDoc.id,
      sentenceId: activeSentence.id,
      text,
      noteType,
      range,
      highlightColor,
    }));
    setReaderNotes(storage.getReaderNotes());
    setCurrentSentenceShowToolbar(false);
    setCurrentSentenceSelection(null);

    showNotice(`已添加${label}标记`);
  }, [activeSentence, selectedDoc, currentSentenceSelection]);

  const handleMarkImportant = useCallback(() => {
    if (!activeSentence || !selectedDoc) {
      return;
    }

    const targetText = selectedTermText.trim();

    if (!targetText || !selectedTermRange) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    const existingNote = storage.getReaderNotes().find((note) => {
      return (
        note.articleId === selectedDoc.id &&
        note.sentenceId === activeSentence.id &&
        note.text.trim().toLowerCase() === targetText.toLowerCase() &&
        note.startOffset === selectedTermRange.start &&
        note.endOffset === selectedTermRange.end &&
        note.noteType === 'bold'
      );
    });

    if (existingNote) {
      showNotice('这个重点已经标记过了');
      return;
    }

    storage.saveReaderNote(createReaderNote({
      articleId: selectedDoc.id,
      sentenceId: activeSentence.id,
      text: targetText,
      noteType: 'bold',
      range: selectedTermRange,
    }));
    setReaderNotes(storage.getReaderNotes());
    showNotice('已标记为重点');
  }, [activeSentence, selectedDoc, selectedTermRange, selectedTermText]);

  const handleOpenNoteDraft = useCallback((existingNote?: ReaderNote) => {
    if (existingNote) {
      setNoteDraft({
        selectedText: existingNote.selectedText,
        range: typeof existingNote.startOffset === 'number' && typeof existingNote.endOffset === 'number'
          ? { start: existingNote.startOffset, end: existingNote.endOffset }
          : undefined,
        note: existingNote.note ?? '',
        editingId: existingNote.id,
      });
      setSelectedReaderNoteId(existingNote.id);
      return;
    }

    const targetText = selectedTermText.trim();

    if (!targetText || !selectedTermRange) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    setNoteDraft({
      selectedText: targetText,
      range: selectedTermRange,
      note: '',
    });
    setSelectedReaderNoteId(null);
  }, [selectedTermRange, selectedTermText]);

  const handleSaveNoteDraft = useCallback(() => {
    if (!activeSentence || !selectedDoc || !noteDraft) {
      return;
    }

    const trimmedNote = noteDraft.note.trim();

    if (!trimmedNote) {
      showNotice('请先输入笔记内容');
      return;
    }

    const now = new Date().toISOString();
    const existingNotes = storage.getReaderNotes();

    if (noteDraft.editingId) {
      const nextNotes = existingNotes.map((note) =>
        note.id === noteDraft.editingId
          ? {
              ...note,
              note: trimmedNote,
              text: noteDraft.selectedText,
              selectedText: noteDraft.selectedText,
              noteType: 'note' as const,
              styleType: 'note' as const,
              startOffset: noteDraft.range?.start ?? note.startOffset,
              endOffset: noteDraft.range?.end ?? note.endOffset,
              updatedAt: now,
            }
          : note,
      );
      storage.saveReaderNotes(nextNotes);
      setReaderNotes(nextNotes);
      setSelectedReaderNoteId(noteDraft.editingId);
    } else {
      const newNote = createReaderNote({
        articleId: selectedDoc.id,
        sentenceId: activeSentence.id,
        text: noteDraft.selectedText,
        range: noteDraft.range,
        noteType: 'note',
        note: trimmedNote,
      });
      storage.saveReaderNote(newNote);
      setReaderNotes(storage.getReaderNotes());
      setSelectedReaderNoteId(newNote.id);
    }

    setNoteDraft(null);
    showNotice('笔记已保存');
  }, [activeSentence, noteDraft, selectedDoc]);

  const handleDeleteReaderNote = useCallback((noteId: string) => {
    const targetNote = storage.getReaderNotes().find((note) => note.id === noteId);
    const isPlainNote = targetNote?.styleType === 'note' || targetNote?.noteType === 'note';

    setConfirmDialog({
      open: true,
      title: isPlainNote ? '删除笔记' : '删除重点标记',
      message: isPlainNote ? '确定删除这条笔记吗？' : '确定删除这个重点标记吗？',
      confirmLabel: '删除',
      danger: true,
      onConfirm: () => {
        closeConfirmDialog();
        storage.deleteReaderNote(noteId);
        setReaderNotes(storage.getReaderNotes());
        setSelectedReaderNoteId((currentId) => (currentId === noteId ? null : currentId));
        setNoteDraft((currentDraft) => (currentDraft?.editingId === noteId ? null : currentDraft));
        showNotice(isPlainNote ? '笔记已删除' : '重点标记已删除');
      },
    });
  }, [closeConfirmDialog]);

  const findExistingTermAnnotation = useCallback((term: string, range?: TextRange | null) => {
    if (!activeSentence || !selectedDoc) {
      return null;
    }

    const normalizedTerm = term.trim().toLowerCase();
    const annotations = storage.getTermAnnotations();
    return annotations.find((annotation) => {
      const exactRange =
        range &&
        typeof annotation.startOffset === 'number' &&
        typeof annotation.endOffset === 'number' &&
        annotation.startOffset === range.start &&
        annotation.endOffset === range.end;

      return (
        annotation.sourceArticleId === selectedDoc.id &&
        annotation.sentenceId === activeSentence.id &&
        (exactRange || annotation.selectedText.trim().toLowerCase() === normalizedTerm) &&
        annotation.aiExplanation.trim().length > 0
      );
    }) ?? null;
  }, [activeSentence, selectedDoc]);

  const findExistingTermExplanation = useCallback((term: string, range?: TextRange | null) => {
    const existingAnnotation = findExistingTermAnnotation(term, range);
    if (existingAnnotation) {
      return existingAnnotation.aiExplanation;
    }

    if (!activeSentence || !selectedDoc) {
      return '';
    }

    const normalizedTerm = term.trim().toLowerCase();
    const existingEntry = storage.getVocabulary().find((word) => (
      word.word.trim().toLowerCase() === normalizedTerm &&
      word.articleId === selectedDoc.id &&
      word.sourceText === activeSentence.text &&
      (word.contextualMeaning || word.aiExplanation)
    ));

    return existingEntry?.contextualMeaning ?? existingEntry?.aiExplanation ?? '';
  }, [activeSentence, findExistingTermAnnotation, selectedDoc]);

  const handleLocalLookupTerm = useCallback(async () => {
    const term = selectedTermText.trim();

    if (!term || !activeSentence) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    // Prevent duplicate opens for the same term in the same sentence
    const popoverKey = `${term}\x01${activeSentence.text}`;
    if (lastTermPopoverKeyRef.current === popoverKey && termPopover) {
      return;
    }

    // Use async lookup to include IndexedDB-based providers (ECDICT)
    const lookup = await lookupLocalTermDetailedAsync(term);

    // Guard: if user switched sentences during async lookup, discard stale result
    if (selectedTermSentenceIdRef.current !== activeSentence?.id) {
      return;
    }

    const explanation = formatLocalDictionaryEntry(lookup);
    const phoneticInfo = lookup.entry
      ? {
          phonetic: lookup.entry.phonetic || lookup.entry.ipa || undefined,
          ipa: lookup.entry.ipa || undefined,
          pronunciation: lookup.entry.pronunciation || undefined,
        }
      : resolveTermPhonetic({ term });
    setTermExplanation(explanation);

    // Restore cached AI explanation if available
    const range = selectedTermRangeRef.current ?? selectedTermRange;
    const existingAiExplanation = findExistingTermExplanation(term, range);
    let aiData: Partial<TermPopoverState> = {};
    if (existingAiExplanation) {
      const existingAnnotation = findExistingTermAnnotation(term, range);
      aiData = {
        aiExplanation: existingAiExplanation,
        aiAnnotation: existingAnnotation ?? undefined,
        aiProvider: existingAnnotation?.provider ?? storage.getAiSettings().provider,
        aiModel: existingAnnotation?.model ?? storage.getAiSettings().model,
        aiGeneratedAt: existingAnnotation?.updatedAt ?? existingAnnotation?.createdAt,
      };
    }

    openTermPopover({
      term,
      explanation,
      source: 'local',
      sentence: activeSentence.text,
      provider: lookup.provider,
      attribution: lookup.attribution,
      localLookup: lookup,
      ...phoneticInfo,
      ...aiData,
    }, range);
  }, [activeSentence, findExistingTermAnnotation, findExistingTermExplanation, openTermPopover, selectedTermRange, selectedTermText, termPopover]);

  // Auto-open local dictionary popover when term selection completes in active sentence
  const lastAutoLookupKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const term = selectedTermText.trim();
    if (!term || !activeSentence || isSelectingTerm) return;
    if (selectedTermSentenceId !== activeSentence.id) return;

    // On first-activation click, suppress auto-lookup — only activate sentence
    if (isFirstActivationTokenClickRef.current) {
      isFirstActivationTokenClickRef.current = false;
      return;
    }

    const popoverKey = `${term}\x01${activeSentence.text}`;
    if (lastAutoLookupKeyRef.current === popoverKey) return;
    if (lastTermPopoverKeyRef.current === popoverKey) return;

    // eslint-disable-next-line react-hooks/immutability
    lastAutoLookupKeyRef.current = popoverKey;
    void handleLocalLookupTerm();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- activeSentence object identity changes on render
  }, [activeSentence?.id, selectedTermText, isSelectingTerm, selectedTermSentenceId, handleLocalLookupTerm]);

  const handleExplainTerm = useCallback(async () => {
    if (!activeSentence || isExplainingTerm) {
      return;
    }

    const term = selectedTermText.trim();

    if (!term) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    const range = selectedTermRangeRef.current ?? selectedTermRange;
    const existingExplanation = findExistingTermExplanation(term, range);

    // Populate AI data from cache if available
    let aiData: Partial<TermPopoverState> = {};
    if (existingExplanation) {
      let existingAnnotation = findExistingTermAnnotation(term, range);
      if (selectedDoc && range && !findExistingTermAnnotation(term, range)) {
        const aiSettings = storage.getAiSettings();
        const phoneticInfo = resolveTermPhonetic({ term, aiExplanation: existingExplanation });
        existingAnnotation = storage.upsertTermAnnotation({
          id: `term_annotation_${Date.now()}`,
          sourceArticleId: selectedDoc.id,
          sourceArticleTitle: selectedDoc.title,
          sentenceId: activeSentence.id,
          sentence: activeSentence.text,
          selectedText: term,
          startOffset: range.start,
          endOffset: range.end,
          aiExplanation: existingExplanation,
          ...phoneticInfo,
          provider: aiSettings.provider,
          model: aiSettings.model,
          createdAt: new Date().toISOString(),
        });
        setTermAnnotations(storage.getTermAnnotations());
      }
      setTermExplanation(existingExplanation);
      const phoneticInfo = resolveTermPhonetic({ term, annotation: existingAnnotation, aiExplanation: existingExplanation });
      if (existingAnnotation && phoneticInfo.phonetic && !existingAnnotation.phonetic) {
        existingAnnotation = storage.upsertTermAnnotation({ ...existingAnnotation, ...phoneticInfo });
        setTermAnnotations(storage.getTermAnnotations());
      }
      aiData = {
        aiExplanation: existingExplanation,
        aiAnnotation: existingAnnotation ?? undefined,
        aiProvider: existingAnnotation?.provider ?? storage.getAiSettings().provider,
        aiModel: existingAnnotation?.model ?? storage.getAiSettings().model,
        aiGeneratedAt: existingAnnotation?.updatedAt ?? existingAnnotation?.createdAt,
        ...phoneticInfo,
      };
    }

    if (termPopover) {
      // Popover already open — update in-place, keep position
      if (existingExplanation) {
        showNotice('已复用之前保存的 AI 语境解释。');
      }
      setTermPopover((prev) => prev ? {
        ...prev,
        ...aiData,
        activeTab: 'ai',
      } : prev);
    } else {
      // No popover open — open one with local data, then switch to AI tab
      const lookup = await lookupLocalTermDetailedAsync(term);
      const explanation = formatLocalDictionaryEntry(lookup);
      const phoneticInfo = lookup.entry
        ? {
            phonetic: lookup.entry.phonetic || lookup.entry.ipa || undefined,
            ipa: lookup.entry.ipa || undefined,
            pronunciation: lookup.entry.pronunciation || undefined,
          }
        : resolveTermPhonetic({ term });
      setTermExplanation(explanation);
      openTermPopover({
        term,
        explanation,
        source: 'local',
        activeTab: 'ai',
        sentence: activeSentence.text,
        provider: lookup.provider,
        attribution: lookup.attribution,
        localLookup: lookup,
        ...phoneticInfo,
        ...aiData,
      }, range);
      if (existingExplanation) {
        showNotice('已复用之前保存的 AI 语境解释。');
      }
    }
  }, [activeSentence, findExistingTermAnnotation, findExistingTermExplanation, isExplainingTerm, openTermPopover, selectedDoc, selectedTermRange, selectedTermText, termPopover]);

  const handleCopyTermExplanation = useCallback(() => {
    if (!termPopover) {
      return;
    }
    void navigator.clipboard?.writeText([termPopover.term, termPopover.explanation].join('\n\n'));
    showNotice('已复制词义解释');
  }, [termPopover]);

  const handleSaveTermFromPopover = useCallback((sourceType: 'local' | 'ai') => {
    if (!termPopover) {
      return;
    }
    const isAiContext = sourceType === 'ai';
    const explanation = isAiContext
      ? (termPopover.aiExplanation || termPopover.explanation)
      : termPopover.explanation;
    setTermExplanation(explanation);
    handleAddTerm(termPopover.term, isAiContext ? 'ai' : 'local');
  }, [handleAddTerm, termPopover]);

  // Generate AI explanation for popover in-place (does not replace the popover)
  const handleGenerateAiForPopover = useCallback(async () => {
    if (!termPopover || !activeSentence || !selectedDoc || isExplainingTerm) {
      return;
    }

    const range = selectedTermRangeRef.current ?? selectedTermRange;
    setIsExplainingTerm(true);
    showNotice('正在生成 AI 语境解释...');

    try {
      const explanation = await explainTermInSentence(termPopover.term, activeSentence.text, selectedDoc.content);
      const aiSettings = storage.getAiSettings();
      const phoneticInfo = resolveTermPhonetic({ term: termPopover.term, annotation: termPopover.annotation, aiExplanation: explanation });
      const savedAnnotation = storage.upsertTermAnnotation({
        id: termPopover.annotation?.id ?? `term_annotation_${Date.now()}`,
        sourceArticleId: selectedDoc.id,
        sourceArticleTitle: selectedDoc.title,
        sentenceId: activeSentence.id,
        sentence: activeSentence.text,
        selectedText: termPopover.term,
        startOffset: range?.start ?? termPopover.annotation?.startOffset,
        endOffset: range?.end ?? termPopover.annotation?.endOffset,
        aiExplanation: explanation,
        ...phoneticInfo,
        provider: aiSettings.provider,
        model: aiSettings.model,
        createdAt: termPopover.annotation?.createdAt ?? new Date().toISOString(),
      });
      setTermAnnotations(storage.getTermAnnotations());
      setTermExplanation(explanation);

      // Update popover in-place: keep local data, add AI fields, switch to AI tab
      setTermPopover((prev) => prev ? {
        ...prev,
        aiExplanation: explanation,
        aiAnnotation: savedAnnotation,
        aiProvider: savedAnnotation.provider,
        aiModel: savedAnnotation.model,
        aiGeneratedAt: savedAnnotation.updatedAt ?? savedAnnotation.createdAt,
        activeTab: 'ai',
      } : prev);
      setVocabRev((n) => n + 1);
      showNotice('已生成 AI 语境解释');
    } catch (error) {
      showNotice(error instanceof Error ? error.message : '生成失败，请稍后重试。');
    } finally {
      setIsExplainingTerm(false);
    }
  }, [activeSentence, isExplainingTerm, selectedDoc, selectedTermRange, termPopover]);

  const handleOpenTermTools = useCallback(() => {
    if (!selectedTermText.trim()) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    closeTermPopover();
    if (activeSentence) {
      restoreSentencePanel(activeSentence);
    }
  }, [activeSentence, closeTermPopover, restoreSentencePanel, selectedTermText]);

  const handleCancelActiveSentence = useCallback(() => {
    activeAnalyzeControllerRef.current?.abort();
    setActiveSentenceId(null);
    setPanelState({ type: 'idle' });
    clearSelectedTerm('esc');
    closeTermPopover();
    setTermExplanation('');
    setNoteDraft(null);
    setSelectedReaderNoteId(null);
    setNotice('');
  }, [clearSelectedTerm, closeTermPopover]);

  const handleClearTermFromDock = useCallback(() => {
    closeTermLayer('cancel-button');
  }, [closeTermLayer]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName.toLowerCase();

      if (event.repeat || tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target?.isContentEditable) {
        return;
      }

      if (event.key === 'Escape') {
        if (termPopover) {
          closeTermPopover();
          return;
        }
        if (selectedTermText.trim() && selectedTermSentenceId && activeSentence && selectedTermSentenceId === activeSentence.id) {
          clearSelectedTerm('esc');
          setTermExplanation('');
          restoreSentencePanel(activeSentence);
          return;
        }
        if (activeSentence) {
          handleCancelActiveSentence();
        }
        return;
      }

      if (!activeSentence) {
        return;
      }

      if (event.key.toLowerCase() === 't') {
        event.preventDefault();
        void handleTranslate();
      }

      if (event.key.toLowerCase() === 'a') {
        event.preventDefault();
        void handleAnalyze();
      }

      if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        handleSaveSentenceNote();
      }

      if (event.key.toLowerCase() === 'w') {
        event.preventDefault();
        handleOpenTermTools();
      }

      if (event.key.toLowerCase() === 'v') {
        event.preventDefault();
        handleAddTerm();
      }

      if (event.key.toLowerCase() === 'b') {
        event.preventDefault();
        handleMarkImportant();
      }

      if (event.key.toLowerCase() === 'n') {
        event.preventDefault();
        handleOpenNoteDraft();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activateSentence,
    activeSentence,
    clearSelectedTerm,
    closeTermPopover,
    handleAddTerm,
    handleAnalyze,
    handleCancelActiveSentence,
    handleExplainTerm,
    handleMarkImportant,
    handleOpenNoteDraft,
    handleOpenTermTools,
    handleSaveSentenceNote,
    handleTranslate,
    panelState.type,
    restoreSentencePanel,
    selectedTermSentenceId,
    selectedTermText,
    termPopover,
  ]);

  useEffect(() => {
    if (!termPopover) {
      return;
    }

    const handleDocPointerUp = (event: PointerEvent) => {
      if (event.button !== 0) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (!target || target.closest('[data-term-popover="true"]') || target.closest('.reader-action-dock')) {
        return;
      }
      closeTermPopover();
    };

    document.addEventListener('pointerup', handleDocPointerUp);
    return () => document.removeEventListener('pointerup', handleDocPointerUp);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- closeTermPopover is stable (empty deps)
  }, [hasTermPopover]);

  const readerFontSizePx = readerSettings.fontSize === 'small'
    ? 16
    : readerSettings.fontSize === 'large'
      ? 21
      : readerSettings.fontSize === 'extraLarge'
        ? 24
        : 18;
  const readerLineHeight = readerSettings.lineHeight === 'spacious' ? 2 : 1.75;
  const sidePanelFontSizePx = readerFontSizePx - 2;
  const hasCurrentSentenceContent = Boolean(
    activeSentence?.savedNote ||
    (panelState.type === 'sentence' && (panelState.translation || panelState.localTranslationHint || panelState.analysis)),
  );
  const sentenceInSentenceBank = Boolean(activeSentence?.savedNote);
  const termPopoverVocabularyStatus = useMemo(() => {
    void vocabRev;
    if (!termPopover) {
      return { local: false, aiContext: false };
    }
    const t = termPopover.term.trim().toLowerCase();
    if (!t) {
      return { local: false, aiContext: false };
    }
    const vocabulary = storage.getVocabulary();
    const entries = vocabulary.filter((w) => w.word.trim().toLowerCase() === t);
    const local = entries.length > 0;
    const aiContext = entries.some((word) => {
      const contextMatch = (word.contexts ?? []).some((ctx) => {
        const sameSentence = ctx.sentenceId === activeSentence?.id || ctx.sourceSentence === termPopover.sentence;
        const sameText = ctx.selectedText.trim().toLowerCase() === t;
        return sameSentence && sameText && Boolean(ctx.aiContextExplanation?.trim());
      });
      const legacyMatch =
        word.articleId === selectedDoc?.id &&
        word.sourceText === termPopover.sentence &&
        Boolean((word.contextualMeaning || word.aiExplanation)?.trim());
      return contextMatch || legacyMatch;
    });

    return { local, aiContext };
  }, [activeSentence?.id, selectedDoc?.id, termPopover, vocabRev]);
  const sentenceToolbarActions = useMemo<DeepReadToolbarAction[]>(() => {
    const saveVariant: DeepReadToolbarAction['variant'] = sentenceInSentenceBank ? 'status' : 'action';
    return [
      {
        id: 'translate',
        label: '翻译',
        icon: <Languages className="h-4 w-4" />,
        onClick: () => void handleTranslate(),
        disabled: isTranslating || isAnalyzing,
        color: 'blue',
      },
      {
        id: 'analysis',
        label: costConfirmDepth ? '继续' : isAnalyzing ? '取消精读' : 'AI 精读',
        icon: <Sparkles className="h-4 w-4" />,
        onClick: costConfirmDepth ? handleConfirmCost : () => {
          if (isAnalyzing) {
            handleCancelAnalyze();
            return;
          }
          void handleAnalyze();
        },
        disabled: costConfirmDepth ? false : isTranslating,
        color: 'purple',
      },
      ...(costConfirmDepth ? [{
        id: 'cancel-cost' as const,
        label: '取消',
        icon: <X className="h-4 w-4" />,
        onClick: handleCancelCostConfirm,
        color: 'rose' as const,
      }] : []),
      {
        id: 'save-sentence',
        variant: saveVariant,
        label: sentenceInSentenceBank ? '已在句子库' : '保存到句子库',
        icon: sentenceInSentenceBank ? <Check className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />,
        onClick: handleSaveSentenceNote,
        disabled: saveVariant === 'action' && (panelState.type !== 'sentence' || !hasCurrentSentenceContent),
        color: 'green',
      },
      {
        id: 'go-review',
        label: '去复习',
        icon: <RefreshCw className="h-4 w-4" />,
        onClick: () => navigate('/review'),
        color: 'amber',
      },
      ...(isSpeechSupported() ? [{
        id: 'speak-sentence',
        label: '朗读句子',
        icon: <Volume2 className="h-4 w-4" />,
        onClick: () => {
          if (activeSentence) void speakSentence(activeSentence.text);
        },
        color: 'blue' as const,
      }] : []),
    ];
  }, [
    activeSentence,
    costConfirmDepth,
    handleAnalyze,
    handleCancelAnalyze,
    handleCancelCostConfirm,
    handleConfirmCost,
    handleSaveSentenceNote,
    handleTranslate,
    hasCurrentSentenceContent,
    isAnalyzing,
    isTranslating,
    navigate,
    panelState.type,
    sentenceInSentenceBank,
  ]);
  const [readerDockPos, setReaderDockPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const updateFloatingToolbarPositions = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const anchor = readerPaperRef.current?.querySelector<HTMLElement>('[data-reader-active-sentence="true"]');

    if (!anchor || !activeSentence) {
      setReaderDockPos(null);
      return;
    }

    const sr = anchor.getBoundingClientRect();
    const dockMaxW = Math.min(760, window.innerWidth - 16);
    const dockH = 118;

    const SENTENCE_PAD = 8;
    const avoidRects: FloatingRect[] = [];

    const sentenceRects = anchor.getClientRects();
    for (let i = 0; i < sentenceRects.length; i++) {
      const r = sentenceRects[i]!;
      if (r.width < 0.5 || r.height < 0.5) continue;
      avoidRects.push({ top: r.top - SENTENCE_PAD, left: r.left - SENTENCE_PAD, width: r.width + SENTENCE_PAD * 2, height: r.height + SENTENCE_PAD * 2 });
    }

    const layout = resolveDockPosition({
      anchorRect: sr,
      floatingSize: { width: dockMaxW, height: dockH },
      gap: 12,
      avoidRects,
      lastStablePosition: dockLastStableRef.current,
    });

    // 额外检查：确保 dock 不会盖住 article heading
    const headingEl = document.querySelector<HTMLElement>('[data-reader-article-heading]');
    if (headingEl) {
      const hr = headingEl.getBoundingClientRect();
      if (layout.top < hr.bottom + 8) {
        layout.top = hr.bottom + 8;
      }
    }

    // 如果锚点可见，更新稳定位置
    if (sr.width > 0 && sr.height > 0 && sr.bottom > 0 && sr.top < window.innerHeight) {
      dockLastStableRef.current = layout;
    }

    setReaderDockPos({ top: layout.top, left: layout.left, width: layout.width });
  }, [activeSentence]);

  useLayoutEffect(() => {
    updateFloatingToolbarPositions();
  }, [updateFloatingToolbarPositions]);

  useEffect(() => {
    const paper = readerPaperRef.current;
    const handler = () => updateFloatingToolbarPositions();
    paper?.addEventListener('scroll', handler, { passive: true });
    window.addEventListener('resize', handler);
    return () => {
      paper?.removeEventListener('scroll', handler);
      window.removeEventListener('resize', handler);
    };
  }, [updateFloatingToolbarPositions]);

  useEffect(() => {
    if (!termPopover) {
      return;
    }
    const range = selectedTermRangeRef.current ?? selectedTermRange;
    const handler = () => {
      // 本地查词 Popover 彻底冻结：无论是否手动，滚动时只做 clamp
      if (termPopover.source === 'local' || isTermPopoverManualRef.current) {
        setTermPopoverLayout((prev) => {
          if (!prev) {
            return prev;
          }
          let next = clampTermPopoverLayout(prev, termPopover.source);
          // Check if popover now overlaps the selected term; nudge if needed
          const termRects = readSelectedTermClientRects(selectedTermRangeRef.current, readerPaperRef.current);
          if (termRects.length > 0) {
            const safeBounds = getSafeArea(8);
            for (const tRect of termRects) {
              next = nudgeToAvoidCollision(next, tRect, safeBounds, 12);
            }
          }
          termPopoverLayoutRef.current = next;
          return next;
        });
      } else {
        updateTermPopoverPosition(range, { source: termPopover.source });
      }
    };
    const paper = readerPaperRef.current;
    const rightPanel = readerRightPanelRef.current;
    const layoutMain = paper?.closest('main');
    const scrollOpts: AddEventListenerOptions = { passive: true, capture: true };
    paper?.addEventListener('scroll', handler, scrollOpts);
    rightPanel?.addEventListener('scroll', handler, scrollOpts);
    layoutMain?.addEventListener('scroll', handler, scrollOpts);
    window.addEventListener('scroll', handler, scrollOpts);
    window.addEventListener('resize', handler);
    return () => {
      paper?.removeEventListener('scroll', handler, scrollOpts);
      rightPanel?.removeEventListener('scroll', handler, scrollOpts);
      layoutMain?.removeEventListener('scroll', handler, scrollOpts);
      window.removeEventListener('scroll', handler, scrollOpts);
      window.removeEventListener('resize', handler);
    };
  }, [selectedTermRange, termPopover, updateTermPopoverPosition]);

  return (
    <div className="relative flex h-[calc(100vh-86px)] bg-stone-100 dark:bg-[#151718]">
      {isLeftSidebarCollapsed ? (
        <div className="workspace-pane flex w-11 shrink-0 items-start justify-center border-r px-1 py-4">
          <button
            type="button"
            onClick={toggleLeftSidebarCollapsed}
            className="reader-sidebar-toggle"
            aria-label="展开文章列表"
            title="展开 Articles"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div
          className="workspace-pane reader-left-pane calm-scrollbar shrink-0 overflow-y-auto border-r"
          style={{ width: layout.leftWidth }}
        >
          <div data-reader-sidebar-header="true" className="reader-sidebar-header">
            <div className="min-w-0 flex-1">
              <h3 className="mb-0.5 text-sm font-semibold text-slate-900 dark:text-slate-50">
                Articles
              </h3>
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                Local reading library
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to="/import"
                className="reader-sidebar-toggle"
                title="导入文章"
                aria-label="导入文章"
              >
                <FilePlus className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={toggleLeftSidebarCollapsed}
                className="reader-sidebar-toggle"
                aria-label="收起文章列表"
                title="收起 Articles"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="reader-sidebar-list">
          {articles.length > 0 ? (
            <div className="space-y-2">
              {sortedArticles.map((article) => (
                <div
                  key={article.id}
                  className={`reader-article-item group ${
                    selectedDoc?.id === article.id
                      ? 'reader-article-item--active'
                      : 'reader-article-item--idle'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleArticleChange(article.id)}
                    className="reader-article-select"
                  >
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">{getDocumentDisplayTitle(article)}</div>
                    {(article.author || article.source) && (
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {article.author ?? article.source}
                      </div>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
                      <span>{article.wordCount != null ? `${article.wordCount} words` : '—'}</span>
                      <span>{Math.round(article.readingProgress ?? 0)}%</span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-200/90 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${Math.min(100, Math.max(0, article.readingProgress ?? 0))}%` }}
                      />
                    </div>
                  </button>
                  {selectedDoc?.id === article.id && (
                    <div className="reader-article-actions">
                      <button
                        type="button"
                        onClick={handleDeleteCurrentArticle}
                        className="reader-article-delete"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state px-4 py-8 text-sm">
              <p>No articles yet.</p>
              <Link to="/import" className="font-medium text-slate-900 hover:underline dark:text-slate-100">
                Import an article
              </Link>
            </div>
          )}
          </div>
        </div>
      )}

      {!isLeftSidebarCollapsed ? (
        <div
          role="separator"
          aria-label="Resize article list"
          className="splitter"
          onPointerDown={(event) => {
            event.preventDefault();
            setDragTarget('left');
          }}
        />
      ) : null}

      <div
        ref={readerPaperRef}
        className="reader-paper calm-scrollbar flex-1 overflow-y-auto border-r border-slate-200/70 dark:border-white/10"
        onMouseDown={handleReaderPaperMouseDown}
      >
        {selectedDoc ? (
          <div className="relative mx-auto max-w-3xl">
            <div data-reader-article-heading="true" className="reader-sticky-header">
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2">
                  <h1 className="truncate text-xl font-semibold tracking-tight text-slate-950 dark:text-slate-50" title={getDocumentDisplayTitle(selectedDoc ?? {})}>
                    {getDocumentDisplayTitle(selectedDoc ?? {})}
                  </h1>
                  {(selectedDoc.source || selectedDoc.category) && (
                    <span className="hidden shrink-0 truncate text-xs text-slate-500 dark:text-slate-400 sm:inline">
                      {selectedDoc.source || selectedDoc.category}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{selectedDoc.wordCount ?? 0} words</span>
                  <span>{paragraphSentences.flat().length} sentences</span>
                </div>
                <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
                  <div className="h-full rounded-full bg-emerald-500/90 transition-all" style={{ width: `${Math.min(100, Math.max(0, selectedDoc.readingProgress ?? 0))}%` }} />
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50">{Math.round(selectedDoc.readingProgress ?? 0)}%</div>
                <div className="text-[11px] uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">Progress</div>
              </div>
            </div>
            <div
              className="reader-article-body select-text space-y-7"
              style={{ fontSize: `${readerFontSizePx}px`, lineHeight: readerLineHeight }}
            >
              {paragraphSentences.map((sentences, paragraphIndex) => (
                <p key={`${selectedDoc.id}-${paragraphIndex}`} className="whitespace-pre-wrap">
                  {sentences.map((sentence) => {
                    const isActive = activeSentenceId === sentence.id;
                    const isHovered = hoveredSentenceId === sentence.id;
                    const hasAnalysis = Boolean(sentence.savedNote?.analysis);
                    const hasTranslation = Boolean(sentence.savedNote?.translation || sentence.savedNote?.localTranslationHint);
                    const sentenceReaderNotes = readerNotesBySentenceId.get(sentence.id) ?? [];
                    const hasReaderNotes = sentenceReaderNotes.length > 0;
                    const selectedRange = isActive && selectedTermSentenceId === sentence.id
                      ? selectedTermRange
                      : noteDraft?.range && isActive
                        ? noteDraft.range
                        : null;
                    const noteRanges = isActive
                      ? activeSentenceNoteRanges
                      : getReaderNoteRanges(sentence.text, sentenceReaderNotes);
                    const sentenceTermAnnotationRanges = getTermAnnotationRanges(
                      sentence.text,
                      termAnnotationsBySentenceId.get(sentence.id) ?? [],
                    );
                    const sentenceTokens = isActive || sentenceTermAnnotationRanges.length > 0 || sentenceReaderNotes.length > 0
                      ? isActive
                        ? activeSentenceTokens
                        : tokenizeSentence(sentence.text)
                      : [];

                    return (
                      <span
                        key={sentence.id}
                        data-reader-sentence="true"
                        data-sentence-id={sentence.id}
                        data-paragraph-index={sentence.paragraphIndex}
                        onMouseEnter={() => setHoveredSentenceId(sentence.id)}
                        onMouseLeave={() => setHoveredSentenceId(null)}
                        onMouseDown={(event) => {
                          if (event.target === event.currentTarget) {
                            return;
                          }
                        }}
                        onPointerMove={(event) => {
                          if (isActive) {
                            handleTermPointerMove(sentence, event);
                          }
                        }}
                        onPointerUp={(event) => {
                          if (isActive) {
                            handleTermPointerUp(sentence, event);
                          }
                        }}
                        onClick={(event) => handleSentenceClick(sentence, event)}
                        data-term-focus-index={isActive ? termSelectionFocusIndex ?? undefined : undefined}
                        data-reader-active-sentence={isActive ? 'true' : undefined}
                        className={`reader-sentence ${
                          isActive
                            ? 'reader-sentence-active'
                            : isHovered
                              ? 'reader-sentence-hover'
                              : hasAnalysis
                                ? 'reader-sentence-saved'
                                : hasTranslation
                                  ? 'reader-sentence-translated'
                                  : ''
                        }`}
                      >
                        {sentenceTokens.length > 0 ? sentenceTokens.map((token, tokenIndex) => {
                          const tokenRange = { start: token.start, end: token.end };
                          const matchingNotes = noteRanges
                            .filter(({ range }) => rangesOverlap(tokenRange, range))
                            .map(({ note }) => note);
                          const matchingAnnotation = sentenceTermAnnotationRanges.find(({ range }) => rangesOverlap(tokenRange, range))?.annotation;
                          const visualNotes = getVisualNotesForToken(matchingNotes, sentenceTokens, tokenIndex, noteRanges);
                          const boldNote = matchingNotes.find((note) => note.noteType === 'bold');
                          const highlightNote = visualNotes.find((note) => note.noteType === 'highlight');
                          const userNote = matchingNotes.find((note) => note.noteType === 'note');
                          const isSelectedTerm = Boolean(selectedRange && rangesOverlap(tokenRange, selectedRange));
                          const noteId = userNote?.id ?? boldNote?.id ?? highlightNote?.id;
                          // AI structure highlighting: check if token falls within a highlighted span
                          const aiMatch = isActive && aiHighlightSpans.length > 0
                            ? aiHighlightSpans.find((s) => {
                                const sLower = s.text.toLowerCase();
                                const sentLower = sentence.text.toLowerCase();
                                let searchFrom = 0;
                                while (searchFrom < sentLower.length) {
                                  const idx = sentLower.indexOf(sLower, searchFrom);
                                  if (idx < 0) return false;
                                  const end = idx + s.text.length;
                                  if (token.start >= idx && token.end <= end) return true;
                                  searchFrom = end;
                                }
                                return false;
                              })
                            : undefined;
                          
                          const highlightPosition = highlightNote
                            ? getHighlightPositionForToken(sentenceTokens, tokenIndex, noteRanges)
                            : 'none';
                          const { noteClassName, highlightStyle } = getNoteVisualProps(visualNotes, highlightPosition);
                          const tokenClassName = [
                            'reader-token',
                            token.type === 'word' ? 'reader-token-word' : '',
                            matchingAnnotation ? 'reader-inline-term-annotation' : '',
                            noteClassName,
                            isSelectedTerm ? 'reader-inline-selected-term' : '',
                            aiMatch ? `reader-ai-structure reader-ai-structure--${aiMatch.kind}` : '',
                          ].filter(Boolean).join(' ');

                          return (
                            <span
                              key={`${sentence.id}-${token.start}-${token.end}`}
                              data-start={token.start}
                              data-end={token.end}
                              data-token-type={token.type}
                              data-reader-note-id={noteId}
                              className={tokenClassName}
                              style={highlightStyle}
                              onPointerDown={(event) => {
                                if (matchingAnnotation) {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  openTermAnnotation(sentence, matchingAnnotation);
                                  return;
                                }

                                if (noteId) {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  activateSentence(sentence);
                                  setSelectedReaderNoteId(noteId);
                                  setNoteDraft(null);
                                  clearSelectedTerm('other-sentence');
                                  return;
                                }

                                if (token.type === 'word') {
                                  handleTermPointerDown(sentence, token, event);
                                  return;
                                }

                                event.preventDefault();
                                event.stopPropagation();
                                activateSentence(sentence);
                                clearSelectedTerm('reader-empty-area');
                              }}
                              onDoubleClick={(event) => handleTermDoubleClick(sentence, token, event)}
                              onClick={(event) => {
                                if (matchingAnnotation) {
                                  event.stopPropagation();
                                  openTermAnnotation(sentence, matchingAnnotation);
                                  return;
                                }

                                if (noteId) {
                                  event.stopPropagation();
                                  activateSentence(sentence);
                                  setSelectedReaderNoteId(noteId);
                                  setNoteDraft(null);
                                  clearSelectedTerm('other-sentence');
                                  return;
                                }

                                if (token.type === 'word') {
                                  event.stopPropagation();
                                }
                              }}
                            >
                              {token.text}
                            </span>
                          );
                        }) : sentence.text}
                        {hasAnalysis && (
                          <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-slate-500 align-middle dark:bg-slate-300" />
                        )}
                        {!hasAnalysis && hasTranslation && (
                          <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-slate-300 align-middle dark:bg-slate-500" />
                        )}
                        {!hasAnalysis && !hasTranslation && hasReaderNotes && (
                          <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400/70 align-middle dark:bg-amber-300/70" />
                        )}
                        {' '}
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>
          </div>
        ) : (
          <div className="empty-state mx-auto mt-16 max-w-xl">
            <h2 className="mb-3 text-2xl font-semibold text-slate-950 dark:text-slate-50">
              No article selected
            </h2>
            <p className="mb-6 text-slate-600 dark:text-slate-400">
              Import an English article to start reading, translating, and saving vocabulary.
            </p>
            <Link
              to="/import"
              className="btn-primary"
            >
              Import Article
            </Link>
          </div>
        )}
      </div>

      <div
        role="separator"
        aria-label="Resize analysis panel"
        className="splitter"
        onPointerDown={(event) => {
          event.preventDefault();
          setDragTarget('right');
        }}
      />

      <div
        ref={readerRightPanelRef}
        data-interactive="true"
        data-reader-close-reading-panel="true"
        className="workspace-pane shrink-0 border-l flex flex-col overflow-hidden"
        style={{ width: layout.rightWidth }}
      >
        <div style={{ fontSize: `${sidePanelFontSizePx}px`, lineHeight: 1.7 }} className="flex flex-col min-h-0 flex-1">
          <div data-reader-tools-header="true" className="reader-tools-header shrink-0">
            <h3 className="mb-2 font-semibold text-slate-900 dark:text-slate-50">
              Reader Tools
            </h3>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
              T 翻译 · A 精读 · S 保存到句子库 · B 标重点 · N 笔记 · W 解释词 · V 加入生词本 · Esc 取消
            </p>
          </div>

          {notice && (
            <div className="message-info shrink-0 mx-5 mt-3 px-3 py-2">
              {notice}
            </div>
          )}

          {activeSentence ? (
            <div className="shrink-0 px-5 pt-4 pb-3">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                  Current Sentence
                </p>
                <button
                  type="button"
                  onClick={() => setCurrentSentenceCollapsed((v) => !v)}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white/70 px-2.5 py-0.5 text-xs font-medium text-slate-500 hover:bg-white dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-400"
                >
                  {currentSentenceCollapsed ? (
                    <><ChevronDown className="h-3.5 w-3.5" />展开</>
                  ) : (
                    <><ChevronUp className="h-3.5 w-3.5" />收起</>
                  )}
                </button>
              </div>
              {currentSentenceCollapsed ? (
                <div
                  className="rounded-2xl border border-slate-200/60 bg-white/60 px-4 py-3 text-sm text-slate-600 truncate cursor-pointer dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-300 shadow-sm"
                  onClick={() => setCurrentSentenceCollapsed(false)}
                >
                  {activeSentence.text}
                </div>
              ) : (
                <div className="rounded-2xl border border-white/70 bg-white/80 px-4 py-3 shadow-sm dark:border-white/10 dark:bg-white/[0.055]">
                  <div
                    ref={currentSentenceContainerRef}
                    className="text-sm leading-relaxed text-slate-800 dark:text-slate-100 select-none"
                    onPointerUp={() => {
                      if (!isSelectingCurrentSentenceRef.current) return;
                      isSelectingCurrentSentenceRef.current = false;
                      lastCurrentSentenceTokenRef.current = null;
                      setCurrentSentenceShowToolbar(true);
                    }}
                  >
                    {activeSentenceTokens.map((token, ti) => {
                      const tokenRange = { start: token.start, end: token.end };
                      const matchingNotes = activeSentenceNoteRanges
                        .filter(({ range }) => rangesOverlap(tokenRange, range))
                        .map(({ note }) => note);
                      const isSelected = currentSentenceSelection
                        ? rangesOverlap(tokenRange, currentSentenceSelection.range)
                        : false;

                      const visualNotes = getVisualNotesForToken(matchingNotes, activeSentenceTokens, ti, activeSentenceNoteRanges);
                      const highlightPosition = visualNotes.some((note) => note.noteType === 'highlight')
                        ? getHighlightPositionForToken(activeSentenceTokens, ti, activeSentenceNoteRanges)
                        : 'none';
                      const { noteClassName, highlightStyle } = getNoteVisualProps(visualNotes, highlightPosition);
                      const csTokenClass = [
                        'reader-token',
                        token.type === 'word' ? 'reader-token-word' : '',
                        noteClassName,
                        isSelected ? 'reader-inline-selected-term' : '',
                      ].filter(Boolean).join(' ');

                      return (
                        <span
                          key={`cs-${ti}-${token.start}-${token.end}`}
                          data-start={token.start}
                          data-end={token.end}
                          data-cs-token={token.type}
                          className={csTokenClass}
                          style={highlightStyle}
                          onPointerDown={(event) => {
                            if (token.type !== 'word') return;
                            handleCurrentSentencePointerDown(activeSentence, token, event);
                          }}
                          onPointerMove={(event) => {
                            handleCurrentSentencePointerMove(activeSentence, event);
                          }}
                          onPointerUp={() => {
                            handleCurrentSentencePointerUp();
                          }}
                        >
                          {token.text}
                        </span>
                      );
                    })}
                  </div>

                  {currentSentenceShowToolbar && currentSentenceSelection && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/70 bg-white/90 px-2.5 py-2 shadow-sm dark:border-white/10 dark:bg-slate-900/90">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400 mr-1">标注</span>
                      <button
                        type="button"
                        onClick={() => annotateCurrentSentence('bold')}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200/70 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.12] dark:hover:text-white"
                        title="加粗重点"
                      >
                        <Bold className="h-3.5 w-3.5" />B
                      </button>
                      {HIGHLIGHT_COLORS.map((c) => (
                        <button
                          key={c.color}
                          type="button"
                          onClick={() => annotateCurrentSentence('highlight', c.color)}
                          className={c.btnClass}
                          title={c.title}
                        >
                          <Highlighter className={`h-3.5 w-3.5 ${c.iconClass}`} />
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentSentenceShowToolbar(false);
                          setCurrentSentenceSelection(null);
                        }}
                        className="ml-auto inline-flex items-center rounded-md px-1 py-1 text-[10px] text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}

                  {(activeSentence.savedNote?.translation || activeSentence.savedNote?.analysis) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {activeSentence.savedNote?.translation && (
                        <span className="status-chip text-[10px]">已翻译</span>
                      )}
                      {activeSentence.savedNote?.analysis && (
                        <span className="status-chip text-[10px]">已保存到句子库</span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="shrink-0 text-center py-8">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Click a sentence to translate, analyze, or save it.
              </p>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-y-auto calm-scrollbar">
            <div className="space-y-5 p-5">

          {activeSentence && currentSentenceCollapsed && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                Actions
              </p>
              <div className="rounded-[20px] border border-slate-200/60 bg-white/60 p-3 shadow-sm dark:border-white/10 dark:bg-white/[0.045]">
                <div className="grid grid-cols-1 gap-3">
                  <div className="rounded-xl bg-slate-50/60 px-3 py-2 text-xs leading-5 text-slate-600 dark:bg-white/[0.04] dark:text-slate-400">
                    <div className="font-medium text-slate-800 dark:text-slate-200">下次 AI 精读</div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      Purpose 与 Depth 影响提示词；已保存的精读以卡片上 metadata 为准。
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {analysisPurposeUi.map(({ value, label }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setReaderSettings((s) => {
                            const merged: Settings = {
                              ...s,
                              analysisPurpose: value,
                              ...syncLegacyFieldsFromPurposeDepth(value, s.outputDepth),
                            };
                            storage.saveReaderSettings(merged);
                            return merged;
                          });
                        }}
                        className={`rounded-xl border px-3 py-1 text-[11px] font-medium transition-colors ${
                          readerSettings.analysisPurpose === value
                            ? 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-100'
                            : 'border-slate-200 bg-white/60 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 px-0.5">
                    <label htmlFor="output-depth" className="shrink-0 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Depth
                    </label>
                    <select
                      id="output-depth"
                      value={readerSettings.outputDepth}
                      onChange={(event) => {
                        const depth = event.target.value as OutputDepth;
                        setReaderSettings((s) => {
                          const merged: Settings = {
                            ...s,
                            outputDepth: depth,
                            ...syncLegacyFieldsFromPurposeDepth(s.analysisPurpose, depth),
                          };
                          storage.saveReaderSettings(merged);
                          return merged;
                        });
                      }}
                      className="form-control min-w-0 flex-1 py-1 text-xs"
                    >
                      {outputDepthUi.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label} — {closeReadingModeDescriptions[d.value]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleTranslate()}
                    disabled={isTranslating || isAnalyzing}
                    className="btn-accent w-full py-1.5"
                  >
                    <Languages className="mr-2 h-4 w-4 opacity-70" />
                    {isTranslating ? '翻译中...' : activeSentence.savedNote?.translation ? '显示已保存翻译' : '翻译'}
                    <span className="ml-2 text-xs opacity-70">
                      {readerSettings.translationMode === 'ai' ? 'AI' : 'Local'}
                    </span>
                  </button>
                  {costConfirmDepth ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmCost}
                        className="btn-primary w-full py-1.5 text-sm font-bold"
                      >
                        继续
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelCostConfirm}
                        className="btn-ghost shrink-0 px-2 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400"
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={isAnalyzing ? handleCancelAnalyze : () => void handleAnalyze()}
                        disabled={isTranslating}
                        className={`${isAnalyzing ? 'btn-danger' : 'btn-secondary'} w-full py-1.5`}
                      >
                        <Sparkles className="mr-2 h-4 w-4 opacity-70" />
                        {isAnalyzing ? '分析中...' : activeSentence.savedNote?.analysis ? '显示已保存精读' : 'AI 精读'}
                        <span className="ml-2 text-xs opacity-70">
                          {outputDepthUi.find((d) => d.value === readerSettings.outputDepth)?.label ?? readerSettings.outputDepth}
                        </span>
                      </button>
                      {isAnalyzing && (
                        <button
                          type="button"
                          onClick={handleCancelAnalyze}
                          className="btn-danger w-full py-1.5"
                        >
                          取消生成
                        </button>
                      )}
                      {activeSentence.savedNote?.analysis && (
                        <button
                          type="button"
                          onClick={() => void handleAnalyze({ force: true })}
                          disabled={isAnalyzing || isTranslating}
                          className="btn-accent w-full py-1.5"
                        >
                          <Sparkles className="mr-2 h-4 w-4 opacity-70" />
                          重新精读
                        </button>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAddTerm(activeSentence.text)}
                    className="btn-success w-full py-1.5"
                  >
                    <BookOpen className="mr-2 h-4 w-4 opacity-70" />
                    整句加入生词本
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeSentence && currentSentenceCollapsed && (
            <div className="tool-section-muted">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  本句重点 / 笔记
                </h3>
                <span className="status-chip">{activeReaderNotes.length}</span>
              </div>
              {activeReaderNotes.length > 0 ? (
                <div className="space-y-2">
                  {activeReaderNotes.map((note) => (
                    <div key={note.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/70 px-3 py-2 text-sm dark:bg-white/[0.05]">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedReaderNoteId(note.id);
                          setNoteDraft(null);
                        }}
                        className="min-w-0 flex-1 truncate text-left font-semibold text-slate-800 hover:text-slate-950 dark:text-slate-100 dark:hover:text-white"
                      >
                        {note.selectedText}
                        {note.styleType === 'note' && (
                          <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">笔记</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReaderNote(note.id)}
                        className="btn-ghost px-2 py-1 text-xs text-rose-600 dark:text-rose-300"
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5 opacity-70" />
                        删除
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                  选中句中的词或短语后，点击“标记重点”或按 B。
                </p>
              )}
            </div>
          )}

          {(noteDraft || selectedReaderNote) && (
            <div className="tool-section-muted space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Note
                </h3>
                {selectedReaderNote && !noteDraft && (
                  <span className="status-chip">{selectedReaderNote.styleType === 'note' ? '笔记' : '重点'}</span>
                )}
              </div>
              {noteDraft ? (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {noteDraft.selectedText}
                  </p>
                  <textarea
                    value={noteDraft.note}
                    onChange={(event) =>
                      setNoteDraft((currentDraft) =>
                        currentDraft ? { ...currentDraft, note: event.target.value } : currentDraft,
                      )
                    }
                    rows={5}
                    className="form-control resize-y"
                    placeholder="写下你对这个词或短语的理解..."
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={handleSaveNoteDraft} className="btn-primary">
                      保存笔记
                    </button>
                    <button type="button" onClick={() => setNoteDraft(null)} className="btn-secondary">
                      取消
                    </button>
                  </div>
                </div>
              ) : selectedReaderNote ? (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {selectedReaderNote.selectedText}
                  </p>
                  {selectedReaderNote.styleType === 'note' ? (
                    <p className="whitespace-pre-wrap rounded-2xl bg-white/60 p-3 text-sm leading-6 text-slate-700 dark:bg-white/[0.04] dark:text-slate-200">
                      {selectedReaderNote.note || '暂无笔记内容'}
                    </p>
                  ) : (
                    <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                      这是一个重点标记。
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenNoteDraft(selectedReaderNote)}
                      className="btn-secondary"
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReaderNote(selectedReaderNote.id)}
                      className="btn-danger"
                    >
                      删除
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {panelState.type === 'sentence' && (
            <DeepReadAnalysisCard
              key={activeSentence?.id ?? 'sentence-panel'}
              sentence={panelState.text}
              articleId={selectedDoc?.id}
              sentenceId={activeSentence?.id}
              translation={panelState.translation ?? panelState.localTranslationHint}
              analysis={panelState.analysis}
              sentenceStructure={panelState.sentenceStructure}
              sentenceStructureStatus={panelState.sentenceStructureStatus}
              sentenceStructureError={panelState.sentenceStructureError}
              analysisPurpose={panelState.analysisPurpose ?? readerSettings.analysisPurpose}
              outputDepth={panelState.outputDepth ?? readerSettings.outputDepth}
              analysisVersion={panelState.analysisVersion}
              detailLevel={panelState.analysisDetailLevel ?? readerSettings.closeReadingDetailLevel}
              analysisMode={panelState.analysisMode ?? readerSettings.closeReadingMode}
              generatedAt={panelState.analysisGeneratedAt}
              editedAt={panelState.analysisEditedAt}
              editedManually={panelState.analysisEditedManually}
              model={panelState.analysisModel}
              provider={panelState.analysisProvider}
              autoSaved={panelState.saved}
              bankSyncHint={
                autoSaveStatus === 'updated' ? 'updated' : autoSaveStatus === 'created' ? 'created' : 'idle'
              }
              onSave={panelState.saved ? undefined : handleSaveSentenceNote}
              onRegenerate={panelState.analysis ? () => void handleAnalyze({ force: true }) : undefined}
              onCopy={() => {
                void navigator.clipboard?.writeText(
                  [panelState.text, panelState.translation, panelState.analysis].filter(Boolean).join('\n\n'),
                );
                showNotice('已复制精读内容');
              }}
              onShare={() => {
                void navigator.clipboard?.writeText(
                  [panelState.text, panelState.translation, panelState.analysis].filter(Boolean).join('\n\n'),
                );
                showNotice('已复制分享内容');
              }}
              onSaveAnalysisEdit={handleSaveEditedAnalysis}
              onClearCurrentAnalysis={handleClearCurrentAnalysis}
              onRetrySentenceStructure={handleRetrySentenceStructure}
              onStructureHighlight={handleStructureHighlight}
              stepwiseSections={panelState.stepwiseSections}
              stepwiseStatus={panelState.stepwiseStatus}
              stepwiseErrors={panelState.stepwiseErrors}
              onRetrySenseCoreGrammar={panelState.outputDepth === 'stepwise' ? handleRetrySenseCoreGrammar : undefined}
              onRetryIeltsSynonym={panelState.outputDepth === 'stepwise' ? handleRetryIeltsSynonym : undefined}
              onRetryWritingTransfer={panelState.outputDepth === 'stepwise' ? handleRetryWritingTransfer : undefined}
            />
          )}

          {panelState.type === 'loading' && (
            <DeepReadAnalysisCard
              key={`${activeSentence?.id ?? 'none'}-loading`}
              sentence={panelState.text}
              analysisPurpose={readerSettings.analysisPurpose}
              outputDepth={readerSettings.outputDepth}
              detailLevel={readerSettings.closeReadingDetailLevel}
              analysisMode={readerSettings.closeReadingMode}
              isLoading
              onCancel={isAnalyzing ? handleCancelAnalyze : undefined}
            />
          )}

          {panelState.type === 'error' && (
            <DeepReadAnalysisCard
              key={`${activeSentence?.id ?? 'none'}-error`}
              sentence={panelState.text}
              analysisPurpose={readerSettings.analysisPurpose}
              outputDepth={readerSettings.outputDepth}
              detailLevel={readerSettings.closeReadingDetailLevel}
              analysisMode={readerSettings.closeReadingMode}
              error={panelState.message}
              onRetry={panelState.action === 'analysis' ? handleRetryAnalyze : undefined}
            />
          )}

          {panelState.type === 'cancelled' && (
            <div className="message-info p-3">
              <p className="text-sm font-medium">
                {panelState.message}
              </p>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                "{panelState.text}"
              </p>
              <button
                type="button"
                onClick={handleRetryAnalyze}
                className="btn-secondary mt-3 w-full"
              >
                重新生成
              </button>
            </div>
          )}

          {panelState.type === 'added' && (
            <div className="message-success p-3">
              <p className="text-sm font-medium">
                已加入生词本
              </p>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                "{panelState.text}"
              </p>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {panelState.message}
              </p>
            </div>
          )}
          </div>
          </div>
        </div>
      </div>

      {readerDockPos && activeSentence
        ? createPortal(
            <div
              className="reader-floating-toolbar-host reader-action-dock pointer-events-none"
              style={{
                position: 'fixed',
                top: readerDockPos.top,
                left: readerDockPos.left,
                width: readerDockPos.width,
                zIndex: 60,
              }}
            >
              <div className="pointer-events-auto reader-action-dock-inner">
                <div className="reader-action-dock__zone reader-action-dock__zone--sentence">
                  <p className="reader-dock-zone-label">本句</p>
                  <InlineSentenceToolbar actions={sentenceToolbarActions} onClose={handleCancelActiveSentence} />
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {termPopover && termPopoverLayout
        ? createPortal(
            <TermExplanationPopover
              key={`${termPopover.term}\x01${termPopover.sentence}`}
              popover={termPopover}
              layout={termPopoverLayout}
              isExplainingTerm={isExplainingTerm}
              termVocabularyStatus={termPopoverVocabularyStatus}
              onCopy={handleCopyTermExplanation}
              onSaveTerm={handleSaveTermFromPopover}
              onGenerateAi={handleGenerateAiForPopover}
              onClose={handleClearTermFromDock}
              onResetPosition={resetTermPopoverPosition}
              onDragStart={handleTermPopoverDragStart}
              onResizeStart={handleTermPopoverResizeStart}
              onMarkImportant={handleMarkImportant}
              onAddNote={() => handleOpenNoteDraft()}
              onClearTerm={handleClearTermFromDock}
            />,
            document.body,
          )
        : null}

      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        danger={confirmDialog.danger}
        onConfirm={confirmDialog.onConfirm}
        onCancel={closeConfirmDialog}
      />
    </div>
  );
}
