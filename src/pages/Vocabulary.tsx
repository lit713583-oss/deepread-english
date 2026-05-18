import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Volume2 } from 'lucide-react';
import { MarkdownContent } from '../components/MarkdownContent';
import { FilterBar, PageHeader, PageShell } from '../components/PageLayout';
import { SelectControl } from '../components/SelectControl';
import { isPronunciationPlaybackSupported, playWordPronunciation } from '../lib/speech';
import { buildWordLocalBundle } from '../lib/vocabularyHelpers';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import type { WordEntry } from '../types';

type SortOption = 'newest' | 'oldest' | 'alphabetical' | 'difficulty';
type DifficultyFilter = 'all' | 'basic' | 'intermediate' | 'advanced';

const difficultyOrder = { basic: 0, intermediate: 1, advanced: 2 };

const sortOptions: Array<{ value: SortOption; label: string }> = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'alphabetical', label: 'Alphabetical' },
  { value: 'difficulty', label: 'Difficulty' },
];

const difficultyOptions: Array<{ value: DifficultyFilter; label: string }> = [
  { value: 'all', label: 'All Levels' },
  { value: 'basic', label: 'Basic' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

function formatDate(date: WordEntry['addedAt']): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return '未知时间';
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsedDate);
}

function getWordAiContent(word: WordEntry): string {
  return word.contextualMeaning ?? word.aiExplanation ?? '';
}

function getDifficultyChipClass(difficulty: WordEntry['difficulty']): string {
  if (difficulty === 'basic') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300';
  }

  if (difficulty === 'intermediate') {
    return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300';
  }

  return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300';
}

function stripMarkdownToPlainExcerpt(text: string, maxChars: number): string {
  if (!text.trim()) {
    return '';
  }

  let s = text.replace(/\r\n/g, '\n');
  s = s.replace(/```[\s\S]*?```/g, ' ');
  s = s.replace(/^#{1,6}\s+/gm, '');
  s = s.replace(/\*\*([^*]+)\*\*/g, '$1');
  s = s.replace(/\*([^*\n]+)\*/g, '$1');
  s = s.replace(/__([^_]+)__/g, '$1');
  s = s.replace(/_([^_\n]+)_/g, '$1');
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  s = s.replace(/`([^`]+)`/g, '$1');
  s = s.replace(/^\s*[-*+]\s+/gm, '');
  s = s.replace(/^\s*\d+[.)．、]\s*/gm, '');
  s = s.replace(/[|*_#`>]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();

  if (s.length > maxChars) {
    return `${s.slice(0, maxChars).trimEnd()}…`;
  }

  return s;
}

function buildVocabCollapsedExcerpt(word: WordEntry): string {
  const raw = word.meaningCn || word.meaningEn || word.definition || getWordAiContent(word) || '';
  const excerpt = stripMarkdownToPlainExcerpt(raw, 280);
  return excerpt || '暂无摘要，展开后可查看详情。';
}

const sourceBadgeStyles: Record<string, string> = {
  local_dictionary: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300',
  ai_context: 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/30 dark:text-purple-300',
  manual: 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  imported: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300',
};

const providerBadgeLabels: Record<string, string> = {
  ecdict: 'ECDICT',
  indexedDbEcdictDictionary: 'ECDICT',
  builtIn: 'Built-in',
  localBuiltInDictionary: 'Built-in',
  imported: 'Imported',
  importedDictionary: 'Imported',
  ai: 'AI 语境',
};

