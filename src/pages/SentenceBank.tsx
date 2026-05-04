import { useMemo, useState } from 'react';
import { MarkdownContent } from '../components/MarkdownContent';
import { storage } from '../lib/storage';
import type { SentenceNote } from '../types';

function formatDate(date: string): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return '未知时间';
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsedDate);
}

export function SentenceBank() {
  const [sentenceNotes, setSentenceNotes] = useState<SentenceNote[]>(() => storage.getSentenceNotes());
  const [message, setMessage] = useState('');

  const sortedNotes = useMemo(() => {
    return [...sentenceNotes].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [sentenceNotes]);

  const handleDelete = (id: string) => {
    if (!window.confirm('确定删除这条句子笔记吗？')) {
      return;
    }

    storage.deleteSentenceNote(id);
    setSentenceNotes(storage.getSentenceNotes());
    setMessage('句子笔记已删除');
  };

  return (
    <div className="page-shell">
      <div className="space-y-6">
        <div>
          <p className="page-kicker">Close-reading archive</p>
          <h2 className="page-title mt-2">
            Sentence Bank
          </h2>
          <p className="page-description">
            Review saved sentences and AI close-reading notes
          </p>
        </div>

        <div className="text-sm text-slate-500 dark:text-slate-400">
          Saved {sortedNotes.length} sentence{sortedNotes.length !== 1 ? 's' : ''}
        </div>

        {message && (
          <div className="message-success">
            {message}
          </div>
        )}

        {sortedNotes.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {sortedNotes.map((note) => (
              <article
                key={note.id}
                className="surface-card"
              >
                <div className="space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      Sentence
                    </p>
                    <p className="text-lg leading-8 text-slate-900 dark:text-slate-50">
                      {note.sentence}
                    </p>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      AI 精读分析
                    </p>
                    <div className="soft-panel">
                      <MarkdownContent content={note.analysis ?? '暂无 AI 精读分析'} />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 text-sm text-slate-600 dark:text-slate-300 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-1">
                      <p>
                        <span className="font-medium text-slate-800 dark:text-slate-100">来源文章：</span>
                        {note.sourceArticleTitle}
                      </p>
                      <p>
                        <span className="font-medium text-slate-800 dark:text-slate-100">保存时间：</span>
                        {formatDate(note.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(note.id)}
                      className="btn-ghost text-rose-600 dark:text-rose-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="surface-card p-12 text-center">
            <p className="text-slate-500 dark:text-slate-400 text-lg">
              No saved sentences yet. Run AI close reading in Reader and save useful sentences here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
