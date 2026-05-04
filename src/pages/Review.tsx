import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { MarkdownContent } from '../components/MarkdownContent';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import type { SentenceNote, WordEntry } from '../types';

type ReviewMode = 'vocabulary' | 'sentences';

function getNextIndex(currentIndex: number, total: number): number {
  if (total === 0) {
    return 0;
  }

  return (currentIndex + 1) % total;
}

function getStatusClass(status: WordEntry['status'] | SentenceNote['status']): string {
  if (status === 'mastered') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300';
  }

  if (status === 'learning') {
    return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300';
  }

  return 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300';
}

export function Review() {
  const [mode, setMode] = useState<ReviewMode>('vocabulary');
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

  const currentWord = vocabulary[wordIndex] ?? null;
  const currentSentence = sentenceNotes[sentenceIndex] ?? null;
  const totalReviewCount = vocabulary.length + sentenceNotes.length;

  const handleModeChange = (nextMode: ReviewMode) => {
    setMode(nextMode);
    setShowWordAnswer(false);
    setShowSentenceAnalysis(false);
  };

  const handleNextWord = () => {
    setWordIndex((currentIndex) => getNextIndex(currentIndex, vocabulary.length));
    setShowWordAnswer(false);
  };

  const handleNextSentence = () => {
    setSentenceIndex((currentIndex) => getNextIndex(currentIndex, sentenceNotes.length));
    setShowSentenceAnalysis(false);
  };

  const updateWordStatus = (status: NonNullable<WordEntry['status']>) => {
    if (!currentWord) {
      return;
    }

    const nextVocabulary = vocabulary.map((word) =>
      word.id === currentWord.id ? { ...word, status } : word,
    );

    storage.saveVocabulary(nextVocabulary);
    setVocabulary(nextVocabulary);
  };

  const updateSentenceStatus = (status: SentenceNote['status']) => {
    if (!currentSentence) {
      return;
    }

    const nextSentenceNotes = sentenceNotes.map((note) =>
      note.id === currentSentence.id ? { ...note, status } : note,
    );

    storage.saveSentenceNotes(nextSentenceNotes);
    setSentenceNotes(nextSentenceNotes);
  };

  return (
    <div className="page-shell">
      <div className="space-y-6">
        <div>
          <p className="page-kicker">Focused practice</p>
          <h2 className="page-title mt-2">
            Review Center
          </h2>
          <p className="page-description">
            Review saved vocabulary and sentences in one focused place
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="surface-card">
            <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
              {vocabulary.length}
            </div>
            <div className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              生词数量
            </div>
          </div>
          <div className="surface-card">
            <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
              {sentenceNotes.length}
            </div>
            <div className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              句子数量
            </div>
          </div>
          <div className="surface-card">
            <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
              {totalReviewCount}
            </div>
            <div className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              今日可复习数量
            </div>
          </div>
        </section>

        <div className="surface-card-compact flex gap-2 p-2">
          <button
            type="button"
            onClick={() => handleModeChange('vocabulary')}
            className={`flex-1 px-4 py-2 rounded font-medium transition-colors ${
              mode === 'vocabulary'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.07]'
            }`}
          >
            生词复习
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('sentences')}
            className={`flex-1 px-4 py-2 rounded font-medium transition-colors ${
              mode === 'sentences'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.07]'
            }`}
          >
            句子复习
          </button>
        </div>

        {mode === 'vocabulary' && (
          <section className="surface-card">
            {currentWord ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      Word / Phrase
                    </p>
                    <h3 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                      {currentWord.word}
                    </h3>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-medium ${getStatusClass(currentWord.status ?? 'new')}`}>
                    {currentWord.status ?? 'new'}
                  </span>
                </div>

                {showWordAnswer ? (
                  <div className="tool-section-muted space-y-3">
                    <p className="text-slate-700 dark:text-slate-200">
                      <span className="font-medium">释义/状态：</span>
                      {currentWord.definition} / {currentWord.status ?? 'new'}
                    </p>
                    <p className="text-slate-700 dark:text-slate-200">
                      <span className="font-medium">来源文章：</span>
                      {currentWord.articleId ? articleTitleById.get(currentWord.articleId) ?? currentWord.articleId : '未记录'}
                    </p>
                    <p className="text-slate-700 dark:text-slate-200">
                      <span className="font-medium">来源句子：</span>
                      {currentWord.sourceText ?? currentWord.examples[0] ?? '未记录'}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowWordAnswer(true)}
                    className="btn-accent w-full py-3"
                  >
                    显示答案
                  </button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => updateWordStatus('mastered')}
                    className="btn-success py-3"
                  >
                    认识
                  </button>
                  <button
                    type="button"
                    onClick={() => updateWordStatus('learning')}
                    className="btn-secondary py-3"
                  >
                    不认识
                  </button>
                  <button
                    type="button"
                    onClick={handleNextWord}
                    className="btn-primary py-3"
                  >
                    下一个
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-slate-500 dark:text-slate-400 text-lg mb-4">
                  还没有可复习的生词。
                </p>
                <Link to="/reader" className="font-medium text-slate-900 hover:underline dark:text-slate-100">
                  去 Reader 添加生词
                </Link>
              </div>
            )}
          </section>
        )}

        {mode === 'sentences' && (
          <section className="surface-card">
            {currentSentence ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      Sentence
                    </p>
                    <p className="text-2xl leading-9 font-semibold text-slate-900 dark:text-slate-50">
                      {currentSentence.sentence}
                    </p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-medium ${getStatusClass(currentSentence.status)}`}>
                    {currentSentence.status}
                  </span>
                </div>

                {showSentenceAnalysis ? (
                  <div className="tool-section-muted">
                    <MarkdownContent content={currentSentence.analysis ?? '暂无 AI 精读分析'} />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSentenceAnalysis(true)}
                    className="btn-accent w-full py-3"
                  >
                    显示分析
                  </button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => updateSentenceStatus('mastered')}
                    className="btn-success py-3"
                  >
                    已掌握
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSentenceStatus('learning')}
                    className="btn-secondary py-3"
                  >
                    继续学习
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSentence}
                    className="btn-primary py-3"
                  >
                    下一个
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-slate-500 dark:text-slate-400 text-lg mb-4">
                  还没有可复习的句子。
                </p>
                <Link to="/reader" className="font-medium text-slate-900 hover:underline dark:text-slate-100">
                  去 Reader 保存句子
                </Link>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

