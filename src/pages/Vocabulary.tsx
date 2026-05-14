import { useMemo, useState } from 'react';
import { MarkdownContent } from '../components/MarkdownContent';
import { FilterBar, PageHeader, PageShell } from '../components/PageLayout';
import { lookupLocalTermDetailed } from '../lib/localDictionary';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import type { WordEntry } from '../types';

type SortOption = 'newest' | 'oldest' | 'alphabetical' | 'difficulty';
type DifficultyFilter = 'all' | 'basic' | 'intermediate' | 'advanced';

const difficultyOrder = { basic: 0, intermediate: 1, advanced: 2 };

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

function getWordLocalData(word: WordEntry) {
  const lookup = lookupLocalTermDetailed(word.word);
  const entry = lookup.entry;

  return {
    lookup,
    lemma: word.lemma ?? entry?.lemma,
    phonetic: word.phonetic ?? word.pronunciation ?? entry?.phonetic,
    partOfSpeech: word.partOfSpeech ?? entry?.partOfSpeech,
    meaningCn: word.meaningCn ?? entry?.meaningCn ?? word.definition,
    meaningEn: word.meaningEn ?? entry?.meaningEn,
    collocations: word.collocations ?? entry?.collocations ?? [],
    examples: word.examples.length ? word.examples : entry?.examples ?? [],
    synonyms: word.synonyms ?? entry?.synonyms ?? [],
  };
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
  const raw = getWordAiContent(word) || word.definition || '';
  const excerpt = stripMarkdownToPlainExcerpt(raw, 280);
  return excerpt || '暂无摘要，展开后可查看详情。';
}

const wordStatusLabels: Record<string, string> = {
  mastered: '已掌握',
  learning: '学习中',
  needs_review: '待复习',
  new: '新建',
  ignored: '已忽略',
};

export function Vocabulary() {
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
    const nextVocabulary = vocabulary.map((word) => (word.id === id ? { ...word, status } : word));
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
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as SortOption)}
                className="form-control"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="alphabetical">Alphabetical</option>
                <option value="difficulty">Difficulty</option>
              </select>
            </div>

            <div>
              <label className="form-label">
                Difficulty
              </label>
              <select
                value={difficultyFilter}
                onChange={(event) => setDifficultyFilter(event.target.value as DifficultyFilter)}
                className="form-control"
              >
                <option value="all">All Levels</option>
                <option value="basic">Basic</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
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
              const localData = getWordLocalData(word);
              const sourceTitle =
                word.sourceArticleTitle ?? (word.articleId ? articleTitleById.get(word.articleId) ?? word.articleId : '未记录');
              const excerpt = buildVocabCollapsedExcerpt(word);
              const statusKey = word.status ?? 'new';
              const statusLabel = wordStatusLabels[statusKey] ?? statusKey;

              return (
                <div key={word.id} className="vocab-learn-card text-left">
                  <button type="button" onClick={() => toggleExpandedWord(word.id)} className="w-full text-left">
                    <div className="vocab-learn-card-head">
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                          {word.word}
                        </h3>
                        <p className="mt-1.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                          来源 · {sourceTitle}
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
                    <div className="flex items-center justify-end border-t border-slate-200/50 px-4 py-2.5 dark:border-white/10">
                      <span className="rounded-lg border border-slate-200/80 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200">
                        {isExpanded ? '收起' : '展开'}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="space-y-4 border-t border-slate-200/60 bg-white/40 px-4 py-4 dark:border-white/10 dark:bg-white/[0.03]">
                      <div className="tool-section-muted">
                        <p className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-50">本地词典信息</p>
                        {localData.lookup.entry || localData.meaningCn || localData.meaningEn ? (
                          <div className="space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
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
                              {localData.lookup.entry ? (localData.lookup.matchedByLemma ? '词形还原命中' : '原词命中') : '旧数据 / 手动保存'}
                            </p>
                            {localData.phonetic ? (
                              <p>
                                <span className="font-medium">音标：</span>
                                {localData.phonetic}
                              </p>
                            ) : null}
                            {localData.partOfSpeech ? (
                              <p>
                                <span className="font-medium">词性：</span>
                                {localData.partOfSpeech}
                              </p>
                            ) : null}
                            {localData.meaningCn ? (
                              <p>
                                <span className="font-medium">中文释义：</span>
                                {localData.meaningCn}
                              </p>
                            ) : null}
                            {localData.meaningEn ? (
                              <p>
                                <span className="font-medium">英文释义：</span>
                                {localData.meaningEn}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500 dark:text-slate-400">本地词典暂无该词，可在 Reader 中使用 AI 语境解释。</p>
                        )}
                      </div>

                      <div className="tool-section-muted">
                        <p className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-50">AI 语境解释</p>
                        {wordAiContent ? (
                          <MarkdownContent content={wordAiContent} />
                        ) : (
                          <p className="text-sm text-slate-500 dark:text-slate-400">暂无 AI 语境解释。</p>
                        )}
                      </div>

                      <div className="space-y-2 rounded-xl border border-slate-200/50 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                        <p>
                          <span className="font-medium text-slate-800 dark:text-slate-100">来源文章：</span>
                          {sourceTitle}
                        </p>
                        <p>
                          <span className="font-medium text-slate-800 dark:text-slate-100">来源句子：</span>
                          {word.sourceText ?? word.examples[0] ?? '未记录'}
                        </p>
                        <p>
                          <span className="font-medium text-slate-800 dark:text-slate-100">创建时间：</span>
                          {formatDate(word.addedAt)}
                        </p>
                      </div>

                      {localData.collocations.length > 0 && (
                        <div className="tool-section-muted">
                          <p className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-50">搭配</p>
                          <div className="flex flex-wrap gap-2">
                            {localData.collocations.map((collocation) => (
                              <span key={collocation} className="status-chip">
                                {collocation}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {localData.examples.length > 0 && (
                        <div className="tool-section-muted">
                          <p className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-50">例句</p>
                          <ul className="space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                            {localData.examples.map((example) => (
                              <li key={example}>{example}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {localData.synonyms.length > 0 && (
                        <div className="tool-section-muted">
                          <p className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-50">同义词</p>
                          <div className="flex flex-wrap gap-2">
                            {localData.synonyms.map((synonym) => (
                              <span key={synonym} className="status-chip">
                                {synonym}
                              </span>
                            ))}
                          </div>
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

