import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2, Volume2 } from 'lucide-react';
import { MarkdownContent } from '../components/MarkdownContent';
import { PageHeader, PageShell } from '../components/PageLayout';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import { buildWordLocalBundle } from '../lib/vocabularyHelpers';
import type { WordEntry } from '../types';

const wordStatusLabels: Record<string, string> = {
  mastered: '已掌握',
  learning: '学习中',
  needs_review: '待复习',
  new: '新建',
  ignored: '已忽略',
};

function formatDate(date: WordEntry['addedAt'] | string | undefined): string {
  if (!date) {
    return '—';
  }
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

function getWordAiContent(word: WordEntry): string {
  return word.contextualMeaning ?? word.aiExplanation ?? '';
}

function listToMarkdownBullets(items: string[]): string {
  if (!items.length) {
    return '';
  }
  return items.map((item) => `- ${item}`).join('\n');
}

function VocabMarkdownBlock({ title, markdown }: { title: string; markdown: string }) {
  if (!markdown.trim()) {
    return null;
  }
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">{title}</p>
      <div className="vocab-md-body max-w-none text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        <MarkdownContent content={markdown} />
      </div>
    </div>
  );
}

function getDifficultyChipClass(difficulty: WordEntry['difficulty']): string {
  if (difficulty === 'basic') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300';
  }
  if (difficulty === 'intermediate') {
    return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300';
  }
  return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300';
}

