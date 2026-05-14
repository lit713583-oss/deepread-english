import { Link } from 'react-router-dom';
import { BookOpen, Library as LibraryIcon, Plus } from 'lucide-react';
import { PageSection, PageShell, StatCard, StatsGrid } from '../components/PageLayout';
import { DOCUMENT_CATEGORY_LABEL } from '../lib/articleStats';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import type { Document, DocumentCategory, SentenceNote, WordEntry } from '../types';

function timeValue(iso?: string): number {
  if (!iso) {
    return 0;
  }

  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}

function sortWordsByAdded(words: WordEntry[]): WordEntry[] {
  return [...words].sort((a, b) => {
    const tb = new Date(b.addedAt).getTime();
    const ta = new Date(a.addedAt).getTime();
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });
}

function countReviewDue(vocabulary: WordEntry[], sentenceNotes: SentenceNote[]): number {
  const words = vocabulary.filter((word) => word.status === 'learning' || word.status === 'needs_review').length;
  const notes = sentenceNotes.filter((note) => note.status === 'learning' || note.status === 'needs_review').length;
  return words + notes;
}

function normalizeCategory(value: Document['category']): DocumentCategory {
  if (value === 'IELTS' || value === 'ielts') {
    return 'ielts';
  }

  if (value === 'article' || value === 'novel' || value === 'academic' || value === 'custom') {
    return value;
  }

  return 'article';
}

