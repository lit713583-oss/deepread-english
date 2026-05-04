import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { mockDocuments, mockVocabulary } from '../mocks/data';
import { analyzeSentence } from '../lib/ai';
import { storage } from '../lib/storage';
import type { Document, SentenceNote } from '../types';

type SelectionToolbar = {
  text: string;
  x: number;
  y: number;
} | null;

type RightPanelContent =
  | {
      type: 'translation';
      text: string;
      translation: string;
    }
  | {
      type: 'analysis';
      text: string;
      content: string;
    }
  | {
      type: 'loading';
      text: string;
      message: string;
    }
  | {
      type: 'error';
      text: string;
      message: string;
    }
  | {
      type: 'added';
      text: string;
      message: string;
    }
  | null;

function getSourceSentence(article: Document, selectedText: string): string {
  const content = article.content.replace(/\s+/g, ' ');
  const selectedIndex = content.toLowerCase().indexOf(selectedText.toLowerCase());

  if (selectedIndex === -1) {
    return selectedText;
  }

  const before = content.lastIndexOf('.', selectedIndex);
  const after = content.indexOf('.', selectedIndex + selectedText.length);
  const start = before === -1 ? 0 : before + 1;
  const end = after === -1 ? content.length : after + 1;

  return content.slice(start, end).trim();
}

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

