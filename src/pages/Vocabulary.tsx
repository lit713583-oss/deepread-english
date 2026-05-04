import { useMemo, useState } from 'react';
import { MarkdownContent } from '../components/MarkdownContent';
import { formatLocalDictionaryEntry, lookupLocalTerm } from '../lib/localDictionary';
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

export function Vocabulary() {
  const [vocabulary, setVocabulary] = useState<WordEntry[]>(() => storage.getVocabulary());
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [message, setMessage] = useState('');
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);

  const articleTitleById = useMemo(() => {
    const articles = storage.initializeArticles(mockDocuments);
    return new Map(articles.map((article) => [article.id, article.title]));
  }, []);

  const filteredAndSortedWords = useMemo(() => {
    const filtered = vocabulary.filter((word) => {
      const normalizedSearch = searchTerm.toLowerCase();
      const matchesSearch =
        word.word.toLowerCase().includes(normalizedSearch) ||
        word.definition.toLowerCase().includes(normalizedSearch) ||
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

  const selectedWord = useMemo(() => {
    return vocabulary.find((word) => word.id === selectedWordId) ?? null;
  }, [selectedWordId, vocabulary]);

  const selectedLocalEntry = selectedWord ? lookupLocalTerm(selectedWord.word) : null;

  const handleDelete = (id: string) => {
    if (!window.confirm('确定删除这个生词吗？')) {
      return;
    }

    storage.removeWordEntry(id);
    setVocabulary(storage.getVocabulary());
    if (selectedWordId === id) {
      setSelectedWordId(null);
    }
    setMessage('生词已删除');
  };

  const handleClearAll = () => {
    if (!window.confirm('确定清空全部生词吗？')) {
      return;
    }

    storage.clearVocabulary();
    setVocabulary([]);
    setMessage('全部生词已清空');
  };

  return (
    <div className="page-shell">
      <div className="space-y-6">
        <div>
          <p className="page-kicker">Word collection</p>
          <h2 className="page-title mt-2">
            Vocabulary
          </h2>
          <p className="page-description">
            Manage and review your saved words
          </p>
        </div>

        {message && (
          <div className="message-success">
            {message}
          </div>
        )}

        <div className="surface-card">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
          </div>
        </div>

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
            {filteredAndSortedWords.map((word) => (
              <div
                key={word.id}
                onClick={() => setSelectedWordId(word.id)}
                className={`surface-card cursor-pointer text-left transition-colors hover:bg-white dark:hover:bg-white/[0.07] ${
                  selectedWordId === word.id
                    ? 'ring-1 ring-slate-400 dark:ring-slate-500'
                    : ''
                }`}
              >
                <div className="flex justify-between items-start gap-4 mb-3">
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
                    className={`subtle-badge whitespace-nowrap ${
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

                <p className="text-slate-700 dark:text-slate-300 mb-4">
                  {word.definition}
                </p>

                <div className="space-y-2 mb-4 text-sm text-slate-600 dark:text-slate-300">
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-100">来源文章：</span>
                    {word.articleId ? articleTitleById.get(word.articleId) ?? word.articleId : '未记录'}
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

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleDelete(word.id);
                  }}
                  className="btn-ghost w-full text-rose-600 dark:text-rose-300"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="surface-card p-12 text-center">
            <p className="text-slate-500 dark:text-slate-400 text-lg">
              No words found. Start reading in Reader, select useful text, and add it to vocabulary.
            </p>
          </div>
        )}

        {selectedWord && (
          <section className="surface-card">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
                  {selectedWord.word}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Status: {selectedWord.status ?? 'new'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWordId(null)}
                className="btn-ghost"
              >
                Close
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
              <p>
                <span className="font-medium text-slate-900 dark:text-slate-50">来源文章：</span>
                {selectedWord.sourceArticleTitle ??
                  (selectedWord.articleId ? articleTitleById.get(selectedWord.articleId) ?? selectedWord.articleId : '未记录')}
              </p>
              <p>
                <span className="font-medium text-slate-900 dark:text-slate-50">来源句子：</span>
                {selectedWord.sourceText ?? selectedWord.examples[0] ?? '未记录'}
              </p>
              <p>
                <span className="font-medium text-slate-900 dark:text-slate-50">创建时间：</span>
                {formatDate(selectedWord.addedAt)}
              </p>

              <div className="soft-panel">
                <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">本地释义</p>
                {selectedLocalEntry ? (
                  <MarkdownContent content={formatLocalDictionaryEntry(selectedLocalEntry)} />
                ) : (
                  <p>本地词典暂无该词，可在 Reader 中使用 AI 语境解释。</p>
                )}
              </div>

              <div className="soft-panel">
                <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">AI 语境解释</p>
                {selectedWord.contextualMeaning || selectedWord.aiExplanation ? (
                  <MarkdownContent content={selectedWord.contextualMeaning ?? selectedWord.aiExplanation ?? ''} />
                ) : (
                  <p>暂无 AI 语境解释。</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleDelete(selectedWord.id)}
                className="btn-danger w-full"
              >
                Delete
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
