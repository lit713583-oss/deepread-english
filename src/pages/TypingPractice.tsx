import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Keyboard, RotateCcw } from 'lucide-react';
import { getDocumentDisplayTitle, storage } from '../lib/storage';
import type { Document } from '../types';

type CharState = 'pending' | 'correct' | 'incorrect' | 'current';

function playErrorSound() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'square';
    osc.frequency.value = 220;
    gain.gain.value = 0.08;
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
    setTimeout(() => ctx.close(), 200);
  } catch {
    // audio not available
  }
}

export function TypingPractice() {
  const [searchParams] = useSearchParams();
  const docId = searchParams.get('doc') ?? '';

  const doc: Document | null = useMemo(() => {
    if (!docId) return null;
    return storage.getArticles().find((a) => a.id === docId) ?? null;
  }, [docId]);

  const text = useMemo(() => {
    if (!doc) return '';
    return doc.content.replace(/\r\n/g, '\n');
  }, [doc]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [errors, setErrors] = useState<Set<number>>(new Set());
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [errorKeystrokes, setErrorKeystrokes] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const currentCharRef = useRef<HTMLSpanElement>(null);

  const charStates = useMemo<CharState[]>(() => {
    return text.split('').map((_, i) => {
      if (i < currentIndex) return errors.has(i) ? 'incorrect' : 'correct';
      if (i === currentIndex) return 'current';
      return 'pending';
    });
  }, [text, currentIndex, errors]);

  useEffect(() => {
    if (!startTime || isFinished) return;
    const id = setInterval(() => {
      setElapsedMs(Date.now() - startTime);
    }, 200);
    return () => clearInterval(id);
  }, [startTime, isFinished]);

  const wpm = useMemo(() => {
    if (!startTime || currentIndex === 0 || elapsedMs === 0) return 0;
    const elapsedMin = elapsedMs / 1000 / 60;
    if (elapsedMin === 0) return 0;
    const words = currentIndex / 5;
    return Math.round(words / elapsedMin);
  }, [startTime, currentIndex, elapsedMs]);

  const accuracy = useMemo(() => {
    if (totalKeystrokes === 0) return 100;
    return Math.round(((totalKeystrokes - errorKeystrokes) / totalKeystrokes) * 100);
  }, [totalKeystrokes, errorKeystrokes]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (isFinished) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        if (currentIndex > 0) {
          const newIndex = currentIndex - 1;
          setCurrentIndex(newIndex);
          setErrors((prev) => {
            const next = new Set(prev);
            next.delete(newIndex);
            return next;
          });
        }
        return;
      }

      if (e.key.length !== 1) return;
      e.preventDefault();

      if (startTime === null) {
        setStartTime(Date.now());
      }

      setTotalKeystrokes((prev) => prev + 1);

      const expected = text[currentIndex];
      if (e.key === expected) {
        setCurrentIndex((prev) => prev + 1);
        if (currentIndex + 1 >= text.length) {
          setIsFinished(true);
        }
      } else {
        setErrors((prev) => new Set(prev).add(currentIndex));
        setErrorKeystrokes((prev) => prev + 1);
        playErrorSound();
      }
    },
    [text, currentIndex, startTime, isFinished],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (currentCharRef.current) {
      currentCharRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [currentIndex]);

  const handleReset = useCallback(() => {
    setCurrentIndex(0);
    setErrors(new Set());
    setTotalKeystrokes(0);
    setErrorKeystrokes(0);
    setStartTime(null);
    setElapsedMs(0);
    setIsFinished(false);
  }, []);

  if (!doc) {
    return (
      <div className="flex min-h-[calc(100vh-86px)] items-center justify-center bg-stone-100 dark:bg-[#151718]">
        <div className="text-center">
          <p className="text-lg text-slate-500 dark:text-slate-400">Article not found</p>
          <Link to="/reader" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
            <ArrowLeft className="h-4 w-4" />
            Back to Reader
          </Link>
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
              to={`/reader?doc=${doc.id}`}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-200"
              title="Back to Reader"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <Keyboard className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Typing Practice
                </h1>
                <span className="rounded-full border border-amber-300/60 bg-amber-50/80 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-400">
                  Experimental
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {getDocumentDisplayTitle(doc)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 text-sm">
              <div className="text-center">
                <div className="font-semibold tabular-nums text-slate-900 dark:text-slate-50">{wpm}</div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">WPM</div>
              </div>
              <div className="h-6 w-px bg-slate-200 dark:bg-white/10" />
              <div className="text-center">
                <div className={`font-semibold tabular-nums ${accuracy >= 95 ? 'text-emerald-600 dark:text-emerald-400' : accuracy >= 80 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>
                  {accuracy}%
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Accuracy</div>
              </div>
              <div className="h-6 w-px bg-slate-200 dark:bg-white/10" />
              <div className="text-center">
                <div className="font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {currentIndex}<span className="text-slate-400">/{text.length}</span>
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Chars</div>
              </div>
            </div>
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
              className="h-full rounded-full bg-emerald-500/90 transition-all duration-200"
              style={{ width: `${text.length > 0 ? (currentIndex / text.length) * 100 : 0}%` }}
            />
          </div>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto calm-scrollbar"
      >
        <div className="mx-auto max-w-[1120px] px-5 py-7 md:px-8 md:py-10">
          {isFinished ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="mb-6 text-5xl">🎉</div>
              <h2 className="mb-2 text-2xl font-bold text-slate-900 dark:text-slate-50">
                Practice Complete!
              </h2>
              <div className="mb-8 flex items-center gap-6 text-sm">
                <div className="text-center">
                  <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{wpm}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">WPM</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">{accuracy}%</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">{totalKeystrokes}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Keystrokes</div>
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
                  to={`/reader?doc=${doc.id}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/10 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Reader
                </Link>
              </div>
            </div>
          ) : (
            <div className="font-mono text-lg leading-relaxed tracking-wide sm:text-xl sm:leading-relaxed">
              {text.split('').map((char, i) => {
                const state = charStates[i];
                const isWhitespace = char === ' ' || char === '\n';
                let className = '';
                let displayChar = char;

                if (state === 'pending') {
                  className = 'text-slate-300 dark:text-slate-600';
                } else if (state === 'current') {
                  className = 'text-slate-400 dark:text-slate-500 border-b-2 border-amber-500 bg-amber-50/50 dark:bg-amber-900/20';
                } else if (state === 'correct') {
                  className = 'text-slate-900 dark:text-slate-50';
                } else if (state === 'incorrect') {
                  className = 'text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/30';
                }

                if (isWhitespace && char === '\n') {
                  displayChar = '↵';
                  if (state === 'pending') className += ' text-slate-200 dark:text-slate-700';
                }

                if (isWhitespace && char === ' ') {
                  if (state === 'current') {
                    className = 'border-b-2 border-amber-500 bg-amber-50/50 dark:bg-amber-900/20';
                  } else if (state === 'incorrect') {
                    className = 'text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/30';
                  }
                }

                return (
                  <span
                    key={i}
                    ref={i === currentIndex ? currentCharRef : undefined}
                    className={`${className} ${char === '\n' ? 'inline-block w-full' : ''}`}
                  >
                    {displayChar}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-slate-200/70 bg-stone-50/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#191c1f]/80">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-5 py-2 text-xs text-slate-400 dark:text-slate-500 md:px-8">
          <span>Start typing to practice — gray characters turn black as you type correctly</span>
          <span className="hidden sm:inline">Backspace to correct</span>
        </div>
      </div>
    </div>
  );
}
