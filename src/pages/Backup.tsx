import { useMemo, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { PageHeader, PageShell, SectionPill, StatCard, StatsGrid } from '../components/PageLayout';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import { APP_LAST_UPDATED, APP_VERSION } from '../lib/version';
import type { AiSettings, Document, SentenceNote, WordEntry } from '../types';
import type { DictionaryEntry } from '../lib/dictionary/types';

type BackupData = {
  version: 1;
  exportedAt: string;
  appVersion: string;
  appLastUpdated: string;
  articles: Document[];
  vocabulary: WordEntry[];
  importedDictionary?: DictionaryEntry[];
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

  return Array.isArray(value.articles) && Array.isArray(value.vocabulary) && Array.isArray(value.sentenceNotes);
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
      appVersion: APP_VERSION,
      appLastUpdated: APP_LAST_UPDATED,
      articles: storage.getArticles(),
      vocabulary: storage.getVocabulary(),
      importedDictionary: storage.getImportedDictionary(),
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
    downloadFile(`deepread-backup-${getTodayFileDate()}.json`, JSON.stringify(getBackupData(), null, 2), 'application/json;charset=utf-8');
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
      if (Array.isArray(parsed.importedDictionary)) {
        storage.saveImportedDictionary(parsed.importedDictionary as DictionaryEntry[]);
      } else {
        storage.saveImportedDictionary([]);
      }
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
      ['text/word', 'phonetic', 'partOfSpeech', 'meaningCn', 'meaningEn', 'status', 'sourceArticleTitle', 'sourceSentence', 'dictionarySource', 'createdAt'],
      ...storage.getVocabulary().map((word) => [
        word.word,
        word.phonetic ?? word.ipa ?? word.pronunciation ?? '',
        word.partOfSpeech ?? '',
        word.meaningCn ?? '',
        word.meaningEn ?? '',
        word.status ?? 'new',
        word.articleId ? articleTitleById.get(word.articleId) ?? word.articleId : '',
        word.sourceText ?? word.examples[0] ?? '',
        word.dictionarySource ?? '',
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
    <PageShell>
      <PageHeader
        eyebrow="Local data"
        title="Backup & Export"
        description="Back up local learning data and export study materials"
      />

      {message && <div className={message.type === 'success' ? 'message-success' : 'message-error'}>{message.text}</div>}

      <StatsGrid>
        <StatCard value={articles.length} label="Articles" />
        <StatCard value={vocabulary.length} label="Vocabulary" />
        <StatCard value={sentenceNotes.length} label="Sentences" />
      </StatsGrid>

      <section className="surface-card space-y-4">
        <div className="flex items-center gap-3">
          <SectionPill>备份</SectionPill>
          <div>
            <h3 className="section-title">全量备份</h3>
            <p className="section-description">导出整套本地数据，导入时会覆盖当前学习进度。</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button type="button" variant="primary" size="lg" onClick={handleExportAll}>
            导出全部数据
          </Button>
          <Button type="button" variant="secondary" size="lg" onClick={handleImportClick}>
            导入全部数据
          </Button>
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
        <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">备份 JSON 不会包含你的真实 API Key，导入时也会忽略 API Key。</p>
      </section>

      <section className="surface-card space-y-4">
        <div className="flex items-center gap-3">
          <SectionPill>导出</SectionPill>
          <div>
            <h3 className="section-title">学习资料导出</h3>
            <p className="section-description">导出词汇与句子库，便于单独归档或迁移。</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button type="button" variant="secondary" size="lg" onClick={handleExportVocabularyCsv}>
            导出 Vocabulary CSV
          </Button>
          <Button type="button" variant="secondary" size="lg" onClick={handleExportSentenceMarkdown}>
            导出 Sentence Bank Markdown
          </Button>
        </div>
      </section>

      <section className="surface-card space-y-4 border-rose-200/60 bg-rose-50/40 dark:border-rose-900/40 dark:bg-rose-950/10">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center rounded-full border border-rose-200/70 bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-600 dark:border-rose-900/50 dark:bg-white/[0.05] dark:text-rose-400">
            危险
          </span>
          <div>
            <h3 className="section-title text-rose-900 dark:text-rose-300">危险操作</h3>
            <p className="section-description text-rose-800/80 dark:text-rose-200/80">清空本地学习数据会删除文章、生词与句子库，但保留 AI 设置。</p>
          </div>
        </div>
        <div className="space-y-3">
          <Button type="button" variant="danger" size="lg" className="w-full" onClick={handleClearLearningData}>
            清空本地学习数据
          </Button>
          <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
            此操作会清除文章、词汇、句子笔记和当前文章 ID。AI 设置将被保留。
          </p>
        </div>
      </section>
    </PageShell>
  );
}
