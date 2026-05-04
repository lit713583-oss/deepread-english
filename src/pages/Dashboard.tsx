import { Link } from 'react-router-dom';
import { mockDocuments, mockVocabulary } from '../mocks/data';

export function Dashboard() {
  const recentVocabulary = mockVocabulary.slice(0, 5);

  return (
    <div className="page-shell max-w-7xl">
      <div className="space-y-8">
        <section>
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="page-kicker">Desktop close reading</p>
              <h2 className="page-title mt-2">
                Welcome to DeepRead English
              </h2>
              <p className="page-description">
                Improve your English reading skills with curated articles and interactive learning tools
              </p>
            </div>
            <Link
              to="/import"
              className="btn-primary whitespace-nowrap"
            >
              导入文章
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="surface-card">
            <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
              {mockDocuments.length}
            </div>
            <div className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Articles Available
            </div>
          </div>
          <div className="surface-card">
            <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
              {mockVocabulary.length}
            </div>
            <div className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Words Saved
            </div>
          </div>
          <div className="surface-card">
            <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
              12
            </div>
            <div className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Total Reading Time (hours)
            </div>
          </div>
        </section>

        {/* Available Articles */}
        <section>
          <div className="flex justify-between items-center mb-4">
            <h3 className="section-title">
              Featured Articles
            </h3>
            <Link
              to="/reader"
              className="text-sm font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
            >
              View All
            </Link>
          </div>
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
        </section>

        {/* Recent Vocabulary */}
        <section>
          <div className="flex justify-between items-center mb-4">
            <h3 className="section-title">
              Recently Added Words
            </h3>
            <Link
              to="/vocabulary"
              className="text-sm font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
            >
              View All
            </Link>
          </div>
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
        </section>
      </div>
    </div>
  );
}
