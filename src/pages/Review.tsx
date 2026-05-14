import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { AnalysisWorkspace } from '../components/AnalysisCards';
import { MarkdownContent } from '../components/MarkdownContent';
import { FilterBar, PageHeader, PageShell } from '../components/PageLayout';
import { lookupLocalTermDetailed } from '../lib/localDictionary';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import type { SentenceNote, WordEntry } from '../types';

type ContentFilter = 'all' | 'vocabulary' | 'sentences';
type StatusFilter = 'all' | 'learning' | 'mastered' | 'unknown' | 'today';
type SortOption = 'newest' | 'oldest' | 'learning_first' | 'mastered_first';
type ReviewStatus = NonNullable<WordEntry['status'] | SentenceNote['status']>;

const statusOrder: Record<ReviewStatus, number> = {
  needs_review: 0,
  learning: 1,
  new: 2,
  mastered: 3,
  ignored: 4,
};

function normalizeStatus(status: WordEntry['status'] | SentenceNote['status'] | undefined): ReviewStatus {
  if (status === 'mastered' || status === 'learning' || status === 'needs_review' || status === 'ignored' || status === 'new') {
    return status;
  }

  return 'learning';
}

function getStatusClass(status: ReviewStatus): string {
  if (status === 'mastered') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300';
  }

  if (status === 'learning' || status === 'needs_review') {
    return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300';
  }

  return 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300';
}

