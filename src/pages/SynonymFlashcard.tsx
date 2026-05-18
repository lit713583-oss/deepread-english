import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import { storage } from '../lib/storage';
import { classifyStepwiseSection, parseStepwiseSynonymCards, type SynonymCard } from '../lib/stepwiseParsers';
import type { SentenceNote } from '../types';

type PracticeMode = 'flashcard' | 'quiz';

type QuizOption = {
  text: string;
  isCorrect: boolean;
};

type CardWithSource = SynonymCard & {
  sourceSentence: string;
  sourceArticleId: string;
  sourceArticleTitle: string;
};

function shuffleArray<T>(arr: T[]): T[] {
  const next = [...arr];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function generateQuizOptions(card: CardWithSource, allCards: CardWithSource[]): QuizOption[] {
  const correct = card.replacement;
  const distractors = allCards
    .filter((c) => c.replacement !== correct && c.replacement.trim() !== '')
    .map((c) => c.replacement);
  const uniqueDistractors = [...new Set(distractors)];
  const shuffled = shuffleArray(uniqueDistractors).slice(0, 3);
  while (shuffled.length < 3) {
    shuffled.push('—');
  }
  return shuffleArray([
    { text: correct, isCorrect: true },
    ...shuffled.map((d) => ({ text: d, isCorrect: false })),
  ]);
}

function extractSynonymCards(notes: SentenceNote[]): CardWithSource[] {
  const result: CardWithSource[] = [];

  for (const note of notes) {
    const md = note.stepwiseSections?.ieltsReadingFocusMarkdown;
    if (!md) continue;

    const sections = md.split(/^## /m).filter(Boolean);
    for (const section of sections) {
      const titleLine = section.split('\n')[0] ?? '';
      const kind = classifyStepwiseSection(titleLine);
      if (kind !== 'synonymReplacements') continue;

      const content = section.slice(section.indexOf('\n') + 1);
      const cards = parseStepwiseSynonymCards(content);
      if (!cards) continue;

      for (const c of cards) {
        result.push({
          ...c,
          sourceSentence: note.sentence,
          sourceArticleId: note.sourceArticleId,
          sourceArticleTitle: note.sourceArticleTitle,
        });
      }
    }
  }

  return result;
}

export function SynonymFlashcard() {
  const [searchParams] = useSearchParams();
  const articleId = searchParams.get('doc') ?? '';

  const allNotes = useMemo(() => storage.getSentenceNotes(), []);
  const allCards = useMemo(() => extractSynonymCards(allNotes), [allNotes]);

  const filteredCards = useMemo(() => {
    if (!articleId) return allCards;
    return allCards.filter((c) => c.sourceArticleId === articleId);
  }, [allCards, articleId]);

  const [mode, setMode] = useState<PracticeMode>('flashcard');
  const [resetKey, setResetKey] = useState(0);
  const shuffledCards = useMemo(() => shuffleArray(filteredCards), [filteredCards, resetKey]); // resetKey triggers reshuffle
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const cards = shuffledCards;

  const currentCard = cards[currentIndex] ?? null;
  const quizOptions = useMemo(() => {
    if (!currentCard || mode !== 'quiz') return [];
    return generateQuizOptions(currentCard, filteredCards.length > 3 ? filteredCards : allCards);
  }, [currentCard, mode, filteredCards, allCards]);

  const totalAnswered = correctCount + wrongCount;
  const accuracy = totalAnswered === 0 ? 100 : Math.round((correctCount / totalAnswered) * 100);

  const handleNext = useCallback(() => {
    if (currentIndex + 1 >= cards.length) {
      setIsFinished(true);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setIsFlipped(false);
    setSelectedOption(null);
  }, [currentIndex, cards.length]);

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleSelectOption = useCallback(
    (index: number) => {
      if (selectedOption !== null) return;
      setSelectedOption(index);
      const isCorrect = quizOptions[index]?.isCorrect ?? false;
      if (isCorrect) {
        setCorrectCount((prev) => prev + 1);
      } else {
        setWrongCount((prev) => prev + 1);
      }
    },
    [selectedOption, quizOptions],
  );

  const handleReset = useCallback(() => {
    setResetKey((k) => k + 1);
    setCurrentIndex(0);
    setIsFlipped(false);
    setSelectedOption(null);
    setCorrectCount(0);
    setWrongCount(0);
    setIsFinished(false);
  }, []);

  const handleShuffle = useCallback(() => {
    setResetKey((k) => k + 1);
    setCurrentIndex(0);
    setIsFlipped(false);
    setSelectedOption(null);
    setCorrectCount(0);
    setWrongCount(0);
    setIsFinished(false);
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (isFinished) return;
      if (mode === 'flashcard') {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (isFlipped) {
            handleNext();
          } else {
            handleFlip();
          }
        }
      } else {
        if (e.key === '1') handleSelectOption(0);
        else if (e.key === '2') handleSelectOption(1);
        else if (e.key === '3') handleSelectOption(2);
        else if (e.key === '4') handleSelectOption(3);
        else if ((e.key === 'Enter' || e.key === ' ') && selectedOption !== null) {
          e.preventDefault();
          handleNext();
        }
      }
    },
    [mode, isFlipped, isFinished, selectedOption, handleFlip, handleNext, handleSelectOption],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (cardRef.current) {
      cardRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [currentIndex]);

  if (filteredCards.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-86px)] items-center justify-center bg-stone-100 dark:bg-[#151718]">
        <div className="mx-auto max-w-[1120px] px-5 md:px-8">
          <div className="text-center">
            <Sparkles className="mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
            <h2 className="mb-2 text-xl font-semibold text-slate-900 dark:text-slate-50">
              No Synonym Cards Yet
            </h2>
            <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
              Run &quot;超深度分步精读&quot; on your articles first to generate synonym replacement data.
              The &quot;同义替换&quot; section will appear after step 3.
            </p>
            <Link
              to={articleId ? `/reader?doc=${articleId}` : '/reader'}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Reader
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-86px)] flex-col bg-stone-100 dark:bg-[#151718]">
      <div className="sticky top-0 z-10 border-b border-slate-200/70 bg-stone-50/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#191c1f]/80">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-5 py-3 md:px-8">
          <div className="flex items-center gap-3">
            <Link
              to={articleId ? `/reader?doc=${articleId}` : '/reader'}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-200"
              title="Back to Reader"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Synonym Flashcards
                </h1>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {filteredCards.length} synonym pairs from {new Set(filteredCards.map((c) => c.sourceArticleId)).size} article(s)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-white/5">
              <button
                type="button"
                onClick={() => { setMode('flashcard'); handleReset(); }}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  mode === 'flashcard'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Flashcard
              </button>
              <button
                type="button"
                onClick={() => { setMode('quiz'); handleReset(); }}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  mode === 'quiz'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Quiz
              </button>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="text-center">
                <div className={`font-semibold tabular-nums ${accuracy >= 80 ? 'text-emerald-600 dark:text-emerald-400' : accuracy >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>
                  {accuracy}%
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Accuracy</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleShuffle}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-200"
              title="Shuffle"
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-200"
              title="Reset"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-[1120px] px-5 pb-2 md:px-8">
          <div className="h-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-blue-500/90 transition-all duration-200"
              style={{ width: `${cards.length > 0 ? ((currentIndex + (isFinished ? 0 : 1)) / cards.length) * 100 : 0}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto calm-scrollbar">
        <div className="mx-auto max-w-[1120px] px-5 py-7 md:px-8 md:py-10">
          {isFinished ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="mb-6 text-5xl">🎯</div>
              <h2 className="mb-2 text-2xl font-bold text-slate-900 dark:text-slate-50">
                Practice Complete!
              </h2>
              <div className="mb-8 flex items-center gap-6 text-sm">
                <div className="text-center">
                  <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{correctCount}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Correct</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold tabular-nums text-red-500 dark:text-red-400">{wrongCount}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Wrong</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">{accuracy}%</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  Try Again
                </button>
                <Link
                  to={articleId ? `/reader?doc=${articleId}` : '/reader'}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/10 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Reader
                </Link>
              </div>
            </div>
          ) : currentCard ? (
            <div ref={cardRef} className="mx-auto max-w-2xl">
              <div className="mb-4 text-center text-xs text-slate-400 dark:text-slate-500">
                {currentIndex + 1} / {cards.length}
              </div>

              <div className="mb-4 rounded-2xl border border-slate-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Source Sentence
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {currentCard.sourceSentence}
                </p>
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  — {currentCard.sourceArticleTitle}
                </p>
              </div>

              {mode === 'flashcard' ? (
                <div
                  onClick={handleFlip}
                  className="group cursor-pointer"
                >
                  <div className={`relative min-h-[200px] overflow-hidden rounded-2xl border transition-all duration-500 ${
                    isFlipped
                      ? 'border-blue-200 bg-blue-50/80 dark:border-blue-500/30 dark:bg-blue-900/20'
                      : 'border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.06]'
                  }`}>
                    <div className={`transition-all duration-500 ${isFlipped ? 'opacity-0' : 'opacity-100'}`}>
                      <div className="p-8">
                        <div className="mb-3 flex items-center gap-2">
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                            Original
                          </span>
                          {currentCard.highFreq && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700 dark:bg-red-900/40 dark:text-red-400">
                              High Freq
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50">
                          {currentCard.original}
                        </p>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                          {currentCard.meaningCn}
                        </p>
                        <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
                          Click or press Space to reveal the replacement
                        </p>
                      </div>
                    </div>
                    <div className={`absolute inset-0 transition-all duration-500 ${isFlipped ? 'opacity-100' : 'opacity-0'}`}>
                      <div className="p-8">
                        <div className="mb-3 flex items-center gap-2">
                          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">
                            Replacement
                          </span>
                          {currentCard.highFreq && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700 dark:bg-red-900/40 dark:text-red-400">
                              High Freq
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="font-mono text-xl text-slate-400 line-through dark:text-slate-500">
                            {currentCard.original}
                          </p>
                          <span className="text-lg text-blue-500">→</span>
                          <p className="font-mono text-2xl font-semibold text-blue-700 dark:text-blue-300">
                            {currentCard.replacement}
                          </p>
                        </div>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                          {currentCard.meaningCn}
                        </p>
                        <p className="mt-1 text-xs text-blue-500 dark:text-blue-400">
                          {currentCard.ieltsRole}
                        </p>
                        <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
                          Click or press Space for next card
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.06]">
                  <div className="p-8">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                        Original
                      </span>
                      {currentCard.highFreq && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700 dark:bg-red-900/40 dark:text-red-400">
                          High Freq
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50">
                      {currentCard.original}
                    </p>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      {currentCard.meaningCn}
                    </p>
                    <p className="mt-1 text-xs text-blue-500 dark:text-blue-400">
                      {currentCard.ieltsRole}
                    </p>
                  </div>

                  <div className="border-t border-slate-100 px-8 py-6 dark:border-white/5">
                    <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Choose the correct replacement
                    </p>
                    <div className="space-y-2">
                      {quizOptions.map((option, i) => {
                        const isSelected = selectedOption === i;
                        const showResult = selectedOption !== null;
                        let btnClass = 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10';

                        if (showResult) {
                          if (option.isCorrect) {
                            btnClass = 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-500/50 dark:bg-emerald-900/30 dark:text-emerald-300';
                          } else if (isSelected && !option.isCorrect) {
                            btnClass = 'border-red-400 bg-red-50 text-red-800 dark:border-red-500/50 dark:bg-red-900/30 dark:text-red-300';
                          } else {
                            btnClass = 'border-slate-200 bg-slate-50 text-slate-400 dark:border-white/5 dark:bg-white/[0.02] dark:text-slate-600';
                          }
                        }

                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleSelectOption(i)}
                            disabled={selectedOption !== null}
                            className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${btnClass}`}
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-200 text-xs font-semibold dark:border-white/10">
                              {i + 1}
                            </span>
                            <span className="font-mono">{option.text}</span>
                            {showResult && option.isCorrect && (
                              <span className="ml-auto text-emerald-600 dark:text-emerald-400">✓</span>
                            )}
                            {showResult && isSelected && !option.isCorrect && (
                              <span className="ml-auto text-red-600 dark:text-red-400">✗</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {selectedOption !== null && (
                      <button
                        type="button"
                        onClick={handleNext}
                        className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                      >
                        Next →
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <div className="border-t border-slate-200/70 bg-stone-50/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#191c1f]/80">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-5 py-2 text-xs text-slate-400 dark:text-slate-500 md:px-8">
          <span>
            {mode === 'flashcard'
              ? 'Space/Enter to flip → Space/Enter for next'
              : 'Press 1-4 to answer → Enter for next'}
          </span>
          <span className="hidden sm:inline">
            {correctCount} correct · {wrongCount} wrong
          </span>
        </div>
      </div>
    </div>
  );
}
