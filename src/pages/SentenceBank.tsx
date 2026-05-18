import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnalysisWorkspace } from '../components/AnalysisCards';
import { PageHeader, PageShell } from '../components/PageLayout';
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

function AnalysisMeta({ note }: { note: SentenceNote }) {
  if (!note.analysisGeneratedAt && !note.analysisDetailLevel && !note.analysisModel && !note.analysisProvider) {
    return null;
  }

  return (
    <div className="tool-section-muted text-xs leading-5 text-slate-500 dark:text-slate-400">
      {note.analysisGeneratedAt && <span>Generated: {formatDate(note.analysisGeneratedAt)}</span>}
      {note.analysisDetailLevel && <span className="ml-3">Mode: {note.analysisDetailLevel}</span>}
      {(note.analysisModel || note.analysisProvider) && (
        <span className="ml-3">
          Model: {[note.analysisProvider, note.analysisModel].filter(Boolean).join(' / ')}
        </span>
      )}
    </div>
  );
}

export function SentenceBank() {
  const [sentenceNotes, setSentenceNotes] = useState<SentenceNote[]>(() => storage.getSentenceNotes());
  const [message, setMessage] = useState('');
  const [expandedNoteIds, setExpandedNoteIds] = useState<Set<string>>(() => new Set());
  const [showDeepInfo, setShowDeepInfo] = useState(false);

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
    setExpandedNoteIds((currentIds) => {
      const nextIds = new Set(currentIds);
      nextIds.delete(id);
      return nextIds;
    });
    setMessage('句子笔记已删除');
  };

  const toggleExpandedNote = (id: string) => {
    setExpandedNoteIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (nextIds.has(id)) {
        nextIds.delete(id);
      } else {
        nextIds.add(id);
      }
      return nextIds;
    });
  };

  const updateSentenceStatus = (id: string, status: SentenceNote['status']) => {
    const nextNotes = sentenceNotes.map((note) => (note.id === id ? { ...note, status } : note));
    storage.saveSentenceNotes(nextNotes);
    setSentenceNotes(nextNotes);
    setMessage(status === 'mastered' ? '句子已标记为掌握' : '句子已标记为继续学习');
  };

  const reviewableSentenceCount = sentenceNotes.filter((note) => note.status !== 'mastered' && note.status !== 'ignored').length;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Close-reading archive"
        title="Sentence Bank"
        description="Review saved sentences and AI close-reading notes"
        action={
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={() => setShowDeepInfo((v) => !v)}>
              {showDeepInfo ? '收起深度信息' : '显示深度信息'}
            </button>
            <Link to="/review" className="btn-primary px-3 py-2 text-xs">
              去复习
            </Link>
          </div>
        }
      />

        <div className="text-sm text-slate-500 dark:text-slate-400">
          Saved {sortedNotes.length} sentence{sortedNotes.length !== 1 ? 's' : ''} · Reviewable {reviewableSentenceCount}
        </div>

        {message && (
          <div className="message-success">
            {message}
          </div>
        )}

        {sortedNotes.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {sortedNotes.map((note) => {
                const isExpanded = expandedNoteIds.has(note.id);

                return (
              <article
                key={note.id}
                className="surface-card"
              >
                <div className="space-y-4">
                  <button type="button" onClick={() => toggleExpandedNote(note.id)} className="w-full text-left">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      Sentence
                    </p>
                    <p className="line-clamp-3 text-lg leading-8 text-slate-900 dark:text-slate-50">
                      {note.sentence}
                    </p>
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
                      <p>
                        <span className="font-medium text-slate-800 dark:text-slate-100">状态：</span>
                        {note.status ?? 'learning'}
                      </p>
                    </div>
                    <span className="btn-secondary px-3 py-1 text-xs">{isExpanded ? '折叠' : '展开'}</span>
                  </div>
                  </button>

                  {isExpanded && (
                    <div className="space-y-4 border-t border-slate-200/70 pt-5 dark:border-white/10">
                      {note.translation && (
                        <div className="tool-section-muted">
                          <p className="mb-2 font-medium text-slate-900 dark:text-slate-50">翻译</p>
                          <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">{note.translation}</p>
                        </div>
                      )}
                      {showDeepInfo ? (
                        <>
                          <AnalysisMeta note={note} />
                          <AnalysisWorkspace analysis={note.analysis ?? '暂无 AI 精读分析'} />
                        </>
                      ) : null}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <button type="button" onClick={() => updateSentenceStatus(note.id, 'mastered')} className="btn-success">已掌握</button>
                        <button type="button" onClick={() => updateSentenceStatus(note.id, 'learning')} className="btn-secondary">继续学习</button>
                        <button type="button" onClick={() => handleDelete(note.id)} className="btn-danger">删除</button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
                );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <p className="text-slate-500 dark:text-slate-400 text-lg">
              No saved sentences yet. Run AI close reading in Reader and save useful sentences here.
            </p>
          </div>
        )}
    </PageShell>
  );
}

