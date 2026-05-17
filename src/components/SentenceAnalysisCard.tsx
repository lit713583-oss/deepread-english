import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Copy, Share2 } from 'lucide-react';

export interface AnalysisData {
  sentence: string;
  source: string;
  status: 'new' | 'learning' | 'mastered' | 'needs_review' | 'ignored';
  translation?: string;
  structure?: {
    subject?: string;
    verb?: string;
    object?: string;
    modifiers?: string[];
    analysis?: string;
  };
  logicalRelation?: {
    type?: string;
    connectors?: string[];
    analysis?: string;
  };
  keyVocabulary?: Array<{
    word: string;
    meaning: string;
    type?: 'noun' | 'verb' | 'adjective' | 'adverb';
    importance?: 'high' | 'medium' | 'low';
  }>;
  generatedAt?: string;
  metadata?: {
    articleId?: string;
    articleTitle?: string;
    paragraphIndex?: number;
  };
}

interface SentenceAnalysisCardProps {
  data: AnalysisData;
  onCopy?: () => void;
  onShare?: () => void;
  className?: string;
}

const statusColors = {
  new: 'bg-blue-100/50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  learning: 'bg-amber-100/50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  mastered: 'bg-green-100/50 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  needs_review: 'bg-red-100/50 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  ignored: 'bg-gray-100/50 text-gray-700 dark:bg-gray-800/30 dark:text-gray-400',
};

const statusLabels = {
  new: 'New',
  learning: 'Learning',
  mastered: 'Mastered',
  needs_review: 'Review',
  ignored: 'Ignored',
};

