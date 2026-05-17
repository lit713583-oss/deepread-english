import { Link } from 'react-router-dom';
import { BookOpen, Library as LibraryIcon, Plus } from 'lucide-react';
import { PageHeader, PageSection, PageShell, SectionPill, StatCard, StatsGrid } from '../components/PageLayout';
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
      <div className="space-y-6">
        <PageHeader
          eyebrow="HOME"
          title="DeepRead English"
          description="本地优先的精读工作台：文档库、阅读进度、生词与句子库、复习与备份。"
          action={
            <div className="flex flex-wrap gap-2">
              <Link to="/library" className="btn-secondary whitespace-nowrap">
                <LibraryIcon className="mr-1.5 inline h-4 w-4" />
                文档库
              </Link>
              <Link to="/import" className="btn-primary whitespace-nowrap">
                <Plus className="mr-1.5 inline h-4 w-4" />
                导入文章
              </Link>
            </div>
          }
          alignAction="center"
        />

        <StatsGrid className="dashboard-stats-grid">
          <StatCard className="dashboard-stat-card" value={String(articles.length)} label="Articles" />
          <StatCard className="dashboard-stat-card" value={String(vocabulary.length)} label="Vocabulary" />
          <StatCard className="dashboard-stat-card" value={String(sentenceNotes.length)} label="Sentences" />
          <StatCard className="dashboard-stat-card" value={String(reviewDue)} label="Review queue" />
        </StatsGrid>

        <PageSection title="继续阅读" description="从上次的阅读进度继续。">
          {continueArticle ? (
            <div className="surface-card flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 max-w-2xl flex-1">
                <SectionPill>最近打开</SectionPill>
                <h3 className="mt-3 truncate text-xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">{continueArticle.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  进度 {Math.round(continueArticle.readingProgress ?? 0)}%
                  {continueArticle.lastOpenedAt
                    ? ` · 上次 ${new Date(continueArticle.lastOpenedAt).toLocaleString('zh-CN')}`
                    : ''}
                </p>
                <div className="mt-3 h-2 w-full max-w-lg overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500"
                    style={{ width: `${Math.min(100, Math.max(0, continueArticle.readingProgress ?? 0))}%` }}
                  />
                </div>
              </div>
              <Link
                to={`/reader?doc=${encodeURIComponent(continueArticle.id)}`}
                className="btn-primary inline-flex shrink-0 items-center justify-center gap-2 self-start px-6 py-3 text-sm"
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

        <PageSection title="最近阅读" description="最近打开过的文章。">
          {recentOpened.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              暂无打开记录。在 Reader 或文档库中打开一篇文章即可出现在这里。
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {recentOpened.map((doc) => (
                <Link
                  key={doc.id}
                  to={`/reader?doc=${encodeURIComponent(doc.id)}`}
                  className="surface-card-compact flex h-full flex-col justify-between transition-colors hover:bg-white dark:hover:bg-white/[0.07]"
                  onClick={() => storage.saveCurrentArticleId(doc.id)}
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <h4 className="min-w-0 flex-1 truncate font-semibold text-slate-950 dark:text-slate-50">{doc.title}</h4>
                    <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium tabular-nums text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">{Math.round(doc.readingProgress ?? 0)}%</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {DOCUMENT_CATEGORY_LABEL[normalizeCategory(doc.category)]}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </PageSection>

        <PageSection title="最近添加" description="新导入的文章。">
          {recentAdded.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              暂无文章。
              <Link to="/import" className="ml-1 font-medium text-slate-900 underline underline-offset-2 dark:text-slate-100">
                去导入
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {recentAdded.map((doc) => (
                <Link
                  key={`added-${doc.id}`}
                  to={`/reader?doc=${encodeURIComponent(doc.id)}`}
                  className="surface-card-compact flex h-full flex-col transition-colors hover:bg-white dark:hover:bg-white/[0.07]"
                  onClick={() => storage.saveCurrentArticleId(doc.id)}
                >
                  <h4 className="truncate font-semibold text-slate-950 dark:text-slate-50">{doc.title}</h4>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{doc.preview}</p>
                </Link>
              ))}
            </div>
          )}
        </PageSection>

        <PageSection title="最近加入的生词" description="在阅读器中划词加入生词本。">
          {recentWords.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              暂无生词。在阅读器中划词并加入生词本。
            </div>
          ) : (
            <div className="surface-card p-2 space-y-2">
                {recentWords.map((word) => (
                  <Link
                    key={word.id}
                    to={`/vocabulary/${word.id}`}
                    className="flex items-start justify-between gap-4 p-3 rounded-xl transition-colors duration-150 hover:bg-slate-50/80 dark:hover:bg-white/[0.04]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-950 dark:text-slate-50">{word.word}</p>
                      <p className="mt-0.5 font-serif text-xs tracking-wide text-slate-400 dark:text-slate-500">
                        {word.phonetic ?? word.pronunciation ?? '—'}
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{word.definition}</p>
                    </div>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        word.difficulty === 'basic'
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                          : word.difficulty === 'intermediate'
                            ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400'
                      }`}
                    >
                      {word.difficulty}
                    </span>
                  </Link>
                ))}
            </div>
          )}
        </PageSection>
      </div>
    </PageShell>
  );
}
