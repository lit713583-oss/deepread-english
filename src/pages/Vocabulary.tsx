import { useMemo, useState } from 'react';
import { MarkdownContent } from '../components/MarkdownContent';
import { FilterBar, PageHeader, PageShell } from '../components/PageLayout';
import { lookupLocalTerm } from '../lib/localDictionary';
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

        <FilterBar>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAndSortedWords.map((word) => {
              const wordAiContent = getWordAiContent(word);
              const isExpanded = expandedWordIds.has(word.id);
              const localEntry = lookupLocalTerm(word.word);
              const sourceTitle = word.sourceArticleTitle ?? (word.articleId ? articleTitleById.get(word.articleId) ?? word.articleId : '未记录');
              const summary = wordAiContent || word.definition;
              return (
              <div
                key={word.id}
                className="surface-card text-left transition-colors hover:bg-white dark:hover:bg-white/[0.07]"
              >
                <button
                  type="button"
                  onClick={() => toggleExpandedWord(word.id)}
                  className="w-full text-left"
                >
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
                      {word.word}
                    </h3>
                    {word.pronunciation && (
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        {word.pronunciation}
                      </p>
                    )}
                  </div>
                  <span
                    className={`status-chip whitespace-nowrap ${
                      word.difficulty === 'basic'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : word.difficulty === 'intermediate'
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {word.status ?? 'new'}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <p><span className="font-medium text-slate-800 dark:text-slate-100">来源文章：</span>{sourceTitle}</p>
                  <p className="line-clamp-2 text-slate-700 dark:text-slate-300">{summary}</p>
                </div>
                <div className="mt-4 flex justify-end">
                  <span className="btn-secondary px-3 py-1 text-xs">
                    {isExpanded ? '折叠' : '展开'}
                  </span>
                </div>
                </button>

                {isExpanded && (
                  <div className="mt-5 space-y-4 border-t border-slate-200/70 pt-5 dark:border-white/10">
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">本地释义</p>
                      {localEntry ? (
                        <div className="space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                          <p><span className="font-medium">词性：</span>{localEntry.partOfSpeech}</p>
                          <p><span className="font-medium">中文释义：</span>{localEntry.chinese}</p>
                          <p><span className="font-medium">英文释义：</span>{localEntry.english}</p>
                          {localEntry.collocations?.length ? <p><span className="font-medium">常见搭配：</span>{localEntry.collocations.join('；')}</p> : null}
                          {localEntry.examples?.length ? <p><span className="font-medium">例句：</span>{localEntry.examples.join(' / ')}</p> : null}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500 dark:text-slate-400">本地词典暂无该词，可在 Reader 中使用 AI 语境解释。</p>
                      )}
                    </div>

                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">AI 语境解释</p>
                      {wordAiContent ? <MarkdownContent content={wordAiContent} /> : <p className="text-sm text-slate-500 dark:text-slate-400">暂无 AI 语境解释。</p>}
                    </div>

                    <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                      <p><span className="font-medium text-slate-800 dark:text-slate-100">来源句子：</span>{word.sourceText ?? word.examples[0] ?? '未记录'}</p>
                      <p><span className="font-medium text-slate-800 dark:text-slate-100">创建时间：</span>{formatDate(word.addedAt)}</p>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <button type="button" onClick={() => updateWordStatus(word.id, 'mastered')} className="btn-success">标记掌握</button>
                      <button type="button" onClick={() => updateWordStatus(word.id, 'learning')} className="btn-secondary">继续学习</button>
                      <button type="button" onClick={() => handleDelete(word.id)} className="btn-danger">删除</button>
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

