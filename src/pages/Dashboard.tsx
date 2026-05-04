import { Link } from 'react-router-dom';
import { PageHeader, PageSection, PageShell, StatCard, StatsGrid } from '../components/PageLayout';
import { mockDocuments, mockVocabulary } from '../mocks/data';

export function Dashboard() {
  const recentVocabulary = mockVocabulary.slice(0, 5);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Desktop close reading"
        title="Welcome to DeepRead English"
        description="Improve your English reading skills with curated articles and interactive learning tools"
        action={<Link to="/import" className="btn-primary whitespace-nowrap">导入文章</Link>}
      />

      <StatsGrid>
        <StatCard value={mockDocuments.length} label="Articles Available" />
        <StatCard value={mockVocabulary.length} label="Words Saved" />
        <StatCard value={12} label="Total Reading Time (hours)" />
      </StatsGrid>

      <PageSection
        title="Featured Articles"
        action={<Link to="/reader" className="text-sm font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100">View All</Link>}
      >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mockDocuments.map((doc) => (
              <Link
                key={doc.id}
                to={`/reader?doc=${doc.id}`}
                className="surface-card transition-colors hover:bg-white dark:hover:bg-white/[0.07]"
              >
                <h4 className="font-semibold text-slate-900 dark:text-slate-50 mb-2">
                  {doc.title}
                </h4>
                {doc.author && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                    by {doc.author}
                  </p>
                )}
                <p className="text-slate-600 dark:text-slate-300 text-sm line-clamp-2">
                  {doc.preview}
                </p>
              </Link>
            ))}
          </div>
      </PageSection>

      <PageSection
        title="Recently Added Words"
        action={<Link to="/vocabulary" className="text-sm font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100">View All</Link>}
      >
          <div className="surface-card overflow-hidden p-0">
            <div className="divide-y divide-slate-200/80 dark:divide-white/10">
              {recentVocabulary.map((word) => (
                <div key={word.id} className="p-4 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-50">
                        {word.word}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        {word.pronunciation}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 mt-2">
                        {word.definition}
                      </p>
                    </div>
                    <span
                      className={`subtle-badge whitespace-nowrap ${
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
                </div>
              ))}
            </div>
          </div>
      </PageSection>
    </PageShell>
  );
}
