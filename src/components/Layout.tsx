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
      <header data-app-topbar="true" className="border-b border-white/60 bg-stone-50/70 backdrop-blur-xl dark:border-white/10 dark:bg-[#191c1f]/75">
        <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-6 px-6 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="whitespace-nowrap text-2xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
              DeepRead English
            </h1>
            <p className="hidden rounded-full border border-white/70 bg-white/50 px-2.5 py-1 text-xs text-slate-500 shadow-sm shadow-slate-200/40 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-400 dark:shadow-none md:block">
              Close reading workspace
            </p>
          </div>
          <nav className="min-w-0">
            <div className="flex gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-medium transition-colors ${
                    isActive(item.to)
                      ? 'bg-white text-slate-950 shadow-sm shadow-slate-200/70 dark:bg-white/[0.12] dark:text-slate-50 dark:shadow-none'
                      : 'text-slate-600 hover:bg-white/55 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.07] dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4 opacity-65" />
                  {item.label}
                </Link>
              );
            })}
            </div>
          </nav>
        </div>
      </header>

      <main className="flex-1 overflow-auto bg-stone-100 dark:bg-[#151718]">
        {children}
      </main>
    </div>
  );
}
