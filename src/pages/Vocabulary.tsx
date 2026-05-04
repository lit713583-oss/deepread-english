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
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            📖 Vocabulary
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage and review your saved words
          </p>
        </div>

        {message && (
          <div className="bg-green-100 dark:bg-green-900 border border-green-400 dark:border-green-700 text-green-800 dark:text-green-200 px-4 py-3 rounded-lg">
            {message}
          </div>
        )}

        <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Search
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search words, definitions, or source..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Sort by
              </label>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as SortOption)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="alphabetical">Alphabetical</option>
                <option value="difficulty">Difficulty</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Difficulty
              </label>
              <select
                value={difficultyFilter}
                onChange={(event) => setDifficultyFilter(event.target.value as DifficultyFilter)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Levels</option>
                <option value="basic">Basic</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 text-sm text-gray-600 dark:text-gray-400">
          <span>
            Found {filteredAndSortedWords.length} word{filteredAndSortedWords.length !== 1 ? 's' : ''}
          </span>
          <button
            type="button"
            onClick={handleClearAll}
            disabled={vocabulary.length === 0}
            className="px-3 py-2 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            🗑️ Clear All
          </button>
        </div>

        {filteredAndSortedWords.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAndSortedWords.map((word) => (
              <div
                key={word.id}
                onClick={() => setSelectedWordId(word.id)}
                className={`text-left bg-white dark:bg-gray-700 rounded-lg border p-6 hover:shadow-lg transition-shadow ${
                  selectedWordId === word.id
                    ? 'border-blue-400 dark:border-blue-500 ring-1 ring-blue-300 dark:ring-blue-700'
                    : 'border-gray-200 dark:border-gray-600'
                }`}
              >
                <div className="flex justify-between items-start gap-4 mb-3">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      {word.word}
                    </h3>
                    {word.pronunciation && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {word.pronunciation}
                      </p>
                    )}
                  </div>
                  <span
                    className={`px-3 py-1 rounded text-xs font-medium whitespace-nowrap ${
                      word.difficulty === 'basic'
                        ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                        : word.difficulty === 'intermediate'
                          ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200'
                          : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                    }`}
                  >
                    {word.status ?? 'new'}
                  </span>
                </div>

                <p className="text-gray-700 dark:text-gray-300 mb-4">
                  {word.definition}
                </p>

                <div className="space-y-2 mb-4 text-sm text-gray-600 dark:text-gray-300">
                  <p>
                    <span className="font-medium text-gray-700 dark:text-gray-200">来源文章：</span>
                    {word.articleId ? articleTitleById.get(word.articleId) ?? word.articleId : '未记录'}
                  </p>
                  <p>
                    <span className="font-medium text-gray-700 dark:text-gray-200">来源句子：</span>
                    {word.sourceText ?? word.examples[0] ?? '未记录'}
                  </p>
                  <p>
                    <span className="font-medium text-gray-700 dark:text-gray-200">创建时间：</span>
                    {formatDate(word.addedAt)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleDelete(word.id);
                  }}
                  className="w-full px-3 py-2 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors text-sm font-medium"
                >
                  🗑️ Delete
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400 text-lg">
              No words found. Start reading in Reader, select useful text, and add it to vocabulary.
            </p>
          </div>
        )}

        {selectedWord && (
          <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {selectedWord.word}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Status: {selectedWord.status ?? 'new'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWordId(null)}
                className="px-3 py-2 bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded hover:bg-gray-200 dark:hover:bg-gray-500 transition-colors text-sm"
              >
                Close
              </button>
            </div>

            <div className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
              <p>
                <span className="font-medium text-gray-800 dark:text-gray-100">来源文章：</span>
                {selectedWord.sourceArticleTitle ??
                  (selectedWord.articleId ? articleTitleById.get(selectedWord.articleId) ?? selectedWord.articleId : '未记录')}
              </p>
              <p>
                <span className="font-medium text-gray-800 dark:text-gray-100">来源句子：</span>
                {selectedWord.sourceText ?? selectedWord.examples[0] ?? '未记录'}
              </p>
              <p>
                <span className="font-medium text-gray-800 dark:text-gray-100">创建时间：</span>
                {formatDate(selectedWord.addedAt)}
              </p>

              <div className="bg-gray-50 dark:bg-gray-600 rounded p-4">
                <p className="font-medium text-gray-800 dark:text-gray-100 mb-2">本地释义</p>
                {selectedLocalEntry ? (
                  <MarkdownContent content={formatLocalDictionaryEntry(selectedLocalEntry)} />
                ) : (
                  <p>本地词典暂无该词，可在 Reader 中使用 AI 语境解释。</p>
                )}
              </div>

              <div className="bg-gray-50 dark:bg-gray-600 rounded p-4">
                <p className="font-medium text-gray-800 dark:text-gray-100 mb-2">AI 语境解释</p>
                {selectedWord.contextualMeaning || selectedWord.aiExplanation ? (
                  <MarkdownContent content={selectedWord.contextualMeaning ?? selectedWord.aiExplanation ?? ''} />
                ) : (
                  <p>暂无 AI 语境解释。</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleDelete(selectedWord.id)}
                className="w-full px-3 py-2 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors text-sm font-medium"
              >
                🗑️ Delete
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
