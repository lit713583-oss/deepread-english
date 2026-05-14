import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Plus, Search, Trash2 } from 'lucide-react';
import { PageHeader, PageShell } from '../components/PageLayout';
import { DOCUMENT_CATEGORY_LABEL } from '../lib/articleStats';
import { storage } from '../lib/storage';
import { mockDocuments } from '../mocks/data';
import type { Document, DocumentCategory } from '../types';

type LibrarySort = 'opened' | 'added' | 'title' | 'progress';

function timeValue(iso?: string): number {
  if (!iso) {
    return 0;
  }

  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}

function normalizeCategoryValue(value: Document['category']): DocumentCategory {
  if (value === 'IELTS' || value === 'ielts') {
    return 'ielts';
  }

  if (value === 'article' || value === 'novel' || value === 'academic' || value === 'custom') {
    return value;
  }

  return 'article';
}

export function Library() {
  const navigate = useNavigate();
  const [articles, setArticles] = useState<Document[]>(() => storage.initializeArticles(mockDocuments));
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<DocumentCategory | 'all'>('all');
  const [tagFilter, setTagFilter] = useState('');
  const [sortBy, setSortBy] = useState<LibrarySort>('opened');

  const tagNeedles = useMemo(() => {
    return tagFilter
      .toLowerCase()
      .split(/[,，;；\s]+/)
      .map((tag) => tag.trim())
      .filter(Boolean);
  }, [tagFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return articles.filter((article) => {
      if (categoryFilter !== 'all' && normalizeCategoryValue(article.category) !== categoryFilter) {
        return false;
      }

      if (tagNeedles.length > 0) {
        const tags = (article.tags ?? []).map((tag) => tag.toLowerCase());
        const hit = tagNeedles.every((needle) => tags.some((tag) => tag.includes(needle)));
        if (!hit) {
          return false;
        }
      }

      if (!q) {
        return true;
      }

      const inTitle = article.title.toLowerCase().includes(q);
      const inContent = article.content.toLowerCase().includes(q);
      return inTitle || inContent;
    });
  }, [articles, categoryFilter, query, tagNeedles]);

  const sorted = useMemo(() => {
    const list = [...filtered];

    if (sortBy === 'title') {
      return list.sort((a, b) => a.title.localeCompare(b.title, 'en'));
    }

    if (sortBy === 'added') {
      return list.sort((a, b) => timeValue(b.createdAt) - timeValue(a.createdAt));
    }

    if (sortBy === 'progress') {
      return list.sort((a, b) => (b.readingProgress ?? 0) - (a.readingProgress ?? 0));
    }

    return list.sort((a, b) => timeValue(b.lastOpenedAt) - timeValue(a.lastOpenedAt));
  }, [filtered, sortBy]);

  const handleDelete = (article: Document) => {
    if (!window.confirm(`确定删除「${article.title}」吗？此操作不可恢复。`)) {
      return;
    }

    const remaining = storage.removeArticle(article.id);
    if (storage.getCurrentArticleId() === article.id) {
      if (remaining[0]?.id) {
        storage.saveCurrentArticleId(remaining[0].id);
      } else {
        storage.clearCurrentArticleId();
      }
    }

    setArticles(remaining);
  };

  const openReader = (id: string) => {
    storage.saveCurrentArticleId(id);
    navigate(`/reader?doc=${encodeURIComponent(id)}`);
  };

  const continueReading = (article: Document) => {
    storage.saveCurrentArticleId(article.id);
    navigate(`/reader?doc=${encodeURIComponent(article.id)}`);
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow="Library"
        title="文档库"
        description="搜索、筛选并管理本地文章，继续阅读或打开 Reader。"
        action={
          <Link to="/import" className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            导入文章
          </Link>
        }
      />

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="relative max-w-xl flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索标题或正文…"
            className="form-control pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value as DocumentCategory | 'all')}
            className="form-control w-auto min-w-[140px]"
          >
            <option value="all">全部分类</option>
            {(Object.keys(DOCUMENT_CATEGORY_LABEL) as DocumentCategory[]).map((key) => (
              <option key={key} value={key}>
                {DOCUMENT_CATEGORY_LABEL[key]}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={tagFilter}
            onChange={(event) => setTagFilter(event.target.value)}
            placeholder="标签筛选"
            className="form-control w-auto min-w-[140px]"
          />
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as LibrarySort)}
            className="form-control w-auto min-w-[180px]"
          >
            <option value="opened">最近打开</option>
            <option value="added">最近添加</option>
            <option value="title">标题</option>
            <option value="progress">阅读进度</option>
          </select>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="surface-card py-16 text-center text-slate-600 dark:text-slate-300">
          <p className="mb-4 text-lg font-medium text-slate-900 dark:text-slate-50">暂无符合条件的文档</p>
          <p className="mb-6 text-sm">去导入一篇英文文章，或调整筛选条件。</p>
          <Link to="/import" className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            导入文章
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sorted.map((article) => {
            const cat = normalizeCategoryValue(article.category);
            const progress = article.readingProgress ?? 0;

            return (
              <div key={article.id} className="surface-card flex flex-col p-5">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-semibold text-slate-900 dark:text-slate-50">{article.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="subtle-badge mr-2">{DOCUMENT_CATEGORY_LABEL[cat]}</span>
                    {article.tags && article.tags.length > 0 ? (
                      <span>{article.tags.join(' · ')}</span>
                    ) : (
                      <span>无标签</span>
                    )}
                  </p>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <div>
                      <dt className="text-slate-400 dark:text-slate-500">词数</dt>
                      <dd>{article.wordCount ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 dark:text-slate-500">句数</dt>
                      <dd>{article.sentenceCount ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 dark:text-slate-500">进度</dt>
                      <dd>{progress}%</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400 dark:text-slate-500">最近打开</dt>
                      <dd>{article.lastOpenedAt ? new Date(article.lastOpenedAt).toLocaleString('zh-CN') : '—'}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate-400 dark:text-slate-500">创建时间</dt>
                      <dd>{article.createdAt ? new Date(article.createdAt).toLocaleString('zh-CN') : '—'}</dd>
                    </div>
                  </dl>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200/80 pt-4 dark:border-white/10">
                  <button type="button" onClick={() => continueReading(article)} className="btn-primary flex-1 py-2 text-sm">
                    继续阅读
                  </button>
                  <button
                    type="button"
                    onClick={() => openReader(article.id)}
                    className="btn-secondary inline-flex flex-1 items-center justify-center gap-1 py-2 text-sm"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Reader
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(article)}
                    className="btn-ghost inline-flex items-center gap-1 py-2 text-rose-600 dark:text-rose-300"
                    aria-label="删除"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