function renderSourceBadge(word: WordEntry) {
  const sourceType = word.sourceType || (word.aiExplanation || word.contextualMeaning ? 'ai_context' : 'local_dictionary');
  const provider = word.dictionaryProvider || '';
  const badges: Array<{ label: string; styleClass: string }> = [];

  // Dictionary provider badge (for local_dictionary or when provider is known)
  if (provider && providerBadgeLabels[provider] && provider !== 'ai') {
    badges.push({
      label: providerBadgeLabels[provider],
      styleClass: sourceBadgeStyles.local_dictionary,
    });
  } else if (sourceType === 'local_dictionary' && !provider) {
    badges.push({ label: '词典', styleClass: sourceBadgeStyles.local_dictionary });
  }

  // AI context badge
  if (sourceType === 'ai_context' || word.aiExplanation || word.contextualMeaning) {
    badges.push({ label: 'AI 语境', styleClass: sourceBadgeStyles.ai_context });
  }

  // Manual / Imported badges
  if (sourceType === 'manual') {
    badges.push({ label: 'Manual', styleClass: sourceBadgeStyles.manual });
  }
  if (sourceType === 'imported') {
    badges.push({ label: 'Imported', styleClass: sourceBadgeStyles.imported });
  }

  // Fallback for old data without sourceType
  if (!badges.length) {
    badges.push({ label: '词典', styleClass: sourceBadgeStyles.local_dictionary });
  }

  return (
    <>
      {badges.map((badge, idx) => (
        <span key={idx} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.styleClass}`}>
          {badge.label}
        </span>
      ))}
    </>
  );
}

const wordStatusLabels: Record<string, string> = {
  mastered: '已掌握',
  learning: '学习中',
  needs_review: '待复习',
  new: '新建',
  ignored: '已忽略',
};

function VocabMarkdownBlock({ title, markdown }: { title: string; markdown: string }) {
  if (!markdown.trim()) {
    return null;
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">{title}</p>
      <div className="vocab-md-body max-w-none text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        <MarkdownContent content={markdown} />
      </div>
    </div>
  );
}

function listToMarkdownBullets(items: string[]): string {
  if (!items.length) {
    return '';
  }
  return items.map((item) => `- ${item}`).join('\n');
}

export function Vocabulary() {
  const navigate = useNavigate();
  const [vocabulary, setVocabulary] = useState<WordEntry[]>(() => storage.getVocabulary());
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [message, setMessage] = useState('');
  const [expandedWordIds, setExpandedWordIds] = useState<Set<string>>(() => new Set());

  const articleTitleById = useMemo(() => {
    const articles = storage.initializeArticles(mockDocuments);
    return new Map(articles.map((article) => [article.id, article.title]));
  }, []);

  const filteredAndSortedWords = useMemo(() => {
    const filtered = vocabulary.filter((word) => {
      const normalizedSearch = searchTerm.toLowerCase();
      const aiContent = getWordAiContent(word);
      const matchesSearch =
        word.word.toLowerCase().includes(normalizedSearch) ||
        word.definition.toLowerCase().includes(normalizedSearch) ||
        aiContent.toLowerCase().includes(normalizedSearch) ||
        (word.sourceText ?? '').toLowerCase().includes(normalizedSearch);
      const matchesDifficulty = difficultyFilter === 'all' || word.difficulty === difficultyFilter;
      return matchesSearch && matchesDifficulty;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
        case 'oldest':
          return new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime();
        case 'alphabetical':
          return a.word.localeCompare(b.word);
        case 'difficulty':
          return difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty];
        default:
          return 0;
      }
    });
  }, [difficultyFilter, searchTerm, sortBy, vocabulary]);

  const handleDelete = (id: string) => {
    if (!window.confirm('确定删除这个生词吗？')) {
      return;
    }

    storage.removeWordEntry(id);
    setVocabulary(storage.getVocabulary());
    setExpandedWordIds((currentIds) => {
      const nextIds = new Set(currentIds);
      nextIds.delete(id);
      return nextIds;
    });
    setMessage('生词已删除');
  };

  const handleClearAll = () => {
    if (!window.confirm('确定清空全部生词吗？')) {
      return;
    }

    storage.clearVocabulary();
    setVocabulary([]);
    setExpandedWordIds(new Set());
    setMessage('全部生词已清空');
  };

  const toggleExpandedWord = (id: string) => {
    setExpandedWordIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (nextIds.has(id)) {
        nextIds.delete(id);
      } else {
        nextIds.add(id);
      }
      return nextIds;
    });
  };

  const updateWordStatus = (id: string, status: NonNullable<WordEntry['status']>) => {
    const nextVocabulary = vocabulary.map((word) =>
      word.id === id ? { ...word, status, updatedAt: new Date().toISOString() } : word,
    );
    storage.saveVocabulary(nextVocabulary);
    setVocabulary(nextVocabulary);
    setMessage(status === 'mastered' ? '已标记为掌握' : '已标记为继续学习');
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow="Word collection"
        title="Vocabulary"
        description="Manage and review your saved words"
      />

        {message && (
          <div className="message-success">
            {message}
          </div>
        )}

        <FilterBar className="filter-bar--subtle">
            <div>
              <label className="form-label">
                Search
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search words, definitions, or source..."
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">
                Sort by
              </label>
              <SelectControl
                value={sortBy}
                onChange={setSortBy}
                options={sortOptions}
                ariaLabel="Sort vocabulary"
              />
            </div>

            <div>
              <label className="form-label">
                Difficulty
              </label>
              <SelectControl
                value={difficultyFilter}
                onChange={setDifficultyFilter}
                options={difficultyOptions}
                ariaLabel="Filter vocabulary difficulty"
              />
            </div>
        </FilterBar>

        <div className="flex items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <span>
            Found {filteredAndSortedWords.length} word{filteredAndSortedWords.length !== 1 ? 's' : ''}
          </span>
          <button
            type="button"
            onClick={handleClearAll}
            disabled={vocabulary.length === 0}
            className="btn-danger"
          >
            Clear All
          </button>
        </div>

        {filteredAndSortedWords.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredAndSortedWords.map((word) => {
              const wordAiContent = getWordAiContent(word);
              const isExpanded = expandedWordIds.has(word.id);
              const localData = buildWordLocalBundle(word);
              const sourceTitle =
                word.sourceArticleTitle ?? (word.articleId ? articleTitleById.get(word.articleId) ?? word.articleId : '未记录');
              const excerpt = buildVocabCollapsedExcerpt(word);
              const statusKey = word.status ?? 'new';
              const statusLabel = wordStatusLabels[statusKey] ?? statusKey;
              const pronunciationAudioUrl = localData.audioUrl || word.audioUrl;
              const canPlayPronunciation = Boolean(pronunciationAudioUrl || isPronunciationPlaybackSupported());

              return (
                <div key={word.id} className={`vocab-learn-card text-left ${isExpanded ? 'md:col-span-2' : ''}`}>
                  <div
                    role="link"
                    tabIndex={0}
                    className="block w-full cursor-pointer text-left transition-colors hover:bg-slate-50/60 dark:hover:bg-white/[0.04]"
                    onClick={() => navigate(`/vocabulary/${word.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        navigate(`/vocabulary/${word.id}`);
                      }
                    }}
                  >
                    <div className="vocab-learn-card-head">
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                          {word.word}
                        </h3>
                        <p className="vocab-phonetic-line mt-1 flex flex-wrap items-center gap-2">
                          {localData.phonetic ? (
                            <span>{localData.phonetic}</span>
                          ) : (
                            <span className="vocab-phonetic-line--muted">暂无音标</span>
                          )}
                          {canPlayPronunciation ? (
                            <button
                              type="button"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-100"
                              aria-label="播放发音"
                              title="播放发音"
                              onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                void playWordPronunciation(word.word, pronunciationAudioUrl, localData.phonetic);
                              }}
                            >
                              <Volume2 className="h-3.5 w-3.5 shrink-0" />
                            </button>
                          ) : null}
                          {localData.partOfSpeech ? (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                              {localData.partOfSpeech}
                            </span>
                          ) : null}
                          {renderSourceBadge(word)}
                        </p>
                        <p className="mt-1.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                          {word.sourceType === 'ai_context' && word.sourceSentence
                            ? `上下文 · ${word.sourceSentence.slice(0, 60)}${word.sourceSentence.length > 60 ? '...' : ''}`
                            : `来源 · ${sourceTitle}`}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <span className="status-chip whitespace-nowrap">{statusLabel}</span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getDifficultyChipClass(word.difficulty)}`}
                        >
                          {word.difficulty}
                        </span>
                      </div>
                    </div>
                    <div className="px-4 pb-1">
                      <p className="vocab-learn-card-excerpt">{excerpt}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-200/50 px-4 py-2.5 dark:border-white/10">
                    <Link
                      to={`/vocabulary/${word.id}`}
                      className="text-xs font-semibold text-sky-700 hover:text-sky-900 dark:text-sky-300 dark:hover:text-sky-100"
                      onClick={(event) => event.stopPropagation()}
                    >
                      查看详情
                    </Link>
                    <button
                      type="button"
                      className="shrink-0"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        toggleExpandedWord(word.id);
                      }}
                    >
                      <span className="rounded-lg border border-slate-200/80 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200">
                        {isExpanded ? '收起' : '展开'}
                      </span>
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="space-y-5 border-t border-slate-200/60 bg-white/40 px-4 py-5 dark:border-white/10 dark:bg-white/[0.03]">
                      <div className="rounded-xl border border-slate-200/60 bg-white/70 px-3 py-3 dark:border-white/10 dark:bg-white/[0.04]">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          音标
                        </p>
                        <p className="vocab-phonetic-line mt-1 flex flex-wrap items-center gap-2 text-base text-slate-800 dark:text-slate-100">
                          {localData.phonetic ? (
                            <span>{localData.phonetic}</span>
                          ) : (
                            <span className="vocab-phonetic-line--muted">暂无音标</span>
                          )}
                          {canPlayPronunciation ? (
                            <button
                              type="button"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-100"
                              aria-label="播放发音"
                              title="播放发音"
                              onClick={() => {
                                void playWordPronunciation(word.word, pronunciationAudioUrl, localData.phonetic);
                              }}
                            >
                              <Volume2 className="h-4 w-4 shrink-0" />
                            </button>
                          ) : null}
                        </p>
                      </div>

                      <div className="tool-section-muted space-y-4">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">本地词典信息</p>
                        {localData.lookup.entry || localData.meaningCn || localData.meaningEn ? (
                          <div className="space-y-4 text-sm leading-6 text-slate-700 dark:text-slate-300">
                            <p>
                              <span className="font-medium">查询词：</span>
                              {localData.lookup.query || word.word}
                            </p>
                            {localData.lemma ? (
                              <p>
                                <span className="font-medium">原形：</span>
                                {localData.lemma}
                              </p>
                            ) : null}
                            <p>
                              <span className="font-medium">命中方式：</span>
                              {localData.lookup.entry ? (localData.lookup.phraseMatch ? '短语命中' : localData.lookup.matchedByLemma ? '词形还原命中' : '原词命中') : '旧数据 / 手动保存'}
                            </p>
                            {localData.partOfSpeech ? (
                              <p>
                                <span className="font-medium">词性：</span>
                                {localData.partOfSpeech}
                              </p>
                            ) : null}
                            <VocabMarkdownBlock title="中文释义" markdown={localData.meaningCn ?? ''} />
                            <VocabMarkdownBlock title="英文释义" markdown={localData.meaningEn ?? ''} />
                            {localData.source ? (
                              <p>
                                <span className="font-medium">来源：</span>
                                {localData.source}
                              </p>
                            ) : null}
                            {localData.attribution ? (
                              <p className="text-xs text-slate-500 dark:text-slate-400">{localData.attribution}</p>
                            ) : null}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500 dark:text-slate-400">本地词典暂无该词，可在 Reader 中使用 AI 语境解释。</p>
                        )}
                      </div>

                      <div className="tool-section-muted">
                        <p className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-50">AI 语境解释</p>
                        {wordAiContent ? (
                          <div className="vocab-md-body max-w-none text-sm leading-relaxed">
                            <MarkdownContent content={wordAiContent} />
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500 dark:text-slate-400">暂无 AI 语境解释。</p>
                        )}
                      </div>

                      <div className="space-y-4 rounded-xl border border-slate-200/50 bg-slate-50/50 px-3 py-3 text-sm text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                        <VocabMarkdownBlock title="来源文章" markdown={sourceTitle.trim() ? sourceTitle : '_未记录_'} />
                        <VocabMarkdownBlock
                          title="来源句子"
                          markdown={(word.sourceText ?? word.examples[0] ?? '').trim() ? (word.sourceText ?? word.examples[0])! : '_未记录_'}
                        />
                        <p>
                          <span className="font-medium text-slate-800 dark:text-slate-100">创建时间：</span>
                          {formatDate(word.addedAt)}
                        </p>
                      </div>

                      {localData.collocations.length > 0 && (
                        <div className="tool-section-muted">
                          <VocabMarkdownBlock title="搭配" markdown={listToMarkdownBullets(localData.collocations)} />
                        </div>
                      )}

                      {localData.examples.length > 0 && (
                        <div className="tool-section-muted">
                          <VocabMarkdownBlock title="例句" markdown={listToMarkdownBullets(localData.examples)} />
                        </div>
                      )}

                      {localData.synonyms.length > 0 && (
                        <div className="tool-section-muted">
                          <VocabMarkdownBlock title="同义词" markdown={listToMarkdownBullets(localData.synonyms)} />
                        </div>
                      )}

                      {localData.ieltsReplacements.length > 0 && (
                        <div className="tool-section-muted">
                          <VocabMarkdownBlock title="雅思替换" markdown={listToMarkdownBullets(localData.ieltsReplacements)} />
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <button type="button" onClick={() => updateWordStatus(word.id, 'mastered')} className="btn-success">
                          标记掌握
                        </button>
                        <button type="button" onClick={() => updateWordStatus(word.id, 'learning')} className="btn-secondary">
                          继续学习
                        </button>
                        <button type="button" onClick={() => handleDelete(word.id)} className="btn-danger">
                          删除
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <p className="text-slate-500 dark:text-slate-400 text-lg">
              No words found. Start reading in Reader, select useful text, and add it to vocabulary.
            </p>
          </div>
        )}

    </PageShell>
  );
}
