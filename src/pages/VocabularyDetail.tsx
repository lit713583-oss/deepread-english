import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, RefreshCw, Trash2, Volume2 } from 'lucide-react';
import { MarkdownContent } from '../components/MarkdownContent';
import { PageShell } from '../components/PageLayout';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import { isSpeechSupported, speakWord } from '../lib/speech';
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

const providerBadgeLabels: Record<string, string> = {
  ecdict: 'ECDICT',
  indexedDbEcdictDictionary: 'ECDICT',
  builtIn: 'Built-in',
  localBuiltInDictionary: 'Built-in',
  imported: 'Imported',
  importedDictionary: 'Imported',
  ai: 'AI 语境',
};

const sourceBadgeStyles: Record<string, string> = {
  local_dictionary: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300',
  ai_context: 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/30 dark:text-purple-300',
  manual: 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  imported: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300',
};

function renderSourceBadges(word: WordEntry) {
  const badges: Array<{ label: string; styleClass: string }> = [];
  const sourceType = word.sourceType || (word.aiExplanation || word.contextualMeaning ? 'ai_context' : 'local_dictionary');
  const provider = word.dictionaryProvider || '';

  // Add dictionary source badge if from local dictionary
  if (sourceType === 'local_dictionary' && provider) {
    const label = providerBadgeLabels[provider] || '词典';
    badges.push({ label, styleClass: sourceBadgeStyles.local_dictionary });
  } else if (sourceType === 'local_dictionary') {
    badges.push({ label: '词典', styleClass: sourceBadgeStyles.local_dictionary });
  }

  // Add AI context badge
  if (sourceType === 'ai_context' || word.aiExplanation || word.contextualMeaning) {
    badges.push({ label: 'AI 语境', styleClass: sourceBadgeStyles.ai_context });
  }

  if (sourceType === 'manual') {
    badges.push({ label: 'Manual', styleClass: sourceBadgeStyles.manual });
  }

  if (sourceType === 'imported') {
    badges.push({ label: 'Imported', styleClass: sourceBadgeStyles.imported });
  }

  // Fallback for old data without sourceType
  if (!badges.length) {
    badges.push({ label: '词典', styleClass: sourceBadgeStyles.local_dictionary });
  }

  return badges.map((badge, idx) => (
    <span key={idx} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.styleClass}`}>
      {badge.label}
    </span>
  ));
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
  const hasLocal = !!(localData?.lookup.entry || localData?.meaningCn || localData?.meaningEn);
  const hasAi = wordAiContent.trim().length > 0;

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
        <div className="mb-6">
          <Link to="/vocabulary" className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm">
            <ArrowLeft className="h-4 w-4" />
            返回 Vocabulary
          </Link>
        </div>
        <p className="text-slate-500">缺少词条 id</p>
      </PageShell>
    );
  }

  if (!word) {
    return (
      <PageShell>
        <div className="mb-6">
          <Link to="/vocabulary" className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm">
            <ArrowLeft className="h-4 w-4" />
            返回 Vocabulary
          </Link>
        </div>
        <p className="text-slate-500">该词条可能已被删除</p>
      </PageShell>
    );
  }

  const statusKey = word.status ?? 'new';
  const statusLabel = wordStatusLabels[statusKey] ?? statusKey;
  const phonetic = localData?.phonetic || '暂无音标';

  return (
    <PageShell>
      {/* Back navigation */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link to="/vocabulary" className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm">
          <ArrowLeft className="h-4 w-4" />
          返回 Vocabulary
        </Link>
        {message ? <span className="text-sm text-emerald-600 dark:text-emerald-300">{message}</span> : null}
      </div>

      {/* Sticky detail header */}
      <div className="vocab-detail-sticky-header">
        {/* Left: word info */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
            {word.word}
          </h1>
          {isSpeechSupported() ? (
            <button type="button" onClick={() => speakWord(word.word)} className="speaker-inline-btn" aria-label="朗读单词" title="朗读单词">
              <Volume2 className="h-4 w-4" />
            </button>
          ) : null}
          <span className="text-sm text-slate-500 dark:text-slate-400">{phonetic}</span>
          {word.audioUrl ? (
            <Volume2 className="h-4 w-4 shrink-0 text-slate-400" aria-label="音频（预留）" />
          ) : null}
          {localData?.partOfSpeech ? (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
              {localData.partOfSpeech}
            </span>
          ) : null}
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getDifficultyChipClass(word.difficulty)}`}>
            {word.difficulty}
          </span>
          <span className="status-chip">{statusLabel}</span>
          {renderSourceBadges(word)}
        </div>

        {/* Middle: metadata chips */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span>创建：{formatDate(word.addedAt)}</span>
          {word.updatedAt ? <span>更新：{formatDate(word.updatedAt)}</span> : null}
          {sourceTitle !== '未记录' ? (
            <span className="max-w-[200px] truncate" title={sourceTitle}>来源：{sourceTitle}</span>
          ) : null}
        </div>

        {/* Right: actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => updateStatus('mastered')} className="btn-success px-3 py-1.5 text-xs">
            <Check className="mr-1 h-3.5 w-3.5" />
            标为已掌握
          </button>
          <button type="button" onClick={() => updateStatus('learning')} className="btn-secondary px-3 py-1.5 text-xs">
            <BookOpen className="mr-1 h-3.5 w-3.5" />
            标为学习中
          </button>
          <button type="button" onClick={() => updateStatus('needs_review')} className="btn-secondary px-3 py-1.5 text-xs">
            <RefreshCw className="mr-1 h-3.5 w-3.5" />
            标记需复习
          </button>
          <button type="button" onClick={handleDelete} className="btn-danger px-3 py-1.5 text-xs">
            <Trash2 className="mr-1 h-3.5 w-3.5" />
            删除词条
          </button>
        </div>
      </div>

      {/* Main content area */}
      <div className="mt-6 space-y-6">
        {/* Two-column: local dictionary + AI context */}
        {hasLocal && hasAi ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left: Local dictionary */}
            <div className="vocab-detail-section space-y-4">
              <p className="vocab-detail-section-title">本地词典</p>
              <div className="space-y-4 text-sm leading-6 text-slate-700 dark:text-slate-300">
                <p>
                  <span className="font-medium">查询词：</span>
                  {localData!.lookup.query || word.word}
                </p>
                {localData!.lemma ? (
                  <p>
                    <span className="font-medium">原形：</span>
                    {localData!.lemma}
                  </p>
                ) : null}
                <p>
                  <span className="font-medium">命中方式：</span>
                  {localData!.lookup.entry ? (localData!.lookup.phraseMatch ? '短语命中' : localData!.lookup.matchedByLemma ? '词形还原命中' : '原词命中') : '旧数据 / 手动保存'}
                </p>
                {localData!.partOfSpeech ? (
                  <p>
                    <span className="font-medium">词性：</span>
                    {localData!.partOfSpeech}
                  </p>
                ) : null}
                <VocabMarkdownBlock title="中文释义" markdown={localData!.meaningCn ?? ''} />
                <VocabMarkdownBlock title="英文释义" markdown={localData!.meaningEn ?? ''} />
                <VocabMarkdownBlock title="英文定义" markdown={listToMarkdownBullets(localData!.definitions)} />
                <VocabMarkdownBlock title="语境提示" markdown={listToMarkdownBullets(localData!.contextualHints)} />
                {localData!.source || localData!.attribution ? (
                  <div className="rounded-xl border border-slate-200/60 bg-white/70 px-3 py-3 text-xs leading-5 text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                    {localData!.source ? <p><span className="font-medium text-slate-700 dark:text-slate-200">来源：</span>{localData!.source}</p> : null}
                    {localData!.license ? <p><span className="font-medium text-slate-700 dark:text-slate-200">License：</span>{localData!.license}</p> : null}
                    {localData!.attribution ? <p>{localData!.attribution}</p> : null}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right: AI context */}
            <div className="vocab-detail-section space-y-4">
              <p className="vocab-detail-section-title">AI 语境解释</p>
              <div className="rounded-xl border border-slate-200/60 bg-white/70 px-3 py-3 text-xs leading-5 text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                <p className="font-medium text-slate-700 dark:text-slate-200">原文句子：</p>
                <p className="mt-1">{word.sourceText || word.examples[0] || '未记录'}</p>
              </div>
              <div className="vocab-md-body max-w-none text-sm leading-relaxed">
                <MarkdownContent content={wordAiContent} />
              </div>
              {word.aiContextMetadata ? (
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400 dark:text-slate-500">
                  {word.aiContextMetadata.provider ? <span>{word.aiContextMetadata.provider}</span> : null}
                  {word.aiContextMetadata.model ? <span>{word.aiContextMetadata.model}</span> : null}
                  {word.aiContextMetadata.generatedAt ? <span>{new Date(word.aiContextMetadata.generatedAt).toLocaleString('zh-CN')}</span> : null}
                </div>
              ) : null}
              {word.dictionaryProvider === 'ai' ? (
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400 dark:text-slate-500">
                  {word.aiContextMetadata?.provider || 'AI'}
                </div>
              ) : null}
            </div>
          </div>
        ) : hasLocal ? (
          /* Only local dictionary */
          <div className="vocab-detail-section space-y-4 max-w-3xl">
            <p className="vocab-detail-section-title">本地词典</p>
            <div className="space-y-4 text-sm leading-6 text-slate-700 dark:text-slate-300">
              <p>
                <span className="font-medium">查询词：</span>
                {localData!.lookup.query || word.word}
              </p>
              {localData!.lemma ? (
                <p>
                  <span className="font-medium">原形：</span>
                  {localData!.lemma}
                </p>
              ) : null}
              <p>
                <span className="font-medium">命中方式：</span>
                {localData!.lookup.entry ? (localData!.lookup.phraseMatch ? '短语命中' : localData!.lookup.matchedByLemma ? '词形还原命中' : '原词命中') : '旧数据 / 手动保存'}
              </p>
              {localData!.partOfSpeech ? (
                <p>
                  <span className="font-medium">词性：</span>
                  {localData!.partOfSpeech}
                </p>
              ) : null}
              <VocabMarkdownBlock title="中文释义" markdown={localData!.meaningCn ?? ''} />
              <VocabMarkdownBlock title="英文释义" markdown={localData!.meaningEn ?? ''} />
              <VocabMarkdownBlock title="英文定义" markdown={listToMarkdownBullets(localData!.definitions)} />
              <VocabMarkdownBlock title="语境提示" markdown={listToMarkdownBullets(localData!.contextualHints)} />
              {localData!.source || localData!.attribution ? (
                <div className="rounded-xl border border-slate-200/60 bg-white/70 px-3 py-3 text-xs leading-5 text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                  {localData!.source ? <p><span className="font-medium text-slate-700 dark:text-slate-200">来源：</span>{localData!.source}</p> : null}
                  {localData!.license ? <p><span className="font-medium text-slate-700 dark:text-slate-200">License：</span>{localData!.license}</p> : null}
                  {localData!.attribution ? <p>{localData!.attribution}</p> : null}
                </div>
              ) : null}
            </div>
          </div>
        ) : hasAi ? (
          /* Only AI context */
          <div className="vocab-detail-section space-y-4 max-w-3xl">
            <p className="vocab-detail-section-title">AI 语境解释</p>
            <div className="rounded-xl border border-slate-200/60 bg-white/70 px-3 py-3 text-xs leading-5 text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
              <p className="font-medium text-slate-700 dark:text-slate-200">原文句子：</p>
              <p className="mt-1">{word.sourceText || word.examples[0] || '未记录'}</p>
            </div>
            <div className="vocab-md-body max-w-none text-sm leading-relaxed">
              <MarkdownContent content={wordAiContent} />
            </div>
            {word.aiContextMetadata ? (
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400 dark:text-slate-500">
                {word.aiContextMetadata.provider ? <span>{word.aiContextMetadata.provider}</span> : null}
                {word.aiContextMetadata.model ? <span>{word.aiContextMetadata.model}</span> : null}
                {word.aiContextMetadata.generatedAt ? <span>{new Date(word.aiContextMetadata.generatedAt).toLocaleString('zh-CN')}</span> : null}
              </div>
            ) : null}
          </div>
        ) : (
          /* Neither — basic word info */
          <div className="vocab-detail-section space-y-4 max-w-3xl">
            <p className="vocab-detail-section-title">词条信息</p>
            <div className="space-y-4 text-sm leading-6 text-slate-700 dark:text-slate-300">
              <p><span className="font-medium">单词：</span>{word.word}</p>
              <p><span className="font-medium">释义：</span>{word.definition || '暂无'}</p>
              {word.sourceText ? (
                <div className="rounded-xl border border-slate-200/60 bg-white/70 px-3 py-3 text-xs leading-5 text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                  <p className="font-medium text-slate-700 dark:text-slate-200">原文句子：</p>
                  <p className="mt-1">{word.sourceText}</p>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* Source article + sentence info (shown for all word types) */}
        <div className="space-y-4 rounded-2xl border border-slate-200/50 bg-slate-50/50 p-4 text-sm dark:border-white/10 dark:bg-white/[0.04]">
          <VocabMarkdownBlock title="来源文章" markdown={sourceTitle.trim() ? sourceTitle : '_未记录_'} />
          <VocabMarkdownBlock
            title="来源句子"
            markdown={(word.sourceText ?? word.examples[0] ?? '').trim() ? (word.sourceText ?? word.examples[0])! : '_未记录_'}
          />
        </div>

        {/* Additional sections: collocations, examples, synonyms, etc. */}
        {localData && (localData.collocations.length > 0 || localData.examples.length > 0 || localData.synonyms.length > 0 || localData.ieltsReplacements.length > 0 || localData.wordFamily.length > 0 || localData.antonyms.length > 0) ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {localData.collocations.length > 0 ? (
              <div className="tool-section-muted">
                <VocabMarkdownBlock title="搭配" markdown={listToMarkdownBullets(localData.collocations)} />
              </div>
            ) : null}
            {localData.examples.length > 0 ? (
              <div className="tool-section-muted">
                <VocabMarkdownBlock title="例句" markdown={listToMarkdownBullets(localData.examples)} />
              </div>
            ) : null}
            {localData.synonyms.length > 0 ? (
              <div className="tool-section-muted">
                <VocabMarkdownBlock title="同义词" markdown={listToMarkdownBullets(localData.synonyms)} />
              </div>
            ) : null}
            {localData.ieltsReplacements.length > 0 ? (
              <div className="tool-section-muted">
                <VocabMarkdownBlock title="雅思替换" markdown={listToMarkdownBullets(localData.ieltsReplacements)} />
              </div>
            ) : null}
            {localData.wordFamily.length > 0 ? (
              <div className="tool-section-muted">
                <VocabMarkdownBlock title="词族" markdown={listToMarkdownBullets(localData.wordFamily)} />
              </div>
            ) : null}
            {localData.antonyms.length > 0 ? (
              <div className="tool-section-muted">
                <VocabMarkdownBlock title="反义词" markdown={listToMarkdownBullets(localData.antonyms)} />
              </div>
            ) : null}
            {localData.level ? (
              <div className="tool-section-muted">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">等级</p>
                <p className="text-sm text-slate-700 dark:text-slate-300">{localData.level}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </PageShell>
  );
}
