import type { ReactNode } from 'react';

export function PageShell({
  children,
  narrow = false,
  className,
}: {
  children: ReactNode;
  narrow?: boolean;
  className?: string;
}) {
  const shellClass = [narrow ? 'page-shell page-shell--narrow' : 'page-shell', className].filter(Boolean).join(' ');
  return (
    <div className={shellClass}>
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
  alignAction = 'start',
  leadingIcon,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
  /** `center`：大屏下标题块与右侧操作区垂直居中对齐（如 Dashboard） */
  alignAction?: 'start' | 'center';
  /** 可选：标题左侧图标或装饰（如 Settings） */
  leadingIcon?: ReactNode;
}) {
  return (
    <header className={alignAction === 'center' ? 'page-header page-header--action-center' : 'page-header'}>
      <div className="flex min-w-0 gap-4">
        {leadingIcon ? (
          <div className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center squircle rounded-2xl border border-slate-200/70 bg-white/80 text-slate-600 shadow-sm shadow-slate-200/40 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-300 dark:shadow-none">
            {leadingIcon}
          </div>
        ) : null}
        <div className="min-w-0">
          <p className="page-kicker">{eyebrow}</p>
          <h1 className="page-title mt-1.5">{title}</h1>
          <p className="page-description">{description}</p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}

export function SectionPill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-slate-200/70 bg-white/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-400">
      {children}
    </span>
  );
}

export function PageSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={['page-section', className].filter(Boolean).join(' ')}>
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

export function StatsGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={['stats-grid', className].filter(Boolean).join(' ')}>{children}</section>;
}

export function StatCard({ value, label, className }: { value: ReactNode; label: string; className?: string }) {
  return (
    <div className={['surface-card', className].filter(Boolean).join(' ')}>
      <div className="stat-card-value text-3xl font-semibold text-slate-900 dark:text-slate-50">
        {value}
      </div>
      <div className="stat-card-label mt-1 text-sm text-slate-500 dark:text-slate-400">
        {label}
      </div>
    </div>
  );
}

export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={['filter-bar', className].filter(Boolean).join(' ')}>{children}</div>;
}
