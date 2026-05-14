import { Link } from 'react-router-dom';
import { PageSection, PageShell, StatCard, StatsGrid } from '../components/PageLayout';
import { mockDocuments, mockVocabulary } from '../mocks/data';
import { storage } from '../lib/storage';

export function Dashboard() {
  const articles = storage.initializeArticles(mockDocuments);
  const vocabulary = storage.getVocabulary();
  const featuredArticles = articles.length > 0 ? articles : mockDocuments;
  const recentVocabulary = (vocabulary.length > 0 ? vocabulary : mockVocabulary).slice(0, 5);

  return (
    <PageShell className="dashboard-home">
      <div className="dashboard-page">
        <section className="dashboard-overview">
          <div className="dashboard-overview-head">
            <div className="min-w-0">
              <h1 className="page-title">DeepRead English</h1>
              <p className="page-description">
                Your close reading workspace for articles, sentence analysis, vocabulary, and review.
              </p>
            </div>
            <Link to="/import" className="btn-primary dashboard-import-action whitespace-nowrap">
              导入文章
            </Link>
          </div>

          <StatsGrid>
            <StatCard value={featuredArticles.length} label="Articles Available" />
            <StatCard value={vocabulary.length || mockVocabulary.length} label="Words Saved" />
            <StatCard value={12} label="Total Reading Time (hours)" />
          </StatsGrid>
        </section>

        <PageSection
          title="Featured Articles"
          action={
            <Link to="/reader" className="dashboard-section-action">
              View All
            </Link>
          }
        >
          <div className="dashboard-card-grid">
            {featuredArticles.map((doc) => (
              <Link
                key={doc.id}
                to={`/reader?doc=${doc.id}`}
                className="surface-card transition-colors hover:bg-white dark:hover:bg-white/[0.07]"
              >
                <h4 className="mb-2 font-semibold text-slate-900 dark:text-slate-50">
                  {doc.title}
                </h4>
                {doc.author && (
                  <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
                    by {doc.author}
                  </p>
                )}
                <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                  {doc.preview}
                </p>
              </Link>
            ))}
          </div>
        </PageSection>

        <PageSection
          title="Recently Added Words"
          action={
            <Link to="/vocabulary" className="dashboard-section-action">
              View All
            </Link>
          }
        >
          <div className="surface-card overflow-hidden p-0">
            <div className="divide-y divide-slate-200/80 dark:divide-white/10">
              {recentVocabulary.map((word) => (
                <Link
                  key={word.id}
                  to={`/vocabulary/${word.id}`}
                  className="block p-4 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-slate-50">
                        {word.word}
                      </p>
                      <p className="mt-1 font-serif text-sm text-slate-600 dark:text-slate-300">
                        {word.phonetic ?? word.pronunciation ?? '—'}
                      </p>
                      <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                        {word.definition}
                      </p>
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
        </PageSection>
      </div>
    </PageShell>
  );
}