function getTime(value: string | Date): number {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function getNextIndex(currentIndex: number, total: number): number {
  if (total === 0) {
    return 0;
  }

  return (currentIndex + 1) % total;
}

function matchesStatus(status: ReviewStatus, filter: StatusFilter): boolean {
  if (filter === 'all' || filter === 'today') {
    return true;
  }

  if (filter === 'unknown') {
    return status === 'new' || status === 'needs_review' || status === 'ignored';
  }

  return status === filter;
}

function sortVocabulary(words: WordEntry[], sortBy: SortOption): WordEntry[] {
  return [...words].sort((a, b) => {
    if (sortBy === 'oldest') {
      return getTime(a.addedAt) - getTime(b.addedAt);
    }
    if (sortBy === 'learning_first') {
      return statusOrder[normalizeStatus(a.status)] - statusOrder[normalizeStatus(b.status)];
    }
    if (sortBy === 'mastered_first') {
      return statusOrder[normalizeStatus(b.status)] - statusOrder[normalizeStatus(a.status)];
    }

    return getTime(b.addedAt) - getTime(a.addedAt);
  });
}

function sortSentences(notes: SentenceNote[], sortBy: SortOption): SentenceNote[] {
  return [...notes].sort((a, b) => {
    if (sortBy === 'oldest') {
      return getTime(a.createdAt) - getTime(b.createdAt);
    }
    if (sortBy === 'learning_first') {
      return statusOrder[normalizeStatus(a.status)] - statusOrder[normalizeStatus(b.status)];
    }
    if (sortBy === 'mastered_first') {
      return statusOrder[normalizeStatus(b.status)] - statusOrder[normalizeStatus(a.status)];
    }

    return getTime(b.createdAt) - getTime(a.createdAt);
  });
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

export function Review() {
  const [contentFilter, setContentFilter] = useState<ContentFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [vocabulary, setVocabulary] = useState<WordEntry[]>(() => storage.getVocabulary());
  const [sentenceNotes, setSentenceNotes] = useState<SentenceNote[]>(() => storage.getSentenceNotes());
  const [wordIndex, setWordIndex] = useState(0);
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [showWordAnswer, setShowWordAnswer] = useState(false);
  const [showSentenceAnalysis, setShowSentenceAnalysis] = useState(false);

  const articleTitleById = useMemo(() => {
    const articles = storage.initializeArticles(mockDocuments);
    return new Map(articles.map((article) => [article.id, article.title]));
  }, []);

  const filteredVocabulary = useMemo(() => {
    return sortVocabulary(
      vocabulary.filter((word) => matchesStatus(normalizeStatus(word.status), statusFilter)),
      sortBy,
    );
  }, [sortBy, statusFilter, vocabulary]);

  const filteredSentences = useMemo(() => {
    return sortSentences(
      sentenceNotes.filter((note) => matchesStatus(normalizeStatus(note.status), statusFilter)),
      sortBy,
    );
  }, [sentenceNotes, sortBy, statusFilter]);

  const resetReviewProgress = () => {
    setWordIndex(0);
    setSentenceIndex(0);
    setShowWordAnswer(false);
    setShowSentenceAnalysis(false);
  };

  const safeWordIndex = filteredVocabulary.length > 0 ? Math.min(wordIndex, filteredVocabulary.length - 1) : 0;
  const safeSentenceIndex = filteredSentences.length > 0 ? Math.min(sentenceIndex, filteredSentences.length - 1) : 0;
  const currentWord = filteredVocabulary[safeWordIndex] ?? null;
  const currentSentence = filteredSentences[safeSentenceIndex] ?? null;
  const currentWordLocalData = currentWord ? getWordLocalData(currentWord) : null;
  const learningCount =
    vocabulary.filter((word) => normalizeStatus(word.status) === 'learning' || normalizeStatus(word.status) === 'needs_review').length +
    sentenceNotes.filter((note) => normalizeStatus(note.status) === 'learning' || normalizeStatus(note.status) === 'needs_review').length;
  const masteredCount =
    vocabulary.filter((word) => normalizeStatus(word.status) === 'mastered').length +
    sentenceNotes.filter((note) => normalizeStatus(note.status) === 'mastered').length;

  const handleNextWord = () => {
    setWordIndex((currentIndex) => getNextIndex(Math.min(currentIndex, Math.max(filteredVocabulary.length - 1, 0)), filteredVocabulary.length));
    setShowWordAnswer(false);
  };

  const handleNextSentence = () => {
    setSentenceIndex((currentIndex) => getNextIndex(Math.min(currentIndex, Math.max(filteredSentences.length - 1, 0)), filteredSentences.length));
    setShowSentenceAnalysis(false);
  };

  const updateWordStatus = (status: NonNullable<WordEntry['status']>) => {
    if (!currentWord) {
      return;
    }

    const nextVocabulary = vocabulary.map((word) => (word.id === currentWord.id ? { ...word, status } : word));
    storage.saveVocabulary(nextVocabulary);
    setVocabulary(nextVocabulary);
  };

  const updateSentenceStatus = (status: SentenceNote['status']) => {
    if (!currentSentence) {
      return;
    }

    const nextSentenceNotes = sentenceNotes.map((note) => (note.id === currentSentence.id ? { ...note, status } : note));
    storage.saveSentenceNotes(nextSentenceNotes);
    setSentenceNotes(nextSentenceNotes);
  };

  const showVocabulary = contentFilter === 'all' || contentFilter === 'vocabulary';
  const showSentences = contentFilter === 'all' || contentFilter === 'sentences';

  const reviewStatsItems = useMemo(
    () => [
      { value: vocabulary.length, label: '生词' },
      { value: sentenceNotes.length, label: '句子' },
      { value: learningCount, label: '待巩固' },
      { value: masteredCount, label: '已掌握' },
      { value: vocabulary.length + sentenceNotes.length, label: '合计条目' },
    ],
    [learningCount, masteredCount, sentenceNotes.length, vocabulary.length],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow="Focused practice"
        title="Review Center"
        description="Review saved vocabulary and sentences with lightweight filters"
      />

      <div className="review-stats-strip" role="group" aria-label="复习统计">
        {reviewStatsItems.map((item) => (
          <div key={item.label} className="review-stats-strip-item">
            <div className="review-stats-strip-value">{item.value}</div>
            <div className="review-stats-strip-label">{item.label}</div>
          </div>
        ))}
      </div>

      <FilterBar className="filter-bar--subtle">
        <div>
          <label className="form-label">Content</label>
          <select
            value={contentFilter}
            onChange={(event) => {
              setContentFilter(event.target.value as ContentFilter);
              resetReviewProgress();
            }}
            className="form-control"
          >
            <option value="all">All</option>
            <option value="vocabulary">Vocabulary</option>
            <option value="sentences">Sentences</option>
          </select>
        </div>
        <div>
          <label className="form-label">Status</label>
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as StatusFilter);
              resetReviewProgress();
            }}
            className="form-control"
          >
            <option value="all">All</option>
            <option value="learning">Learning</option>
            <option value="mastered">Mastered</option>
            <option value="unknown">Unknown / Needs Review</option>
            <option value="today">Today</option>
          </select>
        </div>
        <div>
          <label className="form-label">Sort</label>
          <select
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value as SortOption);
              resetReviewProgress();
            }}
            className="form-control"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="learning_first">Learning first</option>
            <option value="mastered_first">Mastered first</option>
          </select>
        </div>
      </FilterBar>

      {showVocabulary && (
        <section className="review-card-shell">
          {currentWord ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200/50 pb-4 dark:border-white/10">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Vocabulary</p>
                  <h3 className="mt-2 break-words text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50">{currentWord.word}</h3>
                  {currentWordLocalData?.lemma && currentWordLocalData.lemma !== currentWord.word.toLowerCase() ? (
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">lemma: {currentWordLocalData.lemma}</p>
                  ) : null}
                </div>
                <span
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(normalizeStatus(currentWord.status))}`}
                >
                  {normalizeStatus(currentWord.status)}
                </span>
              </div>

              {showWordAnswer ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">中文释义</p>
                      <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
                        {currentWordLocalData?.meaningCn || currentWord.definition || '未记录'}
                      </p>
                    </div>
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">英文释义</p>
                      <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
                        {currentWordLocalData?.meaningEn || '未记录'}
                      </p>
                    </div>
                  </div>

                  <div className="tool-section-muted">
                    <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">来源句子</p>
                    <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
                      {currentWord.sourceText ?? currentWord.examples[0] ?? '未记录'}
                    </p>
                  </div>

                  {getWordAiContent(currentWord) && (
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">AI 语境解释</p>
                      <MarkdownContent content={getWordAiContent(currentWord)} />
                    </div>
                  )}

                  {(currentWordLocalData?.collocations.length || currentWordLocalData?.examples.length) ? (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      {currentWordLocalData?.collocations.length ? (
                        <div className="tool-section-muted">
                          <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">搭配</p>
                          <div className="flex flex-wrap gap-2">
                            {currentWordLocalData.collocations.map((collocation) => <span key={collocation} className="status-chip">{collocation}</span>)}
                          </div>
                        </div>
                      ) : null}
                      {currentWordLocalData?.examples.length ? (
                        <div className="tool-section-muted">
                          <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">例句</p>
                          <ul className="space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                            {currentWordLocalData.examples.map((example) => <li key={example}>{example}</li>)}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {!getWordAiContent(currentWord) && (
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">AI 语境解释</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">暂无 AI 语境解释。</p>
                    </div>
                  )}

                  {currentWordLocalData?.synonyms.length ? (
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">同义词</p>
                      <div className="flex flex-wrap gap-2">
                        {currentWordLocalData.synonyms.map((synonym) => <span key={synonym} className="status-chip">{synonym}</span>)}
                      </div>
                    </div>
                  ) : null}

                  <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <p><span className="font-medium">来源文章：</span>{currentWord.sourceArticleTitle ?? (currentWord.articleId ? articleTitleById.get(currentWord.articleId) ?? currentWord.articleId : '未记录')}</p>
                    <p><span className="font-medium">词性：</span>{currentWordLocalData?.partOfSpeech ?? '未记录'}</p>
                    <p><span className="font-medium">当前状态：</span>{normalizeStatus(currentWord.status)}</p>
                  </div>
                </div>
              ) : (
                <div className="review-flash-prompt">
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">先回忆释义与典型用法，再查看完整解析</p>
                  <button
                    type="button"
                    onClick={() => setShowWordAnswer(true)}
                    className="btn-accent mx-auto mt-5 block w-full max-w-xs rounded-xl py-3 text-sm font-semibold"
                  >
                    显示答案
                  </button>
                </div>
              )}

              <div className="review-action-row">
                <button type="button" onClick={() => updateWordStatus('mastered')} className="btn-success">
                  认识
                </button>
                <button type="button" onClick={() => updateWordStatus('needs_review')} className="btn-secondary">
                  不认识
                </button>
                <button type="button" onClick={handleNextWord} className="btn-primary">
                  下一个
                </button>
              </div>
            </div>
          ) : (
            <div className="empty-state border-0 bg-transparent p-8 shadow-none dark:bg-transparent">
              <p className="mb-4 text-lg">没有符合条件的生词。</p>
              <Link to="/reader" className="font-medium text-slate-900 hover:underline dark:text-slate-100">去 Reader 添加生词</Link>
            </div>
          )}
        </section>
      )}

      {showSentences && (
        <section className="review-card-shell">
          {currentSentence ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200/50 pb-4 dark:border-white/10">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Sentence</p>
                  <p className="mt-3 text-xl font-semibold leading-8 text-slate-900 dark:text-slate-50">{currentSentence.sentence}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(normalizeStatus(currentSentence.status))}`}
                >
                  {normalizeStatus(currentSentence.status)}
                </span>
              </div>

              {showSentenceAnalysis ? (
                <div className="space-y-4">
                  {currentSentence.translation && (
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">翻译</p>
                      <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">{currentSentence.translation}</p>
                    </div>
                  )}
                  <AnalysisWorkspace analysis={currentSentence.analysis ?? '暂无 AI 精读分析'} />
                  <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <p><span className="font-medium">来源文章：</span>{currentSentence.sourceArticleTitle}</p>
                    {(currentSentence.analysisGeneratedAt || currentSentence.analysisDetailLevel || currentSentence.analysisModel || currentSentence.analysisProvider) && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {currentSentence.analysisGeneratedAt ? `Generated: ${new Date(currentSentence.analysisGeneratedAt).toLocaleString('zh-CN')}` : ''}
                        {currentSentence.analysisDetailLevel ? ` · Mode: ${currentSentence.analysisDetailLevel}` : ''}
                        {currentSentence.analysisModel || currentSentence.analysisProvider ? ` · Model: ${[currentSentence.analysisProvider, currentSentence.analysisModel].filter(Boolean).join(' / ')}` : ''}
                      </p>
                    )}
                    <p><span className="font-medium">当前状态：</span>{normalizeStatus(currentSentence.status)}</p>
                  </div>
                </div>
              ) : (
                <div className="review-flash-prompt">
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">先尝试自行理解句意与结构，再展开 AI 精读</p>
                  <button
                    type="button"
                    onClick={() => setShowSentenceAnalysis(true)}
                    className="btn-accent mx-auto mt-5 block w-full max-w-xs rounded-xl py-3 text-sm font-semibold"
                  >
                    显示分析
                  </button>
                </div>
              )}

              <div className="review-action-row">
                <button type="button" onClick={() => updateSentenceStatus('mastered')} className="btn-success">
                  已掌握
                </button>
                <button type="button" onClick={() => updateSentenceStatus('learning')} className="btn-secondary">
                  继续学习
                </button>
                <button type="button" onClick={handleNextSentence} className="btn-primary">
                  下一个
                </button>
              </div>
            </div>
          ) : (
            <div className="empty-state border-0 bg-transparent p-8 shadow-none dark:bg-transparent">
              <p className="mb-4 text-lg">没有符合条件的句子。</p>
              <Link to="/reader" className="font-medium text-slate-900 hover:underline dark:text-slate-100">去 Reader 保存句子</Link>
            </div>
          )}
        </section>
      )}
    </PageShell>
  );
}