export function VocabularyDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [bump, setBump] = useState(0);

  const articleTitleById = useMemo(() => {
    const articles = storage.initializeArticles(mockDocuments);
    return new Map(articles.map((article) => [article.id, article.title]));
  }, []);

  const word = useMemo(() => {
    if (!id) {
      return null;
    }
    void bump;
    return storage.getVocabulary().find((w) => w.id === id) ?? null;
  }, [id, bump]);

  const localData = word ? buildWordLocalBundle(word) : null;
  const sourceTitle =
    word?.sourceArticleTitle ??
    (word?.articleId ? articleTitleById.get(word.articleId) ?? word.articleId : '未记录');
  const wordAiContent = word ? getWordAiContent(word) : '';

  const updateStatus = (status: NonNullable<WordEntry['status']>) => {
    if (!word) {
      return;
    }
    const next = storage.getVocabulary().map((w) =>
      w.id === word.id ? { ...w, status, updatedAt: new Date().toISOString() } : w,
    );
    storage.saveVocabulary(next);
    setMessage(status === 'mastered' ? '已标记为掌握' : '状态已更新');
    setBump((n) => n + 1);
  };

  const handleDelete = () => {
    if (!word || !window.confirm('确定删除这个生词吗？')) {
      return;
    }
    storage.removeWordEntry(word.id);
    navigate('/vocabulary');
  };

  if (!id) {
    return (
      <PageShell>
        <PageHeader eyebrow="Vocabulary" title="词条无效" description="缺少词条 id" />
        <Link to="/vocabulary" className="btn-secondary inline-flex">
          返回生词本
        </Link>
      </PageShell>
    );
  }

  if (!word) {
    return (
      <PageShell>
        <PageHeader eyebrow="Vocabulary" title="未找到词条" description="该词条可能已被删除" />
        <Link to="/vocabulary" className="btn-secondary inline-flex">
          返回生词本
        </Link>
      </PageShell>
    );
  }

  const statusKey = word.status ?? 'new';
  const statusLabel = wordStatusLabels[statusKey] ?? statusKey;

  return (
    <PageShell>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link to="/vocabulary" className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm">
          <ArrowLeft className="h-4 w-4" />
          返回 Vocabulary
        </Link>
        {message ? <span className="text-sm text-emerald-600 dark:text-emerald-300">{message}</span> : null}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          <section className="vocab-detail-hero rounded-[22px] border border-slate-200/70 bg-gradient-to-b from-white/95 to-slate-50/90 p-6 shadow-[0_14px_40px_rgba(15,23,42,0.06)] dark:border-white/10 dark:from-white/[0.07] dark:to-slate-950/40 dark:shadow-none">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Word</p>
                <h1 className="mt-1 break-words text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-50">{word.word}</h1>
                <p className="vocab-phonetic-line mt-2 flex flex-wrap items-center gap-2 text-lg">
                  {localData?.phonetic ? (
                    <span>{localData.phonetic}</span>
                  ) : (
                    <span className="vocab-phonetic-line--muted">暂无音标</span>
                  )}
                  {word.audioUrl ? (
                    <Volume2 className="h-4 w-4 shrink-0 text-slate-400" aria-label="音频（预留）" />
                  ) : null}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="status-chip">{statusLabel}</span>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getDifficultyChipClass(word.difficulty)}`}>
                  {word.difficulty}
                </span>
              </div>
            </div>
          </section>

          <div className="tool-section-muted space-y-5">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">本地词典</p>
            {localData?.lookup.entry || localData?.meaningCn || localData?.meaningEn ? (
              <div className="space-y-4 text-sm leading-6 text-slate-700 dark:text-slate-300">
                <p>
                  <span className="font-medium">查询词：</span>
                  {localData.lookup.query || word.word}
                </p>
                {localData.lemma ? (
                  <p>
                    <span className="font-medium">原形：</span>
                    {localData.lemma}
                  </p>
                ) : null}
                <p>
                  <span className="font-medium">命中方式：</span>
                  {localData.lookup.entry ? (localData.lookup.phraseMatch ? '短语命中' : localData.lookup.matchedByLemma ? '词形还原命中' : '原词命中') : '旧数据 / 手动保存'}
                </p>
                {localData.partOfSpeech ? (
                  <p>
                    <span className="font-medium">词性：</span>
                    {localData.partOfSpeech}
                  </p>
                ) : null}
                <VocabMarkdownBlock title="中文释义" markdown={localData.meaningCn ?? ''} />
                <VocabMarkdownBlock title="英文释义" markdown={localData.meaningEn ?? ''} />
                <VocabMarkdownBlock title="英文定义" markdown={listToMarkdownBullets(localData.definitions)} />
                <VocabMarkdownBlock title="语境提示" markdown={listToMarkdownBullets(localData.contextualHints)} />
                {localData.source || localData.attribution ? (
                  <div className="rounded-xl border border-slate-200/60 bg-white/70 px-3 py-3 text-xs leading-5 text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                    {localData.source ? <p><span className="font-medium text-slate-700 dark:text-slate-200">来源：</span>{localData.source}</p> : null}
                    {localData.license ? <p><span className="font-medium text-slate-700 dark:text-slate-200">License：</span>{localData.license}</p> : null}
                    {localData.attribution ? <p>{localData.attribution}</p> : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">本地词典暂无该词。</p>
            )}
          </div>

          <div className="tool-section-muted">
            <p className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-50">AI 语境解释</p>
            {wordAiContent ? (
              <div className="vocab-md-body max-w-none text-sm leading-relaxed">
                <MarkdownContent content={wordAiContent} />
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">暂无 AI 语境解释。</p>
            )}
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200/50 bg-slate-50/50 p-4 text-sm dark:border-white/10 dark:bg-white/[0.04]">
            <VocabMarkdownBlock title="来源文章" markdown={sourceTitle.trim() ? sourceTitle : '_未记录_'} />
            <VocabMarkdownBlock
              title="来源句子"
              markdown={(word.sourceText ?? word.examples[0] ?? '').trim() ? (word.sourceText ?? word.examples[0])! : '_未记录_'}
            />
          </div>

          {localData && localData.collocations.length > 0 ? (
            <div className="tool-section-muted">
              <VocabMarkdownBlock title="搭配" markdown={listToMarkdownBullets(localData.collocations)} />
            </div>
          ) : null}
          {localData && localData.examples.length > 0 ? (
            <div className="tool-section-muted">
              <VocabMarkdownBlock title="例句" markdown={listToMarkdownBullets(localData.examples)} />
            </div>
          ) : null}
          {localData && localData.synonyms.length > 0 ? (
            <div className="tool-section-muted">
              <VocabMarkdownBlock title="同义词" markdown={listToMarkdownBullets(localData.synonyms)} />
            </div>
          ) : null}
          {localData && localData.ieltsReplacements.length > 0 ? (
            <div className="tool-section-muted">
              <VocabMarkdownBlock title="雅思替换" markdown={listToMarkdownBullets(localData.ieltsReplacements)} />
            </div>
          ) : null}
          {localData && localData.wordFamily.length > 0 ? (
            <div className="tool-section-muted">
              <VocabMarkdownBlock title="词族" markdown={listToMarkdownBullets(localData.wordFamily)} />
            </div>
          ) : null}
          {localData && (localData.level || localData.antonyms.length > 0) ? (
            <div className="tool-section-muted space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {localData.level ? <p><span className="font-medium">Level：</span>{localData.level}</p> : null}
              {localData.antonyms.length > 0 ? <VocabMarkdownBlock title="反义词" markdown={listToMarkdownBullets(localData.antonyms)} /> : null}
            </div>
          ) : null}
        </div>

        <aside className="space-y-4">
          <div className="surface-card-compact space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Metadata</p>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              <span className="font-medium text-slate-900 dark:text-slate-100">创建时间</span>
              <br />
              {formatDate(word.addedAt)}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              <span className="font-medium text-slate-900 dark:text-slate-100">更新时间</span>
              <br />
              {formatDate(word.updatedAt)}
            </p>
          </div>

          <div className="surface-card-compact space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Actions</p>
            <button type="button" className="btn-success w-full py-2 text-sm" onClick={() => updateStatus('mastered')}>
              标为已掌握
            </button>
            <button type="button" className="btn-secondary w-full py-2 text-sm" onClick={() => updateStatus('learning')}>
              标为学习中
            </button>
            <button type="button" className="btn-secondary w-full py-2 text-sm" onClick={() => updateStatus('needs_review')}>
              标记需复习
            </button>
            <button type="button" className="btn-danger mt-1 flex w-full items-center justify-center gap-2 py-2 text-sm" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
              删除词条
            </button>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
