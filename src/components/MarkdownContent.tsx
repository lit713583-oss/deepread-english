import ReactMarkdown from 'react-markdown';

export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-2 prose-li:my-1 prose-headings:mt-3 prose-headings:mb-2">
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  );
}
