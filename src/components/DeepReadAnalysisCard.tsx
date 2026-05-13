import { useMemo, useState } from 'react';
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
  Highlighter,
  Languages,
  Layers3,
  Lightbulb,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Share2,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';
import type { CloseReadingDetailLevel, SentenceAnalysis } from '../types';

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
  detailLevel?: CloseReadingDetailLevel;
  generatedAt?: string;
  model?: string;
  provider?: string;
  isLoading?: boolean;
  error?: string | null;
  autoSaved?: boolean;
  autoSaveLabel?: string;
  isSelected?: boolean;
  onSelect?: (id: string, text: string) => void;
  onDeselect?: () => void;
  onCopy?: () => void;
  onSave?: () => void;
  onShare?: () => void;
  onRegenerate?: () => void;
  onCancel?: () => void;
  onRetry?: () => void;
  children?: ReactNode;
  className?: string;
  defaultExpanded?: boolean;
}

const sectionIcons = [
  Languages,
  GitBranch,
  Layers3,
  FileText,
  Share2,
  Highlighter,
  MessageSquareText,
  Lightbulb,
  Clipboard,
  Target,
];

function parseHeadingTitle(rawTitle: string, fallbackIndex: number) {
  const match = rawTitle.trim().match(/^(\d+)[.)、\s-]*(.+)$/);

  return {
    index: match ? Number(match[1]) : fallbackIndex,
    title: (match ? match[2] : rawTitle).trim(),
  };
}

function splitMarkdownSections(markdown?: string): AnalysisSection[] {
  if (!markdown?.trim()) {
    return [];
  }

  const lines = markdown.split(/\r?\n/);
  const sections: AnalysisSection[] = [];
  let currentTitle = 'AI 精读';
  let currentLines: string[] = [];
  let sectionCounter = 1;
  let hasHeading = false;

  const pushSection = () => {
    const content = currentLines.join('\n').trim();

    if (!content) {
      return;
    }

    const parsed = parseHeadingTitle(hasHeading ? currentTitle : 'AI 精读', sectionCounter);
    sections.push({
      key: `${sections.length}-${parsed.title}-${content.slice(0, 24)}`,
      index: parsed.index,
      title: parsed.title,
      content,
    });
    sectionCounter = Math.max(sectionCounter + 1, parsed.index + 1);
  };

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+)$/);

    if (!headingMatch) {
      currentLines.push(line);
      continue;
    }

    const nextTitle = headingMatch[1].trim();

    if (/^(close reading|精读卡片|ai 精读)$/i.test(nextTitle)) {
      continue;
    }

    pushSection();
    currentTitle = nextTitle;
    currentLines = [];
    hasHeading = true;
  }

  pushSection();

  return sections.length > 0
    ? sections
    : [{
        key: `0-ai-${markdown.slice(0, 24)}`,
        index: 1,
        title: 'AI 精读',
        content: markdown,
      }];
}

