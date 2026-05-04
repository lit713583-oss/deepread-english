import { Link, useLocation } from 'react-router-dom';

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            🔖 DeepRead English
          </h1>
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-8">
            <Link
              to="/"
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                isActive('/') 
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400' 
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Dashboard
            </Link>
            <Link
              to="/reader"
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                isActive('/reader')
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Reader
            </Link>
            <Link
              to="/vocabulary"
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                isActive('/vocabulary')
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Vocabulary
            </Link>
            <Link
              to="/sentences"
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                isActive('/sentences')
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Sentence Bank
            </Link>
            <Link
              to="/review"
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                isActive('/review')
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Review
            </Link>
            <Link
              to="/backup"
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                isActive('/backup')
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Backup
            </Link>
            <Link
              to="/settings"
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                isActive('/settings')
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Settings
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-gray-50 dark:bg-gray-800">
        {children}
      </main>
    </div>
  );
}
