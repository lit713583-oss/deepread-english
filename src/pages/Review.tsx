import { Link } from 'react-router-dom';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnalysisWorkspace } from '../components/AnalysisCards';
import { MarkdownContent } from '../components/MarkdownContent';
import { Button } from '../components/Button';
import { FilterBar, PageHeader, PageShell, SectionPill } from '../components/PageLayout';
import { SelectControl } from '../components/SelectControl';
import { lookupLocalTermDetailed } from '../lib/localDictionary';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import type { SentenceNote, WordEntry } from '../types';

type ContentFilter = 'all' | 'vocabulary' | 'sentences';
type StatusFilter = 'all' | 'learning' | 'mastered' | 'unknown' | 'today';
type SortOption = 'newest' | 'oldest' | 'learning_first' | 'mastered_first';
type ReviewMode = 'lightweight' | 'deep';
type ReviewStatus = NonNullable<WordEntry['status'] | SentenceNote['status']>;
type Reviewable = Pick<WordEntry | SentenceNote, 'lastReviewedAt' | 'nextReviewAt' | 'reviewCount' | 'reviewStreak' | 'status'>;

const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30, 60];

const contentFilterOptions: Array<{ value: ContentFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'vocabulary', label: 'Vocabulary' },
  { value: 'sentences', label: 'Sentences' },
];

const statusFilterOptions: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'learning', label: 'Learning' },
  { value: 'mastered', label: 'Mastered' },
  { value: 'unknown', label: 'Unknown / Needs Review' },
  { value: 'today', label: 'Due today' },
];

const sortOptions: Array<{ value: SortOption; label: string }> = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'learning_first', label: 'Learning first' },
  { value: 'mastered_first', label: 'Mastered first' },
];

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

function getEndOfToday(): number {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return end.getTime();
}

function isDueToday(item: Reviewable): boolean {
  const status = normalizeStatus(item.status);
  if (status === 'ignored') {
    return false;
  }

  const dueTime = item.nextReviewAt ? new Date(item.nextReviewAt).getTime() : 0;
  if (Number.isNaN(dueTime)) {
    return status !== 'mastered';
  }

  if (dueTime === 0) {
    return status !== 'mastered';
  }

  return dueTime <= getEndOfToday();
}

function getReviewPatch<T extends Reviewable>(item: T, result: 'known' | 'unknown'): Pick<T, 'lastReviewedAt' | 'nextReviewAt' | 'reviewCount' | 'reviewStreak' | 'status'> {
  const now = new Date();
  const reviewCount = Math.max(0, item.reviewCount ?? 0) + 1;
  const reviewStreak = result === 'known' ? Math.max(0, item.reviewStreak ?? 0) + 1 : 0;
  const intervalDays = result === 'known' ? REVIEW_INTERVAL_DAYS[Math.min(reviewStreak - 1, REVIEW_INTERVAL_DAYS.length - 1)] : 1;
  const nextReview = new Date(now);
  nextReview.setDate(nextReview.getDate() + intervalDays);

  return {
    lastReviewedAt: now.toISOString(),
    nextReviewAt: nextReview.toISOString(),
    reviewCount,
    reviewStreak,
    status: result === 'known' ? 'mastered' : 'needs_review',
  } as Pick<T, 'lastReviewedAt' | 'nextReviewAt' | 'reviewCount' | 'reviewStreak' | 'status'>;
}

function formatReviewDate(value?: string): string {
  if (!value) {
    return '未安排';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '未安排';
  }

  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
}

function matchesStatus(item: Reviewable, filter: StatusFilter): boolean {
  const status = normalizeStatus(item.status);
  if (filter === 'all') {
    return true;
  }

  if (filter === 'today') {
    return isDueToday(item);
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
    phonetic: word.phonetic ?? word.ipa ?? word.pronunciation ?? entry?.phonetic ?? entry?.ipa,
    partOfSpeech: word.partOfSpeech ?? entry?.partOfSpeech,
    meaningCn: word.meaningCn ?? entry?.meaningCn ?? word.definition,
    meaningEn: word.meaningEn ?? entry?.meaningEn,
    collocations: word.collocations ?? entry?.collocations ?? [],
    examples: word.examples.length ? word.examples : entry?.examples ?? [],
    synonyms: word.synonyms ?? entry?.synonyms ?? [],
    ieltsReplacements: word.ieltsReplacements ?? entry?.ieltsReplacements ?? [],
    source: word.dictionarySource ?? entry?.source,
    attribution: word.dictionaryAttribution ?? entry?.attribution,
  };
}