export function Dashboard() {
  const articles = storage.initializeArticles(mockDocuments);
  const vocabulary = storage.getVocabulary();
  const sentenceNotes = storage.getSentenceNotes();

  const reviewDue = countReviewDue(vocabulary, sentenceNotes);
  const recentWords = sortWordsByAdded(vocabulary).slice(0, 5);

  const continueArticle = (() => {
    if (articles.length === 0) {
      return null;
    }

    const byOpened = [...articles].sort((a, b) => timeValue(b.lastOpenedAt) - timeValue(a.lastOpenedAt));
    const top = byOpened[0];
    if (top?.lastOpenedAt) {
      return top;
    }

    return [...articles].sort((a, b) => timeValue(b.createdAt) - timeValue(a.createdAt))[0] ?? null;
  })();

  const recentOpened = [...articles]
    .filter((article) => article.lastOpenedAt)
    .sort((a, b) => timeValue(b.lastOpenedAt) - timeValue(a.lastOpenedAt))
    .slice(0, 6);

  const recentAdded = [...articles].sort((a, b) => timeValue(b.createdAt) - timeValue(a.createdAt)).slice(0, 6);

  return (
    <PageShell className="dashboard-home">
      <div className="dashboard-page">
        <section className="dashboard-overview">
          <div className="dashboard-overview-head">
            <div className="min-w-0">
              <h1 className="page-title">DeepRead English</h1>
              <p className="page-description">
                本地优先的精读工作台：文档库、阅读进度、生词与句子库、复习与备份。
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link to="/library" className="btn-secondary dashboard-import-action whitespace-nowrap">
                <LibraryIcon className="mr-1.5 inline h-4 w-4" />
                文档库
              </Link>
              <Link to="/import" className="btn-primary dashboard-import-action whitespace-nowrap">
                <Plus className="mr-1.5 inline h-4 w-4" />
                导入文章
              </Link>
            </div>
          </div>

          <StatsGrid>
            <StatCard value={articles.length} label="Articles" />
            <StatCard value={vocabulary.length} label="Vocabulary" />
            <StatCard value={sentenceNotes.length} label="Sentence notes" />
            <StatCard value={reviewDue} label="Review queue" />
          </StatsGrid>
        </section>

        <PageSection title="继续阅读">
          {continueArticle ? (
            <div className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">最近打开</p>
                <h3 className="mt-1 truncate text-lg font-semibold text-slate-900 dark:text-slate-50">{continueArticle.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  进度约 {Math.round(continueArticle.readingProgress ?? 0)}%
                  {continueArticle.lastOpenedAt
                    ? ` · 上次 ${new Date(continueArticle.lastOpenedAt).toLocaleString('zh-CN')}`
                    : ''}
                </p>
                <div className="mt-3 h-2 max-w-md overflow-hidden rounded-full bg-slate-200/90 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.min(100, Math.max(0, continueArticle.readingProgress ?? 0))}%` }}
                  />
                </div>
              </div>
              <Link
                to={`/reader?doc=${encodeURIComponent(continueArticle.id)}`}
                className="btn-primary inline-flex shrink-0 items-center justify-center gap-2 py-3 sm:px-8"
                onClick={() => storage.saveCurrentArticleId(continueArticle.id)}
              >
                <BookOpen className="h-4 w-4" />
                继续阅读
              </Link>
            </div>
          ) : (
            <div className="surface-card p-8 text-center text-slate-600 dark:text-slate-300">
              <p className="mb-4">还没有文章。导入一篇即可开始。</p>
              <Link to="/import" className="btn-primary inline-flex items-center gap-2">
                <Plus className="h-4 w-4" />
                导入文章
              </Link>
            </div>
          )}
        </PageSection>

        <PageSection
          title="最近阅读"
          action={
            <Link to="/library" className="dashboard-section-action">
              查看全部
            </Link>
          }
        >
          {recentOpened.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-slate-600 dark:text-slate-300">
              暂无打开记录。在 Reader 或文档库中打开一篇文章即可出现在这里。
            </div>
          ) : (
            <div className="dashboard-card-grid">
              {recentOpened.map((doc) => (
                <Link
                  key={doc.id}
                  to={`/reader?doc=${encodeURIComponent(doc.id)}`}
                  className="surface-card transition-colors hover:bg-white dark:hover:bg-white/[0.07]"
                  onClick={() => storage.saveCurrentArticleId(doc.id)}
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <h4 className="min-w-0 flex-1 truncate font-semibold text-slate-900 dark:text-slate-50">{doc.title}</h4>
                    <span className="shrink-0 text-xs text-slate-500">{Math.round(doc.readingProgress ?? 0)}%</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {DOCUMENT_CATEGORY_LABEL[normalizeCategory(doc.category)]}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </PageSection>

        <PageSection
          title="最近添加"
          action={
            <Link to="/library" className="dashboard-section-action">
              查看全部
            </Link>
          }
        >
          {recentAdded.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-slate-600 dark:text-slate-300">
              暂无文章。
              <Link to="/import" className="ml-1 font-medium text-slate-900 underline dark:text-slate-100">
                去导入
              </Link>
            </div>
          ) : (
            <div className="dashboard-card-grid">
              {recentAdded.map((doc) => (
                <Link
                  key={`added-${doc.id}`}
                  to={`/reader?doc=${encodeURIComponent(doc.id)}`}
                  className="surface-card transition-colors hover:bg-white dark:hover:bg-white/[0.07]"
                  onClick={() => storage.saveCurrentArticleId(doc.id)}
                >
                  <h4 className="mb-2 truncate font-semibold text-slate-900 dark:text-slate-50">{doc.title}</h4>
                  <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{doc.preview}</p>
                </Link>
              ))}
            </div>
          )}
        </PageSection>

        <PageSection
          title="最近加入的生词"
          action={
            <Link to="/vocabulary" className="dashboard-section-action">
              查看全部
            </Link>
          }
        >
          {recentWords.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-slate-600 dark:text-slate-300">
              暂无生词。在阅读器中划词并加入生词本。
            </div>
          ) : (
            <div className="surface-card overflow-hidden p-0">
              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                {recentWords.map((word) => (
                  <Link
                    key={word.id}
                    to={`/vocabulary/${word.id}`}
                    className="block p-4 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-slate-50">{word.word}</p>
                        <p className="mt-1 font-serif text-sm text-slate-600 dark:text-slate-300">
                          {word.phonetic ?? word.pronunciation ?? '—'}
                        </p>
                        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{word.definition}</p>
                      </div>
                      <span
                        className={`subtle-badge shrink-0 whitespace-nowrap ${
                          word.difficulty === 'basic'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : word.difficulty === 'intermediate'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {word.difficulty}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </PageSection>
      </div>
    </PageShell>
  );
}
