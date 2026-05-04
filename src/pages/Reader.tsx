import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MarkdownContent } from '../components/MarkdownContent';
import { analyzeSentence, explainTermInSentence, translateText } from '../lib/ai';
import { createLocalTranslationHint, formatLocalDictionaryEntry, lookupLocalTerm } from '../lib/localDictionary';
import { storage } from '../lib/storage';
import { splitIntoSentences } from '../lib/text';
import { mockDocuments } from '../mocks/data';
import type { Document, ReaderLayoutSettings, SentenceNote, Settings } from '../types';

type SentenceItem = {
  id: string;
  text: string;
  savedNote?: SentenceNote;
};

type TermSelection = {
  text: string;
  x: number;
  y: number;
} | null;

type PanelState =
  | { type: 'idle' }
  | { type: 'sentence'; text: string; translation?: string; localTranslationHint?: string; analysis?: string; saved: boolean }
  | { type: 'term'; term: string; explanation: string; source: 'local' | 'ai' }
  | { type: 'loading'; text: string; message: string }
  | { type: 'error'; text: string; message: string }
  | { type: 'added'; text: string; message: string };

type DragTarget = 'left' | 'right' | null;

function getMockTranslation(text: string): string {
  const dictionary: Record<string, string> = {
    'artificial intelligence': '人工智能',
    'machine learning': '机器学习',
    'rapidly transforming': '正在迅速改变',
    'the world': '这个世界',
    'climate change': '气候变化',
    'global warming': '全球变暖',
    'learning effectively': '有效学习',
  };

  return dictionary[text.toLowerCase()] ?? `模拟翻译：${text}`;
}