function formatDetailLevel(level?: CloseReadingDetailLevel) {
  return level ? level.charAt(0).toUpperCase() + level.slice(1) : 'Standard';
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

export function DeepReadAnalysisCard({
  data,
  sentence,
  translation,
  analysis,
  detailLevel,
  generatedAt,
  model,
  provider,
  isLoading = false,
  error = null,
  autoSaved,
  autoSaveLabel,
  isSelected = false,
  onSelect,
  onDeselect,
  onCopy,
  onSave,
  onShare,
  onRegenerate,
  onCancel,
  onRetry,
  children,
  className = '',
}: DeepReadAnalysisCardProps) {
  const cardSentence = sentence ?? data?.text ?? '';
  const cardTranslation = translation ?? data?.translation;
  const cardAnalysis = analysis ?? buildStructuredAnalysis(data);
  const cardDetailLevel = detailLevel ?? data?.analysisDetailLevel;
  const cardGeneratedAt = generatedAt ?? data?.analysisGeneratedAt;
  const cardModel = model ?? data?.analysisModel;
  const cardProvider = provider ?? data?.analysisProvider;
  const isSaved = Boolean(autoSaved ?? data?.saved);
  const saveLabel = autoSaveLabel ?? (isSaved ? '已自动保存' : '保存到句子库');
  const hasAnalysis = Boolean(cardAnalysis?.trim());
  const loadingText = isLoading ? '正在生成详细精读，可能需要更长时间' : '';
  const errorText = error ?? data?.generationError ?? null;
  const baseSections = useMemo(() => splitMarkdownSections(cardAnalysis), [cardAnalysis]);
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
  const sectionKeys = useMemo(() => sections.map((section) => section.key), [sections]);
  const sectionStateKey = `${cardTranslation ?? ''}\n${cardAnalysis ?? ''}`;
  const [collapsedState, setCollapsedState] = useState<{ stateKey: string; keys: Set<string> }>({
    stateKey: sectionStateKey,
    keys: new Set(),
  });
  const collapsedKeys = collapsedState.stateKey === sectionStateKey ? collapsedState.keys : new Set<string>();

  const allCollapsed = sectionKeys.length > 0 && sectionKeys.every((key) => collapsedKeys.has(key));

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
  const collapseAll = () => setCollapsedState({ stateKey: sectionStateKey, keys: new Set(sectionKeys) });

  return (
    <section
      onClick={handleCardClick}
      className={`rounded-[20px] border border-white/70 bg-white/82 p-4 shadow-[0_18px_48px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/62 dark:shadow-black/20 ${onSelect ? 'cursor-pointer' : ''} ${className}`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
            AI 精读（句子）
          </p>
          <h3 className="mt-1 text-base font-semibold leading-6 text-slate-950 dark:text-slate-50">
            Close Reading
          </h3>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <span className="status-chip">模式：{formatDetailLevel(cardDetailLevel)}</span>
          {(cardProvider || cardModel) && (
            <span className="status-chip max-w-[180px] truncate">
              {[cardProvider, cardModel].filter(Boolean).join(' / ')}
            </span>
          )}
        </div>
      </div>

      <div className="mb-4 rounded-2xl border border-slate-200/60 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-white/[0.04]">
        <p className="text-sm font-medium leading-6 text-slate-800 dark:text-slate-100">
          {cardSentence || '请选择一个句子进行精读分析。'}
        </p>
      </div>

      {isLoading && (
        <div className="rounded-2xl border border-sky-200/70 bg-sky-50/70 p-4 text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/24 dark:text-sky-200">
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

      {!isLoading && errorText && (
        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/24 dark:text-rose-200">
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

      {!isLoading && !errorText && !hasAnalysis && !cardTranslation && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-white/15 dark:bg-white/[0.035]">
          <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
            暂无精读内容。点击“AI 精读”后，这里会按 section 展示分析卡片。
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-500 dark:text-slate-400">
            <li>确认选中的是完整句子。</li>
            <li>需要更完整解释时切换 detailed / exam。</li>
            <li>生成中可随时取消。</li>
          </ul>
        </div>
      )}

      {!isLoading && !errorText && sections.length > 0 && (
        <div className="rounded-[18px] border border-slate-200/60 bg-white/68 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:border-white/10 dark:bg-white/[0.035]">
          <div className="mb-2 flex items-center justify-end gap-2 px-1">
            <button type="button" onClick={expandAll} className="btn-secondary px-3 py-1 text-xs">
              全部展开
            </button>
            <button type="button" onClick={collapseAll} className="btn-secondary px-3 py-1 text-xs">
              全部收起
            </button>
          </div>
          <div className="space-y-2.5">
            {sections.map((section, index) => {
              const isCollapsed = collapsedKeys.has(section.key);
              const SectionIcon = sectionIcons[index] ?? Sparkles;

              return (
                <AnalysisSectionCard
                  key={section.key}
                  section={section}
                  icon={<SectionIcon className="h-4 w-4" />}
                  isCollapsed={isCollapsed}
                  onToggle={() => toggleSection(section.key)}
                />
              );
            })}
          </div>
        </div>
      )}

      {children ? <div className="mt-4">{children}</div> : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-white/10">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void handleCopy()} className="btn-secondary px-3 py-1.5 text-xs">
            <Copy className="mr-1.5 h-3.5 w-3.5" />
            复制
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!onSave || isSaved}
            className={`${isSaved ? 'btn-success' : 'btn-secondary'} px-3 py-1.5 text-xs`}
          >
            {isSaved ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <BookMarked className="mr-1.5 h-3.5 w-3.5" />}
            {saveLabel}
          </button>
          <button type="button" onClick={() => void handleShare()} className="btn-secondary px-3 py-1.5 text-xs">
            <Share2 className="mr-1.5 h-3.5 w-3.5" />
            分享
          </button>
          {onRegenerate && (
            <button type="button" onClick={onRegenerate} disabled={isLoading} className="btn-accent px-3 py-1.5 text-xs">
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              重新生成
            </button>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
          {cardGeneratedAt && <span>Generated: {new Date(cardGeneratedAt).toLocaleString('zh-CN')}</span>}
          {cardDetailLevel && <span>Mode: {cardDetailLevel}</span>}
          {(cardProvider || cardModel) && <span>Model: {[cardProvider, cardModel].filter(Boolean).join(' / ')}</span>}
          {allCollapsed && <span>Sections collapsed</span>}
        </div>
      </div>
    </section>
  );
}

function AnalysisSectionCard({
  section,
  icon,
  isCollapsed,
  onToggle,
}: {
  section: AnalysisSection;
  icon: ReactNode;
  isCollapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/65 bg-slate-50/64 p-2 dark:border-white/10 dark:bg-white/[0.04]">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/70 dark:hover:bg-white/[0.055]"
      >
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700 dark:bg-sky-950/55 dark:text-sky-200">
          {section.index}
        </span>
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/75 text-slate-500 shadow-sm shadow-slate-200/40 dark:bg-white/[0.06] dark:text-slate-300 dark:shadow-none">
          {icon}
        </span>
        <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900 dark:text-slate-50">
          {section.title}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform dark:text-slate-500 ${isCollapsed ? '-rotate-90' : ''}`}
        />
      </button>
      {!isCollapsed && (
        <div className="mt-2 overflow-x-auto rounded-xl border border-white/70 bg-white/72 px-3 py-2.5 text-sm leading-6 dark:border-white/10 dark:bg-slate-950/18">
          <MarkdownContent content={section.content} />
        </div>
      )}
    </section>
  );
}
