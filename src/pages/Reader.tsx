import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MarkdownContent } from '../components/MarkdownContent';
import { analyzeSentence, translateText } from '../lib/ai';
import { storage } from '../lib/storage';
import { splitIntoSentences } from '../lib/text';
import { mockDocuments } from '../mocks/data';
import type { Document, ReaderLayoutSettings, SentenceNote, Settings } from '../types';

type SentenceItem = {
  id: string;
  paragraphIndex: number;
  sentenceIndex: number;
  text: string;
  savedNote?: SentenceNote;
};

type PanelState =
  | { type: 'idle' }
  | { type: 'translation'; text: string; translation: string }
  | { type: 'analysis'; text: string; content: string; saved: boolean }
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

function getFontClass(fontSize: Settings['fontSize']): string {
  if (fontSize === 'small') {
    return 'text-base';
  }

  if (fontSize === 'large') {
    return 'text-xl';
  }

  return 'text-lg';
}

function getLineHeightClass(lineHeight: Settings['lineHeight']): string {
  return lineHeight === 'spacious' ? 'leading-loose' : 'leading-relaxed';
}

function getReaderThemeClass(theme: Settings['theme']): string {
  if (theme === 'light') {
    return 'bg-white text-gray-800';
  }

  if (theme === 'dark') {
    return 'bg-gray-900 text-gray-100';
  }

  return 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300';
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
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [sentenceSaveMessage, setSentenceSaveMessage] = useState('');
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
          paragraphIndex,
          sentenceIndex,
          text: sentence,
          savedNote: noteBySentenceKey.get(id) ?? noteBySentenceKey.get(`${selectedDoc.id}::${sentence}`),
        };
      });
    });
  }, [noteBySentenceKey, selectedDoc]);

  const activeSentence = useMemo(() => {
    return paragraphSentences.flat().find((sentence) => sentence.id === activeSentenceId) ?? null;
  }, [activeSentenceId, paragraphSentences]);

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
            : { ...currentLayout, rightWidth: Math.min(Math.max(window.innerWidth - event.clientX, 280), 520) };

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

  const handleArticleChange = (articleId: string) => {
    setSelectedDocId(articleId);
    storage.saveCurrentArticleId(articleId);
    setActiveSentenceId(null);
    setPanelState({ type: 'idle' });
    setSentenceSaveMessage('');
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
    setSentenceSaveMessage('');

    if (nextArticleId) {
      storage.saveCurrentArticleId(nextArticleId);
    }
  };

  const handleSentenceClick = (sentence: SentenceItem) => {
    setActiveSentenceId(sentence.id);
    setSentenceSaveMessage('');

    if (sentence.savedNote) {
      setPanelState({
        type: 'analysis',
        text: sentence.text,
        content: sentence.savedNote.analysis,
        saved: true,
      });
      return;
    }

    setPanelState({ type: 'idle' });
  };

  const handleTranslate = useCallback(async () => {
    if (!activeSentence || isTranslating) {
      return;
    }

    setIsTranslating(true);
    setSentenceSaveMessage('');
    setPanelState({
      type: 'loading',
      text: activeSentence.text,
      message: '正在翻译当前句子...',
    });

    try {
      const translation = await translateText(activeSentence.text, selectedDoc?.content);
      setPanelState({
        type: 'translation',
        text: activeSentence.text,
        translation,
      });
    } catch (error) {
      setPanelState({
        type: 'error',
        text: activeSentence.text,
        message: error instanceof Error ? error.message : '翻译失败，请稍后重试。',
      });
    } finally {
      setIsTranslating(false);
    }
  }, [activeSentence, isTranslating, selectedDoc]);

  const handleAnalyze = useCallback(async () => {
    if (!activeSentence || isAnalyzing) {
      return;
    }

    if (activeSentence.savedNote) {
      setPanelState({
        type: 'analysis',
        text: activeSentence.text,
        content: activeSentence.savedNote.analysis,
        saved: true,
      });
      return;
    }

    setIsAnalyzing(true);
    setSentenceSaveMessage('');
    setPanelState({
      type: 'loading',
      text: activeSentence.text,
      message: '正在生成 AI 精读分析...',
    });

    try {
      const content = await analyzeSentence(activeSentence.text, selectedDoc?.content);
      setPanelState({
        type: 'analysis',
        text: activeSentence.text,
        content,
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

  const handleAddPhrase = useCallback(() => {
    if (!activeSentence || !selectedDoc) {
      return;
    }

    const newWord = storage.addWordEntry({
      word: activeSentence.text,
      definition: getMockTranslation(activeSentence.text),
      articleId: selectedDoc.id,
      sourceText: activeSentence.text,
    });

    setPanelState({
      type: 'added',
      text: newWord.word,
      message: '已加入生词本，可在 Vocabulary 页面查看。',
    });
  }, [activeSentence, selectedDoc]);

  const handleSaveSentenceNote = useCallback(() => {
    if (!activeSentence || !selectedDoc || panelState.type !== 'analysis') {
      return;
    }

    const alreadySaved = storage.getSentenceNotes().some((note) => {
      return (
        note.sentenceId === activeSentence.id ||
        (note.sourceArticleId === selectedDoc.id && note.sentence === activeSentence.text)
      );
    });

    if (alreadySaved) {
      setSentenceSaveMessage('这条句子已经保存过了');
      return;
    }

    const note: SentenceNote = {
      id: `sentence_${Date.now()}`,
      sentenceId: activeSentence.id,
      sentence: activeSentence.text,
      analysis: panelState.content,
      translation: panelState.type === 'analysis' ? undefined : getMockTranslation(activeSentence.text),
      sourceArticleId: selectedDoc.id,
      sourceArticleTitle: selectedDoc.title,
      createdAt: new Date().toISOString(),
      tags: [],
      status: 'new',
    };

    storage.saveSentenceNote(note);
    const nextNotes = storage.getSentenceNotes();
    setSentenceNotes(nextNotes);
    setSentenceSaveMessage('已保存到句子库');
    setPanelState({
      type: 'analysis',
      text: activeSentence.text,
      content: panelState.content,
      saved: true,
    });
  }, [activeSentence, panelState, selectedDoc]);

  const handleCancelActiveSentence = useCallback(() => {
    setActiveSentenceId(null);
    setPanelState({ type: 'idle' });
    setSentenceSaveMessage('');
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName.toLowerCase();

      if (tagName === 'input' || tagName === 'textarea' || target?.isContentEditable) {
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
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSentence, handleAnalyze, handleCancelActiveSentence, handleSaveSentenceNote, handleTranslate]);

  const sentenceTextClass = `${getFontClass(readerSettings.fontSize)} ${getLineHeightClass(readerSettings.lineHeight)}`;
  const readerThemeClass = getReaderThemeClass(readerSettings.theme);

  return (
    <div className="flex h-[calc(100vh-140px)] relative">
      <div
        className="border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 overflow-y-auto shrink-0"
        style={{ width: layout.leftWidth }}
      >
        <div className="p-4">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
            📚 Articles
          </h3>
          {articles.length > 0 ? (
            <div className="space-y-2">
              {articles.map((article) => (
                <div
                  key={article.id}
                  className={`rounded transition-colors ${
                    selectedDoc?.id === article.id
                      ? 'bg-blue-100 dark:bg-blue-900 ring-2 ring-blue-300 dark:ring-blue-700'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-600'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleArticleChange(article.id)}
                    className={`w-full text-left p-3 ${
                      selectedDoc?.id === article.id
                        ? 'text-blue-900 dark:text-blue-100'
                        : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <div className="font-medium text-sm truncate">{article.title}</div>
                    {(article.author || article.source) && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {article.author ?? article.source}
                      </div>
                    )}
                    {article.wordCount && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {article.wordCount} words
                      </div>
                    )}
                  </button>
                  {selectedDoc?.id === article.id && (
                    <div className="px-3 pb-3">
                      <button
                        type="button"
                        onClick={handleDeleteCurrentArticle}
                        className="w-full px-3 py-1.5 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors text-xs font-medium"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-gray-500 dark:text-gray-400 space-y-3">
              <p>No articles yet.</p>
              <Link to="/import" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
                Import an article
              </Link>
            </div>
          )}
        </div>
      </div>

      <div
        role="separator"
        aria-label="Resize article list"
        className="w-1 bg-gray-200 dark:bg-gray-700 hover:bg-blue-400 cursor-col-resize shrink-0"
        onPointerDown={(event) => {
          event.preventDefault();
          setDragTarget('left');
        }}
      />

      <div className={`flex-1 overflow-y-auto p-8 border-r border-gray-200 dark:border-gray-700 ${readerThemeClass}`}>
        {selectedDoc ? (
          <div className="max-w-3xl mx-auto">
            <h1 className="text-4xl font-bold mb-2">
              {selectedDoc.title}
            </h1>
            {selectedDoc.author && (
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                by {selectedDoc.author}
              </p>
            )}
            <div className={`space-y-5 select-text ${sentenceTextClass}`}>
              {paragraphSentences.map((sentences, paragraphIndex) => (
                <p key={`${selectedDoc.id}-${paragraphIndex}`} className="whitespace-pre-wrap">
                  {sentences.map((sentence) => {
                    const isActive = activeSentenceId === sentence.id;
                    const isHovered = hoveredSentenceId === sentence.id;
                    const hasSavedNote = Boolean(sentence.savedNote);

                    return (
                      <span
                        key={sentence.id}
                        onMouseEnter={() => setHoveredSentenceId(sentence.id)}
                        onMouseLeave={() => setHoveredSentenceId(null)}
                        onClick={() => handleSentenceClick(sentence)}
                        className={`relative rounded px-1 py-0.5 cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-blue-100 dark:bg-blue-900/60 ring-1 ring-blue-300 dark:ring-blue-700'
                            : isHovered
                              ? 'bg-yellow-100 dark:bg-yellow-900/40'
                              : hasSavedNote
                                ? 'underline decoration-blue-400 decoration-2 underline-offset-4'
                                : ''
                        }`}
                      >
                        {sentence.text}
                        {hasSavedNote && (
                          <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-blue-500 align-middle" />
                        )}{' '}
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-xl mx-auto text-center py-20">
            <h2 className="text-2xl font-bold mb-3">
              No article selected
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Import an English article to start reading, translating, and saving vocabulary.
            </p>
            <Link
              to="/import"
              className="inline-flex px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-medium"
            >
              Import Article
            </Link>
          </div>
        )}
      </div>

      <div
        role="separator"
        aria-label="Resize analysis panel"
        className="w-1 bg-gray-200 dark:bg-gray-700 hover:bg-blue-400 cursor-col-resize shrink-0"
        onPointerDown={(event) => {
          event.preventDefault();
          setDragTarget('right');
        }}
      />

      <div
        className="border-l border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 overflow-y-auto shrink-0"
        style={{ width: layout.rightWidth }}
      >
        <div className="p-6 space-y-6">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
              Sentence Tools
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              T translate · A analyze · S save · Esc clear
            </p>
          </div>

          {activeSentence ? (
            <div className="bg-white dark:bg-gray-600 rounded-lg p-4 border border-gray-200 dark:border-gray-500">
              <p className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2">
                当前句子
              </p>
              <p className="text-sm text-gray-900 dark:text-white leading-relaxed">
                {activeSentence.text}
              </p>
              {activeSentence.savedNote && (
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-3">
                  已保存到句子库
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 dark:text-gray-400">
                Click a sentence to translate, analyze, or save it.
              </p>
            </div>
          )}

          {activeSentence && !activeSentence.savedNote && (
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => void handleTranslate()}
                disabled={isTranslating || isAnalyzing}
                className="px-3 py-2 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isTranslating ? '翻译中...' : '翻译'}
              </button>
              <button
                type="button"
                onClick={() => void handleAnalyze()}
                disabled={isAnalyzing || isTranslating}
                className="px-3 py-2 bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 rounded hover:bg-purple-200 dark:hover:bg-purple-800 transition-colors text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isAnalyzing ? '分析中...' : 'AI 精读'}
              </button>
              <button
                type="button"
                onClick={handleAddPhrase}
                className="px-3 py-2 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded hover:bg-green-200 dark:hover:bg-green-800 transition-colors text-sm font-medium"
              >
                加入生词/短语
              </button>
            </div>
          )}

          {panelState.type === 'translation' && (
            <div className="bg-blue-50 dark:bg-blue-900/30 p-3 rounded border border-blue-200 dark:border-blue-700">
              <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">
                📝 翻译
              </h3>
              <p className="text-sm text-gray-900 dark:text-white font-medium mb-2">
                {panelState.text}
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                {panelState.translation}
              </p>
            </div>
          )}

          {panelState.type === 'analysis' && (
            <div className="bg-purple-50 dark:bg-purple-900/30 p-3 rounded border border-purple-200 dark:border-purple-700 space-y-3">
              <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300">
                🧠 AI 精读分析
              </h3>
              <MarkdownContent content={panelState.content} />
              {panelState.saved ? (
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  已保存到句子库
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveSentenceNote}
                  className="w-full px-3 py-2 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded hover:bg-green-200 dark:hover:bg-green-800 transition-colors text-sm font-medium"
                >
                  保存到句子库
                </button>
              )}
              {sentenceSaveMessage && (
                <p className="text-sm text-green-700 dark:text-green-300">
                  {sentenceSaveMessage}
                </p>
              )}
            </div>
          )}

          {panelState.type === 'loading' && (
            <div className="bg-purple-50 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-700 p-3 rounded">
              <p className="text-sm text-purple-800 dark:text-purple-200 font-medium">
                {panelState.message}
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                "{panelState.text}"
              </p>
            </div>
          )}

          {panelState.type === 'error' && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-300 dark:border-red-700 p-3 rounded">
              <p className="text-sm text-red-800 dark:text-red-200 font-medium">
                操作失败
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                "{panelState.text}"
              </p>
              <p className="text-sm text-red-700 dark:text-red-300 mt-2">
                {panelState.message}
              </p>
            </div>
          )}

          {panelState.type === 'added' && (
            <div className="bg-green-50 dark:bg-green-900/30 border border-green-300 dark:border-green-700 p-3 rounded">
              <p className="text-sm text-green-800 dark:text-green-200 font-medium">
                ✅ 保存成功
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                "{panelState.text}"
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                {panelState.message}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
