import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import {
  AlertCircle,
  BookMarked,
  Check,
  ChevronDown,
  Clipboard,
  Copy,
  FileText,
  GitBranch,
  Languages,
  Layers3,
  Lightbulb,
  Loader2,
  RefreshCw,
  Share2,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';
import type { AnalysisPurpose, CloseReadingDetailLevel, CloseReadingMode, OutputDepth, SentenceAnalysis, SenseGroup, SentenceStructure, SentenceStructureStatus, StepwiseSectionData, StepwiseStatus, StepwiseErrors, WritingPracticeReview } from '../types';
import { groupAnalysisViewSections } from '../lib/analysisHierarchy';
import type { AnalysisModuleGroupId } from '../lib/analysisHierarchy';
import {
  beautifySubheadingsInContent,
  boldGrammarTerms,
  formatAnalysisMarkdown,
  normalizeInput,
  normalizeRawAnalysisForParsing,
  parseRawAnalysisToViewSections,
  reorderAnalysisMarkdownByPurpose,
  splitMarkdownSectionsInDocumentOrder,
} from '../lib/analysisFormatter';
import { legacyDetailLevelToOutputDepth, legacyModeToAnalysisPurpose } from '../lib/readingModeCompat';
import { APP_VERSION } from '../lib/version';
import { reviewWritingPractice } from '../lib/ai';
import { storage } from '../lib/storage';
import {
  classifyStepwiseSection,
  cleanStepwiseFieldContent,
  parseStepwiseCoreMeaning,
  parseStepwiseDetailBreakdown,
  parseStepwiseIeltsReading,
  parseStepwiseSynonymCards,
  parseStepwiseWritingExpressions,
  parseStepwiseTemplates,
  parseStepwiseWritingDemos,
} from '../lib/stepwiseParsers';

type AnalysisSection = {
  key: string;
  index: number;
  title: string;
  content: string;
};

type ShareNavigator = Navigator & {
  share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>;
};

interface DeepReadAnalysisCardProps {
  data?: SentenceAnalysis;
  sentence?: string;
  translation?: string;
  analysis?: string;
  articleId?: string;
  sentenceId?: string;
  detailLevel?: CloseReadingDetailLevel;
  analysisMode?: CloseReadingMode;
  analysisPurpose?: AnalysisPurpose;
  outputDepth?: OutputDepth;
  analysisVersion?: string;
  generatedAt?: string;
  editedAt?: string;
  editedManually?: boolean;
  model?: string;
  provider?: string;
  isLoading?: boolean;
  error?: string | null;
  autoSaved?: boolean;
  /** 句子库同步提示（来自 Reader 自动保存流程） */
  bankSyncHint?: 'idle' | 'created' | 'updated';
  isSelected?: boolean;
  onSelect?: (id: string, text: string) => void;
  onDeselect?: () => void;
  onCopy?: () => void;
  onSave?: () => void;
  onShare?: () => void;
  onRegenerate?: () => void;
  onCancel?: () => void;
  onRetry?: () => void;
  onSaveAnalysisEdit?: (analysis: string) => void;
  onClearCurrentAnalysis?: () => void;
  onStructureHighlight?: (spans: Array<{ text: string; kind: string }>) => void;
  sentenceStructure?: SentenceStructure | null;
  sentenceStructureStatus?: SentenceStructureStatus;
  sentenceStructureError?: string;
  onRetrySentenceStructure?: () => void;
  stepwiseSections?: StepwiseSectionData;
  stepwiseStatus?: StepwiseStatus;
  stepwiseErrors?: StepwiseErrors;
  onRetrySenseCoreGrammar?: () => void;
  onRetryIeltsSynonym?: () => void;
  onRetryWritingTransfer?: () => void;
  children?: ReactNode;
  className?: string;
  defaultExpanded?: boolean;
}

const moduleIcons: Partial<Record<AnalysisModuleGroupId, LucideIcon>> = {
  original: Languages,
  core_understanding: Lightbulb,
  detail_breakdown: GitBranch,
  ielts_reading: Target,
  writing_migration: Clipboard,
  practice: Sparkles,
  other: Layers3,
};

function parseBulletLearningItems(content: string): string[] | null {
  const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const bullets = lines.filter((l) => /^[-*]\s+\S/.test(l)).map((l) => l.replace(/^[-*]\s+/, '').trim());
  if (bullets.length < 3) {
    return null;
  }
  if (bullets.some((b) => b.length > 220)) {
    return null;
  }
  const nonBullet = lines.filter((l) => !/^[-*]\s+/.test(l));
  if (nonBullet.length > 2) {
    return null;
  }
  return bullets;
}

const analysisPurposeLabels: Record<AnalysisPurpose, string> = {
  comprehension: '精读理解',
  grammar: '长难句语法',
  ielts_reading: '雅思阅读',
  writing_transfer: '写作迁移',
  ielts_reading_writing_coach: '雅思读写迁移',
  custom_note: '自定义讲义',
};

const outputDepthLabels: Record<OutputDepth, string> = {
  quick: '快速',
  standard: '标准',
  deep: '深入',
  full: '完整',
  stepwise: '超深度分步',
};

function toViewSections(markdown?: string): AnalysisSection[] {
  if (!markdown?.trim()) {
    return [];
  }

  // Strip stepwise internal markers and standalone --- separators before parsing
  const cleaned = markdown
    .replace(/<!--\s*stepwise:\w+\s*-->\s*/g, '')
    .replace(/^\s*---\s*$/gm, '')
    .trim();
  if (!cleaned) return [];

  const rawParsed = parseRawAnalysisToViewSections(cleaned);
  const prepped = normalizeInput(normalizeRawAnalysisForParsing(cleaned));
  const source: Array<{ key: string; index: number; title: string; content: string }> =
    rawParsed.length > 0 ? rawParsed : splitMarkdownSectionsInDocumentOrder(prepped);

  return source.map((s, i) => ({
    key: s.key,
    index: i + 1,
    title: s.title,
    content: s.content,
  }));
}

function formatOutputDepthLabel(depth?: OutputDepth, legacy?: CloseReadingDetailLevel) {
  if (depth) {
    return outputDepthLabels[depth];
  }
  if (legacy) {
    return outputDepthLabels[legacyDetailLevelToOutputDepth(legacy)];
  }
  return '标准';
}

function buildCopyText(sentence: string, translation?: string, analysis?: string) {
  return [
    sentence ? `Sentence:\n${sentence}` : '',
    translation ? `Translation:\n${translation}` : '',
    analysis ? `Close Reading:\n${analysis}` : '',
  ].filter(Boolean).join('\n\n');
}

function buildStructuredAnalysis(data?: SentenceAnalysis) {
  if (!data) {
    return undefined;
  }

  const sections: string[] = [];

  if (data.splitSentences?.length) {
    sections.push(`## 2. 长难句分层\n${data.splitSentences.map((item) => `- ${item}`).join('\n')}`);
  }

  if (data.grammar) {
    sections.push(`## 3. 语法结构剖析\n${data.grammar}`);
  }

  if (data.analysis) {
    sections.push(`## 4. 句式难点\n${data.analysis}`);
  }

  if (data.logic) {
    sections.push(`## 5. 逻辑关系\n${data.logic}`);
  }

  if (data.vocabs?.length) {
    const vocabTable = [
      '| 词/短语 | 词性 | 释义 | 搭配 / 例句 |',
      '| --- | --- | --- | --- |',
      ...data.vocabs.map((vocab) =>
        `| ${vocab.word} | ${vocab.pos} | ${vocab.meaning} | ${[vocab.collocation, vocab.example].filter(Boolean).join('<br />')} |`,
      ),
    ].join('\n');
    sections.push(`## 6. 关键词与短语精讲\n${vocabTable}`);
  }

  if (data.collocation) {
    sections.push(`## 9. 可积累表达\n${data.collocation}`);
  }

  if (data.examTips) {
    sections.push(`## 10. 考试同义替换与定位\n${data.examTips}`);
  }

  return sections.length > 0 ? sections.join('\n\n') : data.analysis;
}

type StructurePart = {
  label: string;
  content: string;
  note?: string;
  kind:
    | 'subject'
    | 'verb'
    | 'object'
    | 'complement'
    | 'modifier'
    | 'clause'
    | 'adverbial'
    | 'attributive'
    | 'other';
};

/** Extract highlights from analysisHighlights: JSON lines in content. */
function extractAnalysisHighlights(content: string): Array<{ text: string; kind: string }> {
  const highlights: Array<{ text: string; kind: string }> = [];
  const lineRe = /^\s*[-*]\s*\{["']type["']\s*:\s*["'](\w+)["']\s*,\s*["']text["']\s*:\s*["'](.+?)["']\s*\}\s*$/;
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(lineRe);
    if (m) {
      highlights.push({ kind: m[1]!, text: m[2]! });
    }
  }
  return highlights;
}

function parseStructureParts(content: string): StructurePart[] {
  const labelPattern =
    /^(?:[-*]\s*)?(句子主干|主谓宾|主语|谓语|宾语\s*\/\s*表语\s*\/\s*补足语|宾语\s*\/\s*表语\s*\/\s*补语|宾语\s*\/\s*表语|表语\s*\/\s*补足语|表语\s*\/\s*补语|宾语|表语|宾补|补足语|定语|状语|同位语|从句|非谓语|完整主干|Subject|Verb|Object|Complement|Modifier|Clause|Adverbial|Attributive)\s*[:：]\s*(.+)$/i;
  const explainPattern = /^解释[:：]\s*(.+)$/i;

  // Extract highlight texts for more exact matching
  const highlightMap = new Map<string, string>();
  for (const h of extractAnalysisHighlights(content)) {
    highlightMap.set(h.kind, h.text);
  }

  // Pre-process: split semicolon-separated inline format
  const labelNames = '句子主干|主语|谓语|宾语|表语|宾补|补足语|定语|状语|同位语|从句|非谓语|完整主干|Subject|Verb|Object|Complement|Modifier|Clause|Adverbial|Attributive';
  const inlineSplitRe = new RegExp(`[;；](?=\\s*(?:${labelNames})\\s*[:：])`, 'g');

  const expandedLines: string[] = [];
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      expandedLines.push('');
      continue;
    }
    const parts = trimmed.split(inlineSplitRe);
    if (parts.length > 1) {
      expandedLines.push(...parts.map((p) => p.trim()).filter(Boolean));
    } else {
      expandedLines.push(trimmed);
    }
  }

  const lines = expandedLines;
  const parts: StructurePart[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i]!.trim();
    const match = trimmed.match(labelPattern);
    if (!match) {
      continue;
    }

    const body = match[2]!.trim();
    let note: string | undefined;
    const nextLine = lines[i + 1]?.trim() ?? '';
    const explain = nextLine.match(explainPattern);
    if (explain && !nextLine.match(labelPattern)) {
      note = explain[1]!.trim();
      i += 1;
    }

    const label = match[1]!;
    const lowerLabel = label.toLowerCase();
    const kind =
      label === '主谓宾' || label === '完整主干' || label === '句子主干'
        ? 'other'
        : /宾语.*表语|表语.*补|宾语.*补/.test(label)
          ? 'complement'
          : label === '主语' || lowerLabel === 'subject'
            ? 'subject'
            : label === '谓语' || lowerLabel === 'verb'
              ? 'verb'
              : label === '宾语' || lowerLabel === 'object'
                ? 'object'
              : label === '表语' || label === '宾补' || label === '补足语' || lowerLabel === 'complement'
                ? 'complement'
                : label === '定语' || lowerLabel === 'attributive'
                  ? 'attributive'
                  : label === '状语' || lowerLabel === 'adverbial'
                    ? 'adverbial'
                    : label === '同位语' || label === '非谓语' || lowerLabel === 'modifier'
                      ? 'modifier'
                      : label === '从句' || lowerLabel === 'clause'
                        ? 'clause'
                        : 'other';

    // Prefer highlight text for exact matching with original sentence
    const displayContent = highlightMap.get(kind) ?? body;
    parts.push({ label, content: displayContent, note, kind });
  }

  return parts;
}

