import type { ReactNode } from 'react';
import { MarkdownContent } from './MarkdownContent';

type AnalysisSection = {
  title: string;
  content: string;
};

function splitMarkdownSections(markdown: string): AnalysisSection[] {
  const lines = markdown.split(/\r?\n/);
  const sections: AnalysisSection[] = [];
  let currentTitle = '精读概览';
  let currentLines: string[] = [];
  let hasHeading = false;

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+)$/);

    if (headingMatch) {
      const headingTitle = headingMatch[1].trim();

      if (/^(close reading|精读卡片|ai 精读)$/i.test(headingTitle)) {
        continue;
      }

      if (currentLines.join('\n').trim()) {
        sections.push({
          title: currentTitle,
          content: currentLines.join('\n').trim(),
        });
      }

      currentTitle = headingTitle;
      currentLines = [];
      hasHeading = true;
      continue;
    }

    currentLines.push(line);
  }

  if (currentLines.join('\n').trim()) {
    sections.push({
      title: hasHeading ? currentTitle : 'AI 精读',
      content: currentLines.join('\n').trim(),
    });
  }

  return sections.length > 0 ? sections : [{ title: 'AI 精读', content: markdown }];
}

export function AnalysisSectionCard({ title, content }: AnalysisSection) {
  return (
    <section className="analysis-section-card">
      <div className="analysis-section-header">
        <span className="analysis-section-rule" />
        <h4 className="analysis-section-title">{title}</h4>
      </div>
      <MarkdownContent content={content} />
    </section>
  );
}

export function AnalysisWorkspace({ analysis, footer }: { analysis: string; footer?: ReactNode }) {
  const sections = splitMarkdownSections(analysis);

  return (
    <div className="analysis-workspace">
      <div className="space-y-3">
        {sections.map((section) => (
          <AnalysisSectionCard
            key={`${section.title}-${section.content.slice(0, 16)}`}
            title={section.title}
            content={section.content}
          />
        ))}
      </div>
      {footer ? <div>{footer}</div> : null}
    </div>
  );
}

export function SentencePreviewCard({ children, badges }: { children: ReactNode; badges?: ReactNode }) {
  return (
    <section className="tool-section">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
        当前句子
      </p>
      <p className="text-[inherit] leading-[inherit] text-slate-900 dark:text-slate-50">
        {children}
      </p>
      {badges ? <div className="mt-3 flex flex-wrap gap-2 text-xs">{badges}</div> : null}
    </section>
  );
}

export function TranslationCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="analysis-section-card">
      <h4 className="analysis-section-title">{title}</h4>
      {children}
    </section>
  );
}

export function TermToolCard({ title, content, footer }: { title: string; content: string; footer?: ReactNode }) {
  return (
    <section className="analysis-workspace">
      <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-50">
        {title}
      </h3>
      <AnalysisSectionCard title="解释" content={content} />
      {footer ? <div>{footer}</div> : null}
    </section>
  );
}