function getParagraphs(article: Document): string[] {
  if (article.paragraphs && article.paragraphs.length > 0) {
    return article.paragraphs.map((paragraph) => paragraph.trim()).filter(Boolean);
  }

  return article.content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function createSentenceNote(params: {
  sentenceId: string;
  sentence: string;
  sourceArticle: Document;
  translation?: string;
  localTranslationHint?: string;
  analysis?: string;
}): SentenceNote {
  return {
    id: `sentence_${Date.now()}`,
    sentenceId: params.sentenceId,
    sentence: params.sentence,
    translation: params.translation,
    localTranslationHint: params.localTranslationHint,
    analysis: params.analysis,
    sourceArticleId: params.sourceArticle.id,
    sourceArticleTitle: params.sourceArticle.title,
    createdAt: new Date().toISOString(),
    tags: [],
    status: 'new',
  };
}

export function Reader() {
  const [searchParams] = useSearchParams();
  const [articles, setArticles] = useState<Document[]>(() => storage.initializeArticles(mockDocuments));
  const [selectedDocId, setSelectedDocId] = useState(() => {
    return searchParams.get('doc') ?? storage.getCurrentArticleId() ?? articles[0]?.id ?? '';
  });
  const [sentenceNotes, setSentenceNotes] = useState<SentenceNote[]>(() => storage.getSentenceNotes());
  const [activeSentenceId, setActiveSentenceId] = useState<string | null>(null);
  const [hoveredSentenceId, setHoveredSentenceId] = useState<string | null>(null);
  const [panelState, setPanelState] = useState<PanelState>({ type: 'idle' });
  const [termSelection, setTermSelection] = useState<TermSelection>(null);
  const [termExplanation, setTermExplanation] = useState('');
  const [notice, setNotice] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isExplainingTerm, setIsExplainingTerm] = useState(false);
  const [readerSettings] = useState<Settings>(() => storage.getReaderSettings());
  const [layout, setLayout] = useState<ReaderLayoutSettings>(() => storage.getReaderLayout());
  const [dragTarget, setDragTarget] = useState<DragTarget>(null);

  const selectedDoc = useMemo(() => {
    return articles.find((article) => article.id === selectedDocId) ?? articles[0] ?? null;
  }, [articles, selectedDocId]);

  const noteBySentenceKey = useMemo(() => {
    const notes = new Map<string, SentenceNote>();

    for (const note of sentenceNotes) {
      if (note.sentenceId) {
        notes.set(note.sentenceId, note);
      }
      notes.set(`${note.sourceArticleId}::${note.sentence}`, note);
    }

    return notes;
  }, [sentenceNotes]);

  const paragraphSentences = useMemo(() => {
    if (!selectedDoc) {
      return [];
    }

    return getParagraphs(selectedDoc).map((paragraph, paragraphIndex) => {
      return splitIntoSentences(paragraph).map((sentence, sentenceIndex): SentenceItem => {
        const id = `${selectedDoc.id}-${paragraphIndex}-${sentenceIndex}`;
        return {
          id,
          text: sentence,
          savedNote: noteBySentenceKey.get(id) ?? noteBySentenceKey.get(`${selectedDoc.id}::${sentence}`),
        };
      });
    });
  }, [noteBySentenceKey, selectedDoc]);

  const activeSentence = useMemo(() => {
    return paragraphSentences.flat().find((sentence) => sentence.id === activeSentenceId) ?? null;
  }, [activeSentenceId, paragraphSentences]);

  const upsertSentenceNote = useCallback((params: {
    sentence: SentenceItem;
    translation?: string;
    localTranslationHint?: string;
    analysis?: string;
  }) => {
    if (!selectedDoc) {
      return null;
    }

    const existingNotes = storage.getSentenceNotes();
    const existingNote = existingNotes.find((note) => {
      return (
        note.sentenceId === params.sentence.id ||
        (note.sourceArticleId === selectedDoc.id && note.sentence === params.sentence.text)
      );
    });

    const nextNote: SentenceNote = existingNote
      ? {
          ...existingNote,
          sentenceId: params.sentence.id,
          translation: params.translation ?? existingNote.translation,
          localTranslationHint: params.localTranslationHint ?? existingNote.localTranslationHint,
          analysis: params.analysis ?? existingNote.analysis,
          sourceArticleTitle: selectedDoc.title,
        }
      : createSentenceNote({
          sentenceId: params.sentence.id,
          sentence: params.sentence.text,
          sourceArticle: selectedDoc,
          translation: params.translation,
          localTranslationHint: params.localTranslationHint,
          analysis: params.analysis,
        });

    const nextNotes = existingNote
      ? existingNotes.map((note) => (note.id === existingNote.id ? nextNote : note))
      : [nextNote, ...existingNotes];

    storage.saveSentenceNotes(nextNotes);
    setSentenceNotes(nextNotes);
    return nextNote;
  }, [selectedDoc]);

  useEffect(() => {
    if (selectedDoc?.id) {
      storage.saveCurrentArticleId(selectedDoc.id);
    }
  }, [selectedDoc?.id]);

  useEffect(() => {
    if (!dragTarget) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      setLayout((currentLayout) => {
        const nextLayout =
          dragTarget === 'left'
            ? { ...currentLayout, leftWidth: Math.min(Math.max(event.clientX, 200), 420) }
            : { ...currentLayout, rightWidth: Math.min(Math.max(window.innerWidth - event.clientX, 280), 560) };

        storage.saveReaderLayout(nextLayout);
        return nextLayout;
      });
    };

    const handlePointerUp = () => setDragTarget(null);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragTarget]);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2500);
  };

  const handleArticleChange = (articleId: string) => {
    setSelectedDocId(articleId);
    storage.saveCurrentArticleId(articleId);
    setActiveSentenceId(null);
    setPanelState({ type: 'idle' });
    setTermSelection(null);
    setTermExplanation('');
    setNotice('');
  };

  const handleDeleteCurrentArticle = () => {
    if (!selectedDoc || !window.confirm(`确定删除文章「${selectedDoc.title}」吗？`)) {
      return;
    }

    const remainingArticles = storage.removeArticle(selectedDoc.id);
    const nextArticleId = remainingArticles[0]?.id ?? '';

    setArticles(remainingArticles);
    setSelectedDocId(nextArticleId);
    setActiveSentenceId(null);
    setPanelState({ type: 'idle' });
    setTermSelection(null);

    if (nextArticleId) {
      storage.saveCurrentArticleId(nextArticleId);
    }
  };

  const handleSentenceClick = (sentence: SentenceItem) => {
    const selectedText = window.getSelection()?.toString().trim();

    if (selectedText) {
      return;
    }

    setActiveSentenceId(sentence.id);
    setTermSelection(null);
    setTermExplanation('');
    setNotice('');

    if (sentence.savedNote) {
      setPanelState({
        type: 'sentence',
        text: sentence.text,
        translation: sentence.savedNote.translation,
        localTranslationHint: sentence.savedNote.localTranslationHint,
        analysis: sentence.savedNote.analysis,
        saved: Boolean(sentence.savedNote.analysis),
      });
      return;
    }

    setPanelState({ type: 'sentence', text: sentence.text, saved: false });
  };

  const handleSentenceMouseUp = (sentence: SentenceItem) => {
    if (activeSentenceId !== sentence.id) {
      return;
    }

    const selection = window.getSelection();
    const selectedText = selection?.toString().trim() ?? '';

    if (!selection || !selectedText || selection.rangeCount === 0) {
      setTermSelection(null);
      return;
    }

    const rect = selection.getRangeAt(0).getBoundingClientRect();
    setTermSelection({
      text: selectedText,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  };

  const handleTranslate = useCallback(async () => {
    if (!activeSentence || isTranslating) {
      return;
    }

    if (activeSentence.savedNote?.translation) {
      setPanelState({
        type: 'sentence',
        text: activeSentence.text,
        translation: activeSentence.savedNote.translation,
        localTranslationHint: activeSentence.savedNote.localTranslationHint,
        analysis: activeSentence.savedNote.analysis,
        saved: Boolean(activeSentence.savedNote.analysis),
      });
      return;
    }

    if (readerSettings.translationMode === 'local') {
      const localTranslationHint = activeSentence.savedNote?.localTranslationHint ?? createLocalTranslationHint(activeSentence.text);
      const note = upsertSentenceNote({ sentence: activeSentence, localTranslationHint });

      setPanelState({
        type: 'sentence',
        text: activeSentence.text,
        translation: note?.translation,
        localTranslationHint,
        analysis: note?.analysis,
        saved: Boolean(note?.analysis),
      });
      showNotice('已使用本地词义辅助，不调用 AI。');
      return;
    }

    setIsTranslating(true);
    setNotice('');
    setPanelState({
      type: 'loading',
      text: activeSentence.text,
      message: '正在翻译当前句子...',
    });

    try {
      const translation = await translateText(activeSentence.text, selectedDoc?.content);
      const note = upsertSentenceNote({ sentence: activeSentence, translation });
      setPanelState({
        type: 'sentence',
        text: activeSentence.text,
        translation,
        localTranslationHint: note?.localTranslationHint,
        analysis: note?.analysis,
        saved: Boolean(note?.analysis),
      });
      showNotice('翻译已保存，下次点击该句会直接复用。');
    } catch (error) {
      setPanelState({
        type: 'error',
        text: activeSentence.text,
        message: error instanceof Error ? error.message : '翻译失败，请稍后重试。',
      });
    } finally {
      setIsTranslating(false);
    }
  }, [activeSentence, isTranslating, readerSettings.translationMode, selectedDoc, upsertSentenceNote]);

  const handleAnalyze = useCallback(async () => {
    if (!activeSentence || isAnalyzing) {
      return;
    }

    if (activeSentence.savedNote?.analysis) {
      setPanelState({
        type: 'sentence',
        text: activeSentence.text,
        translation: activeSentence.savedNote.translation,
        localTranslationHint: activeSentence.savedNote.localTranslationHint,
        analysis: activeSentence.savedNote.analysis,
        saved: true,
      });
      return;
    }

    setIsAnalyzing(true);
    setNotice('');
    setPanelState({
      type: 'loading',
      text: activeSentence.text,
      message: '正在生成 AI 精读分析...',
    });

    try {
      const analysis = await analyzeSentence(activeSentence.text, selectedDoc?.content);
      setPanelState({
        type: 'sentence',
        text: activeSentence.text,
        translation: activeSentence.savedNote?.translation,
        localTranslationHint: activeSentence.savedNote?.localTranslationHint,
        analysis,
        saved: false,
      });
    } catch (error) {
      setPanelState({
        type: 'error',
        text: activeSentence.text,
        message: error instanceof Error ? error.message : 'AI 精读失败，请稍后重试。',
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, [activeSentence, isAnalyzing, selectedDoc]);

  const handleSaveSentenceNote = useCallback(() => {
    if (!activeSentence || panelState.type !== 'sentence' || !panelState.analysis) {
      return;
    }

    const note = upsertSentenceNote({
      sentence: activeSentence,
      translation: panelState.translation,
      localTranslationHint: panelState.localTranslationHint,
      analysis: panelState.analysis,
    });

    setPanelState({
      type: 'sentence',
      text: activeSentence.text,
      translation: note?.translation,
      localTranslationHint: note?.localTranslationHint,
      analysis: note?.analysis,
      saved: true,
    });
    showNotice('已保存到句子库');
  }, [activeSentence, panelState, upsertSentenceNote]);

  const handleAddTerm = useCallback((term?: string) => {
    if (!activeSentence || !selectedDoc) {
      return;
    }

    const targetTerm = term?.trim() || termSelection?.text.trim();

    if (!targetTerm) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    storage.addWordEntry({
      word: targetTerm,
      definition: termExplanation || getMockTranslation(targetTerm),
      articleId: selectedDoc.id,
      sourceArticleTitle: selectedDoc.title,
      sourceText: activeSentence.text,
      contextualMeaning: termExplanation || undefined,
    });

    setPanelState({
      type: 'added',
      text: targetTerm,
      message: '已加入生词本，可在 Vocabulary 页面查看。',
    });
    showNotice('已加入生词本');
  }, [activeSentence, selectedDoc, termExplanation, termSelection]);

  const findExistingTermExplanation = useCallback((term: string) => {
    if (!activeSentence || !selectedDoc) {
      return '';
    }

    const normalizedTerm = term.trim().toLowerCase();
    const existingEntry = storage.getVocabulary().find((word) => {
      return (
        word.word.trim().toLowerCase() === normalizedTerm &&
        word.articleId === selectedDoc.id &&
        word.sourceText === activeSentence.text &&
        (word.contextualMeaning || word.aiExplanation)
      );
    });

    return existingEntry?.contextualMeaning ?? existingEntry?.aiExplanation ?? '';
  }, [activeSentence, selectedDoc]);

  const saveTermExplanationToVocabulary = useCallback((term: string, explanation: string) => {
    if (!activeSentence || !selectedDoc) {
      return;
    }

    const vocabulary = storage.getVocabulary();
    const normalizedTerm = term.trim().toLowerCase();
    const existingEntry = vocabulary.find((word) => {
      return (
        word.word.trim().toLowerCase() === normalizedTerm &&
        word.articleId === selectedDoc.id &&
        word.sourceText === activeSentence.text
      );
    });

    if (existingEntry) {
      storage.saveVocabulary(
        vocabulary.map((word) =>
          word.id === existingEntry.id
            ? { ...word, contextualMeaning: explanation, aiExplanation: explanation }
            : word,
        ),
      );
      return;
    }

    storage.addWordEntry({
      word: term,
      definition: explanation,
      articleId: selectedDoc.id,
      sourceArticleTitle: selectedDoc.title,
      sourceText: activeSentence.text,
      contextualMeaning: explanation,
    });
  }, [activeSentence, selectedDoc]);

  const handleLocalLookupTerm = useCallback(() => {
    const term = termSelection?.text.trim();

    if (!term) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    const entry = lookupLocalTerm(term);
    setPanelState({
      type: 'term',
      term,
      explanation: entry ? formatLocalDictionaryEntry(entry) : '本地词典暂无该词，可使用 AI 语境解释。',
      source: 'local',
    });
  }, [termSelection]);

  const handleExplainTerm = useCallback(async () => {
    if (!activeSentence || isExplainingTerm) {
      return;
    }

    const term = termSelection?.text.trim();

    if (!term) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    const existingExplanation = findExistingTermExplanation(term);
    if (existingExplanation) {
      setTermExplanation(existingExplanation);
      setPanelState({
        type: 'term',
        term,
        explanation: existingExplanation,
        source: 'ai',
      });
      showNotice('已复用之前保存的 AI 语境解释。');
      return;
    }

    setIsExplainingTerm(true);
    setPanelState({
      type: 'loading',
      text: term,
      message: '正在解释词义...',
    });

    try {
      const explanation = await explainTermInSentence(term, activeSentence.text, selectedDoc?.content);
      setTermExplanation(explanation);
      saveTermExplanationToVocabulary(term, explanation);
      setPanelState({
        type: 'term',
        term,
        explanation,
        source: 'ai',
      });
    } catch (error) {
      setPanelState({
        type: 'error',
        text: term,
        message: error instanceof Error ? error.message : '词义解释失败，请稍后重试。',
      });
    } finally {
      setIsExplainingTerm(false);
    }
  }, [activeSentence, findExistingTermExplanation, isExplainingTerm, saveTermExplanationToVocabulary, selectedDoc, termSelection]);

  const handleOpenTermTools = useCallback(() => {
    if (!termSelection?.text.trim()) {
      showNotice('请先在当前句子中选择一个单词或词组');
      return;
    }

    setPanelState({
      type: 'term',
      term: termSelection.text,
      explanation: '请选择“本地查词”或“AI 语境解释”。本地查词不消耗 API token。',
      source: 'local',
    });
  }, [termSelection]);

  const handleCancelActiveSentence = useCallback(() => {
    setActiveSentenceId(null);
    setPanelState({ type: 'idle' });
    setTermSelection(null);
    setTermExplanation('');
    setNotice('');
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName.toLowerCase();

      if (event.repeat || tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target?.isContentEditable) {
        return;
      }

      if (event.key === 'Escape') {
        handleCancelActiveSentence();
        return;
      }

      if (!activeSentence) {
        return;
      }

      if (event.key.toLowerCase() === 't') {
        event.preventDefault();
        void handleTranslate();
      }

      if (event.key.toLowerCase() === 'a') {
        event.preventDefault();
        void handleAnalyze();
      }

      if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        handleSaveSentenceNote();
      }

      if (event.key.toLowerCase() === 'w') {
        event.preventDefault();
        handleOpenTermTools();
      }

      if (event.key.toLowerCase() === 'v') {
        event.preventDefault();
        handleAddTerm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeSentence,
    handleAddTerm,
    handleAnalyze,
    handleCancelActiveSentence,
    handleExplainTerm,
    handleOpenTermTools,
    handleSaveSentenceNote,
    handleTranslate,
  ]);

  const sentenceTextClass = `${readerSettings.fontSize === 'small' ? 'text-base' : readerSettings.fontSize === 'large' ? 'text-xl' : 'text-lg'} ${
    readerSettings.lineHeight === 'spacious' ? 'leading-loose' : 'leading-relaxed'
  }`;
  const analysisTextClass = readerSettings.fontSize === 'large' ? 'text-base' : 'text-sm';

  return (
    <div className="relative flex h-[calc(100vh-140px)] bg-stone-100 dark:bg-[#151718]">
      <div
        className="shrink-0 overflow-y-auto border-r border-slate-200/80 bg-stone-50/80 dark:border-white/10 dark:bg-[#1b1e21]"
        style={{ width: layout.leftWidth }}
      >
        <div className="p-4">
          <h3 className="mb-1 font-semibold text-slate-900 dark:text-slate-50">
            Articles
          </h3>
          <p className="mb-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Local reading library
          </p>
          {articles.length > 0 ? (
            <div className="space-y-2">
              {articles.map((article) => (
                <div
                  key={article.id}
                  className={`rounded-xl transition-colors ${
                    selectedDoc?.id === article.id
                      ? 'bg-white shadow-sm ring-1 ring-slate-200 dark:bg-white/[0.06] dark:ring-white/10'
                      : 'hover:bg-white/70 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleArticleChange(article.id)}
                    className="w-full p-3 text-left text-slate-700 dark:text-slate-200"
                  >
                    <div className="font-medium text-sm truncate">{article.title}</div>
                    {(article.author || article.source) && (
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {article.author ?? article.source}
                      </div>
                    )}
                    {article.wordCount && (
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {article.wordCount} words
                      </div>
                    )}
                  </button>
                  {selectedDoc?.id === article.id && (
                    <div className="px-3 pb-3">
                      <button
                        type="button"
                        onClick={handleDeleteCurrentArticle}
                        className="btn-ghost w-full py-1.5 text-xs text-rose-600 dark:text-rose-300"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="soft-panel text-sm text-slate-500 dark:text-slate-400 space-y-3">
              <p>No articles yet.</p>
              <Link to="/import" className="font-medium text-slate-900 hover:underline dark:text-slate-100">
                Import an article
              </Link>
            </div>
          )}
        </div>
      </div>

      <div
        role="separator"
        aria-label="Resize article list"
        className="w-1 shrink-0 cursor-col-resize bg-slate-200/80 hover:bg-slate-400 dark:bg-white/10 dark:hover:bg-slate-500"
        onPointerDown={(event) => {
          event.preventDefault();
          setDragTarget('left');
        }}
      />

      <div className="flex-1 overflow-y-auto border-r border-slate-200/80 bg-stone-50 px-8 py-10 text-slate-800 dark:border-white/10 dark:bg-[#181b1e] dark:text-slate-100">
        {selectedDoc ? (
          <div className="mx-auto max-w-3xl">
            <h1 className="mb-2 text-4xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
              {selectedDoc.title}
            </h1>
            {selectedDoc.author && (
              <p className="mb-8 text-sm text-slate-500 dark:text-slate-400">
                by {selectedDoc.author}
              </p>
            )}
            <div className={`select-text space-y-6 ${sentenceTextClass}`}>
              {paragraphSentences.map((sentences, paragraphIndex) => (
                <p key={`${selectedDoc.id}-${paragraphIndex}`} className="whitespace-pre-wrap">
                  {sentences.map((sentence) => {
                    const isActive = activeSentenceId === sentence.id;
                    const isHovered = hoveredSentenceId === sentence.id;
                    const hasAnalysis = Boolean(sentence.savedNote?.analysis);
                    const hasTranslation = Boolean(sentence.savedNote?.translation || sentence.savedNote?.localTranslationHint);

                    return (
                      <span
                        key={sentence.id}
                        onMouseEnter={() => setHoveredSentenceId(sentence.id)}
                        onMouseLeave={() => setHoveredSentenceId(null)}
                        onMouseUp={() => handleSentenceMouseUp(sentence)}
                        onClick={() => handleSentenceClick(sentence)}
                        className={`relative cursor-pointer rounded-md px-1.5 py-0.5 text-slate-800 transition-colors dark:text-slate-100 ${
                          isActive
                            ? 'border-l-2 border-slate-500 bg-slate-100/90 shadow-[inset_0_0_0_1px_rgba(100,116,139,0.22)] dark:border-slate-400 dark:bg-white/[0.08] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]'
                            : isHovered
                              ? 'bg-amber-100/60 shadow-[inset_0_0_0_1px_rgba(180,83,9,0.16)] dark:bg-amber-300/[0.09] dark:shadow-[inset_0_0_0_1px_rgba(252,211,77,0.14)]'
                              : hasAnalysis
                                ? 'underline decoration-slate-500 decoration-2 underline-offset-4 dark:decoration-slate-400'
                                : hasTranslation
                                  ? 'underline decoration-dotted decoration-slate-400 underline-offset-4 dark:decoration-slate-500'
                                  : ''
                        }`}
                      >
                        {sentence.text}
                        {hasAnalysis && (
                          <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-slate-500 align-middle dark:bg-slate-300" />
                        )}
                        {!hasAnalysis && hasTranslation && (
                          <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-slate-300 align-middle dark:bg-slate-500" />
                        )}{' '}
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-xl py-20 text-center">
            <h2 className="mb-3 text-2xl font-semibold text-slate-950 dark:text-slate-50">
              No article selected
            </h2>
            <p className="mb-6 text-slate-600 dark:text-slate-400">
              Import an English article to start reading, translating, and saving vocabulary.
            </p>
            <Link
              to="/import"
              className="btn-primary"
            >
              Import Article
            </Link>
          </div>
        )}
      </div>

      <div
        role="separator"
        aria-label="Resize analysis panel"
        className="w-1 shrink-0 cursor-col-resize bg-slate-200/80 hover:bg-slate-400 dark:bg-white/10 dark:hover:bg-slate-500"
        onPointerDown={(event) => {
          event.preventDefault();
          setDragTarget('right');
        }}
      />

      <div
        className="shrink-0 overflow-y-auto border-l border-slate-200/80 bg-stone-100/90 dark:border-white/10 dark:bg-[#1b1e21]"
        style={{ width: layout.rightWidth }}
      >
        <div className={`p-6 space-y-6 ${analysisTextClass}`}>
          <div>
            <h3 className="mb-2 font-semibold text-slate-900 dark:text-slate-50">
              Sentence Tools
            </h3>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
              T 翻译 · A 精读 · S 保存 · W 解释词 · V 加生词 · Esc 取消
            </p>
          </div>

          {notice && (
            <div className="message-info px-3 py-2">
              {notice}
            </div>
          )}

          {activeSentence ? (
            <div className="surface-card-compact">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                当前句子
              </p>
              <p className="text-sm leading-6 text-slate-900 dark:text-slate-50">
                {activeSentence.text}
              </p>
              <div className="flex flex-wrap gap-2 mt-3 text-xs">
                {activeSentence.savedNote?.translation && (
                  <span className="subtle-badge">已翻译</span>
                )}
                {activeSentence.savedNote?.analysis && (
                  <span className="subtle-badge">已保存到句子库</span>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Click a sentence to translate, analyze, or save it.
              </p>
            </div>
          )}

          {activeSentence && (
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => void handleTranslate()}
                disabled={isTranslating || isAnalyzing}
                className="btn-accent w-full"
              >
                {isTranslating ? '翻译中...' : activeSentence.savedNote?.translation ? '显示已保存翻译' : '翻译'}
                <span className="ml-2 text-xs opacity-70">
                  {readerSettings.translationMode === 'ai' ? 'AI' : 'Local'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void handleAnalyze()}
                disabled={isAnalyzing || isTranslating}
                className="btn-secondary w-full"
              >
                {isAnalyzing ? '分析中...' : activeSentence.savedNote?.analysis ? '显示已保存精读' : 'AI 精读'}
              </button>
              <button
                type="button"
                onClick={() => handleAddTerm(activeSentence.text)}
                className="btn-success w-full"
              >
                加入生词/短语
              </button>
            </div>
          )}

          {panelState.type === 'sentence' && (
            <div className="space-y-4">
              {panelState.translation && (
                <div className="soft-panel">
                  <h3 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    翻译
                  </h3>
                  <p className="text-sm leading-6 text-slate-800 dark:text-slate-200">
                    {panelState.translation}
                  </p>
                </div>
              )}
              {panelState.localTranslationHint && (
                <div className="soft-panel">
                  <h3 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    本地词义辅助
                  </h3>
                  <MarkdownContent content={panelState.localTranslationHint} />
                </div>
              )}
              {panelState.analysis && (
                <div className="surface-card-compact space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    精读卡片
                  </h3>
                  <MarkdownContent content={panelState.analysis} />
                  {panelState.saved ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      已保存到句子库
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSaveSentenceNote}
                      className="btn-success w-full"
                    >
                      保存到句子库
                    </button>
                  )}
                </div>
              )}
              {!panelState.translation && !panelState.analysis && (
                <div className="text-sm text-slate-500 dark:text-slate-400">
                  Choose an action above, or select a word inside the active sentence.
                </div>
              )}
            </div>
          )}

          {panelState.type === 'term' && (
            <div className="surface-card-compact space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {panelState.source === 'ai' ? 'AI 语境解释' : '本地查词'}：{panelState.term}
              </h3>
              <MarkdownContent content={panelState.explanation} />
              <button
                type="button"
                onClick={() => handleAddTerm(panelState.term)}
                className="btn-success w-full"
              >
                加入生词
              </button>
            </div>
          )}

          {panelState.type === 'loading' && (
            <div className="surface-card-compact">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-50">
                {panelState.message}
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                "{panelState.text}"
              </p>
            </div>
          )}

          {panelState.type === 'error' && (
            <div className="message-error p-3">
              <p className="text-sm font-medium">
                操作失败
              </p>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                "{panelState.text}"
              </p>
              <p className="mt-2 text-sm">
                {panelState.message}
              </p>
            </div>
          )}

          {panelState.type === 'added' && (
            <div className="message-success p-3">
              <p className="text-sm font-medium">
                保存成功
              </p>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                "{panelState.text}"
              </p>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {panelState.message}
              </p>
            </div>
          )}
        </div>
      </div>

      {termSelection && (
        <div
          className="fixed z-50 flex gap-2 rounded-xl border border-slate-200 bg-white/95 p-2 shadow-lg shadow-slate-300/30 backdrop-blur dark:border-white/10 dark:bg-[#202326]/95 dark:shadow-none"
          style={{
            left: `${Math.max(termSelection.x - 130, 10)}px`,
            top: `${Math.max(termSelection.y - 52, 10)}px`,
          }}
        >
          <button
            type="button"
            onClick={handleLocalLookupTerm}
            className="btn-accent px-3 py-1 text-xs"
          >
            本地查词
          </button>
          <button
            type="button"
            onClick={() => handleAddTerm()}
            className="btn-success px-3 py-1 text-xs"
          >
            加入生词
          </button>
          <button
            type="button"
            onClick={() => void handleExplainTerm()}
            disabled={isExplainingTerm}
            className="btn-secondary px-3 py-1 text-xs"
          >
            AI 解释
          </button>
        </div>
      )}
    </div>
  );
}