export function Reader() {
  const [searchParams] = useSearchParams();
  const [articles, setArticles] = useState<Document[]>(() => storage.initializeArticles(mockDocuments));
  const [selectedDocId, setSelectedDocId] = useState(() => {
    return searchParams.get('doc') ?? storage.getCurrentArticleId() ?? articles[0]?.id ?? '';
  });
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectionToolbar, setSelectionToolbar] = useState<SelectionToolbar>(null);
  const [rightPanelContent, setRightPanelContent] = useState<RightPanelContent>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sentenceSaveMessage, setSentenceSaveMessage] = useState('');

  const selectedDoc = useMemo(() => {
    return articles.find((article) => article.id === selectedDocId) ?? articles[0] ?? null;
  }, [articles, selectedDocId]);

  const selectedParagraphs = useMemo(() => {
    if (!selectedDoc) {
      return [];
    }

    if (selectedDoc.paragraphs && selectedDoc.paragraphs.length > 0) {
      return selectedDoc.paragraphs;
    }

    return selectedDoc.content
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
  }, [selectedDoc]);

  useEffect(() => {
    if (selectedDoc?.id) {
      storage.saveCurrentArticleId(selectedDoc.id);
    }
  }, [selectedDoc?.id]);

  const selectedWordEntry = useMemo(() => {
    if (!selectedWord) {
      return null;
    }

    return mockVocabulary.find((word) => word.word.toLowerCase() === selectedWord.toLowerCase()) ?? null;
  }, [selectedWord]);

  const handleArticleChange = (articleId: string) => {
    setSelectedDocId(articleId);
    storage.saveCurrentArticleId(articleId);
    setSelectedWord(null);
    setSelectionToolbar(null);
    setRightPanelContent(null);
    setSentenceSaveMessage('');
  };

  const handleDeleteCurrentArticle = () => {
    if (!selectedDoc || !window.confirm(`确定删除文章「${selectedDoc.title}」吗？`)) {
      return;
    }

    const remainingArticles = storage.removeArticle(selectedDoc.id);
    const nextArticles = remainingArticles.length > 0 ? remainingArticles : storage.initializeArticles(mockDocuments);
    const nextArticleId = nextArticles[0]?.id ?? '';

    setArticles(nextArticles);
    setSelectedDocId(nextArticleId);
    setSelectedWord(null);
    setSelectionToolbar(null);
    setRightPanelContent(null);
    setSentenceSaveMessage('');

    if (nextArticleId) {
      storage.saveCurrentArticleId(nextArticleId);
    }
  };

  const handleTextSelection = () => {
    const selection = window.getSelection();
    const selectedText = selection?.toString().trim() ?? '';

    if (!selection || selectedText.length === 0 || selection.rangeCount === 0) {
      setSelectionToolbar(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    setSelectionToolbar({
      text: selectedText,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  };

  const handleTranslate = () => {
    if (!selectionToolbar) {
      return;
    }

    setRightPanelContent({
      type: 'translation',
      text: selectionToolbar.text,
      translation: getMockTranslation(selectionToolbar.text),
    });
    setSelectionToolbar(null);
  };

  const handleAnalyze = async () => {
    if (!selectionToolbar || isAnalyzing) {
      return;
    }

    const selectedText = selectionToolbar.text;
    const context = selectedDoc ? getSourceSentence(selectedDoc, selectedText) : undefined;

    setIsAnalyzing(true);
    setSentenceSaveMessage('');
    setRightPanelContent({
      type: 'loading',
      text: selectedText,
      message: '正在生成 AI 精读分析...',
    });
    setSelectionToolbar(null);

    try {
      const content = await analyzeSentence(selectedText, context);
      setRightPanelContent({
        type: 'analysis',
        text: selectedText,
        content,
      });
    } catch (error) {
      setRightPanelContent({
        type: 'error',
        text: selectedText,
        message: error instanceof Error ? error.message : 'AI 精读失败，请稍后重试。',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddWord = () => {
    if (!selectionToolbar || !selectedDoc) {
      return;
    }

    const sourceText = getSourceSentence(selectedDoc, selectionToolbar.text);
    const newWord = storage.addWordEntry({
      word: selectionToolbar.text,
      definition: getMockTranslation(selectionToolbar.text),
      articleId: selectedDoc.id,
      sourceText,
    });

    setRightPanelContent({
      type: 'added',
      text: newWord.word,
      message: '已加入生词本，可在 Vocabulary 页面查看。',
    });
    setSelectionToolbar(null);
  };

  const handleSaveSentenceNote = (sentence: string, analysis: string) => {
    if (!selectedDoc) {
      return;
    }

    const alreadySaved = storage.getSentenceNotes().some((note) => {
      return note.sourceArticleId === selectedDoc.id && note.sentence === sentence && note.analysis === analysis;
    });

    if (alreadySaved) {
      setSentenceSaveMessage('这条句子已经保存过了');
      return;
    }

    const note: SentenceNote = {
      id: `sentence_${Date.now()}`,
      sentence,
      analysis,
      translation: getMockTranslation(sentence),
      sourceArticleId: selectedDoc.id,
      sourceArticleTitle: selectedDoc.title,
      createdAt: new Date().toISOString(),
      tags: [],
      status: 'new',
    };

    storage.saveSentenceNote(note);
    setSentenceSaveMessage('已保存到句子库');
  };

  const highlightWords = (text: string) => {
    const parts = text.split(/(\s+)/);

    return parts.map((part, index) => {
      const cleanWord = part.toLowerCase().replace(/[^a-z0-9]/g, '');
      const isVocabWord = mockVocabulary.some((word) => word.word.toLowerCase() === cleanWord);

      return (
        <span
          key={`${part}-${index}`}
          onClick={() => {
            if (isVocabWord) {
              setSelectedWord(cleanWord);
              setRightPanelContent(null);
            }
          }}
          className={
            isVocabWord
              ? 'bg-yellow-200 dark:bg-yellow-700 cursor-pointer hover:bg-yellow-300 dark:hover:bg-yellow-600 rounded px-1'
              : ''
          }
        >
          {part}
        </span>
      );
    });
  };

  return (
    <div className="flex h-[calc(100vh-140px)] relative">
      <div className="w-64 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 overflow-y-auto">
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
        className="flex-1 overflow-y-auto bg-white dark:bg-gray-800 p-8 border-r border-gray-200 dark:border-gray-700"
        onMouseUp={handleTextSelection}
      >
        {selectedDoc ? (
          <div className="max-w-3xl mx-auto">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
              {selectedDoc.title}
            </h1>
            {selectedDoc.author && (
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                by {selectedDoc.author}
              </p>
            )}
            <div className="prose dark:prose-invert max-w-none">
              <div className="space-y-5 text-lg leading-relaxed text-gray-700 dark:text-gray-300 select-text">
                {selectedParagraphs.map((paragraph, index) => (
                  <p key={`${selectedDoc.id}-${index}`} className="whitespace-pre-wrap">
                    {highlightWords(paragraph)}
                  </p>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-xl mx-auto text-center py-20">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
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

      {selectionToolbar && (
        <div
          className="fixed bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-500 rounded-lg shadow-lg p-2 flex gap-2 z-50"
          style={{
            left: `${Math.max(selectionToolbar.x - 120, 10)}px`,
            top: `${Math.max(selectionToolbar.y - 52, 10)}px`,
          }}
        >
          <button
            type="button"
            onClick={handleTranslate}
            className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors whitespace-nowrap"
          >
            🌐 翻译
          </button>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="px-3 py-1 bg-purple-500 text-white text-sm rounded hover:bg-purple-600 transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? '分析中...' : '🧠 AI 精读'}
          </button>
          <button
            type="button"
            onClick={handleAddWord}
            className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition-colors whitespace-nowrap"
          >
            ➕ 加入生词
          </button>
        </div>
      )}

      <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 overflow-y-auto">
        <div className="p-6 space-y-6">
          {rightPanelContent?.type === 'translation' && (
            <div>
              <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">
                📝 翻译
              </h3>
              <div className="bg-blue-50 dark:bg-blue-900/30 p-3 rounded border border-blue-200 dark:border-blue-700">
                <p className="text-sm text-gray-900 dark:text-white font-medium mb-2">
                  {rightPanelContent.text}
                </p>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {rightPanelContent.translation}
                </p>
              </div>
            </div>
          )}

          {rightPanelContent?.type === 'analysis' && (
            <div>
              <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">
                🧠 AI 精读分析
              </h3>
              <div className="bg-purple-50 dark:bg-purple-900/30 p-3 rounded border border-purple-200 dark:border-purple-700 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    原文：
                  </p>
                  <p className="text-sm text-gray-900 dark:text-white mt-1">
                    {rightPanelContent.text}
                  </p>
                </div>
                <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-sans leading-relaxed">
                  {rightPanelContent.content}
                </pre>
                <button
                  type="button"
                  onClick={() => handleSaveSentenceNote(rightPanelContent.text, rightPanelContent.content)}
                  className="w-full px-3 py-2 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded hover:bg-green-200 dark:hover:bg-green-800 transition-colors text-sm font-medium"
                >
                  💾 保存到句子库
                </button>
                {sentenceSaveMessage && (
                  <p className="text-sm text-green-700 dark:text-green-300">
                    {sentenceSaveMessage}
                  </p>
                )}
              </div>
            </div>
          )}

          {rightPanelContent?.type === 'loading' && (
            <div className="bg-purple-50 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-700 p-3 rounded">
              <p className="text-sm text-purple-800 dark:text-purple-200 font-medium">
                {rightPanelContent.message}
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                "{rightPanelContent.text}"
              </p>
            </div>
          )}

          {rightPanelContent?.type === 'error' && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-300 dark:border-red-700 p-3 rounded">
              <p className="text-sm text-red-800 dark:text-red-200 font-medium">
                AI 精读失败
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                "{rightPanelContent.text}"
              </p>
              <p className="text-sm text-red-700 dark:text-red-300 mt-2">
                {rightPanelContent.message}
              </p>
            </div>
          )}

          {rightPanelContent?.type === 'added' && (
            <div className="bg-green-50 dark:bg-green-900/30 border border-green-300 dark:border-green-700 p-3 rounded">
              <p className="text-sm text-green-800 dark:text-green-200 font-medium">
                ✅ 保存成功
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                "{rightPanelContent.text}"
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                {rightPanelContent.message}
              </p>
            </div>
          )}

          {!rightPanelContent && selectedWordEntry && (
            <>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {selectedWordEntry.word}
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  {selectedWordEntry.pronunciation}
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Definition
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  {selectedWordEntry.definition}
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                  Examples
                </h3>
                <div className="space-y-3">
                  {selectedWordEntry.examples.map((example) => (
                    <div
                      key={example}
                      className="bg-white dark:bg-gray-600 p-3 rounded text-sm text-gray-700 dark:text-gray-200"
                    >
                      "{example}"
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {!rightPanelContent && !selectedWordEntry && (
            <div className="text-center py-8">
              <p className="text-gray-500 dark:text-gray-400">
                {selectedDoc
                  ? '👈 Select text for translation, AI analysis, or vocabulary saving'
                  : 'Import an article to use reading tools'}
              </p>
            </div>
          )}

          <div className="border-t border-gray-200 dark:border-gray-600 pt-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
              🤖 AI Assistant
            </h3>
            <div className="bg-white dark:bg-gray-600 rounded-lg p-4 mb-3 text-sm text-gray-700 dark:text-gray-200 max-h-32 overflow-y-auto">
              <p>
                This round uses mock translation and mock close reading only.
              </p>
            </div>
            <input
              type="text"
              placeholder="Ask a question..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