function isSenseGroupSection(title: string) {
  return /意群拆分/i.test(title);
}

function isStructureSection(title: string) {
  return /句子主干|主谓宾|句子结构|语法结构|语法结构剖析|长难句分层|修饰成分|从句|非谓语|定语|状语|同位语|补足语|表语|宾语|谓语|主语/i.test(
    title,
  );
}

function isSynonymSection(title: string) {
  return /同义替换/i.test(title);
}

function isWritingStyleSection(title: string) {
  return /写作可迁移表达|句式模板|雅思写作仿写示范|写作迁移|可迁移表达|表达卡|模板句|应用场景|示范\s*\d/i.test(title);
}

function isPracticeSection(title: string) {
  return /轮到你仿写|仿写练习|输出任务|练习[:：]|仿写[:：]/.test(title);
}

function isSummarySection(title: string) {
  return /核心意思|句子大意|大意|核心理解|sentence\s*gist|summary/i.test(title);
}

function isIeltsReadingSection(title: string) {
  return /雅思阅读|阅读应试|题型风险|定位词|同义替换.*考点|IELTS\s*reading/i.test(title);
}

function isDetailBreakdownSection(title: string) {
  return /细节拆解|语法分析|词汇精讲|难点拆解|语法点/i.test(title);
}

function promoteBoldHeadingsInMarkdown(content: string): string {
  return content
    .split(/\r?\n/)
    .map((line) => {
      if (/^\s*[-*+]\s+/.test(line)) {
        return line;
      }
      const trimmed = line.trim();
      const m = trimmed.match(/^(\*\*)([^*\n]{1,140})(\*\*)(\s*)(.*)$/);
      if (!m) {
        return line;
      }
      const title = m[2];
      const rest = (m[5] ?? '').trim();
      if (!rest) {
        return `#### ${title}`;
      }
      return `#### ${title}\n\n${rest}`;
    })
    .join('\n');
}

type LabeledContentBlock = { label: string; body: string };

function parseIeltsLabeledBlocks(content: string): { preamble: string; blocks: LabeledContentBlock[] } | null {
  const knownLabels =
    '定位词|关键词|同义替换|容易误读|理解误区|题型风险|题型技巧|干扰项|表达|功能|适合话题|适合\\s*Task|核心词|替换词|定位';
  const labelLine = new RegExp(
    `^\\s*(?:#{1,4}\\s+)?(?:\\*{1,2}\\s*)?(?:\\d+[.)、．]\\s*)?(${knownLabels})(?:\\s*\\*{1,2})?\\s*[:：]\\s*(.*)$`,
    'i',
  );
  const lines = content.split(/\r?\n/);
  const preambleLines: string[] = [];
  const blocks: { label: string; body: string[] }[] = [];
  let current: { label: string; body: string[] } | null = null;

  for (const raw of lines) {
    const t = raw.trim();
    const m = t.match(labelLine);
    if (m) {
      if (current) {
        blocks.push({ label: current.label, body: [...current.body] });
      }
      current = { label: m[1]!.trim(), body: m[2]?.trim() ? [m[2]!.trim()] : [] };
    } else if (current) {
      current.body.push(raw);
    } else {
      preambleLines.push(raw);
    }
  }
  if (current) {
    blocks.push({ label: current.label, body: [...current.body] });
  }
  if (blocks.length < 2) {
    return null;
  }
  return {
    preamble: preambleLines.join('\n').trim(),
    blocks: blocks.map((b) => ({ label: b.label, body: b.body.join('\n').trim() })),
  };
}