function getWordLocalMarkdownBundle(word: WordEntry) {
  const local = getWordLocalData(word);
  const parts: string[] = [];
  if (local.collocations.length) {
    parts.push(`### 搭配\n\n${local.collocations.map((c) => `- ${c}`).join('\n')}`);
  }
  if (local.examples.length) {
    parts.push(`### 例句\n\n${local.examples.map((e) => `- ${e}`).join('\n')}`);
  }
  if (local.synonyms.length) {
    parts.push(`### 同义词\n\n${local.synonyms.map((s) => `- ${s}`).join('\n')}`);
  }
  if (local.ieltsReplacements.length) {
    parts.push(`### 雅思替换\n\n${local.ieltsReplacements.map((s) => `- ${s}`).join('\n')}`);
  }
  return parts.join('\n\n');
}

type WrongEntry = { kind: 'word' | 'sentence'; id: string; label: string };

export function Review() {
  const [contentFilter, setContentFilter] = useState<ContentFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [reviewMode, setReviewMode] = useState<ReviewMode>('lightweight');
  const [vocabulary, setVocabulary] = useState<WordEntry[]>(() => storage.getVocabulary());
  const [sentenceNotes, setSentenceNotes] = useState<SentenceNote[]>(() => storage.getSentenceNotes());
  const [wordIndex, setWordIndex] = useState(0);
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [showWordAnswer, setShowWordAnswer] = useState(false);
  const [showSentenceAnalysis, setShowSentenceAnalysis] = useState(false);
  const [answeredThisCard, setAnsweredThisCard] = useState(false);
  const [sessionSeen, setSessionSeen] = useState(0);
  const [sessionKnown, setSessionKnown] = useState(0);
  const [sessionUnknown, setSessionUnknown] = useState(0);
  const [, setSessionSkip] = useState(0);
  const [wrongEntries, setWrongEntries] = useState<WrongEntry[]>([]);
  const [onlyWrongMode, setOnlyWrongMode] = useState(false);
  const [roundHint, setRoundHint] = useState('');

  const wordAnswerAnchorRef = useRef<HTMLDivElement | null>(null);
  const sentenceAnswerAnchorRef = useRef<HTMLDivElement | null>(null);

  const articleTitleById = useMemo(() => {
    const articles = storage.initializeArticles(mockDocuments);
    return new Map(articles.map((article) => [article.id, article.title]));
  }, []);

  const filteredVocabulary = useMemo(() => {
    return sortVocabulary(
      vocabulary.filter((word) => matchesStatus(word, statusFilter)),
      sortBy,
    );
  }, [sortBy, statusFilter, vocabulary]);

  const filteredSentences = useMemo(() => {
    return sortSentences(
      sentenceNotes.filter((note) => matchesStatus(note, statusFilter)),
      sortBy,
    );
  }, [sentenceNotes, sortBy, statusFilter]);

  const resetSessionRecap = () => {
    setSessionSeen(0);
    setSessionKnown(0);
    setSessionUnknown(0);
    setSessionSkip(0);
    setWrongEntries([]);
    setOnlyWrongMode(false);
    setAnsweredThisCard(false);
    setRoundHint('');
  };

  const resetReviewProgress = () => {
    setWordIndex(0);
    setSentenceIndex(0);
    setShowWordAnswer(false);
    setShowSentenceAnalysis(false);
    resetSessionRecap();
  };

  const wrongWordIdSet = useMemo(() => new Set(wrongEntries.filter((e) => e.kind === 'word').map((e) => e.id)), [wrongEntries]);
  const wrongSentenceIdSet = useMemo(
    () => new Set(wrongEntries.filter((e) => e.kind === 'sentence').map((e) => e.id)),
    [wrongEntries],
  );

  const displayVocabulary = useMemo(() => {
    if (!onlyWrongMode) {
      return filteredVocabulary;
    }
    return filteredVocabulary.filter((w) => wrongWordIdSet.has(w.id));
  }, [filteredVocabulary, onlyWrongMode, wrongWordIdSet]);

  const displaySentences = useMemo(() => {
    if (!onlyWrongMode) {
      return filteredSentences;
    }
    return filteredSentences.filter((n) => wrongSentenceIdSet.has(n.id));
  }, [filteredSentences, onlyWrongMode, wrongSentenceIdSet]);

  const safeWordIndex = displayVocabulary.length > 0 ? Math.min(wordIndex, displayVocabulary.length - 1) : 0;
  const safeSentenceIndex = displaySentences.length > 0 ? Math.min(sentenceIndex, displaySentences.length - 1) : 0;
  const currentWord = displayVocabulary[safeWordIndex] ?? null;
  const currentSentence = displaySentences[safeSentenceIndex] ?? null;
  const currentWordLocalData = currentWord ? getWordLocalData(currentWord) : null;
  const learningCount =
    vocabulary.filter((word) => normalizeStatus(word.status) === 'learning' || normalizeStatus(word.status) === 'needs_review').length +
    sentenceNotes.filter((note) => normalizeStatus(note.status) === 'learning' || normalizeStatus(note.status) === 'needs_review').length;
  const masteredCount =
    vocabulary.filter((word) => normalizeStatus(word.status) === 'mastered').length +
    sentenceNotes.filter((note) => normalizeStatus(note.status) === 'mastered').length;
  const dueTodayCount = vocabulary.filter(isDueToday).length + sentenceNotes.filter(isDueToday).length;

  const handleNextWord = () => {
    setSessionSeen((s) => s + 1);
    if (!answeredThisCard) {
      setSessionSkip((s) => s + 1);
    }
    setAnsweredThisCard(false);
    setWordIndex((currentIndex) => {
      const len = displayVocabulary.length;
      if (len > 0 && currentIndex >= len - 1) {
        setRoundHint('本轮生词列表已走完一遍，可查看下方统计或切换「只复习不认识」。');
      }
      return getNextIndex(Math.min(currentIndex, Math.max(len - 1, 0)), len);
    });
    setShowWordAnswer(false);
  };

  const handleNextSentence = () => {
    setSessionSeen((s) => s + 1);
    if (!answeredThisCard) {
      setSessionSkip((s) => s + 1);
    }
    setAnsweredThisCard(false);
    setSentenceIndex((currentIndex) => {
      const len = displaySentences.length;
      if (len > 0 && currentIndex >= len - 1) {
        setRoundHint('本轮句子列表已走完一遍，可查看下方统计或切换「只复习不认识」。');
      }
      return getNextIndex(Math.min(currentIndex, Math.max(len - 1, 0)), len);
    });
    setShowSentenceAnalysis(false);
  };

  const advanceWordAfterReview = (updatedWord: WordEntry, markedWrong: boolean) => {
    const len = displayVocabulary.length;
    const willRemainVisible = matchesStatus(updatedWord, statusFilter) && (!onlyWrongMode || markedWrong || wrongWordIdSet.has(updatedWord.id));
    if (len > 0 && safeWordIndex >= len - 1) {
      setRoundHint('本轮生词列表已走完一遍，可查看下方统计或切换「只复习不认识」。');
    }
    setWordIndex(willRemainVisible ? getNextIndex(safeWordIndex, len) : safeWordIndex);
    setShowWordAnswer(false);
    setAnsweredThisCard(false);
  };

  const advanceSentenceAfterReview = (updatedSentence: SentenceNote, markedWrong: boolean) => {
    const len = displaySentences.length;
    const willRemainVisible =
      matchesStatus(updatedSentence, statusFilter) && (!onlyWrongMode || markedWrong || wrongSentenceIdSet.has(updatedSentence.id));
    if (len > 0 && safeSentenceIndex >= len - 1) {
      setRoundHint('本轮句子列表已走完一遍，可查看下方统计或切换「只复习不认识」。');
    }
    setSentenceIndex(willRemainVisible ? getNextIndex(safeSentenceIndex, len) : safeSentenceIndex);
    setShowSentenceAnalysis(false);
    setAnsweredThisCard(false);
  };

  const handleWordKnow = () => {
    if (!currentWord || answeredThisCard) {
      return;
    }
    setSessionKnown((n) => n + 1);
    setSessionSeen((s) => s + 1);
    const updatedWord = updateWordReview('known');
    if (updatedWord) {
      advanceWordAfterReview(updatedWord, false);
    }
  };

  const handleWordUnknow = () => {
    if (!currentWord || answeredThisCard) {
      return;
    }
    setSessionUnknown((n) => n + 1);
    setWrongEntries((prev) =>
      prev.some((e) => e.id === currentWord.id)
        ? prev
        : [...prev, { kind: 'word', id: currentWord.id, label: currentWord.word }],
    );
    setSessionSeen((s) => s + 1);
    const updatedWord = updateWordReview('unknown');
    if (updatedWord) {
      advanceWordAfterReview(updatedWord, true);
    }
  };

  const handleSentenceKnow = () => {
    if (!currentSentence || answeredThisCard) {
      return;
    }
    setSessionKnown((n) => n + 1);
    setSessionSeen((s) => s + 1);
    const updatedSentence = updateSentenceReview('known');
    if (updatedSentence) {
      advanceSentenceAfterReview(updatedSentence, false);
    }
  };

  const handleSentenceUnknow = () => {
    if (!currentSentence || answeredThisCard) {
      return;
    }
    setSessionUnknown((n) => n + 1);
    const label = currentSentence.sentence.length > 96 ? `${currentSentence.sentence.slice(0, 96)}…` : currentSentence.sentence;
    setWrongEntries((prev) =>
      prev.some((e) => e.id === currentSentence.id)
        ? prev
        : [...prev, { kind: 'sentence', id: currentSentence.id, label }],
    );
    setSessionSeen((s) => s + 1);
    const updatedSentence = updateSentenceReview('unknown');
    if (updatedSentence) {
      advanceSentenceAfterReview(updatedSentence, true);
    }
  };

  const updateWordReview = (result: 'known' | 'unknown'): WordEntry | null => {
    if (!currentWord) {
      return null;
    }

    let updatedWord: WordEntry | null = null;
    const nextVocabulary = vocabulary.map((word) => {
      if (word.id !== currentWord.id) {
        return word;
      }
      updatedWord = { ...word, ...getReviewPatch(word, result) };
      return updatedWord;
    });
    storage.saveVocabulary(nextVocabulary);
    setVocabulary(nextVocabulary);
    return updatedWord;
  };

  const updateSentenceReview = (result: 'known' | 'unknown'): SentenceNote | null => {
    if (!currentSentence) {
      return null;
    }

    let updatedSentence: SentenceNote | null = null;
    const nextSentenceNotes = sentenceNotes.map((note) => {
      if (note.id !== currentSentence.id) {
        return note;
      }
      updatedSentence = { ...note, ...getReviewPatch(note, result) };
      return updatedSentence;
    });
    storage.saveSentenceNotes(nextSentenceNotes);
    setSentenceNotes(nextSentenceNotes);
    return updatedSentence;
  };

  const showVocabulary = contentFilter === 'all' || contentFilter === 'vocabulary';
  const showSentences = contentFilter === 'all' || contentFilter === 'sentences';
  const isDeepMode = reviewMode === 'deep';

  const reviewStatsItems = useMemo(
    () => [
      { value: vocabulary.length, label: '生词' },
      { value: sentenceNotes.length, label: '句子' },
      { value: dueTodayCount, label: '今日到期' },
      { value: learningCount, label: '待巩固' },
      { value: masteredCount, label: '已掌握' },
      { value: vocabulary.length + sentenceNotes.length, label: '合计条目' },
    ],
    [dueTodayCount, learningCount, masteredCount, sentenceNotes.length, vocabulary.length],
  );


  const graded = sessionKnown + sessionUnknown;
  const accuracyPct = graded > 0 ? Math.round((100 * sessionKnown) / graded) : null;

  useLayoutEffect(() => {
    if (!showWordAnswer) {
      return;
    }
    wordAnswerAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [showWordAnswer, currentWord?.id]);

  useLayoutEffect(() => {
    if (!showSentenceAnalysis) {
      return;
    }
    sentenceAnswerAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [showSentenceAnalysis, currentSentence?.id]);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Focused practice"
        title="Review Center"
        description={reviewMode === 'deep' ? 'Deep study mode with richer context for words and sentences' : 'Fast practice mode for saved vocabulary and sentences'}
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={reviewMode === 'lightweight' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setReviewMode('lightweight')}
            >
              轻量模式
            </Button>
            <Button
              type="button"
              variant={reviewMode === 'deep' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setReviewMode('deep')}
            >
              深度模式
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setOnlyWrongMode((v) => !v);
                setWordIndex(0);
                setSentenceIndex(0);
                setRoundHint('');
              }}
            >
              {onlyWrongMode ? '显示全部' : '只复习不认识'}
            </Button>
            <Button
              type="button"
              variant="soft"
              size="sm"
              onClick={() => {
                resetSessionRecap();
                setWordIndex(0);
                setSentenceIndex(0);
                setShowWordAnswer(false);
                setShowSentenceAnalysis(false);
              }}
            >
              重置本轮
            </Button>
          </div>
        }
      />

      <section className="surface-card space-y-4" aria-label="复习统计与筛选">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionPill>复习统计</SectionPill>
          <div className="text-xs text-slate-500 dark:text-slate-400">当前轮次与筛选状态会影响下方内容</div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {reviewStatsItems.map((item) => (
            <div key={item.label} className="squircle rounded-2xl border border-slate-200/70 bg-white/75 px-3 py-3 text-center dark:border-white/10 dark:bg-white/[0.05]">
              <div className="text-lg font-semibold tabular-nums text-slate-950 dark:text-slate-50">{item.value}</div>
              <div className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">{item.label}</div>
            </div>
          ))}
        </div>
        <FilterBar className="filter-bar--subtle">
          <div>
            <label className="form-label">Content</label>
            <SelectControl
              value={contentFilter}
              onChange={(nextContentFilter) => {
                setContentFilter(nextContentFilter);
                resetReviewProgress();
              }}
              options={contentFilterOptions}
              ariaLabel="Review content filter"
            />
          </div>
          <div>
            <label className="form-label">Status</label>
            <SelectControl
              value={statusFilter}
              onChange={(nextStatusFilter) => {
                setStatusFilter(nextStatusFilter);
                resetReviewProgress();
              }}
              options={statusFilterOptions}
              ariaLabel="Review status filter"
            />
          </div>
          <div>
            <label className="form-label">Sort</label>
            <SelectControl
              value={sortBy}
              onChange={(nextSortBy) => {
                setSortBy(nextSortBy);
                resetReviewProgress();
              }}
              options={sortOptions}
              ariaLabel="Review sort order"
            />
          </div>
        </FilterBar>
        <p className="text-xs text-slate-500 dark:text-slate-400">{isDeepMode ? '深度模式会优先展示更多上下文与解析。' : '轻量模式会优先展示卡片提示与快速判断。'}</p>
        {accuracyPct !== null ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            本轮正确率（认识 / (认识+不认识)）：<span className="font-semibold text-slate-950 dark:text-slate-100">{accuracyPct}%</span>
          </p>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">点击「认识 / 不认识」后开始统计正确率；点「下一个」未作答会计入跳过。</p>
        )}
        {wrongEntries.length > 0 ? (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">本轮「不认识 / 继续学习」</p>
            <ul className="max-h-32 space-y-1 overflow-y-auto rounded-xl border border-slate-200/60 bg-slate-50/60 px-3 py-2 text-sm dark:border-white/10 dark:bg-white/[0.04]">
              {wrongEntries.slice(-20).map((entry) => (
                <li key={`${entry.kind}-${entry.id}`} className="flex gap-2 text-slate-700 dark:text-slate-200">
                  <span className="shrink-0 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {entry.kind === 'word' ? '词' : '句'}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {roundHint ? <p className="rounded-xl bg-sky-50/80 px-3 py-2 text-sm text-sky-900 dark:bg-sky-950/30 dark:text-sky-200">{roundHint}</p> : null}
        {sessionSeen > 2 && accuracyPct !== null && accuracyPct < 70 ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            建议：可开启「只复习不认识」巩固错题，或返回 <Link to="/reader" className="font-medium text-sky-700 underline dark:text-sky-300">Reader</Link> 继续积累语料。
          </p>
        ) : null}
      </section>

      {showVocabulary && (
        <section className="review-card-shell">
          {currentWord ? (
            <div className="space-y-5">
              {isDeepMode ? (
                <div className="rounded-2xl border border-sky-200/70 bg-sky-50/60 px-4 py-3 text-sm text-sky-900 dark:border-sky-900/40 dark:bg-sky-950/20 dark:text-sky-200">
                  深度模式：优先展示词典、上下文和来源信息，适合慢速精学。
                </div>
              ) : null}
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
                <div ref={wordAnswerAnchorRef} className="review-answer-panel space-y-4">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">中文释义</p>
                      <div className="max-w-none text-sm leading-relaxed">
                        <MarkdownContent content={currentWordLocalData?.meaningCn?.trim() || currentWord.definition?.trim() || '_未记录_'} />
                      </div>
                    </div>
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">英文释义</p>
                      <div className="max-w-none text-sm leading-relaxed">
                        <MarkdownContent content={currentWordLocalData?.meaningEn?.trim() || '_未记录_'} />
                      </div>
                    </div>
                  </div>

                  <div className="tool-section-muted">
                    <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">来源句子</p>
                    <div className="max-w-none text-sm leading-relaxed">
                      <MarkdownContent content={currentWord.sourceText?.trim() || currentWord.examples[0]?.trim() || '_未记录_'} />
                    </div>
                  </div>

                  {isDeepMode ? (
                    <>
                      <div className="grid grid-cols-1 gap-2 text-sm text-slate-700 dark:text-slate-300 sm:grid-cols-2">
                        <p><span className="font-medium">音标：</span>{currentWordLocalData?.phonetic ?? '未记录'}</p>
                        <p><span className="font-medium">词性：</span>{currentWordLocalData?.partOfSpeech ?? '未记录'}</p>
                      </div>

                      {getWordAiContent(currentWord) ? (
                        <div className="tool-section-muted">
                          <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">AI 语境解释</p>
                          <div className="max-w-none text-sm leading-relaxed">
                            <MarkdownContent content={getWordAiContent(currentWord)} />
                          </div>
                        </div>
                      ) : (
                        <div className="tool-section-muted">
                          <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">AI 语境解释</p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">暂无 AI 语境解释。</p>
                        </div>
                      )}

                      {getWordLocalMarkdownBundle(currentWord).trim() ? (
                        <details className="tool-section-muted">
                          <summary className="cursor-pointer text-sm font-medium text-slate-900 dark:text-slate-50">更多词典信息</summary>
                          <div className="mt-3 max-w-none text-sm leading-relaxed">
                            <MarkdownContent content={getWordLocalMarkdownBundle(currentWord)} />
                          </div>
                          {currentWordLocalData?.source || currentWordLocalData?.attribution ? (
                            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                              {[currentWordLocalData.source, currentWordLocalData.attribution].filter(Boolean).join(' · ')}
                            </p>
                          ) : null}
                        </details>
                      ) : null}
                    </>
                  ) : null}

                  <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <p><span className="font-medium">来源文章：</span>{currentWord.sourceArticleTitle ?? (currentWord.articleId ? articleTitleById.get(currentWord.articleId) ?? currentWord.articleId : '未记录')}</p>
                    <p><span className="font-medium">当前状态：</span>{normalizeStatus(currentWord.status)}</p>
                    <p>
                      <span className="font-medium">复习节奏：</span>
                      {currentWord.reviewCount ?? 0} 次复习 · 连续答对 {currentWord.reviewStreak ?? 0} 次 · 下次 {formatReviewDate(currentWord.nextReviewAt)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="review-flash-prompt">
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">先回忆释义与典型用法，再查看完整解析</p>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={() => setShowWordAnswer(true)}
                    className="mx-auto mt-5 block w-full max-w-xs"
                  >
                    显示答案
                  </Button>
                </div>
              )}

              <div className="review-action-row review-action-row--card">
                <Button type="button" variant="success" onClick={handleWordKnow} className="flex-1 justify-center">
                  认识，下一个
                </Button>
                <Button type="button" variant="secondary" onClick={handleWordUnknow} className="flex-1 justify-center">
                  不认识，下一个
                </Button>
                <Button type="button" variant="primary" onClick={handleNextWord} className="flex-1 justify-center">
                  下一个
                </Button>
              </div>
            </div>
          ) : (
            <div className="empty-state border-0 bg-transparent p-8 shadow-none dark:bg-transparent">
              <p className="mb-4 text-lg">
                {onlyWrongMode ? '本轮暂无标记为「不认识」的生词。可先复习或关闭「只复习不认识」。' : '没有符合条件的生词。'}
              </p>
              {!onlyWrongMode ? <Link to="/reader" className="font-medium text-slate-900 hover:underline dark:text-slate-100">去 Reader 添加生词</Link> : null}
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
                <div ref={sentenceAnswerAnchorRef} className="review-answer-panel space-y-4">
                  {currentSentence.translation ? (
                    <div className="tool-section-muted">
                      <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">翻译</p>
                      <div className="max-w-none text-sm leading-relaxed">
                        <MarkdownContent content={currentSentence.translation} />
                      </div>
                    </div>
                  ) : null}
                  <div className="tool-section-muted">
                    <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">AI 精读分析</p>
                    <div className="max-w-none text-sm leading-relaxed">
                      <AnalysisWorkspace analysis={currentSentence.analysis ?? '_暂无 AI 精读分析_'} />
                    </div>
                  </div>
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
                    <p>
                      <span className="font-medium">复习节奏：</span>
                      {currentSentence.reviewCount ?? 0} 次复习 · 连续答对 {currentSentence.reviewStreak ?? 0} 次 · 下次 {formatReviewDate(currentSentence.nextReviewAt)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="review-flash-prompt">
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">先尝试自行理解句意与结构，再展开 AI 精读</p>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={() => setShowSentenceAnalysis(true)}
                    className="mx-auto mt-5 block w-full max-w-xs"
                  >
                    显示分析
                  </Button>
                </div>
              )}

              <div className="review-action-row review-action-row--card">
                <Button type="button" variant="success" onClick={handleSentenceKnow} className="flex-1 justify-center">
                  已掌握，下一个
                </Button>
                <Button type="button" variant="secondary" onClick={handleSentenceUnknow} className="flex-1 justify-center">
                  继续学习，下一个
                </Button>
                <Button type="button" variant="primary" onClick={handleNextSentence} className="flex-1 justify-center">
                  下一个
                </Button>
              </div>
            </div>
          ) : (
            <div className="empty-state border-0 bg-transparent p-8 shadow-none dark:bg-transparent">
              <p className="mb-4 text-lg">
                {onlyWrongMode ? '本轮暂无标记为「继续学习」的句子。可先复习或关闭「只复习不认识」。' : '没有符合条件的句子。'}
              </p>
              {!onlyWrongMode ? <Link to="/reader" className="font-medium text-slate-900 hover:underline dark:text-slate-100">去 Reader 保存句子</Link> : null}
            </div>
          )}
        </section>
      )}
    </PageShell>
  );
}
