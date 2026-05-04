import { useMemo, useRef, useState } from 'react';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import type { AiSettings, Document, SentenceNote, WordEntry } from '../types';

type BackupData = {
  version: 1;
  exportedAt: string;
  articles: Document[];
  vocabulary: WordEntry[];
  sentenceNotes: SentenceNote[];
  currentArticleId: string | null;
  aiSettings: Omit<AiSettings, 'apiKey'> & { apiKey: '' };
};

function getTodayFileDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function downloadFile(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function escapeCsvValue(value: unknown): string {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

function toIsoString(value: string | Date): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBackupData(value: unknown): value is Partial<BackupData> {
  if (!isRecord(value)) {
    return false;
  }

  return (
    Array.isArray(value.articles) &&
    Array.isArray(value.vocabulary) &&
    Array.isArray(value.sentenceNotes)
  );
}

function sanitizeImportedAiSettings(value: unknown, currentSettings: AiSettings): AiSettings {
  if (!isRecord(value)) {
    return currentSettings;
  }

  return {
    ...currentSettings,
    provider: value.provider === 'deepseek' || value.provider === 'glm' || value.provider === 'custom' ? value.provider : 'openai',
    baseUrl: typeof value.baseUrl === 'string' ? value.baseUrl : currentSettings.baseUrl,
    model: typeof value.model === 'string' ? value.model : currentSettings.model,
    apiKey: currentSettings.apiKey,
  };
}

export function Backup() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const articles = storage.getArticles();
  const vocabulary = storage.getVocabulary();
  const sentenceNotes = storage.getSentenceNotes();

  const articleTitleById = useMemo(() => {
    const initializedArticles = storage.initializeArticles(mockDocuments);
    return new Map(initializedArticles.map((article) => [article.id, article.title]));
  }, []);

  const showMessage = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 3500);
  };

  const getBackupData = (): BackupData => {
    const aiSettings = storage.getAiSettings();

    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      articles: storage.getArticles(),
      vocabulary: storage.getVocabulary(),
      sentenceNotes: storage.getSentenceNotes(),
      currentArticleId: storage.getCurrentArticleId(),
      aiSettings: {
        provider: aiSettings.provider,
        apiKey: '',
        baseUrl: aiSettings.baseUrl,
        model: aiSettings.model,
      },
    };
  };

  const handleExportAll = () => {
    downloadFile(
      `deepread-backup-${getTodayFileDate()}.json`,
      JSON.stringify(getBackupData(), null, 2),
      'application/json;charset=utf-8',
    );
    showMessage('全部数据已导出，API Key 已隐藏。');
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;

      if (!isBackupData(parsed)) {
        showMessage('导入失败：JSON 结构不符合 DeepRead 备份格式。', 'error');
        return;
      }

      if (!window.confirm('导入会覆盖当前本地学习数据，确定继续吗？')) {
        return;
      }

      storage.saveArticles(parsed.articles as Document[]);
      storage.saveVocabulary(parsed.vocabulary as WordEntry[]);
      storage.saveSentenceNotes(parsed.sentenceNotes as SentenceNote[]);

      if (typeof parsed.currentArticleId === 'string') {
        storage.saveCurrentArticleId(parsed.currentArticleId);
      } else {
        localStorage.removeItem('deepread.currentArticleId');
      }

      storage.saveAiSettings(sanitizeImportedAiSettings(parsed.aiSettings, storage.getAiSettings()));
      showMessage('导入成功。建议刷新页面以加载最新数据。API Key 未被导入。');
    } catch {
      showMessage('导入失败：无法读取或解析 JSON 文件。', 'error');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleExportVocabularyCsv = () => {
    const rows = [
      ['text/word', 'status', 'sourceArticleTitle', 'sourceSentence', 'createdAt'],
      ...storage.getVocabulary().map((word) => [
        word.word,
        word.status ?? 'new',
        word.articleId ? articleTitleById.get(word.articleId) ?? word.articleId : '',
        word.sourceText ?? word.examples[0] ?? '',
        toIsoString(word.addedAt),
      ]),
    ];

    const csv = rows.map((row) => row.map(escapeCsvValue).join(',')).join('\n');
    downloadFile('deepread-vocabulary.csv', csv, 'text/csv;charset=utf-8');
    showMessage('Vocabulary CSV 已导出。');
  };

  const handleExportSentenceMarkdown = () => {
    const markdown = storage
      .getSentenceNotes()
      .map((note, index) => {
        return `## ${index + 1}. ${note.sentence}

**AI 分析**

${note.analysis ?? '暂无 AI 精读分析'}

**来源文章**：${note.sourceArticleTitle}

**保存时间**：${new Date(note.createdAt).toLocaleString('zh-CN')}
`;
      })
      .join('\n---\n\n');

    downloadFile('deepread-sentence-bank.md', markdown || '# DeepRead Sentence Bank\n\nNo saved sentences.', 'text/markdown;charset=utf-8');
    showMessage('Sentence Bank Markdown 已导出。');
  };

  const handleClearLearningData = () => {
    if (!window.confirm('确定清空本地学习数据吗？此操作会删除文章、生词和句子库。')) {
      return;
    }

    if (!window.confirm('请再次确认：清空后无法从浏览器自动恢复。AI Settings 和 API Key 会保留。')) {
      return;
    }

    storage.saveArticles([]);
    storage.clearVocabulary();
    storage.clearSentenceNotes();
    localStorage.removeItem('deepread.currentArticleId');
    showMessage('本地学习数据已清空，AI Settings 已保留。');
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            💾 Backup & Export
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Back up local learning data and export study materials
          </p>
        </div>

        {message && (
          <div
            className={`px-4 py-3 rounded-lg border ${
              message.type === 'success'
                ? 'bg-green-100 dark:bg-green-900 border-green-400 dark:border-green-700 text-green-800 dark:text-green-200'
                : 'bg-red-100 dark:bg-red-900 border-red-300 dark:border-red-700 text-red-800 dark:text-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {articles.length}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">Articles</div>
          </div>
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="text-3xl font-bold text-green-600 dark:text-green-400">
              {vocabulary.length}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">Vocabulary</div>
          </div>
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
              {sentenceNotes.length}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">Sentences</div>
          </div>
        </section>

        <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            全量备份
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExportAll}
              className="px-4 py-3 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-medium"
            >
              导出全部数据
            </button>
            <button
              type="button"
              onClick={handleImportClick}
              className="px-4 py-3 bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors font-medium"
            >
              导入全部数据
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              void handleImportFile(event.target.files?.[0]);
            }}
            className="hidden"
          />
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
            Backup JSON will not include your real API Key. Import also ignores API Keys.
          </p>
        </section>

        <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            学习资料导出
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExportVocabularyCsv}
              className="px-4 py-3 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded-lg hover:bg-green-200 dark:hover:bg-green-800 transition-colors font-medium"
            >
              导出 Vocabulary CSV
            </button>
            <button
              type="button"
              onClick={handleExportSentenceMarkdown}
              className="px-4 py-3 bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-800 transition-colors font-medium"
            >
              导出 Sentence Bank Markdown
            </button>
          </div>
        </section>

        <section className="bg-white dark:bg-gray-700 rounded-lg border border-red-200 dark:border-red-800 p-6">
          <h3 className="text-xl font-semibold text-red-700 dark:text-red-300 mb-4">
            危险操作
          </h3>
          <button
            type="button"
            onClick={handleClearLearningData}
            className="w-full px-4 py-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-800 transition-colors font-medium"
          >
            清空本地学习数据
          </button>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
            This clears articles, vocabulary, sentence notes, and current article ID. AI settings are kept.
          </p>
        </section>
      </div>
    </div>
  );
}