function splitWritingDemonstrationChunks(content: string): string[] | null {
  const lines = content.split(/\r?\n/);
  const chunks: string[] = [];
  let buf: string[] = [];
  // Only split at clear section headings, not inline labels like 表达/功能/适合话题
  const heading =
    /^(#{1,4}\s*)?(\*{1,2}\s*)?(示范\s*\d+|表达卡|模板卡|示例卡|应用场景\s*\d|写作迁移|读写衔接|迁移表达|Coach)(\s*\*{1,2})?\s*[:：]?.*$/i;

  const flush = () => {
    const joined = buf.join('\n').trim();
    if (joined) {
      chunks.push(joined);
    }
    buf = [];
  };

  for (const line of lines) {
    if (heading.test(line.trim())) {
      flush();
    }
    buf.push(line);
  }
  flush();

  return chunks.length >= 2 ? chunks : null;
}

/** Parse writing expression blocks. Each block is: 表达功能 / 适合 Task / 适合话题 / 表达 */
function parseWritingExpressionBlocks(content: string): Array<{
  func: string;
  task: string;
  topic: string;
  expression: string;
  misc: string;
}> | null {
  const blocks: Array<{ func: string; task: string; topic: string; expression: string; misc: string }> = [];
  let cur: { func: string; task: string; topic: string; expression: string; misc: string[] } = { func: '', task: '', topic: '', expression: '', misc: [] };
  const re =
    /^(?:[-*]\s*)?(表达功能|适合\s*Task\s*\d*|适合话题|表达)\s*[:：]\s*(.+)$/i;

  const flush = () => {
    if (cur.func || cur.expression || cur.misc.length > 0) {
      blocks.push({ ...cur, misc: cur.misc.join('\n').trim() });
    }
    cur = { func: '', task: '', topic: '', expression: '', misc: [] };
  };

  const preambleLines: string[] = [];

  for (const line of content.split(/\r?\n/)) {
    const t = line.trim();
    const m = t.match(re);
    if (m) {
      const label = m[1]!.trim();
      const body = m[2]!.trim();
      if (/表达功能/i.test(label)) {
        if (cur.func || cur.expression || cur.misc.length > 0) flush();
        cur.func = body;
      } else if (/适合\s*Task/i.test(label)) {
        cur.task = body;
      } else if (/适合话题/i.test(label)) {
        cur.topic = body;
      } else if (/表达/i.test(label)) {
        cur.expression = body;
      }
    } else if (!t) {
      flush();
    } else {
      if (blocks.length === 0 && !cur.func && !cur.expression) {
        preambleLines.push(line);
      } else {
        cur.misc.push(line);
      }
    }
  }
  flush();

  // Attach preamble lines to first block as misc
  if (preambleLines.length > 0) {
    const preamble = preambleLines.join('\n').trim();
    if (blocks.length > 0) {
      blocks[0] = { ...blocks[0], misc: [preamble, blocks[0].misc].filter(Boolean).join('\n') };
    }
  }
  return blocks.length > 0 ? blocks : null;
}

type SynonymRow = { original?: string; replacement?: string; meaningCn?: string };

function parseSynonymRows(content: string): SynonymRow[] | null {
  const rows: SynonymRow[] = [];
  let cur: SynonymRow = {};

  for (const line of content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const o = line.match(/^原文表达[:：]\s*(.+)$/i);
    const r = line.match(/^可能替换[:：]\s*(.+)$/i);
    const m = line.match(/^中文含义[:：]\s*(.+)$/i);
    if (o) {
      if (cur.original || cur.replacement || cur.meaningCn) {
        rows.push({ ...cur });
      }
      cur = { original: o[1].trim() };
    } else if (r) {
      cur.replacement = r[1].trim();
    } else if (m) {
      cur.meaningCn = m[1].trim();
      rows.push({ ...cur });
      cur = {};
    }
  }
  if (cur.original || cur.replacement || cur.meaningCn) {
    rows.push(cur);
  }

  const complete = rows.filter((row) => row.original && row.replacement && row.meaningCn);
  // Deduplicate rows with identical original text
  const seen = new Set<string>();
  const deduped = complete.filter((row) => {
    const key = `${row.original}|${row.replacement}|${row.meaningCn}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return deduped.length > 0 ? deduped : null;
}

export function DeepReadAnalysisCard({
  data,
  sentence,
  translation,
  analysis,
  articleId,
  sentenceId,
  detailLevel,
  analysisMode,
  analysisPurpose: propPurpose,
  outputDepth: propDepth,
  analysisVersion: propVersion,
  generatedAt,
  editedAt,
  editedManually,
  model,
  provider,
  isLoading = false,
  error = null,
  autoSaved,
  bankSyncHint = 'idle',
  isSelected = false,
  onSelect,
  onDeselect,
  onCopy,
  onSave,
  onShare,
  onRegenerate,
  onCancel,
  onRetry,
  onSaveAnalysisEdit,
  onClearCurrentAnalysis,
  onStructureHighlight,
  sentenceStructure: _sentenceStructure,
  sentenceStructureStatus: _sentenceStructureStatus,
  sentenceStructureError: _sentenceStructureError,
  onRetrySentenceStructure: _onRetrySentenceStructure,
  stepwiseSections: propStepwiseSections,
  stepwiseStatus: propStepwiseStatus,
  stepwiseErrors: propStepwiseErrors,
  onRetrySenseCoreGrammar: _onRetrySenseCoreGrammar,
  onRetryIeltsSynonym: _onRetryIeltsSynonym,
  onRetryWritingTransfer: _onRetryWritingTransfer,
  children,
  className = '',
  defaultExpanded = false,
}: DeepReadAnalysisCardProps) {
  const stepwiseSections = propStepwiseSections ?? data?.stepwiseSections;
  const stepwiseStatus = propStepwiseStatus ?? data?.stepwiseStatus;
  const stepwiseErrors = propStepwiseErrors ?? data?.stepwiseErrors;
  void stepwiseSections; void stepwiseStatus; void stepwiseErrors;
  void _sentenceStructure; void _sentenceStructureStatus; void _sentenceStructureError;
  void _onRetrySentenceStructure; void _onRetrySenseCoreGrammar; void _onRetryIeltsSynonym; void _onRetryWritingTransfer;
  const cardSentence = sentence ?? data?.text ?? '';
  const cardTranslation = translation ?? data?.translation;
  const cardAnalysis = analysis ?? buildStructuredAnalysis(data);
  const cardDetailLevel = detailLevel ?? data?.analysisDetailLevel;
  const cardAnalysisMode = analysisMode ?? data?.analysisMode ?? 'close_reading';
  const cardPurpose = propPurpose ?? data?.analysisPurpose ?? legacyModeToAnalysisPurpose(cardAnalysisMode);
  const cardDepth = propDepth ?? data?.outputDepth ?? legacyDetailLevelToOutputDepth(cardDetailLevel);
  const cardAnalysisVersion =
    propVersion ?? (typeof data?.analysisVersion === 'string' ? data.analysisVersion : undefined);
  const cardGeneratedAt = generatedAt ?? data?.analysisGeneratedAt;
  const cardEditedAt = editedAt ?? data?.analysisEditedAt;
  const cardEditedManually = editedManually ?? data?.analysisEditedManually;
  const cardModel = model ?? data?.analysisModel;
  const cardProvider = provider ?? data?.analysisProvider;
  const isSaved = Boolean(autoSaved ?? data?.saved);

  // Enhanced hasRealContent check: only true if there's real content
  const hasRealContent = useMemo(() => {
    // Check if analysis markdown has actual content (not just whitespace)
    const hasMarkdownContent = Boolean(cardAnalysis?.trim());
    
    // Check if stepwise sections have any successful content (any markdown field with content)
    const hasStepwiseContent = Boolean(
      stepwiseSections && (
        stepwiseSections.senseGroupsMarkdown?.trim() ||
        stepwiseSections.coreMeaningMarkdown?.trim() ||
        stepwiseSections.grammarBreakdownMarkdown?.trim() ||
        stepwiseSections.ieltsReadingFocusMarkdown?.trim() ||
        stepwiseSections.synonymReplacementsMarkdown?.trim() ||
        stepwiseSections.writingTransferMarkdown?.trim() ||
        stepwiseSections.sentenceTemplatesMarkdown?.trim() ||
        stepwiseSections.writingDemonstrationsMarkdown?.trim() ||
        stepwiseSections.practiceTaskMarkdown?.trim()
      )
    );
    
    return hasMarkdownContent || hasStepwiseContent;
  }, [cardAnalysis, stepwiseSections]);

  const loadingText = isLoading ? '正在生成详细精读，可能需要更长时间' : '';
  const errorText = error ?? data?.generationError ?? null;
  const [isEditing, setIsEditing] = useState(false);
  const [draftAnalysis, setDraftAnalysis] = useState(cardAnalysis ?? '');
  const [editorHint, setEditorHint] = useState('');
  const [localSaveStatus, setLocalSaveStatus] = useState('');
  const baseSections = useMemo(() => toViewSections(cardAnalysis), [cardAnalysis]);
  const sections = useMemo(() => {
    const nextSections = [...baseSections];

    if (cardTranslation?.trim()) {
      nextSections.unshift({
        key: `translation-${cardTranslation.slice(0, 24)}`,
        index: 1,
        title: '精准语境翻译',
        content: cardTranslation,
      });
    }

    return nextSections.map((section, index) => ({
      ...section,
      index: index + 1,
      key: `${index}-${section.key}`,
    }));
  }, [baseSections, cardTranslation]);
  const analysisModules = useMemo(() => groupAnalysisViewSections(sections), [sections]);
  const moduleKeys = useMemo(
    () => analysisModules.map((mod) => `${mod.id}::${mod.firstIndex}`),
    [analysisModules],
  );
  const sectionStateKey = `${cardTranslation ?? ''}\n${cardAnalysis ?? ''}`;
  const [collapsedState, setCollapsedState] = useState<{ stateKey: string; keys: Set<string> }>({
    stateKey: sectionStateKey,
    keys: new Set(moduleKeys),
  });

  const moduleKeySig = useMemo(() => moduleKeys.join('\u0001'), [moduleKeys]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setCollapsedState({
        stateKey: sectionStateKey,
        keys: defaultExpanded ? new Set() : new Set(moduleKeys),
      });
    });
    return () => window.cancelAnimationFrame(id);
  }, [sectionStateKey, moduleKeySig, moduleKeys, defaultExpanded]);

  const collapsedKeys = collapsedState.stateKey === sectionStateKey ? collapsedState.keys : new Set(moduleKeys);

  const allCollapsed = moduleKeys.length > 0 && moduleKeys.every((key) => collapsedKeys.has(key));

  const handleCardClick = () => {
    if (!data || !onSelect) {
      return;
    }

    if (isSelected) {
      onDeselect?.();
    } else {
      onSelect(data.id, data.text);
    }
  };

  const handleCopy = async () => {
    if (onCopy) {
      onCopy();
      return;
    }

    await navigator.clipboard?.writeText(buildCopyText(cardSentence, cardTranslation, cardAnalysis));
  };

  const handleShare = async () => {
    if (onShare) {
      onShare();
      return;
    }

    const shareText = buildCopyText(cardSentence, cardTranslation, cardAnalysis);

    const shareNavigator = navigator as ShareNavigator;

    if (shareNavigator.share) {
      await shareNavigator.share({ title: 'DeepRead Close Reading', text: shareText });
      return;
    }

    await navigator.clipboard?.writeText(shareText);
  };

  const toggleSection = (key: string) => {
    setCollapsedState((current) => {
      const next = new Set(current.stateKey === sectionStateKey ? current.keys : []);

      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      return { stateKey: sectionStateKey, keys: next };
    });
  };

  const expandAll = () => setCollapsedState({ stateKey: sectionStateKey, keys: new Set() });
  const collapseAll = () => setCollapsedState({ stateKey: sectionStateKey, keys: new Set(moduleKeys) });

  const startEditing = () => {
    setDraftAnalysis(cardAnalysis ?? '');
    setLocalSaveStatus('');
    setEditorHint('');
    setIsEditing(true);
  };

  const pasteAnalysis = async () => {
    const text = await navigator.clipboard?.readText();
    if (text) {
      setDraftAnalysis(text);
    }
  };

  const handleFormatDraft = () => {
    setEditorHint('');
    setDraftAnalysis(formatAnalysisMarkdown(draftAnalysis));
  };

  const applyRecommendedOrder = () => {
    if (cardPurpose === 'custom_note') {
      setEditorHint('自定义讲义不提供推荐重排。');
      return;
    }
    const src = isEditing ? draftAnalysis : (cardAnalysis ?? '');
    const next = reorderAnalysisMarkdownByPurpose(src, cardPurpose);
    if (isEditing) {
      setDraftAnalysis(next);
      setEditorHint('已按当前分析目的重排（保存后写入句子库）。');
      return;
    }
    onSaveAnalysisEdit?.(next);
    setLocalSaveStatus('已按推荐顺序保存');
    window.setTimeout(() => setLocalSaveStatus(''), 2800);
  };

  const clearEditor = () => {
    setDraftAnalysis('');
    setEditorHint('已清空编辑区；可尝试 Ctrl+Z 撤销。');
  };

  const saveEditedAnalysis = () => {
    const nextAnalysis = draftAnalysis.trim();
    if (!nextAnalysis) {
      return;
    }
    onSaveAnalysisEdit?.(nextAnalysis);
    setLocalSaveStatus('已保存修改');
    setIsEditing(false);
  };

  return (
    <section
      data-interactive="true"
      onClick={handleCardClick}
      className={`liquid-glass-card p-4 ${onSelect ? 'cursor-pointer' : ''} ${className}`}
    >
      <div className="mb-3 flex flex-col gap-2">
        <div className="flex min-w-0 items-center gap-2">
            <h3 className="whitespace-nowrap text-base font-semibold leading-6 text-slate-950 dark:text-slate-50">
              Close Reading
            </h3>
            {localSaveStatus ? <span className="ml-2 text-emerald-600 dark:text-emerald-300">{localSaveStatus}</span> : null}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="status-chip px-2 py-0.5">Purpose：{analysisPurposeLabels[cardPurpose]}</span>
          <span className="status-chip px-2 py-0.5">Depth：{formatOutputDepthLabel(cardDepth, cardDetailLevel)}</span>
          {(cardProvider || cardModel) && (
            <span className="status-chip max-w-[180px] truncate">
              {[cardProvider, cardModel].filter(Boolean).join(' / ')}
            </span>
          )}
        </div>
      </div>

      {/* Sentence preview - only show when there's real content to avoid duplication */}
      {sections.length > 0 ? (
        <div className="mb-3 rounded-lg border border-slate-200/50 bg-slate-50/40 px-2.5 py-1.5 dark:border-white/8 dark:bg-white/[0.02]">
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            Source: {cardSentence || '(no sentence)'}
          </p>
        </div>
      ) : null}

      {isEditing && (
        <div className="squircle rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-white/[0.04]">
          <textarea
            value={draftAnalysis}
            onChange={(event) => setDraftAnalysis(event.target.value)}
            rows={14}
            className="form-control min-h-[320px] resize-y font-mono text-sm leading-6"
            placeholder="可粘贴【原句】【1. 句子主干】…讲义体或 Markdown；保存后右侧即按标题分层展示，也可用「规范化为 Markdown」整理格式。"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={pasteAnalysis} className="btn-secondary px-3 py-1.5 text-xs">
              粘贴精读
            </button>
            <button type="button" onClick={handleFormatDraft} className="btn-accent px-3 py-1.5 text-xs">
              规范化为 Markdown
            </button>
            <button type="button" onClick={applyRecommendedOrder} className="btn-secondary px-3 py-1.5 text-xs">
              按当前模式整理顺序
            </button>
            <button type="button" onClick={clearEditor} className="btn-secondary px-3 py-1.5 text-xs">
              清空编辑器
            </button>
            <button type="button" onClick={saveEditedAnalysis} className="btn-success px-3 py-1.5 text-xs">
              保存修改
            </button>
            <button type="button" onClick={() => setIsEditing(false)} className="btn-secondary px-3 py-1.5 text-xs">
              取消编辑
            </button>
          </div>
          {editorHint ? <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{editorHint}</p> : null}
        </div>
      )}

      {!isEditing && isLoading && (
        <div className="squircle rounded-2xl border border-sky-200/70 bg-sky-50/70 p-4 text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/24 dark:text-sky-200">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Loader2 className="h-4 w-4 animate-spin" />
            {loadingText}
          </div>
          {onCancel && (
            <button type="button" onClick={onCancel} className="btn-danger mt-3 w-full py-1.5">
              <X className="mr-2 h-4 w-4" />
              取消生成
            </button>
          )}
        </div>
      )}

      {!isEditing && !isLoading && errorText && (
        <div className="squircle rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/24 dark:text-rose-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="text-sm font-semibold">AI 精读失败</p>
              <p className="mt-1 text-sm leading-6">{errorText}</p>
            </div>
          </div>
          {onRetry && (
            <button type="button" onClick={onRetry} className="btn-secondary mt-3 w-full py-1.5">
              <RefreshCw className="mr-2 h-4 w-4" />
              重试精读
            </button>
          )}
        </div>
      )}

      {/* Empty state - compact and action-focused */}
      {!isEditing && !isLoading && !errorText && !hasRealContent && (
        <div className="squircle mb-3 rounded-2xl border border-dashed border-slate-300/80 bg-white/45 p-4 dark:border-white/15 dark:bg-white/[0.025]">
          <div className="space-y-2">
            <p className="text-sm font-medium leading-6 text-slate-700 dark:text-slate-300">
              暂无精读内容
            </p>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
              先手动编辑精读，或让 AI 生成后再微调。
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {onSaveAnalysisEdit ? (
                <button
                  type="button"
                  onClick={startEditing}
                  className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
                >
                  <FileText className="h-3.5 w-3.5" />
                  手动编辑精读
                </button>
              ) : null}
              {onRegenerate ? (
                <button
                  type="button"
                  onClick={onRegenerate}
                  disabled={isLoading}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI 精读
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {!isEditing && !isLoading && !errorText && sections.length > 0 && (
        <div className="squircle rounded-[18px] border border-slate-200/50 bg-white/60 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:border-white/10 dark:bg-white/[0.03]">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap gap-2">
              {onSaveAnalysisEdit && hasRealContent && !isLoading ? (
                <button type="button" onClick={applyRecommendedOrder} className="btn-secondary px-3 py-1 text-xs">
                  按当前模式整理顺序
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={expandAll} className="btn-secondary px-3 py-1 text-xs">
                全部展开
              </button>
              <button type="button" onClick={collapseAll} className="btn-secondary px-3 py-1 text-xs">
                全部收起
              </button>
            </div>
          </div>
          <div className="space-y-2.5">
            {analysisModules.map((mod) => {
              const moduleKey = `${mod.id}::${mod.firstIndex}`;
              const isCollapsed = collapsedKeys.has(moduleKey);
              const ModuleIcon = moduleIcons[mod.id] ?? Layers3;
              const subsectionCount = mod.subsections.length;

              return (
                <section
                  key={moduleKey}
                  className="close-read-group-card"
                >
                  <button
                    type="button"
                    onClick={() => toggleSection(moduleKey)}
                    className="close-read-group-header"
                  >
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-slate-600 shadow-sm shadow-slate-200/50 dark:bg-white/[0.08] dark:text-slate-200 dark:shadow-none">
                      <ModuleIcon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900 dark:text-slate-50">{mod.label}</span>
                      <span className="mt-0.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {subsectionCount} 个小节 · 保序展示
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform dark:text-slate-500 ${isCollapsed ? '-rotate-90' : ''}`}
                    />
                  </button>
                  {!isCollapsed && (
                    <div className="close-read-group-body">
                      {mod.subsections.map((section) => (
                        <div key={section.key} className="close-read-subsection-card">
                          <p className="close-read-subsection-title">{section.title}</p>
                          <div className="close-read-subsection-body overflow-x-auto">
                            <SectionContent
                              section={section}
                              articleId={articleId}
                              sentenceId={sentenceId ?? data?.id}
                              sourceSentence={cardSentence}
                              onStructureHighlight={onStructureHighlight}
                              senseGroups={isSenseGroupSection(section.title) ? stepwiseSections?.senseGroups : undefined}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {children ? <div className="mt-4">{children}</div> : null}

      {/* Bottom metadata - only show when there's real content */}
      {hasRealContent && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
          {isSaved ? <span className="status-chip">已自动保存</span> : null}
          {bankSyncHint === 'updated' ? <span className="status-chip">已更新句子库</span> : null}
          {cardEditedManually ? <span className="status-chip">手动编辑</span> : null}
        </div>
      )}

      {/* Action buttons - conditionally shown based on content state */}
      {hasRealContent ? (
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-white/10">
        <div className="flex flex-wrap gap-2">
          {/* Only show copy/share when there's real content */}
          {hasRealContent ? (
            <>
              <button type="button" onClick={() => void handleCopy()} className="btn-secondary px-3 py-1.5 text-xs">
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                复制完整精读
              </button>
              <button type="button" onClick={() => void handleShare()} className="btn-secondary px-3 py-1.5 text-xs">
                <Share2 className="mr-1.5 h-3.5 w-3.5" />
                分享
              </button>
            </>
          ) : null}
          
          {/* Edit button - always available as entry point for manual editing */}
          {onSaveAnalysisEdit && (
            <button type="button" onClick={startEditing} className="btn-secondary px-3 py-1.5 text-xs">
              <FileText className="mr-1.5 h-3.5 w-3.5" />
              {hasRealContent ? '编辑精读' : '手动编辑精读'}
            </button>
          )}
          
          {/* Save to sentence bank - only show when not saved yet */}
          {!isSaved && onSave ? (
            <button type="button" onClick={onSave} className="btn-secondary px-3 py-1.5 text-xs">
              <BookMarked className="mr-1.5 h-3.5 w-3.5" />
              {hasRealContent ? '保存到句子库' : '保存句子'}
            </button>
          ) : null}
          {isSaved ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/70 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              已在句子库
            </span>
          ) : null}
          
          {/* Regenerate button - only show when there's content or onRegenerate callback exists */}
          {onRegenerate && (
            <button type="button" onClick={onRegenerate} disabled={isLoading} className="btn-accent px-3 py-1.5 text-xs">
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              {hasRealContent ? '重新生成' : 'AI 精读'}
            </button>
          )}
          {onClearCurrentAnalysis && hasRealContent && !isLoading ? (
            <button type="button" onClick={onClearCurrentAnalysis} className="btn-danger px-3 py-1.5 text-xs">
              清空当前精读
            </button>
          ) : null}
        </div>
        
        {/* Metadata footer - only show when there's real content */}
        {hasRealContent && (
          <div className="flex flex-wrap justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
            {cardGeneratedAt && <span>Generated: {new Date(cardGeneratedAt).toLocaleString('zh-CN')}</span>}
            {cardEditedAt && <span>Edited: {new Date(cardEditedAt).toLocaleString('zh-CN')}</span>}
            {cardEditedManually && <span>Manual edit</span>}
            {cardPurpose ? <span>Purpose: {analysisPurposeLabels[cardPurpose]}</span> : null}
            {cardDepth ? <span>Depth: {formatOutputDepthLabel(cardDepth, cardDetailLevel)}</span> : null}
            <span>Version: {cardAnalysisVersion ?? APP_VERSION}</span>
            {(cardProvider || cardModel) && <span>Model: {[cardProvider, cardModel].filter(Boolean).join(' / ')}</span>}
            {allCollapsed && <span>Sections collapsed</span>}
          </div>
        )}
      </div>
      ) : null}
    </section>
  );
}

const structurePartClasses: Record<StructurePart['kind'], string> = {
  subject: 'border-sky-200/70 bg-sky-50/50 text-slate-900 dark:border-sky-900/35 dark:bg-sky-950/20 dark:text-slate-100',
  verb: 'border-violet-200/70 bg-violet-50/50 text-slate-900 dark:border-violet-900/35 dark:bg-violet-950/20 dark:text-slate-100',
  object: 'border-emerald-200/70 bg-emerald-50/50 text-slate-900 dark:border-emerald-900/35 dark:bg-emerald-950/20 dark:text-slate-100',
  complement: 'border-cyan-200/70 bg-cyan-50/50 text-slate-900 dark:border-cyan-900/35 dark:bg-cyan-950/20 dark:text-slate-100',
  modifier: 'border-amber-200/70 bg-amber-50/50 text-slate-900 dark:border-amber-900/35 dark:bg-amber-950/20 dark:text-slate-100',
  clause: 'border-rose-200/70 bg-rose-50/50 text-slate-900 dark:border-rose-900/35 dark:bg-rose-950/20 dark:text-slate-100',
  adverbial: 'border-yellow-200/80 bg-yellow-50/55 text-slate-900 dark:border-yellow-900/40 dark:bg-yellow-950/25 dark:text-slate-100',
  attributive: 'border-slate-300/90 bg-slate-100/60 text-slate-900 dark:border-slate-600/80 dark:bg-slate-800/40 dark:text-slate-100',
  other: 'border-slate-200 bg-slate-50/80 text-slate-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-100',
};

function buildPracticePrompt(content: string) {
  const rawLines = content.split(/\r?\n/);

  // Step 1: detect stepwise format
  // Handle both: **Task**：inline content  AND  ### Task (beautified) followed by next-line content
  const taskHeaderRe = /^(?:###\s+)?(?:\*{1,2})?Task(?:\*{1,2})?\s*[：:]?\s*$/i;
  const templateHeaderRe = /^(?:###\s+)?(?:\*{1,2})?Template(?:\*{1,2})?\s*[：:]?\s*$/i;
  const taskInlineRe = /^(?:###\s+)?(?:\*{1,2})Task(?:\*{1,2})?\s*[：:]\s*(.+)$/i;
  const templateInlineRe = /^(?:###\s+)?(?:\*{1,2})Template(?:\*{1,2})?\s*[：:]\s*(.+)$/i;

  let stepwiseTask = '';
  let stepwiseTemplate = '';

  for (let i = 0; i < rawLines.length; i++) {
    const t = rawLines[i]!.trim();
    if (!t) continue;

    // Try inline match first
    const ti = t.match(taskInlineRe);
    if (ti) { stepwiseTask = ti[1]!.trim(); continue; }
    const pi = t.match(templateInlineRe);
    if (pi) { stepwiseTemplate = pi[1]!.trim(); continue; }

    // Try header match (content on next non-empty line)
    if (taskHeaderRe.test(t) && i + 1 < rawLines.length) {
      const next = rawLines[i + 1]?.trim() || '';
      if (next && !taskHeaderRe.test(next) && !templateHeaderRe.test(next)) {
        stepwiseTask = next.replace(/^[：:]\s*/, '').trim();
        i++;
        continue;
      }
    }
    if (templateHeaderRe.test(t) && i + 1 < rawLines.length) {
      const next = rawLines[i + 1]?.trim() || '';
      if (next && !taskHeaderRe.test(next) && !templateHeaderRe.test(next)) {
        stepwiseTemplate = next.replace(/^[：:]\s*/, '').trim();
        i++;
        continue;
      }
    }
  }

  if (stepwiseTask || stepwiseTemplate) {
    // Strip any residual bold / heading markers
    const clean = (s: string) => s
      .replace(/^\*{1,2}/, '').replace(/\*{1,2}$/, '')
      .replace(/^###\s+/, '')
      .trim();
    const prompt = stepwiseTask
      ? clean(stepwiseTask).replace(/[。：:]$/, '').trim()
      : '请使用这个模板写 1 个 IELTS Task 2 句子。';
    const template = clean(stepwiseTemplate) || undefined;
    return { template, prompt };
  }

  // Fallback: legacy format parsing
  const lines = rawLines.map((line) => line.trim()).filter(Boolean);
  const bracketRe = /\[([A-Z][^\]]{3,200})\]/;
  let extractedTemplate: string | undefined;

  const promptLine = lines.find((line) => {
    const hasInstruction = /(请|尝试|仿写|写\s*1\s*个|write|practice)/i.test(line);
    if (!hasInstruction || line.startsWith('- {"')) return false;
    const m = line.match(bracketRe);
    if (m) extractedTemplate = m[1]!.trim();
    return true;
  });

  if (!extractedTemplate && promptLine) {
    const colonIdx = Math.max(promptLine.lastIndexOf('：'), promptLine.lastIndexOf(':'));
    if (colonIdx > 0) {
      const afterColon = promptLine.slice(colonIdx + 1).trim();
      if (/^[A-Z[(]/.test(afterColon) || /^(?:Looking|It\s|The\s|There\s|One\s|Rather|Not\s|Instead|Sb\.|Sth\.|This\s)/i.test(afterColon)) {
        extractedTemplate = afterColon;
      }
    }
  }

  const isInstruction = (s: string) =>
    /^(请你|请用|尝试|写\s*\d+\s*个|IELTS\s*Task|仿写\s*(句子|任务)|轮到你)/i.test(s) || s.length > 200;
  const templateLine = !extractedTemplate
    ? lines.find(
        (line) =>
          !isInstruction(line) &&
          /^[A-Z[(]|\[Subject\]|sb\.\s|sth\.\s|There\s+(is|are|has|have|may|can|should|will)|It\s+(is|may|can|should|will)|One\s|The\s+(more|less)|Rather\s+than|Not\s+only|Instead\s+of/i.test(
            line.replace(/^[-*#\s]+/, ''),
          ),
      )
    : undefined;

  const template = (extractedTemplate ?? templateLine
    ?.replace(/^[-*#\s]+/, '')
    ?.replace(/^[*_]{1,2}/, '')
    ?.replace(/[*_]{1,2}$/, '')
    ?.trim()) || undefined;

  let prompt = promptLine
    ?.replace(/^[-*#\s]+/, '')
    ?.replace(bracketRe, '')
    ?.replace(/[，,]\s*话题\s*[:：].*$/, '')
    ?.replace(/\s+$/g, '')
    ?.trim() || '请使用这个模板写 1 个 IELTS Task 2 句子。';

  if (extractedTemplate && promptLine) {
    const idx = prompt.indexOf(extractedTemplate);
    if (idx > 0) {
      prompt = prompt.slice(0, idx).replace(/[：:]\s*$/, '').trim();
    }
  }

  prompt = prompt.replace(/[。：:]$/, '');

  return { template, prompt };
}

function makePracticeKey(articleId: string | undefined, sentenceId: string | undefined, sectionTitle: string) {
  return ['deepread.writingPracticeDraft', articleId || 'unknown-article', sentenceId || 'unknown-sentence', sectionTitle]
    .join('::');
}

function isSamePracticeExercise(review: WritingPracticeReview, articleId: string | undefined, sentenceId: string | undefined, sectionTitle: string) {
  return review.articleId === articleId && review.sentenceId === sentenceId && review.sectionTitle === sectionTitle;
}

function getPracticeHistory(articleId: string | undefined, sentenceId: string | undefined, sectionTitle: string) {
  return storage.getWritingPracticeReviews()
    .filter((review) => isSamePracticeExercise(review, articleId, sentenceId, sectionTitle))
    .sort((a, b) => Date.parse(b.updatedAt ?? b.createdAt) - Date.parse(a.updatedAt ?? a.createdAt));
}

function summarizeReview(markdown: string) {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > 120 ? `${plain.slice(0, 120)}...` : plain;
}

function WritingPracticeReviewPopover({
  review,
  onCopy,
  onClose,
}: {
  review: WritingPracticeReview;
  onCopy: () => void;
  onClose: () => void;
}) {
  return createPortal(
    <div className="writing-review-backdrop" onMouseDown={onClose}>
      <section
        className="writing-review-popover"
        data-interactive="true"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 pb-3 dark:border-white/10">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-300">
              仿写批改
            </p>
            <h3 className="mt-1 text-base font-semibold text-slate-950 dark:text-slate-50">
              Writing Practice Review
            </h3>
          </div>
          <button type="button" onClick={onClose} className="reader-term-popover-icon-btn" aria-label="关闭批改结果">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 rounded-xl bg-slate-50/80 px-3 py-2 text-xs leading-5 text-slate-600 dark:bg-white/[0.045] dark:text-slate-300">
          <p className="font-semibold text-slate-800 dark:text-slate-100">你的仿写</p>
          <p className="mt-1">{review.userAnswer}</p>
        </div>
        <div className="calm-scrollbar mt-3 max-h-[54vh] overflow-y-auto pr-1 text-sm leading-6">
          <MarkdownContent content={review.review} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
          <button type="button" onClick={onCopy} className="btn-secondary px-3 py-1.5 text-xs">
            <Copy className="mr-1.5 h-3.5 w-3.5" />
            复制批改结果
          </button>
          <button type="button" onClick={onClose} className="btn-secondary px-3 py-1.5 text-xs">
            关闭
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}

function WritingPracticeBlock({
  section,
  content,
  articleId,
  sentenceId,
  sourceSentence,
}: {
  section: AnalysisSection;
  content: string;
  articleId?: string;
  sentenceId?: string;
  sourceSentence: string;
}) {
  const { template, prompt } = useMemo(() => buildPracticePrompt(content), [content]);
  const draftKey = useMemo(() => makePracticeKey(articleId, sentenceId, section.title), [articleId, section.title, sentenceId]);
  const [answer, setAnswer] = useState(() => localStorage.getItem(draftKey) ?? '');
  const [reviews, setReviews] = useState<WritingPracticeReview[]>(() => getPracticeHistory(articleId, sentenceId, section.title));
  const [activeReview, setActiveReview] = useState<WritingPracticeReview | null>(() => getPracticeHistory(articleId, sentenceId, section.title)[0] ?? null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    localStorage.setItem(draftKey, answer);
  }, [answer, draftKey]);

  const runReview = async () => {
    const trimmedAnswer = answer.trim();
    if (!trimmedAnswer) {
      setError('请先写一句仿写句子。');
      return;
    }

    setError('');
    setIsReviewing(true);

    try {
      const reviewText = await reviewWritingPractice({
        prompt: template ? `${prompt}\n模板：${template}` : prompt,
        userAnswer: trimmedAnswer,
        sourceSentence,
        sectionContent: content,
      });
      const aiSettings = storage.getAiSettings();
      const saved = storage.upsertWritingPracticeReview({
        id: `writing_practice_${Date.now()}`,
        articleId,
        sentenceId,
        sectionTitle: section.title,
        prompt: template ? `${prompt}\n模板：${template}` : prompt,
        userAnswer: trimmedAnswer,
        review: reviewText,
        provider: aiSettings.provider,
        model: aiSettings.model,
        createdAt: new Date().toISOString(),
      });
      setReviews(getPracticeHistory(articleId, sentenceId, section.title));
      setActiveReview(saved);
      setIsReviewOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '批改失败，请稍后重试。');
    } finally {
      setIsReviewing(false);
    }
  };

  const copyReview = () => {
    if (!activeReview) {
      return;
    }
    void navigator.clipboard?.writeText([activeReview.userAnswer, activeReview.review].join('\n\n'));
  };

  const copyHistoryReview = (targetReview: WritingPracticeReview) => {
    void navigator.clipboard?.writeText([targetReview.userAnswer, targetReview.review].join('\n\n'));
  };

  const deleteHistoryReview = (reviewId: string) => {
    const allReviews = storage.getWritingPracticeReviews().filter((item) => item.id !== reviewId);
    storage.saveWritingPracticeReviews(allReviews);
    const nextReviews = getPracticeHistory(articleId, sentenceId, section.title);
    setReviews(nextReviews);
    setActiveReview((current) => current?.id === reviewId ? nextReviews[0] ?? null : current);
  };

  const clearCurrentHistory = () => {
    if (!window.confirm('确定清空当前仿写题的历史批改吗？')) {
      return;
    }

    const allReviews = storage.getWritingPracticeReviews().filter((item) => !isSamePracticeExercise(item, articleId, sentenceId, section.title));
    storage.saveWritingPracticeReviews(allReviews);
    setReviews([]);
    setActiveReview(null);
    setIsReviewOpen(false);
    setIsHistoryOpen(false);
  };

  return (
    <StepwiseCard toneName="amber" index="W" title="Writing Practice">
      <div className="space-y-2">
        <div className="rounded-lg border border-slate-200/60 bg-slate-50/70 px-3 py-2 dark:border-white/10 dark:bg-slate-900/60">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Task</p>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{prompt}</p>
        </div>
        {template ? (
          <div className="rounded-lg border border-slate-200/60 bg-slate-50/70 px-3 py-2 text-sm leading-relaxed text-slate-800 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-200">
            <span className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-0.5">Template</span>
            {template}
          </div>
        ) : null}
      </div>
      <textarea
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        rows={3}
        className="form-control mt-2 resize-y bg-white/80 text-sm leading-relaxed"
        placeholder="在这里写你的仿写句子……"
      />
      {error ? <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-300">{error}</p> : null}
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void runReview()} disabled={isReviewing} className="btn-primary px-3 py-1.5 text-xs">
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          {isReviewing ? '批改中...' : activeReview ? '再次批改' : '批改仿写'}
        </button>
        {activeReview ? (
          <button type="button" onClick={() => setIsReviewOpen(true)} className="btn-secondary px-2.5 py-1.5 text-xs">
            最近批改
          </button>
        ) : null}
        {reviews.length > 0 ? (
          <button type="button" onClick={() => setIsHistoryOpen((open) => !open)} className="btn-secondary px-2.5 py-1.5 text-xs">
            历史（{reviews.length}）
          </button>
        ) : null}
      </div>
      {isHistoryOpen && reviews.length > 0 ? (
        <div className="writing-practice-history">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">历史批改</p>
            <button type="button" onClick={clearCurrentHistory} className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-300">
              清空
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {reviews.map((item) => (
              <article key={item.id} className="writing-practice-history-item">
                <button
                  type="button"
                  onClick={() => {
                    setActiveReview(item);
                    setIsReviewOpen(true);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="line-clamp-1 text-xs font-semibold text-slate-900 dark:text-slate-50">{item.userAnswer}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-500 dark:text-slate-400">{summarizeReview(item.review)}</p>
                  <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                    {new Date(item.createdAt).toLocaleString('zh-CN')}
                    {item.provider ? ` / ${item.provider}` : ''}
                  </p>
                </button>
                <div className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => copyHistoryReview(item)} className="reader-term-popover-icon-btn" aria-label="复制历史批改">
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => deleteHistoryReview(item.id)} className="reader-term-popover-icon-btn text-rose-500" aria-label="删除历史批改">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : null}
      {activeReview && isReviewOpen ? <WritingPracticeReviewPopover review={activeReview} onCopy={copyReview} onClose={() => setIsReviewOpen(false)} /> : null}
    </StepwiseCard>
  );
}

type StepwiseTone = 'teal' | 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' | 'slate' | 'cyan' | 'orange';

const stepwiseToneClasses: Record<StepwiseTone, { card: string; badge: string; title: string; pill: string }> = {
  teal: {
    card: 'border-teal-200/70 bg-white/85 dark:border-teal-800/40 dark:bg-slate-950/35',
    badge: 'bg-teal-500 dark:bg-teal-600',
    title: 'text-teal-700 dark:text-teal-300',
    pill: 'border-teal-200/70 bg-teal-50 text-teal-700 dark:border-teal-800/40 dark:bg-teal-950/30 dark:text-teal-300',
  },
  emerald: {
    card: 'border-emerald-200/70 bg-white/85 dark:border-emerald-800/40 dark:bg-slate-950/35',
    badge: 'bg-emerald-500 dark:bg-emerald-600',
    title: 'text-emerald-700 dark:text-emerald-300',
    pill: 'border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-300',
  },
  sky: {
    card: 'border-sky-200/70 bg-white/85 dark:border-sky-800/40 dark:bg-slate-950/35',
    badge: 'bg-sky-500 dark:bg-sky-600',
    title: 'text-sky-700 dark:text-sky-300',
    pill: 'border-sky-200/70 bg-sky-50 text-sky-700 dark:border-sky-800/40 dark:bg-sky-950/30 dark:text-sky-300',
  },
  amber: {
    card: 'border-amber-200/80 bg-white/85 dark:border-amber-800/45 dark:bg-slate-950/35',
    badge: 'bg-amber-500 dark:bg-amber-600',
    title: 'text-amber-700 dark:text-amber-300',
    pill: 'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/45 dark:bg-amber-950/30 dark:text-amber-300',
  },
  rose: {
    card: 'border-rose-200/75 bg-white/85 dark:border-rose-800/40 dark:bg-slate-950/35',
    badge: 'bg-rose-500 dark:bg-rose-600',
    title: 'text-rose-700 dark:text-rose-300',
    pill: 'border-rose-200/75 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-950/30 dark:text-rose-300',
  },
  violet: {
    card: 'border-violet-200/70 bg-white/85 dark:border-violet-800/40 dark:bg-slate-950/35',
    badge: 'bg-violet-500 dark:bg-violet-600',
    title: 'text-violet-700 dark:text-violet-300',
    pill: 'border-violet-200/70 bg-violet-50 text-violet-700 dark:border-violet-800/40 dark:bg-violet-950/30 dark:text-violet-300',
  },
  slate: {
    card: 'border-slate-200/80 bg-white/85 dark:border-slate-700/50 dark:bg-slate-950/35',
    badge: 'bg-slate-500 dark:bg-slate-600',
    title: 'text-slate-700 dark:text-slate-300',
    pill: 'border-slate-200/80 bg-slate-50 text-slate-700 dark:border-slate-700/50 dark:bg-slate-900/50 dark:text-slate-300',
  },
  cyan: {
    card: 'border-cyan-200/70 bg-white/85 dark:border-cyan-800/40 dark:bg-slate-950/35',
    badge: 'bg-cyan-500 dark:bg-cyan-600',
    title: 'text-cyan-700 dark:text-cyan-300',
    pill: 'border-cyan-200/70 bg-cyan-50 text-cyan-700 dark:border-cyan-800/40 dark:bg-cyan-950/30 dark:text-cyan-300',
  },
  orange: {
    card: 'border-orange-200/75 bg-white/85 dark:border-orange-800/40 dark:bg-slate-950/35',
    badge: 'bg-orange-500 dark:bg-orange-600',
    title: 'text-orange-700 dark:text-orange-300',
    pill: 'border-orange-200/75 bg-orange-50 text-orange-700 dark:border-orange-800/40 dark:bg-orange-950/30 dark:text-orange-300',
  },
};

function cleanStepwiseListText(text: string): string {
  return cleanStepwiseFieldContent(text)
    .replace(/^\s*#{1,6}\s*/, '')
    .replace(/^\s*[-*]\s*/, '')
    .replace(/^\s*\d+[.)、．]\s*/, '')
    .replace(/^["“”']+|["“”']+$/g, '')
    .trim();
}

function splitStepwiseListItems(content: string): string[] {
  const lines = content
    .split(/\r?\n/)
    .map(cleanStepwiseListText)
    .filter(Boolean);
  if (lines.length > 1) return lines;
  return cleanStepwiseListText(content)
    .split(/[,，、;；]\s*/)
    .map(cleanStepwiseListText)
    .filter(Boolean);
}

function StepwiseCard({
  toneName,
  index,
  title,
  children,
}: {
  toneName: StepwiseTone;
  index: number | string;
  title: string;
  children: ReactNode;
}) {
  const tone = stepwiseToneClasses[toneName];
  return (
    <div className={`w-full rounded-xl border px-4 py-3 shadow-sm ${tone.card}`}>
      <div className="mb-2 flex items-center gap-2">
        <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${tone.badge}`}>
          {index}
        </span>
        <span className={`min-w-0 text-sm font-bold leading-5 ${tone.title}`}>{title}</span>
      </div>
      {children}
    </div>
  );
}

function StepwiseTextBlock({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200/60 bg-slate-50/70 px-3 py-2 text-sm leading-relaxed text-slate-900 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-100">
      {children}
    </div>
  );
}

function StepwiseMetaLine({
  label,
  children,
  toneName,
  boxed = false,
}: {
  label: string;
  children: ReactNode;
  toneName?: StepwiseTone;
  boxed?: boolean;
}) {
  const tone = toneName ? stepwiseToneClasses[toneName] : null;
  const content = (
    <>
      <span className={`font-semibold ${tone ? tone.title : 'text-slate-700 dark:text-slate-300'}`}>{label}：</span>
      <span className="text-slate-600 dark:text-slate-400">{children}</span>
    </>
  );
  return boxed ? (
    <div className="mt-1.5 rounded-lg border border-slate-200/55 bg-white/65 px-2.5 py-1.5 text-xs leading-relaxed dark:border-white/10 dark:bg-slate-900/35">
      {content}
    </div>
  ) : (
    <div className="mt-1.5 text-xs leading-relaxed">{content}</div>
  );
}

function StepwisePlainText({ content }: { content: string }) {
  const lines = content
    .split(/\r?\n/)
    .map(cleanStepwiseListText)
    .filter(Boolean);

  if (lines.length > 1) {
    return (
      <ul className="m-0 space-y-1.5 pl-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {lines.map((line, idx) => (
          <li key={`${idx}-${line.slice(0, 20)}`}>{line}</li>
        ))}
      </ul>
    );
  }

  return <p className="m-0 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{lines[0] ?? cleanStepwiseListText(content)}</p>;
}

function buildStepwiseTermPairs(content: string): Array<{ term: string; explanation: string }> {
  const lines = content
    .split(/\r?\n/)
    .map(cleanStepwiseListText)
    .filter(Boolean);

  if (lines.length < 2 || lines.length % 2 !== 0) return [];

  const pairs: Array<{ term: string; explanation: string }> = [];
  for (let i = 0; i < lines.length; i += 2) {
    const term = lines[i]!;
    const explanation = lines[i + 1]!;
    if (!term || !explanation) return [];
    pairs.push({ term, explanation });
  }
  return pairs;
}

function SectionContent({
  section,
  articleId,
  sentenceId,
  sourceSentence,
  onStructureHighlight,
  senseGroups,
}: {
  section: AnalysisSection;
  articleId?: string;
  sentenceId?: string;
  sourceSentence: string;
  onStructureHighlight?: (spans: Array<{ text: string; kind: string }>) => void;
  senseGroups?: SenseGroup[];
}) {
  const beautified = beautifySubheadingsInContent(section.content);
  const stepwiseKind = classifyStepwiseSection(section.title);
  const structureParts = useMemo(
    () => (isStructureSection(section.title) ? parseStructureParts(beautified) : []),
    [beautified, section.title],
  );

  useEffect(() => {
    if (onStructureHighlight) {
      onStructureHighlight(structureParts.map((p) => ({ text: p.content, kind: p.kind })));
    }
    return () => { onStructureHighlight?.([]); };
  }, [beautified, onStructureHighlight, structureParts]);

  if (isSenseGroupSection(section.title)) {
    if (senseGroups && senseGroups.length > 0) {
      return (
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            按阅读理解的自然意群拆分，共 {senseGroups.length} 个意群
          </p>
          {senseGroups.map((sg, idx) => {
            const englishFragment = cleanStepwiseFieldContent(sg.englishFragment);
            const chineseMeaning = cleanStepwiseFieldContent(sg.chineseMeaning);
            const functionText = cleanStepwiseFieldContent(sg.function);
            const logicRelation = cleanStepwiseFieldContent(sg.logicRelation ?? '');
            const readingTip = cleanStepwiseFieldContent(sg.readingTip);

            return (
              <StepwiseCard key={`sg-${idx}`} toneName="teal" index={idx + 1} title={functionText}>
                <StepwiseTextBlock>{englishFragment}</StepwiseTextBlock>
                <StepwiseMetaLine label="中文意思">{chineseMeaning}</StepwiseMetaLine>
                {logicRelation ? (
                  <StepwiseMetaLine label="逻辑关系" toneName="teal" boxed={logicRelation.length > 25}>
                    {logicRelation}
                  </StepwiseMetaLine>
                ) : null}
                {readingTip ? (
                  <div className="mt-1.5 border-t border-slate-200/60 pt-1.5 text-xs leading-relaxed dark:border-white/10">
                    <StepwiseMetaLine label="阅读提示" toneName="teal">{readingTip}</StepwiseMetaLine>
                  </div>
                ) : null}
              </StepwiseCard>
            );
          })}
        </div>
      );
    }
    // Fallback: render as markdown when no parsed sense groups
    return <MarkdownContent content={boldGrammarTerms(promoteBoldHeadingsInMarkdown(beautified))} />;
  }

  if (isPracticeSection(section.title)) {
    return (
      <WritingPracticeBlock
        section={section}
        content={beautified}
        articleId={articleId}
        sentenceId={sentenceId}
        sourceSentence={sourceSentence}
      />
    );
  }

  if (isSynonymSection(section.title)) {
    // Stepwise: try structured synonym cards first
    if (stepwiseKind === 'synonymReplacements') {
      const cards = parseStepwiseSynonymCards(beautified);
      if (cards && cards.length > 0) {
        return (
          <div className="stepwise-synonym-grid">
            {cards.map((card, idx) => (
              <StepwiseCard
                key={`syn-${idx}`}
                toneName="sky"
                index={idx + 1}
                title="同义替换"
              >
                <StepwiseTextBlock>{card.original}</StepwiseTextBlock>
                <div className={`mt-1.5 text-sm leading-relaxed ${stepwiseToneClasses.sky.title}`}>
                  <span className="font-semibold">→ </span>
                  <span>{card.replacement}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400">
                  <span>{card.meaningCn}</span>
                  {card.ieltsRole ? (
                    <span className="text-sky-600 dark:text-sky-400">{card.ieltsRole}</span>
                  ) : null}
                  {card.highFreq ? (
                    <span className="stepwise-freq-badge bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">高频</span>
                  ) : null}
                </div>
              </StepwiseCard>
            ))}
          </div>
        );
      }
    }
    // Fallback: existing table parser
    const rows = parseSynonymRows(beautified);
    if (rows?.length) {
      return (
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-xl border border-emerald-200/60 bg-emerald-50/30 dark:border-emerald-900/40 dark:bg-emerald-950/20">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-emerald-200/60 text-xs uppercase tracking-wide text-slate-600 dark:border-emerald-900/50 dark:text-slate-300">
                  <th className="px-3 py-2 font-semibold">原文表达</th>
                  <th className="px-3 py-2 font-semibold">可能替换</th>
                  <th className="px-3 py-2 font-semibold">中文含义</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={`${row.original}-${idx}`} className="border-b border-emerald-100/80 last:border-0 dark:border-emerald-900/30">
                    <td className="px-3 py-2 align-top text-slate-900 dark:text-slate-100"><MarkdownContent content={row.original ?? ''} /></td>
                    <td className="px-3 py-2 align-top text-slate-800 dark:text-slate-200"><MarkdownContent content={row.replacement ?? ''} /></td>
                    <td className="px-3 py-2 align-top text-slate-700 dark:text-slate-300"><MarkdownContent content={row.meaningCn ?? ''} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
  }

  if (isSummarySection(section.title)) {
    // Stepwise: try structured core meaning card first
    if (stepwiseKind === 'coreMeaning') {
      const parsed = parseStepwiseCoreMeaning(beautified);
      if (parsed) {
        // Deduplicate: only show novel content in the collapsible section.
        // Compare against the combined mainSummary + logicRelation to avoid
        // showing expansion when it merely restates what's already visible.
        let novelExplanation: string | null = null;
        if (parsed.fullExplanation && parsed.fullExplanation !== parsed.mainSummary && parsed.fullExplanation !== parsed.logicRelation) {
          const idx = parsed.fullExplanation.indexOf(parsed.mainSummary);
          if (idx >= 0) {
            const before = parsed.fullExplanation.slice(0, idx).trim();
            const after = parsed.fullExplanation.slice(idx + parsed.mainSummary.length).trim();
            const novel = [before, after].filter(Boolean).join('\n\n').trim();
            if (novel.length > 20) novelExplanation = novel;
          } else {
            // Build word sets from the visible summary content
            const visibleText = [parsed.mainSummary, parsed.logicRelation].filter(Boolean).join(' ');
            const summaryWords = new Set(
              visibleText.replace(/[，。、；：,.!?;:\s]+/g, ' ').split(/\s+/).filter(w => w.length > 1)
            );
            const explWords = parsed.fullExplanation.replace(/[，。、；：,.!?;:\s]+/g, ' ').split(/\s+/).filter(w => w.length > 1);
            const overlap = explWords.filter(w => summaryWords.has(w)).length;
            // Only show if less than 60% of explanation words overlap with visible summary
            if (explWords.length > 10 && overlap / explWords.length < 0.6) {
              novelExplanation = parsed.fullExplanation;
            }
          }
        }
        return (
          <div className="space-y-2">
            <StepwiseCard toneName="emerald" index={1} title="核心意思">
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {parsed.mainSummary}
              </p>
              {parsed.logicRelation ? (
                <StepwiseMetaLine label="逻辑关系" toneName="emerald" boxed>{parsed.logicRelation}</StepwiseMetaLine>
              ) : null}
            </StepwiseCard>
            {novelExplanation ? (
              <details className="group">
                <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 select-none">
                  展开详细说明
                </summary>
                <div className="mt-2 rounded-lg border border-slate-200/40 bg-white/60 px-3 py-2 text-sm leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-900/40 dark:text-slate-300">
                  <MarkdownContent content={boldGrammarTerms(novelExplanation)} />
                </div>
              </details>
            ) : null}
          </div>
        );
      }
    }
    // Fallback: existing markdown card
    return (
      <div className="close-read-summary-card">
        <MarkdownContent content={boldGrammarTerms(beautified)} />
      </div>
    );
  }

  if (isIeltsReadingSection(section.title)) {
    // Stepwise: try structured IELTS reading cards first
    if (stepwiseKind === 'ieltsReadingFocus') {
      const fields = parseStepwiseIeltsReading(beautified);
      if (fields) {
        const ieltsItems: Array<{ label: string; content: string; tone: StepwiseTone; kind: 'chips' | 'card' }> = [];
        if (fields.positioningWords) ieltsItems.push({ label: '定位词', content: fields.positioningWords, tone: 'violet', kind: 'chips' });
        if (fields.synonymHints) ieltsItems.push({ label: '可能同义替换', content: fields.synonymHints, tone: 'sky', kind: 'card' });
        if (fields.easyMistakes) ieltsItems.push({ label: '容易误读点', content: fields.easyMistakes, tone: 'amber', kind: 'card' });
        if (fields.questionTypes) ieltsItems.push({ label: '可能对应题型', content: fields.questionTypes, tone: 'slate', kind: 'chips' });
        if (fields.traps) ieltsItems.push({ label: '判断陷阱', content: fields.traps, tone: 'rose', kind: 'card' });
        if (fields.examinerApproach) ieltsItems.push({ label: '出题人可能怎么考', content: fields.examinerApproach, tone: 'slate', kind: 'card' });

        return (
          <div className="space-y-2">
            {ieltsItems.map((item, idx) => {
              const tone = stepwiseToneClasses[item.tone];

              return (
                <StepwiseCard key={item.label} toneName={item.tone} index={idx + 1} title={item.label}>
                  {item.kind === 'chips' ? (
                    <div className="stepwise-ielts-chips">
                      {splitStepwiseListItems(item.content).map((w, i) => (
                        <span key={i} className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone.pill}`}>
                          {w}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <StepwisePlainText content={item.content} />
                  )}
                </StepwiseCard>
              );
            })}
          </div>
        );
      }
    }
    // Fallback: existing labeled blocks parser
    const ieltsBlocks = parseIeltsLabeledBlocks(beautified);
    if (ieltsBlocks) {
      return (
        <div className="ielts-reading-stack">
          {ieltsBlocks.preamble ? <MarkdownContent content={ieltsBlocks.preamble} /> : null}
          {ieltsBlocks.blocks.map((block) => (
            <div key={block.label} className="ielts-reading-block">
              <div className="ielts-reading-block-label">
                <MarkdownContent content={block.label.includes('**') ? block.label : `**${block.label}**`} />
              </div>
              <div className="text-sm leading-relaxed">
                <MarkdownContent content={block.body} />
              </div>
            </div>
          ))}
        </div>
      );
    }
    return <MarkdownContent content={boldGrammarTerms(promoteBoldHeadingsInMarkdown(beautified))} />;
  }

  if (isWritingStyleSection(section.title)) {
    // Stepwise: writing transfer expression cards
    if (stepwiseKind === 'writingTransfer') {
      const cards = parseStepwiseWritingExpressions(beautified);
      if (cards && cards.length > 0) {
        return (
          <div className="space-y-2">
            {cards.map((card, idx) => (
              <StepwiseCard
                key={`wx-${idx}`}
                toneName="violet"
                index={idx + 1}
                title="写作可迁移表达"
              >
                {card.expression ? (
                  <StepwiseTextBlock>
                    <span className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-0.5">原文表达</span>
                    {card.expression}
                  </StepwiseTextBlock>
                ) : null}
                <div className="mt-2 space-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
                    {card.meaningCn ? (
                      <span className="text-slate-600 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">中文含义：</span>
                        {card.meaningCn}
                      </span>
                    ) : null}
                    {card.task ? (
                      <span className="text-slate-600 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">适合 Task：</span>
                        {card.task}
                      </span>
                    ) : null}
                  </div>
                  {card.topics.length > 0 ? (
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">适合话题：</span>
                      <div className="flex flex-wrap gap-1">
                        {card.topics.map((t, i) => (
                          <span key={i} className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${stepwiseToneClasses.violet.pill}`}>
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {card.func ? (
                    <div className="text-xs leading-relaxed">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">表达功能：</span>
                      <span className="text-slate-600 dark:text-slate-400">{card.func}</span>
                    </div>
                  ) : null}
                  {card.transferable ? (
                    <div className="mt-1.5 rounded-lg border border-slate-200/60 bg-white/80 px-3 py-2 text-sm leading-relaxed text-slate-800 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200">
                      <span className={`block text-xs font-semibold ${stepwiseToneClasses.violet.title} mb-0.5`}>可迁移写法</span>
                      {card.transferable}
                    </div>
                  ) : null}
                  {card.example ? (
                    <div className="text-xs leading-relaxed italic text-slate-500 dark:text-slate-400">
                      <span className="font-semibold not-italic text-slate-600 dark:text-slate-300">IELTS 写作例句：</span>
                      {card.example}
                    </div>
                  ) : null}
                </div>
              </StepwiseCard>
            ))}
          </div>
        );
      }
    }

    // Stepwise: sentence template code-like cards
    if (stepwiseKind === 'sentenceTemplates') {
      const tmpls = parseStepwiseTemplates(beautified);
      if (tmpls && tmpls.length > 0) {
        return (
          <div className="space-y-2">
            {tmpls.map((t, idx) => (
              <StepwiseCard
                key={`st-${idx}`}
                toneName="slate"
                index={idx + 1}
                title="句式模板"
              >
                {t.template ? (
                  <StepwiseTextBlock>{t.template}</StepwiseTextBlock>
                ) : null}
                <div className="mt-2 space-y-1 text-xs">
                  {t.func ? (
                    <div className="leading-relaxed">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">功能说明：</span>
                      <span className="text-slate-600 dark:text-slate-400">{t.func}</span>
                    </div>
                  ) : null}
                  {t.example ? (
                    <div className="leading-relaxed italic text-slate-500 dark:text-slate-400">
                      <span className="font-semibold not-italic text-slate-600 dark:text-slate-300">例句：</span>
                      {t.example}
                    </div>
                  ) : null}
                </div>
              </StepwiseCard>
            ))}
          </div>
        );
      }
    }

    // Stepwise: writing demonstrations by topic
    if (stepwiseKind === 'writingDemonstrations') {
      const demos = parseStepwiseWritingDemos(beautified);
      if (demos && demos.length > 0) {
        return (
          <div className="space-y-2">
            {demos.map((d, idx) => (
              <StepwiseCard
                key={`wd-${idx}`}
                toneName="amber"
                index={idx + 1}
                title={d.topic || '写作示范'}
              >
                {d.sentence ? (
                  <StepwiseTextBlock>{d.sentence}</StepwiseTextBlock>
                ) : null}
                {d.context ? (
                  <div className="mt-1.5 text-xs leading-relaxed">
                    <span className="font-semibold text-slate-600 dark:text-slate-400">适用场景：</span>
                    <span className="text-slate-500 dark:text-slate-400">{d.context}</span>
                  </div>
                ) : null}
              </StepwiseCard>
            ))}
          </div>
        );
      }
    }

    // Fallback: original parsers
    const exprBlocks = parseWritingExpressionBlocks(beautified);
    if (exprBlocks?.length) {
      return (
        <div className="space-y-2">
          {exprBlocks.map((block, idx) => (
            <div key={`expr-${idx}`} className="flex items-start gap-3 rounded-xl border-2 border-violet-200/70 bg-violet-50/30 shadow-sm px-3 py-2.5 dark:border-violet-800/30 dark:bg-violet-950/15">
              <span className="shrink-0 mt-0.5 text-xs font-bold uppercase tracking-[0.1em] text-violet-600 dark:text-violet-400">
                {block.func ? '表达功能' : '表达'}
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                {block.func ? (
                  <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                    <MarkdownContent content={boldGrammarTerms(block.func)} />
                  </span>
                ) : null}
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {block.task ? <span><MarkdownContent content={boldGrammarTerms(block.task)} /></span> : null}
                  {block.topic ? <span><MarkdownContent content={boldGrammarTerms(block.topic)} /></span> : null}
                </div>
                {block.expression ? (
                  <div className="mt-1 text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                    <MarkdownContent content={boldGrammarTerms(block.expression)} />
                  </div>
                ) : null}
                {block.misc ? (
                  <div className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    <MarkdownContent content={boldGrammarTerms(block.misc)} />
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      );
    }

    const demos = splitWritingDemonstrationChunks(beautified);
    if (demos?.length) {
      return (
        <div className="writing-demo-stack">
          {demos.map((chunk, idx) => (
            <div key={`demo-${idx}-${chunk.slice(0, 12)}`} className="writing-demo-card">
              <MarkdownContent content={boldGrammarTerms(chunk)} />
            </div>
          ))}
        </div>
      );
    }

    const bullets = parseBulletLearningItems(beautified);
    if (bullets?.length) {
      return (
        <div className="learn-transfer-list">
          {bullets.map((item, idx) => (
            <div key={`${idx}-${item.slice(0, 24)}`} className="learn-transfer-item">
              <span className="mr-2 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded bg-violet-100 text-[10px] font-bold text-violet-800 dark:bg-violet-900/50 dark:text-violet-100">
                {idx + 1}
              </span>
              <span className="min-w-0 flex-1"><MarkdownContent content={boldGrammarTerms(item)} /></span>
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className="writing-migration-shell">
        <MarkdownContent content={boldGrammarTerms(beautified)} />
      </div>
    );
  }

  if (structureParts.length > 0) {
    const structureLinePattern =
      /^(?:[-*]\s*)?(主谓宾|主语|谓语|宾语|表语|宾补|补足语|定语|状语|同位语|从句|非谓语|Subject|Verb|Object|Complement|Modifier|Clause|Adverbial|Attributive)\s*[:：]\s*(.+)$/i;
    const explainLinePattern = /^解释[:：]\s*.+$/i;
    // Extract full core summary line (完整主干 / 句子主干：)
    const fullCorePattern = /^(?:[-*]\s*)?(?:完整主干|句子主干|核心主干|Full\s*Core)\s*[:：]\s*(.+)$/i;
    const allLines = beautified.split(/\r?\n/);
    const fullCoreSummary = allLines.reduce((found: string, line) => {
      if (found) return found;
      const m = line.trim().match(fullCorePattern);
      return m ? m[1]!.trim() : '';
    }, '');
    const remainingContent = allLines
      .filter((line) => {
        const t = line.trim();
        return !fullCorePattern.test(t) && !structureLinePattern.test(t) && !explainLinePattern.test(t);
      })
      .join('\n')
      .trim();

    return (
      <div className="space-y-4">
        {fullCoreSummary ? (
          <div className="rounded-xl border border-amber-200/70 bg-amber-50/60 px-4 py-3 dark:border-amber-900/40 dark:bg-amber-950/25">
            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">完整主干</div>
            <div className="mt-1.5 text-base font-bold leading-relaxed text-slate-900 dark:text-slate-100">{fullCoreSummary}</div>
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2">
          {structureParts.map((part, index) => (
            <div key={`${part.label}-${index}`} className={`rounded-xl border-2 shadow-sm px-3 py-3 ${structurePartClasses[part.kind]}`}>
              <div className="text-xs font-semibold uppercase tracking-[0.12em] opacity-80">{part.label}</div>
              <div className="mt-2 text-sm font-semibold leading-7"><MarkdownContent content={part.content} /></div>
              {part.note ? (
                <div className="mt-2 border-t border-slate-200/50 pt-2 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:text-slate-300">
                  <span className="font-bold text-slate-800 dark:text-slate-100">解释 · </span>
                  <MarkdownContent content={part.note} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
        {remainingContent ? <MarkdownContent content={boldGrammarTerms(remainingContent)} /> : null}
      </div>
    );
  }

  if (isDetailBreakdownSection(section.title)) {
    // Stepwise: try structured grammar breakdown sub-cards first
    if (stepwiseKind === 'grammarBreakdown') {
      const subs = parseStepwiseDetailBreakdown(beautified);
      if (subs && subs.length >= 2) {
        const categoryTones: Record<string, StepwiseTone> = {
          '关键词组': 'violet',
          '语法结构': 'sky',
          '修饰关系': 'violet',
          '指代关系': 'cyan',
          '逻辑关系': 'orange',
          '容易误读点': 'rose',
          '阅读处理建议': 'emerald',
        };
        return (
          <div className="space-y-2">
            {subs.map((sub, idx) => {
              const lines = sub.content.split(/\r?\n/).filter((l) => l.trim());

              // Parse fields: split on label：value patterns
              const fields: Array<{ label: string; value: string }> = [];
              let currentLabel = '';
              let currentValue: string[] = [];
              const labelRe = /^(?:[-*]\s*)?(?:\*{1,2})?([^：:]{1,80})(?:\*{1,2})?\s*[：:]\s*(.*)$/;

              for (const line of lines) {
                const m = line.trim().match(labelRe);
                if (m && !/^(?:https?|ftp):/i.test(line.trim())) {
                  if (currentLabel) {
                    fields.push({ label: currentLabel, value: currentValue.join('\n').trim() });
                  }
                  currentLabel = m[1]!.replace(/\*{1,2}/g, '').trim();
                  currentValue = m[2]!.trim() ? [m[2]!.trim()] : [];
                } else if (currentLabel) {
                  currentValue.push(line);
                }
              }
              if (currentLabel && currentValue.join('\n').trim()) {
                fields.push({ label: currentLabel, value: currentValue.join('\n').trim() });
              }
              const termPairs = fields.length === 0 && /关键词组|修饰关系|指代关系/.test(sub.category)
                ? buildStepwiseTermPairs(sub.content)
                : [];

              // Special rendering for 阅读处理建议: step cards
              if (sub.category === '阅读处理建议') {
                const steps: Array<{ num: string; title: string; detail: string }> = [];
                const stepRe = /^(?:[-*]\s*)?(\d+)[.)、．]\s*(.+)$/;
                for (const line of lines) {
                  const cleanedLine = cleanStepwiseListText(line);
                  const sm = cleanedLine.match(stepRe);
                  if (sm) {
                    const num = sm[1]!;
                    const rest = sm[2]!.trim();
                    // Split title from detail on first Chinese punctuation or colon
                    const detailSplit = rest.split(/[：:，。；]/, 2);
                    const title = detailSplit[0]?.trim() || rest;
                    const detail = detailSplit.length > 1 ? rest.slice(detailSplit[0]!.length).replace(/^[：:，。；]\s*/, '').trim() : '';
                    steps.push({ num, title, detail });
                  } else if (steps.length > 0 && cleanedLine) {
                    // Append to last step's detail
                    const last = steps[steps.length - 1]!;
                    last.detail = last.detail ? last.detail + '；' + cleanedLine : cleanedLine;
                  }
                }
                if (steps.length > 0) {
                  return (
                    <StepwiseCard
                      key={`grammar-${idx}`}
                      toneName={categoryTones[sub.category] ?? 'slate'}
                      index={idx + 1}
                      title={sub.category}
                    >
                      <div className="space-y-1.5">
                        {steps.map((step) => (
                          <div key={step.num} className="flex gap-2 text-sm leading-relaxed">
                            <span className="shrink-0 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/70 text-[11px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                              {step.num}
                            </span>
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-700 dark:text-slate-300">{step.title}</span>
                              {step.detail ? (
                                <span className="text-slate-500 dark:text-slate-400"> — {step.detail}</span>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    </StepwiseCard>
                  );
                }
              }

              return (
                <StepwiseCard
                  key={`grammar-${idx}`}
                  toneName={categoryTones[sub.category] ?? 'slate'}
                  index={idx + 1}
                  title={sub.category}
                >
                  {fields.length > 0 ? (
                    <div className="space-y-2">
                      {fields.map((f, fi) => {
                        const label = cleanStepwiseListText(f.label);
                        const labelLooksLikeTerm = /^[A-Za-z"“'`]|^[a-z]/.test(f.label.trim());
                        return (
                          <div key={fi} className="rounded-lg border border-slate-200/55 bg-slate-50/60 px-3 py-2 text-sm leading-relaxed dark:border-white/10 dark:bg-slate-900/40">
                            {labelLooksLikeTerm ? (
                              <div className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</div>
                            ) : (
                              <span className="mr-1 font-semibold text-slate-700 dark:text-slate-300">{label}：</span>
                            )}
                            <div className="text-slate-600 dark:text-slate-400">
                              <StepwisePlainText content={f.value} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : termPairs.length > 0 ? (
                    <div className="space-y-2">
                      {termPairs.map((pair, pairIdx) => (
                        <div key={`${pairIdx}-${pair.term.slice(0, 20)}`} className="rounded-lg border border-slate-200/55 bg-slate-50/60 px-3 py-2 text-sm leading-relaxed dark:border-white/10 dark:bg-slate-900/40">
                          <div className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{pair.term}</div>
                          <p className="m-0 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{pair.explanation}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <StepwisePlainText content={sub.content} />
                  )}
                </StepwiseCard>
              );
            })}
          </div>
        );
      }
    }
    // Fallback: existing structure parts parser
    const detailItems = parseStructureParts(beautified);
    if (detailItems.length > 0) {
      return (
        <div className="space-y-2">
          {detailItems.map((part, idx) => (
            <div key={`${part.label}-${idx}`} className={`flex items-start gap-3 rounded-xl border-2 shadow-sm px-4 py-3 ${structurePartClasses[part.kind]}`}>
              <span className="shrink-0 text-xs font-bold uppercase tracking-[0.1em] opacity-70 mt-0.5">{part.label}</span>
              <div className="min-w-0 flex-1 text-sm leading-relaxed">
                <MarkdownContent content={part.content} />
              </div>
            </div>
          ))}
        </div>
      );
    }
    return <MarkdownContent content={boldGrammarTerms(promoteBoldHeadingsInMarkdown(beautified))} />;
  }

  return <MarkdownContent content={boldGrammarTerms(promoteBoldHeadingsInMarkdown(beautified))} />;
}
