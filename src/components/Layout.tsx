import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Archive, BookOpen, BookMarked, DatabaseBackup, Home, Library, RotateCcw, Settings as SettingsIcon } from 'lucide-react';
import { storage } from '../lib/storage';
import { applyReaderDisplayToDocument, READER_DISPLAY_CHANGED_EVENT } from '../lib/displaySettings';

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [readerUi, setReaderUi] = useState(() => storage.getReaderSettings());

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname === path || location.pathname.startsWith(`${path}/`);
  const navItems = [
    { to: '/', label: 'Dashboard', icon: Home },
    { to: '/library', label: 'Library', icon: BookMarked },
    { to: '/reader', label: 'Reader', icon: BookOpen },
    { to: '/vocabulary', label: 'Vocabulary', icon: Library },
    { to: '/sentences', label: 'Sentences', icon: Archive },
    { to: '/review', label: 'Review', icon: RotateCcw },
    { to: '/backup', label: 'Backup', icon: DatabaseBackup },
    { to: '/settings', label: 'Settings', icon: SettingsIcon },
  ];

  useEffect(() => {
    const sync = () => {
      const next = storage.getReaderSettings();
      setReaderUi(next);
      applyReaderDisplayToDocument(next);
    };
    sync();
    window.addEventListener('deepread:settings-saved', sync);
    window.addEventListener(READER_DISPLAY_CHANGED_EVENT, sync);
    return () => {
      window.removeEventListener('deepread:settings-saved', sync);
      window.removeEventListener(READER_DISPLAY_CHANGED_EVENT, sync);
    };
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldUseDark = readerUi.theme === 'dark' || (readerUi.theme === 'auto' && prefersDark);
      document.documentElement.classList.toggle('dark', shouldUseDark);
    };

    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', applyTheme);
    return () => mediaQuery.removeEventListener('change', applyTheme);
  }, [readerUi.theme]);

  return (
    <div className="flex h-screen flex-col bg-stone-100 text-slate-900 dark:bg-[#151718] dark:text-slate-100">
      <header data-app-topbar="true" className="w-full">
        <div className="app-topbar-shell">
          <div className="flex items-center gap-3">
            <nav className="hidden min-w-0 flex-1 lg:flex">
              <div className="flex w-full items-center justify-start gap-2 rounded-full border border-slate-200/60 bg-white/72 px-3 py-2 shadow-sm backdrop-blur-xl dark:border-white/8 dark:bg-slate-800/60 dark:shadow-none">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.to);
                  const isLowFreq = item.to === '/sentences' || item.to === '/backup';

                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`inline-flex min-h-[34px] items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-all ${
                        active
                          ? 'bg-white/80 text-slate-900 shadow-sm dark:bg-white/[0.10] dark:text-slate-50'
                          : isLowFreq
                            ? 'text-slate-400 hover:bg-white/50 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-300'
                            : 'text-slate-500 hover:bg-white/50 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-200'
                      }`}
                    >
                      <Icon className="h-4 w-4 opacity-70" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Right: Close workspace (lightweight) */}
            <div className="hidden items-center lg:flex">
              <Link
                to="/"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/60 px-5 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-white/80 hover:text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-400 dark:hover:bg-white/[0.10] dark:hover:text-slate-200"
              >
                Close workspace
              </Link>
            </div>
          </div>

          {/* Mobile: Horizontal scroll nav */}
          <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to);

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-white/[0.10] dark:text-slate-50'
                      : 'text-slate-500 hover:bg-white/55 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 opacity-60" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 overflow-auto bg-stone-100 dark:bg-[#151718]">
        {children}
      </main>
    </div>
  );
}
