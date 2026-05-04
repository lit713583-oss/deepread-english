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
    return 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200';
  }

  if (status === 'learning') {
    return 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200';
  }

  return 'bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-200';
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
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            🎯 Review Center
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Review saved vocabulary and sentences in one focused place
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {vocabulary.length}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">
              生词数量
            </div>
          </div>
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
              {sentenceNotes.length}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">
              句子数量
            </div>
          </div>
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="text-3xl font-bold text-green-600 dark:text-green-400">
              {totalReviewCount}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">
              今日可复习数量
            </div>
          </div>
        </section>

        <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-2 flex gap-2">
          <button
            type="button"
            onClick={() => handleModeChange('vocabulary')}
            className={`flex-1 px-4 py-2 rounded font-medium transition-colors ${
              mode === 'vocabulary'
                ? 'bg-blue-600 dark:bg-blue-500 text-white'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
            }`}
          >
            生词复习
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('sentences')}
            className={`flex-1 px-4 py-2 rounded font-medium transition-colors ${
              mode === 'sentences'
                ? 'bg-blue-600 dark:bg-blue-500 text-white'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
            }`}
          >
            句子复习
          </button>
        </div>

        {mode === 'vocabulary' && (
          <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            {currentWord ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">
                      Word / Phrase
                    </p>
                    <h3 className="text-3xl font-bold text-gray-900 dark:text-white">
                      {currentWord.word}
                    </h3>
                  </div>
                  <span className={`px-3 py-1 rounded text-xs font-medium ${getStatusClass(currentWord.status ?? 'new')}`}>
                    {currentWord.status ?? 'new'}
                  </span>
                </div>

                {showWordAnswer ? (
                  <div className="space-y-3 bg-gray-50 dark:bg-gray-600 rounded-lg p-4">
                    <p className="text-gray-700 dark:text-gray-200">
                      <span className="font-medium">释义/状态：</span>
                      {currentWord.definition} / {currentWord.status ?? 'new'}
                    </p>
                    <p className="text-gray-700 dark:text-gray-200">
                      <span className="font-medium">来源文章：</span>
                      {currentWord.articleId ? articleTitleById.get(currentWord.articleId) ?? currentWord.articleId : '未记录'}
                    </p>
                    <p className="text-gray-700 dark:text-gray-200">
                      <span className="font-medium">来源句子：</span>
                      {currentWord.sourceText ?? currentWord.examples[0] ?? '未记录'}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowWordAnswer(true)}
                    className="w-full px-4 py-3 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors font-medium"
                  >
                    显示答案
                  </button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => updateWordStatus('mastered')}
                    className="px-4 py-3 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded hover:bg-green-200 dark:hover:bg-green-800 transition-colors font-medium"
                  >
                    认识
                  </button>
                  <button
                    type="button"
                    onClick={() => updateWordStatus('learning')}
                    className="px-4 py-3 bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300 rounded hover:bg-yellow-200 dark:hover:bg-yellow-800 transition-colors font-medium"
                  >
                    不认识
                  </button>
                  <button
                    type="button"
                    onClick={handleNextWord}
                    className="px-4 py-3 bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors font-medium"
                  >
                    下一个
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400 text-lg mb-4">
                  还没有可复习的生词。
                </p>
                <Link to="/reader" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
                  去 Reader 添加生词
                </Link>
              </div>
            )}
          </section>
        )}

        {mode === 'sentences' && (
          <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            {currentSentence ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">
                      Sentence
                    </p>
                    <p className="text-2xl leading-relaxed font-semibold text-gray-900 dark:text-white">
                      {currentSentence.sentence}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded text-xs font-medium ${getStatusClass(currentSentence.status)}`}>
                    {currentSentence.status}
                  </span>
                </div>

                {showSentenceAnalysis ? (
                  <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-600 rounded-lg p-4">
                    <MarkdownContent content={currentSentence.analysis ?? '暂无 AI 精读分析'} />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSentenceAnalysis(true)}
                    className="w-full px-4 py-3 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors font-medium"
                  >
                    显示分析
                  </button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => updateSentenceStatus('mastered')}
                    className="px-4 py-3 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded hover:bg-green-200 dark:hover:bg-green-800 transition-colors font-medium"
                  >
                    已掌握
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSentenceStatus('learning')}
                    className="px-4 py-3 bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300 rounded hover:bg-yellow-200 dark:hover:bg-yellow-800 transition-colors font-medium"
                  >
                    继续学习
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSentence}
                    className="px-4 py-3 bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors font-medium"
                  >
                    下一个
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400 text-lg mb-4">
                  还没有可复习的句子。
                </p>
                <Link to="/reader" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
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
