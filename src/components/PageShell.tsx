import React from 'react';

interface PageShellProps {
  children: React.ReactNode;
  className?: string;
}

export function PageShell({ children, className = '' }: PageShellProps) {
  return (
    <div className={`min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 transition-colors duration-300 ${className}`}>
      {children}
    </div>
  );
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}

export function PageHeader({ title, subtitle, children }: PageHeaderProps) {
  return (
    <div className="border-b border-white/40 bg-white/50 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/40">
      <div className="mx-auto max-w-[1120px] px-6 py-8">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
              {title}
            </h1>
            {subtitle && (
              <p className="text-lg text-slate-600 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

interface PageSectionProps {
  children: React.ReactNode;
  className?: string;
}

export function PageSection({ children, className = '' }: PageSectionProps) {
  return (
    <div className={`mx-auto max-w-[1120px] px-6 py-8 ${className}`}>
      {children}
    </div>
  );
}
