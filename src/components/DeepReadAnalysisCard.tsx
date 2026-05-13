import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Copy, BookMarked, AlertCircle } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { SentenceAnalysis } from '../types';

interface DeepReadAnalysisCardProps {
  data: SentenceAnalysis;
  isSelected?: boolean;
  onSelect?: (id: string, text: string) => void;
  onDeselect?: () => void;
  onSave?: (id: string) => void;
  className?: string;
}

interface SectionState {
  [key: string]: boolean;
}

export function DeepReadAnalysisCard({
  data,
  isSelected = false,
  onSelect,
  onDeselect,
  onSave,
  className = '',
}: DeepReadAnalysisCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedSections, setExpandedSections] = useState<SectionState>({
    translation: true,
    split: true,
    grammar: true,
    analysis: true,
    vocabs: true,
    collocation: true,
    logic: true,
    examTips: true,
  });
  const [contentHeight, setContentHeight] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      setContentHeight(isExpanded ? contentRef.current.scrollHeight : 0);
    }
  }, [isExpanded, expandedSections]);

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const toggleAllSections = () => {
    const allExpanded = Object.values(expandedSections).every((v) => v);
    const newState = Object.keys(expandedSections).reduce(
      (acc, key) => {
        acc[key] = !allExpanded;
        return acc;
      },
      {} as SectionState
    );
    setExpandedSections(newState);
  };

  const handleCardClick = () => {
    if (isSelected) {
      onDeselect?.();
    } else {
      onSelect?.(data.id, data.text);
    }
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(data.text);
  };

  const handleSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSave?.(data.id);
  };

  // 莫兰迪色系配色
  const statusColors = {
    new: 'bg-blue-50/40 border-blue-200/40 dark:bg-blue-900/20 dark:border-blue-800/30',
    learning: 'bg-amber-50/40 border-amber-200/40 dark:bg-amber-900/20 dark:border-amber-800/30',
    mastered: 'bg-green-50/40 border-green-200/40 dark:bg-green-900/20 dark:border-green-800/30',
    needs_review: 'bg-red-50/40 border-red-200/40 dark:bg-red-900/20 dark:border-red-800/30',
  };

  const statusBadgeColors = {
    new: 'bg-blue-100/60 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    learning: 'bg-amber-100/60 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    mastered: 'bg-green-100/60 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    needs_review: 'bg-red-100/60 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  };

  const statusLabels = {
    new: '新',
    learning: '学习中',
    mastered: '已掌握',
    needs_review: '待复习',
  };

  const status = data.learningStatus || 'new';
  const statusColor = statusColors[status as keyof typeof statusColors] || statusColors.new;
  const statusBadge =
    statusBadgeColors[status as keyof typeof statusBadgeColors] || statusBadgeColors.new;
  const statusLabel = statusLabels[status as keyof typeof statusLabels] || '新';

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border backdrop-blur-sm transition-all duration-300 ${
        isSelected
          ? `${statusColor} ring-2 ring-offset-1 ring-slate-400/50 dark:ring-slate-600/50`
          : 'bg-white/40 border-slate-200/30 hover:bg-white/60 dark:bg-slate-900/30 dark:border-slate-700/30 dark:hover:bg-slate-900/50'
      } ${className}`}
    >
      {/* Decorative gradient accent */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-100/0 via-slate-200/0 to-slate-300/0 opacity-0 transition-opacity duration-300 group-hover:opacity-5 dark:from-slate-100/0 dark:via-slate-200/0 dark:to-slate-300/0" />

      {/* Header */}
      <div
        className="relative cursor-pointer p-4 transition-colors duration-200 hover:bg-white/30 dark:hover:bg-slate-800/30"
        onClick={handleCardClick}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* Sentence text */}
            <p className="text-base leading-relaxed text-slate-900 dark:text-slate-100 line-clamp-3">
              {data.text}
            </p>

            {/* Metadata */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {/* Status badge */}
              <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusBadge}`}>
                {statusLabel}
              </span>

              {/* Saved indicator */}
              {data.saved && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                  <BookMarked size={14} />
                  已保存
                </span>
              )}

              {/* Index info */}
              {data.sentenceIndex !== undefined && (
                <span className="text-xs text-slate-500 dark:text-slate-500">
                  句 {data.sentenceIndex + 1}
                </span>
              )}

              {/* AI metadata */}
              {data.analysisGeneratedAt && (
                <span className="text-xs text-slate-500 dark:text-slate-500">
                  {new Date(data.analysisGeneratedAt).toLocaleDateString('zh-CN', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              )}
            </div>
          </div>

          {/* Expand button */}
          <button
            className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg transition-all duration-300"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
          >
            <ChevronDown
              size={18}
              className={`text-slate-600 transition-transform duration-300 dark:text-slate-400 ${
                isExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Collapsible Content */}
      <div
        className="overflow-hidden transition-all duration-300"
        style={{ maxHeight: `${contentHeight}px` }}
      >
        <div
          ref={contentRef}
          className="space-y-1 border-t border-slate-200/20 dark:border-slate-700/20"
        >
          {/* Translation */}
          {data.translation && (
            <AnalysisSection
              title="精准翻译"
              isOpen={expandedSections.translation}
              onToggle={() => toggleSection('translation')}
              icon="🌍"
            >
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {data.translation}
              </p>
            </AnalysisSection>
          )}

          {/* Split sentences */}
          {data.splitSentences && data.splitSentences.length > 0 && (
            <AnalysisSection
              title="长难句拆解"
              isOpen={expandedSections.split}
              onToggle={() => toggleSection('split')}
              icon="✂️"
            >
              <div className="space-y-2">
                {data.splitSentences.map((sentence, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-slate-50/50 p-2.5 text-sm dark:bg-slate-800/50"
                  >
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {idx + 1}.{' '}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">{sentence}</span>
                  </div>
                ))}
              </div>
            </AnalysisSection>
          )}

          {/* Grammar */}
          {data.grammar && (
            <AnalysisSection
              title="语法结构分析"
              isOpen={expandedSections.grammar}
              onToggle={() => toggleSection('grammar')}
              icon="🔧"
            >
              <div className="overflow-x-auto">
                <MarkdownContent content={data.grammar} />
              </div>
            </AnalysisSection>
          )}

          {/* Main analysis */}
          {data.analysis && (
            <AnalysisSection
              title="句式难点"
              isOpen={expandedSections.analysis}
              onToggle={() => toggleSection('analysis')}
              icon="⚡"
            >
              <div className="overflow-x-auto">
                <MarkdownContent content={data.analysis} />
              </div>
            </AnalysisSection>
          )}

          {/* Vocabularies */}
          {data.vocabs && data.vocabs.length > 0 && (
            <AnalysisSection
              title="核心词汇解析"
              isOpen={expandedSections.vocabs}
              onToggle={() => toggleSection('vocabs')}
              icon="📚"
            >
              <div className="space-y-2">
                {data.vocabs.map((vocab, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200/40 bg-slate-50/30 p-2.5 dark:border-slate-700/40 dark:bg-slate-800/30"
                  >
                    <div className="mb-1 flex items-baseline gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {vocab.word}
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        {vocab.pos}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">
                      {vocab.meaning}
                    </p>
                    {vocab.collocation && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        搭配：<span className="italic">{vocab.collocation}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </AnalysisSection>
          )}

          {/* Collocation */}
          {data.collocation && (
            <AnalysisSection
              title="短语固定搭配"
              isOpen={expandedSections.collocation}
              onToggle={() => toggleSection('collocation')}
              icon="🔗"
            >
              <div className="overflow-x-auto">
                <MarkdownContent content={data.collocation} />
              </div>
            </AnalysisSection>
          )}

          {/* Logic */}
          {data.logic && (
            <AnalysisSection
              title="句间逻辑"
              isOpen={expandedSections.logic}
              onToggle={() => toggleSection('logic')}
              icon="🧠"
            >
              <div className="overflow-x-auto">
                <MarkdownContent content={data.logic} />
              </div>
            </AnalysisSection>
          )}

          {/* Exam tips */}
          {data.examTips && (
            <AnalysisSection
              title="阅读应试点"
              isOpen={expandedSections.examTips}
              onToggle={() => toggleSection('examTips')}
              icon="🎯"
            >
              <div className="rounded-lg bg-amber-50/50 p-3 dark:bg-amber-900/20">
                <div className="overflow-x-auto">
                  <MarkdownContent content={data.examTips} />
                </div>
              </div>
            </AnalysisSection>
          )}

          {/* Generation error */}
          {data.generationError && (
            <div className="border-l-4 border-red-400 bg-red-50/50 p-3 dark:border-red-700 dark:bg-red-900/20">
              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0 text-red-600 dark:text-red-400" />
                <p className="text-sm text-red-700 dark:text-red-300">{data.generationError}</p>
              </div>
            </div>
          )}

          {/* User note */}
          {data.userNote && (
            <div className="border-b-2 border-dashed border-slate-400/30 pb-2.5 dark:border-slate-600/30">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                📝 笔记
              </div>
              <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">{data.userNote}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between border-t border-slate-200/20 px-4 py-3 dark:border-slate-700/20">
            <div className="flex items-center gap-2">
              {data.analysisDetailLevel && (
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  详度: <span className="font-semibold">{data.analysisDetailLevel}</span>
                </span>
              )}
              {data.analysisProvider && (
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  来自: <span className="font-semibold">{data.analysisProvider}</span>
                </span>
              )}
            </div>

            <div className="flex gap-1.5">
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100/60 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all hover:bg-slate-200/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-700/60"
              >
                <Copy size={14} />
                复制
              </button>
              <button
                onClick={handleSave}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                  data.saved
                    ? 'bg-green-100/60 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                    : 'bg-slate-100/60 text-slate-700 hover:bg-slate-200/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-700/60'
                }`}
              >
                <BookMarked size={14} />
                {data.saved ? '已保存' : '保存'}
              </button>
            </div>
          </div>

          {/* Toggle all sections button */}
          <div className="flex justify-center border-t border-slate-200/20 px-4 py-2 dark:border-slate-700/20">
            <button
              onClick={() => toggleAllSections()}
              className="text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              {Object.values(expandedSections).every((v) => v)
                ? '全部收起'
                : '全部展开'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AnalysisSectionProps {
  title: string;
  icon?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

function AnalysisSection({
  title,
  icon,
  isOpen,
  onToggle,
  children,
}: AnalysisSectionProps) {
  return (
    <div>
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between border-b border-slate-200/40 px-4 py-3 text-left transition-colors hover:bg-slate-50/50 dark:border-slate-700/40 dark:hover:bg-slate-800/30"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
          {icon && <span className="text-base">{icon}</span>}
          {title}
        </span>
        <ChevronDown
          size={16}
          className={`text-slate-600 transition-transform dark:text-slate-400 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && <div className="space-y-2 px-4 py-3">{children}</div>}
    </div>
  );
}

interface MarkdownContentProps {
  content: string;
}

function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none space-y-2 text-sm text-slate-700 dark:text-slate-300">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="text-sm leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-inside list-disc space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-inside list-decimal space-y-1">{children}</ol>,
          li: ({ children }) => <li className="text-sm">{children}</li>,
          code: ({ children }) => (
            <code className="rounded bg-slate-100/60 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800/60">
              {children}
            </code>
          ),
          strong: ({ children }) => <strong className="font-semibold text-slate-900 dark:text-slate-100">{children}</strong>,
          em: ({ children }) => <em className="italic text-slate-600 dark:text-slate-400">{children}</em>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-slate-300/40 bg-slate-50/30 pl-3 italic dark:border-slate-600/40 dark:bg-slate-800/30">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-slate-300/40 bg-slate-100/50 px-3 py-2 text-left dark:border-slate-600/40 dark:bg-slate-800/50">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-slate-300/40 px-3 py-2 dark:border-slate-600/40">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
