import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, PageShell } from '../components/PageLayout';
import { SelectControl } from '../components/SelectControl';
import {
  computeDocumentStats,
  deriveTitleFromFirstLine,
  DOCUMENT_CATEGORY_LABEL,
  uniquifyArticleTitle,
} from '../lib/articleStats';
import { storage } from '../lib/storage';
import type { Document, DocumentCategory, DocumentFileType } from '../types';

/** 简单的 djb2 哈希算法，用于内容去重 */
function computeContentHash(content: string): string {
  let hash = 5381;
  const normalized = content.replace(/\s+/g, ' ').trim().toLowerCase();
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 33) ^ normalized.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

const categories: DocumentCategory[] = ['ielts', 'article', 'novel', 'academic', 'custom'];

const fileTypeOptions: Array<{ value: DocumentFileType; label: string }> = [
  { value: 'text', label: 'Plain text' },
  { value: 'markdown', label: 'Markdown' },
];

function createArticleId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `article_${Date.now()}`;
}

function splitParagraphs(content: string): string[] {
  return content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function createPreview(content: string): string {
  const compactContent = content.replace(/\s+/g, ' ').trim();
  return compactContent.length > 160 ? `${compactContent.slice(0, 160)}...` : compactContent;
}

function parseTagsInput(raw: string): string[] {
  return raw
    .split(/[,，;；\n]/)
    .map((tag) => tag.trim())
    .filter(Boolean);
}

const MIN_WORDS = 20;

export function ImportArticle() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('article');
  const [tagsInput, setTagsInput] = useState('');
  const [fileType, setFileType] = useState<DocumentFileType>('text');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const trimmedContent = content.trim();

  const previewStats = useMemo(() => {
    if (!trimmedContent) {
      return null;
    }

    return computeDocumentStats(trimmedContent);
  }, [trimmedContent]);

  const previewTitle = useMemo(() => {
    const manual = title.trim();
    if (manual) {
      return manual;
    }

    return deriveTitleFromFirstLine(trimmedContent);
  }, [title, trimmedContent]);

  const handleSaveAndRead = () => {
    if (isSaving) {
      return;
    }

    setError('');

    if (!trimmedContent) {
      setError('正文不能为空。请粘贴英文文本或 Markdown。');
      return;
    }

    const stats = computeDocumentStats(trimmedContent);

    if (stats.wordCount < MIN_WORDS) {
      setError(`正文过短：当前约 ${stats.wordCount} 个英文词，建议至少 ${MIN_WORDS} 词后再保存。`);
      return;
    }

    setIsSaving(true);

    try {
      const existing = storage.getArticles();
      const baseTitle = title.trim() || deriveTitleFromFirstLine(trimmedContent);
      const normalizedTitle = baseTitle.trim().toLowerCase();
      const contentHash = computeContentHash(trimmedContent);

      // 检查是否存在同标题同内容的文章
      const duplicate = existing.find(
        (article) => article.title.trim().toLowerCase() === normalizedTitle && article.contentHash === contentHash,
      );

      if (duplicate) {
        storage.saveCurrentArticleId(duplicate.id);
        navigate(`/reader?doc=${encodeURIComponent(duplicate.id)}`);
        setIsSaving(false);
        return;
      }

      const finalTitle = uniquifyArticleTitle(baseTitle, existing.map((article) => article.title));
      const now = new Date().toISOString();
      const trimmedSource = source.trim();
      const tags = parseTagsInput(tagsInput);

      const article: Document = {
        id: createArticleId(),
        title: finalTitle,
        author: trimmedSource || undefined,
        source: trimmedSource || undefined,
        preview: createPreview(trimmedContent),
        content: trimmedContent,
        category,
        paragraphs: splitParagraphs(trimmedContent),
        wordCount: stats.wordCount,
        sentenceCount: stats.sentenceCount,
        paragraphCount: stats.paragraphCount,
        sourceType: 'pasted',
        fileType,
        tags: tags.length > 0 ? tags : undefined,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: now,
        readingProgress: 0,
        contentHash,
      };

      storage.addArticle(article);
      storage.saveCurrentArticleId(article.id);
      navigate(`/reader?doc=${encodeURIComponent(article.id)}`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : '保存失败，请重试或检查浏览器存储空间。');
      setIsSaving(false);
    }
  };

  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Import"
        title="导入文章"
        description="粘贴纯文本或 Markdown，保存到本地文档库并在 Reader 中打开。"
      />

      {error && <div className="message-error">{error}</div>}

      <section className="surface-card">
        <div className="space-y-4">
          <div>
            <label className="form-label">正文格式</label>
            <SelectControl
              value={fileType}
              onChange={setFileType}
              options={fileTypeOptions}
              ariaLabel="Import text format"
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Markdown 仍以句子精读为主，复杂排版可能在 Reader 中按纯文本分句显示。
            </p>
          </div>

          <div>
            <label className="form-label">标题（可空，将从首行自动生成）</label>
            <input
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setError('');
              }}
              placeholder="留空则使用正文第一行"
              className="form-control"
            />
          </div>

          <div>
            <label className="form-label">作者 / 来源（可选）</label>
            <input
              type="text"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              placeholder="Optional source"
              className="form-control"
            />
          </div>

          <div>
            <label className="form-label">分类</label>
            <SelectControl
              value={category}
              onChange={setCategory}
              options={categories.map((categoryOption) => ({
                value: categoryOption,
                label: DOCUMENT_CATEGORY_LABEL[categoryOption],
              }))}
              ariaLabel="Import article category"
            />
          </div>

          <div>
            <label className="form-label">标签（逗号或分号分隔）</label>
            <input
              type="text"
              value={tagsInput}
              onChange={(event) => setTagsInput(event.target.value)}
              placeholder="e.g. ielts, environment"
              className="form-control"
            />
          </div>

          <div>
            <label className="form-label">正文</label>
            <textarea
              value={content}
              onChange={(event) => {
                setContent(event.target.value);
                setError('');
              }}
              placeholder="在此粘贴英文文章或 Markdown…"
              rows={14}
              className="form-control resize-y py-3"
            />
          </div>

          {previewStats && trimmedContent ? (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 text-sm dark:border-white/10 dark:bg-white/[0.04]">
              <p className="font-medium text-slate-900 dark:text-slate-50">导入前预览</p>
              <ul className="mt-2 space-y-1 text-slate-600 dark:text-slate-300">
                <li>
                  <span className="text-slate-500 dark:text-slate-400">标题：</span>
                  {previewTitle}
                </li>
                <li>
                  <span className="text-slate-500 dark:text-slate-400">字数（英文词）：</span>
                  {previewStats.wordCount}
                </li>
                <li>
                  <span className="text-slate-500 dark:text-slate-400">句子数：</span>
                  {previewStats.sentenceCount}
                </li>
                <li>
                  <span className="text-slate-500 dark:text-slate-400">段落数：</span>
                  {previewStats.paragraphCount}
                </li>
              </ul>
              {previewStats.wordCount < MIN_WORDS ? (
                <p className="mt-2 text-amber-700 dark:text-amber-300">正文仍偏短，保存需要至少 {MIN_WORDS} 个英文词。</p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleSaveAndRead}
              disabled={isSaving}
              className="btn-primary flex-1 py-3 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? '保存中…' : '保存并阅读'}
            </button>
            <button type="button" onClick={() => navigate('/')} className="btn-secondary flex-1 py-3">
              取消
            </button>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
