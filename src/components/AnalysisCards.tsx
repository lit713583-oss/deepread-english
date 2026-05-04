import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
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

export function AnalysisSectionCard({
  title,
  content,
  isCollapsed = false,
  onToggle,
}: AnalysisSection & { isCollapsed?: boolean; onToggle?: () => void }) {
  return (
    <section className="analysis-section-card">
      <button
        type="button"
        onClick={onToggle}
        className={`analysis-section-header w-full text-left ${onToggle ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <span className="analysis-section-rule" />
        <h4 className="analysis-section-title flex-1">{title}</h4>
        {onToggle ? (
          isCollapsed ? (
            <ChevronRight className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          )
        ) : null}
      </button>
      {!isCollapsed && <MarkdownContent content={content} />}
    </section>
  );
}

export function AnalysisWorkspace({ analysis, footer }: { analysis: string; footer?: ReactNode }) {
  const sections = useMemo(() => splitMarkdownSections(analysis), [analysis]);
  const sectionKeys = useMemo(
    () => sections.map((section, index) => `${index}-${section.title}-${section.content.slice(0, 16)}`),
    [sections],
  );
  const [collapsedState, setCollapsedState] = useState<{ analysis: string; keys: Set<string> }>(() => ({
    analysis,
    keys: new Set(),
  }));
  const collapsedSectionKeys = collapsedState.analysis === analysis ? collapsedState.keys : new Set<string>();

  const collapseAll = () => setCollapsedState({ analysis, keys: new Set(sectionKeys) });
  const expandAll = () => setCollapsedState({ analysis, keys: new Set() });
  const toggleSection = (sectionKey: string) => {
    setCollapsedState((currentState) => {
      const nextKeys = new Set(currentState.analysis === analysis ? currentState.keys : []);

      if (nextKeys.has(sectionKey)) {
        nextKeys.delete(sectionKey);
      } else {
        nextKeys.add(sectionKey);
      }

      return { analysis, keys: nextKeys };
    });
  };

  return (
    <div className="analysis-workspace">
      {sections.length > 1 && (
        <div className="flex justify-end gap-2">
          <button type="button" onClick={expandAll} className="btn-secondary px-3 py-1 text-xs">
            全部展开
          </button>
          <button type="button" onClick={collapseAll} className="btn-secondary px-3 py-1 text-xs">
            全部收起
          </button>
        </div>
      )}
      <div className="space-y-3">
        {sections.map((section, index) => {
          const sectionKey = sectionKeys[index];

          return (
          <AnalysisSectionCard
            key={sectionKey}
            title={section.title}
            content={section.content}
            isCollapsed={collapsedSectionKeys.has(sectionKey)}
            onToggle={() => toggleSection(sectionKey)}
          />
          );
        })}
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
