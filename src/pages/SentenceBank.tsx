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
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            📝 Sentence Bank
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Review saved sentences and AI close-reading notes
          </p>
        </div>

        <div className="text-sm text-gray-600 dark:text-gray-400">
          Saved {sortedNotes.length} sentence{sortedNotes.length !== 1 ? 's' : ''}
        </div>

        {message && (
          <div className="bg-green-100 dark:bg-green-900 border border-green-400 dark:border-green-700 text-green-800 dark:text-green-200 px-4 py-3 rounded-lg">
            {message}
          </div>
        )}

        {sortedNotes.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {sortedNotes.map((note) => (
              <article
                key={note.id}
                className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6 hover:shadow-lg transition-shadow"
              >
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">
                      Sentence
                    </p>
                    <p className="text-lg leading-relaxed text-gray-900 dark:text-white">
                      {note.sentence}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">
                      AI 精读分析
                    </p>
                    <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-600 rounded p-4">
                      <MarkdownContent content={note.analysis ?? '暂无 AI 精读分析'} />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 text-sm text-gray-600 dark:text-gray-300 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-1">
                      <p>
                        <span className="font-medium text-gray-700 dark:text-gray-200">来源文章：</span>
                        {note.sourceArticleTitle}
                      </p>
                      <p>
                        <span className="font-medium text-gray-700 dark:text-gray-200">保存时间：</span>
                        {formatDate(note.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(note.id)}
                      className="px-3 py-2 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors text-sm font-medium"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400 text-lg">
              No saved sentences yet. Run AI close reading in Reader and save useful sentences here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