export function SentenceAnalysisCard({
  data,
  onCopy,
  onShare,
  className = '',
}: SentenceAnalysisCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      setContentHeight(isExpanded ? contentRef.current.scrollHeight : 0);
    }
  }, [isExpanded]);

  const handleCopy = () => {
    navigator.clipboard.writeText(data.sentence);
    onCopy?.();
  };

  return (
    <div
      className={`squircle group relative overflow-hidden rounded-2xl border border-white/40 bg-gradient-to-br from-white to-slate-50 shadow-lg transition-all duration-300 hover:shadow-xl hover:border-white/60 dark:border-white/10 dark:from-slate-800 dark:to-slate-900 dark:hover:border-white/20 ${className}`}
    >
      {/* Decorative accent */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-purple-500/0 to-pink-500/0 opacity-0 transition-opacity duration-300 group-hover:opacity-5" />

      {/* Header */}
      <div
        className="relative cursor-pointer p-5 transition-colors duration-200 hover:bg-white/50 dark:hover:bg-slate-700/50"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            {/* Sentence */}
            <p className="mb-3 text-base leading-relaxed text-slate-900 dark:text-slate-100">
              {data.sentence}
            </p>

            {/* Metadata */}
            <div className="flex flex-wrap items-center gap-3">
              {data.source && (
                <span className="inline-block text-xs font-medium text-slate-500 dark:text-slate-400">
                  {data.source}
                </span>
              )}

              {/* Status Badge */}
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-200 ${
                  statusColors[data.status]
                }`}
              >
                {statusLabels[data.status]}
              </span>

              {/* Generated time */}
              {data.generatedAt && (
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {new Date(data.generatedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              )}
            </div>
          </div>

          {/* Expand button */}
          <button
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg transition-all duration-300"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
          >
            <ChevronDown
              size={20}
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
        <div ref={contentRef} className="space-y-0 border-t border-white/20 dark:border-white/10">
          {/* Translation */}
          {data.translation && (
            <div className="border-b border-white/10 px-5 py-4 dark:border-white/5">
              <h4 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Translation
              </h4>
              <p className="text-base leading-relaxed text-slate-700 dark:text-slate-300">
                {data.translation}
              </p>
            </div>
          )}

          {/* Sentence Structure */}
          {data.structure && (
            <div className="border-b border-white/10 px-5 py-4 dark:border-white/5">
              <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Sentence Structure
              </h4>
              <div className="space-y-2.5 overflow-x-auto pb-2">
                {data.structure.subject && (
                  <div className="min-w-min">
                    <div className="flex items-center gap-3">
                      <span className="inline-block rounded-lg bg-blue-100/60 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                        Subject
                      </span>
                      <span className="text-sm text-slate-700 dark:text-slate-300">
                        {data.structure.subject}
                      </span>
                    </div>
                  </div>
                )}
                {data.structure.verb && (
                  <div className="min-w-min">
                    <div className="flex items-center gap-3">
                      <span className="inline-block rounded-lg bg-purple-100/60 px-3 py-1 text-xs font-semibold text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                        Verb
                      </span>
                      <span className="text-sm text-slate-700 dark:text-slate-300">
                        {data.structure.verb}
                      </span>
                    </div>
                  </div>
                )}
                {data.structure.object && (
                  <div className="min-w-min">
                    <div className="flex items-center gap-3">
                      <span className="inline-block rounded-lg bg-pink-100/60 px-3 py-1 text-xs font-semibold text-pink-700 dark:bg-pink-900/40 dark:text-pink-300">
                        Object
                      </span>
                      <span className="text-sm text-slate-700 dark:text-slate-300">
                        {data.structure.object}
                      </span>
                    </div>
                  </div>
                )}
                {data.structure.modifiers && data.structure.modifiers.length > 0 && (
                  <div className="min-w-min">
                    <div className="flex items-start gap-3">
                      <span className="inline-block rounded-lg bg-amber-100/60 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                        Modifiers
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {data.structure.modifiers.map((modifier, idx) => (
                          <span
                            key={idx}
                            className="rounded-full border border-amber-200/50 bg-amber-50/50 px-2.5 py-1 text-xs text-slate-700 dark:border-amber-700/50 dark:bg-amber-900/20 dark:text-slate-300"
                          >
                            {modifier}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {data.structure.analysis && (
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {data.structure.analysis}
                </p>
              )}
            </div>
          )}

          {/* Logical Relation */}
          {data.logicalRelation && (
            <div className="border-b border-white/10 px-5 py-4 dark:border-white/5">
              <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Logical Relation
              </h4>
              {data.logicalRelation.type && (
                <div className="mb-2">
                  <span className="inline-block rounded-lg bg-green-100/60 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/40 dark:text-green-300">
                    {data.logicalRelation.type}
                  </span>
                </div>
              )}
              {data.logicalRelation.connectors && data.logicalRelation.connectors.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {data.logicalRelation.connectors.map((connector, idx) => (
                    <span
                      key={idx}
                      className="rounded-full border border-green-200/50 bg-green-50/50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-green-700/50 dark:bg-green-900/20 dark:text-slate-300"
                    >
                      {connector}
                    </span>
                  ))}
                </div>
              )}
              {data.logicalRelation.analysis && (
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {data.logicalRelation.analysis}
                </p>
              )}
            </div>
          )}

          {/* Key Vocabulary */}
          {data.keyVocabulary && data.keyVocabulary.length > 0 && (
            <div className="border-b border-white/10 px-5 py-4 dark:border-white/5">
              <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Key Vocabulary
              </h4>
              <div className="space-y-2.5">
                {data.keyVocabulary.map((vocab, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-lg border border-white/20 bg-white/30 p-3 dark:border-white/10 dark:bg-slate-800/30"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {vocab.word}
                        </span>
                        {vocab.type && (
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            ({vocab.type})
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                        {vocab.meaning}
                      </p>
                    </div>
                    {vocab.importance && (
                      <div
                        className={`flex-shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          vocab.importance === 'high'
                            ? 'bg-red-100/60 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                            : vocab.importance === 'medium'
                              ? 'bg-amber-100/60 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                              : 'bg-slate-100/60 text-slate-700 dark:bg-slate-800/40 dark:text-slate-400'
                        }`}
                      >
                        {vocab.importance}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 border-t border-white/10 px-5 py-3 dark:border-white/5">
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 rounded-lg bg-slate-100/50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-all duration-200 hover:bg-slate-200/50 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-700/50"
            >
              <Copy size={14} />
              Copy
            </button>
            {onShare && (
              <button
                onClick={onShare}
                className="flex items-center gap-2 rounded-lg bg-blue-100/50 px-3 py-1.5 text-xs font-medium text-blue-700 transition-all duration-200 hover:bg-blue-200/50 dark:bg-blue-900/40 dark:text-blue-300 dark:hover:bg-blue-900/60"
              >
                <Share2 size={14} />
                Share
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
