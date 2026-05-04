import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { storage } from '../lib/storage';

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [theme, setTheme] = useState(() => storage.getReaderSettings().theme);

  const isActive = (path: string) => location.pathname === path;
  const navItems = [
    { to: '/', label: 'Dashboard' },
    { to: '/reader', label: 'Reader' },
    { to: '/vocabulary', label: 'Vocabulary' },
    { to: '/sentences', label: 'Sentences' },
    { to: '/review', label: 'Review' },
    { to: '/backup', label: 'Backup' },
    { to: '/settings', label: 'Settings' },
  ];

  useEffect(() => {
    const syncTheme = () => setTheme(storage.getReaderSettings().theme);
    window.addEventListener('deepread:settings-saved', syncTheme);
    return () => window.removeEventListener('deepread:settings-saved', syncTheme);
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldUseDark = theme === 'dark' || (theme === 'auto' && prefersDark);
      document.documentElement.classList.toggle('dark', shouldUseDark);
    };

    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', applyTheme);
    return () => mediaQuery.removeEventListener('change', applyTheme);
  }, [theme]);

  return (
    <div className="flex h-screen flex-col bg-stone-100 text-slate-900 dark:bg-[#151718] dark:text-slate-100">
      <header className="border-b border-slate-200/80 bg-stone-50/85 backdrop-blur dark:border-white/10 dark:bg-[#191c1f]/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
              DeepRead English
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Quiet close reading workspace
            </p>
          </div>
        </div>
      </header>

      <nav className="border-b border-slate-200/80 bg-stone-50/75 backdrop-blur dark:border-white/10 dark:bg-[#191c1f]/80">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex gap-1 overflow-x-auto py-2">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive(item.to)
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.07] dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      <main className="flex-1 overflow-auto bg-stone-100 dark:bg-[#151718]">
        {children}
      </main>
    </div>
  );
}
