import { Link } from 'react-router-dom';
import { mockDocuments, mockVocabulary } from '../mocks/data';

export function Dashboard() {
  const recentVocabulary = mockVocabulary.slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="space-y-8">
        {/* Welcome Section */}
        <section>
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Welcome to DeepRead English
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Improve your English reading skills with curated articles and interactive learning tools
              </p>
            </div>
            <Link
              to="/import"
              className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-medium whitespace-nowrap"
            >
              📥 导入文章
            </Link>
          </div>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {mockDocuments.length}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">
              Articles Available
            </div>
          </div>
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="text-3xl font-bold text-green-600 dark:text-green-400">
              {mockVocabulary.length}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">
              Words Saved
            </div>
          </div>
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
              12
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">
              Total Reading Time (hours)
            </div>
          </div>
        </section>

        {/* Available Articles */}
        <section>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              Featured Articles
            </h3>
            <Link
              to="/reader"
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mockDocuments.map((doc) => (
              <Link
                key={doc.id}
                to={`/reader?doc=${doc.id}`}
                className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6 hover:shadow-lg transition-shadow"
              >
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  {doc.title}
                </h4>
                {doc.author && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                    by {doc.author}
                  </p>
                )}
                <p className="text-gray-600 dark:text-gray-300 text-sm line-clamp-2">
                  {doc.preview}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Vocabulary */}
        <section>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              Recently Added Words
            </h3>
            <Link
              to="/vocabulary"
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              View All →
            </Link>
          </div>
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 overflow-hidden">
            <div className="divide-y divide-gray-200 dark:divide-gray-600">
              {recentVocabulary.map((word) => (
                <div key={word.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {word.word}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {word.pronunciation}
                      </p>
                      <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                        {word.definition}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded text-xs font-medium whitespace-nowrap ${
                        word.difficulty === 'basic'
                          ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                          : word.difficulty === 'intermediate'
                          ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200'
                          : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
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
