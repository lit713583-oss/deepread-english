import type { ReactNode } from 'react';

export function PageShell({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <div className={narrow ? 'page-shell page-shell--narrow' : 'page-shell'}>
      <div className="page-content">
        {children}
      </div>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <p className="page-kicker">{eyebrow}</p>
        <h1 className="page-title mt-2">{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}

export function PageSection({
  title,
  description,
  action,
  children,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="page-section">
      {(title || description || action) && (
        <div className="section-header">
          <div>
            {title ? <h2 className="section-title">{title}</h2> : null}
            {description ? <p className="section-description">{description}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatsGrid({ children }: { children: ReactNode }) {
  return <section className="stats-grid">{children}</section>;
}

export function StatCard({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="surface-card">
      <div className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
        {value}
      </div>
      <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {label}
      </div>
    </div>
  );
}

export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={['filter-bar', className].filter(Boolean).join(' ')}>{children}</div>;
}
