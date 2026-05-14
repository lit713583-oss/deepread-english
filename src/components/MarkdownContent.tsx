import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="deepread-markdown text-[0.95em] leading-[inherit] text-slate-700 dark:text-slate-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => (
            <h2 className="mt-5 mb-2 rounded-md border-l-2 border-slate-400 bg-slate-100/70 px-3 py-2 text-sm font-semibold text-slate-900 dark:border-slate-500 dark:bg-white/[0.06] dark:text-slate-50">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-5 mb-2 border-b border-slate-200/90 pb-1 text-sm font-bold tracking-tight text-slate-900 dark:border-white/10 dark:text-slate-50">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="mt-4 mb-1.5 text-[13px] font-bold uppercase tracking-wide text-slate-800 dark:text-slate-100">
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="my-2.5 leading-relaxed">{children}</p>,
          ol: ({ children }) => <ol className="my-4 list-decimal space-y-2 pl-5 marker:text-slate-500 dark:marker:text-slate-400">{children}</ol>,
          ul: ({ children }) => <ul className="my-4 list-disc space-y-2 pl-5 marker:text-slate-500 dark:marker:text-slate-400">{children}</ul>,
          li: ({ children }) => <li className="pl-1 leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-4 rounded-lg border-l-[3px] border-slate-400/80 bg-slate-100/50 px-4 py-3 text-[0.96em] leading-relaxed text-slate-700 dark:border-slate-500 dark:bg-white/[0.05] dark:text-slate-200">
              {children}
            </blockquote>
          ),
          strong: ({ children }) => (
            <strong className="rounded px-1 py-0.5 font-extrabold text-slate-950 bg-amber-100/70 underline decoration-amber-500/70 decoration-2 underline-offset-[3px] dark:bg-amber-400/18 dark:text-amber-50 dark:decoration-amber-300/60">
              {children}
            </strong>
          ),
          code: ({ children }) => (
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.92em] text-slate-800 dark:bg-white/[0.08] dark:text-slate-100">
              {children}
            </code>
          ),
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-white/10">
              <table className="min-w-[640px] w-full border-collapse text-xs">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-left font-semibold text-slate-800 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-100">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-t border-slate-200 px-3 py-2 align-top dark:border-white/10">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
