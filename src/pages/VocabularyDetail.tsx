import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, ChevronLeft, ChevronRight, RefreshCw, Sparkles, Trash2, Volume2 } from 'lucide-react';
import { MarkdownContent } from '../components/MarkdownContent';
import { PageShell } from '../components/PageLayout';
import { mockDocuments } from '../mocks/data';
import { storage } from '../lib/storage';
import { isPronunciationPlaybackSupported, playWordPronunciation } from '../lib/speech';
import { buildWordLocalBundle } from '../lib/vocabularyHelpers';
import { sanitizePhoneticDisplay } from '../lib/localDictionary';
import type { WordContext, WordEntry } from '../types';

const wordStatusLabels: Record<string, string> = {
  mastered: '已掌握',
  learning: '学习中',
  needs_review: '待复习',
  new: '新建',
  ignored: '已忽略',
};

function formatDate(date: WordEntry['addedAt'] | string | undefined): string {
  if (!date) return '—';
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return '未知时间';
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  }).format(parsedDate);
}

function listToMarkdownBullets(items: string[]): string {
  if (!items.length) return '';
  return items.map((item) => `- ${item}`).join('\n');
}

function VocabMarkdownBlock({ title, markdown }: { title: string; markdown: string }) {
  if (!markdown.trim()) return null;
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
  if (difficulty === 'basic') return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300';
  if (difficulty === 'intermediate') return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300';
  return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300';
}

const providerBadgeLabels: Record<string, string> = {
  ecdict: 'ECDICT', indexedDbEcdictDictionary: 'ECDICT',
  builtIn: 'Built-in', localBuiltInDictionary: 'Built-in',
  imported: 'Imported', importedDictionary: 'Imported',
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
  const provider = word.dictionaryProvider || '';

  if (provider && providerBadgeLabels[provider] && provider !== 'ai') {
    badges.push({ label: providerBadgeLabels[provider], styleClass: sourceBadgeStyles.local_dictionary });
  } else if (word.sourceType === 'local_dictionary' && !word.contextualMeaning && !word.aiExplanation) {
    badges.push({ label: '词典', styleClass: sourceBadgeStyles.local_dictionary });
  }

  if (word.contextualMeaning || word.aiExplanation || word.sourceType === 'ai_context') {
    badges.push({ label: 'AI 语境', styleClass: sourceBadgeStyles.ai_context });
  }

  if (word.sourceType === 'manual') {
    badges.push({ label: 'Manual', styleClass: sourceBadgeStyles.manual });
  }
  if (word.sourceType === 'imported') {
    badges.push({ label: 'Imported', styleClass: sourceBadgeStyles.imported });
  }
  if (!badges.length) {
    badges.push({ label: '词典', styleClass: sourceBadgeStyles.local_dictionary });
  }

  return badges.map((badge, idx) => (
    <span key={idx} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.styleClass}`}>
      {badge.label}
    </span>
  ));
}

function AiContextSwitcher({ contexts }: { contexts: WordContext[] }) {
  const [activeContextId, setActiveContextId] = useState(() => contexts[contexts.length - 1]?.id ?? '');

  if (contexts.length === 0) return null;

  const requestedIndex = contexts.findIndex((ctx) => ctx.id === activeContextId);
  const activeIndex = requestedIndex >= 0 ? requestedIndex : contexts.length - 1;
  const activeContext = contexts[activeIndex] ?? contexts[contexts.length - 1]!;
  const canGoPrev = activeIndex > 0;
  const canGoNext = activeIndex < contexts.length - 1;
  const goToIndex = (index: number) => {
    const nextContext = contexts[index];
    if (nextContext) setActiveContextId(nextContext.id);
  };

  return (
    <div className="vocab-ai-switcher">
      <div className="vocab-ai-sentence-strip" aria-label="切换 AI 语境原文句子">
        {contexts.map((ctx, idx) => (
          <button
            key={ctx.id}
            type="button"
            onClick={() => setActiveContextId(ctx.id)}
            className={`vocab-ai-sentence-tab ${idx === activeIndex ? 'vocab-ai-sentence-tab--active' : ''}`}
            title={ctx.sourceSentence}
          >
            <span className="vocab-ai-sentence-tab-index">#{idx + 1}</span>
            <span className="vocab-ai-sentence-tab-text">
              {ctx.sourceSentence || ctx.selectedText || '未记录原句'}
            </span>
          </button>
        ))}
      </div>

      <div className="vocab-ai-context-card">
        <div className="vocab-ai-context-toolbar">
          <button type="button" onClick={() => goToIndex(activeIndex - 1)} disabled={!canGoPrev} className="vocab-ai-nav-btn" aria-label="上一个 AI 语境">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {activeIndex + 1} / {contexts.length}
          </span>
          <button type="button" onClick={() => goToIndex(activeIndex + 1)} disabled={!canGoNext} className="vocab-ai-nav-btn" aria-label="下一个 AI 语境">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {activeContext.sourceSentence ? (
          <div className="vocab-detail-source-block">
            <p className="font-medium">原文句子：</p>
            <p className="mt-1">{activeContext.sourceSentence}</p>
          </div>
        ) : null}
        {activeContext.selectedText ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            选中词：<span className="font-semibold text-slate-700 dark:text-slate-200">{activeContext.selectedText}</span>
          </p>
        ) : null}
        <div className="vocab-md-body max-w-none text-sm leading-relaxed text-slate-800 dark:text-slate-200">
          <MarkdownContent content={activeContext.aiContextExplanation ?? ''} />
        </div>
        <div className="vocab-detail-ai-meta">
          {activeContext.aiContextMetadata?.provider ? <span>{activeContext.aiContextMetadata.provider}</span> : null}
          {activeContext.aiContextMetadata?.model ? <span>{activeContext.aiContextMetadata.model}</span> : null}
          {activeContext.aiContextMetadata?.generatedAt ? <span>{new Date(activeContext.aiContextMetadata.generatedAt).toLocaleString('zh-CN')}</span> : null}
          <span>{formatDate(activeContext.updatedAt ?? activeContext.createdAt)}</span>
        </div>
      </div>
    </div>
  );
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
    if (!id) return null;
    void bump;
    return storage.getVocabulary().find((w) => w.id === id) ?? null;
  }, [id, bump]);

  const localData = word ? buildWordLocalBundle(word) : null;

  // hasLocal: real local dictionary data (entry from ecdict/builtin/imported, or substantive fields)
  const hasLocalEntry = !!(localData?.lookup.entry);
  const hasLocalFields = !!(localData?.meaningCn || localData?.meaningEn || (localData?.definitions?.length ?? 0) > 0);
  const hasLocal = hasLocalEntry || hasLocalFields;

  // hasContexts = multiple sentence contexts with AI explanations
  const contexts = word?.contexts ?? [];
  const aiContexts = contexts.filter((c) => !!(c.aiContextExplanation?.trim()));
  const hasContexts = aiContexts.length > 0;

  // Legacy AI content (for backward compatibility)
  const legacyAiContent = word?.contextualMeaning || word?.aiExplanation || '';
  const hasLegacyAi = legacyAiContent.trim().length > 0 && !hasContexts;
  const hasAi = hasContexts || hasLegacyAi;

  const sourceTitle =
    word?.sourceArticleTitle ??
    (word?.articleId ? articleTitleById.get(word.articleId) ?? word.articleId : '未记录');

  const updateStatus = (status: NonNullable<WordEntry['status']>) => {
    if (!word) return;
    const next = storage.getVocabulary().map((w) =>
      w.id === word.id ? { ...w, status, updatedAt: new Date().toISOString() } : w,
    );
    storage.saveVocabulary(next);
    setMessage(status === 'mastered' ? '已标记为掌握' : '状态已更新');
    setBump((n) => n + 1);
  };

  const handleDelete = () => {
    if (!word || !window.confirm('确定删除这个生词吗？')) return;
    storage.removeWordEntry(word.id);
    navigate('/vocabulary');
  };

  if (!id) {
    return (
      <PageShell>
        <div className="mb-6">
          <Link to="/vocabulary" className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm">
            <ArrowLeft className="h-4 w-4" />返回 Vocabulary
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
            <ArrowLeft className="h-4 w-4" />返回 Vocabulary
          </Link>
        </div>
        <p className="text-slate-500">该词条可能已被删除</p>
      </PageShell>
    );
  }

  const statusKey = word.status ?? 'new';
  const statusLabel = wordStatusLabels[statusKey] ?? statusKey;
  const phonetic = sanitizePhoneticDisplay(localData?.phonetic) || '暂无音标';
  const showBoth = hasLocal && hasAi;

  return (
    <PageShell>
      {/* Compact sticky subheader — like a page title bar, NOT a floating card */}
      <div className="vocab-detail-subheader">
        <div className="vocab-detail-subheader-inner">
          {/* Left: back + word + speaker + phonetic + pos + badges */}
          <div className="vocab-detail-subheader-left">
            <Link to="/vocabulary" className="vocab-detail-back-btn" aria-label="返回词汇列表">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="vocab-detail-word">{word.word}</h1>
            {isPronunciationPlaybackSupported() ? (
              <button 
                type="button" 
                onClick={() => {
                  const phonetic = localData?.phonetic || word.ipa || word.pronunciation;
                  void playWordPronunciation(word.word, localData?.audioUrl || word.audioUrl, phonetic);
                }} 
                className="speaker-inline-btn" 
                aria-label="播放发音"
                title="播放发音"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            ) : null}
            {phonetic !== '暂无音标' ? (
              <span className="vocab-detail-phonetic">{phonetic}</span>
            ) : null}
            {localData?.partOfSpeech ? (
              <span className="vocab-detail-pos">{localData.partOfSpeech}</span>
            ) : null}
            <span className="vocab-detail-badges">{renderSourceBadges(word)}</span>
          </div>

          {/* Right: pill actions */}
          <div className="vocab-detail-subheader-right">
            <button type="button" onClick={() => updateStatus('mastered')} className="vocab-detail-action-btn vocab-detail-action-btn--success">
              <Check className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">已掌握</span>
            </button>
            <button type="button" onClick={() => updateStatus('learning')} className="vocab-detail-action-btn">
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">学习中</span>
            </button>
            <button type="button" onClick={() => updateStatus('needs_review')} className="vocab-detail-action-btn">
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">需复习</span>
            </button>
            <button type="button" onClick={handleDelete} className="vocab-detail-action-btn vocab-detail-action-btn--danger">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* Main content — deterministic layout */}
      <div className="vocab-detail-content">

        {/* Subtle metadata line */}
        <div className="vocab-detail-meta">
          {sourceTitle !== '未记录' ? (
            <span className="max-w-[240px] truncate" title={sourceTitle}>{sourceTitle}</span>
          ) : null}
          <span>{formatDate(word.addedAt)}</span>
          {word.updatedAt ? <span>更新 {formatDate(word.updatedAt)}</span> : null}
          <span className={`vocab-detail-difficulty ${getDifficultyChipClass(word.difficulty)}`}>{word.difficulty}</span>
          <span>{statusLabel}</span>
          {message ? <span className="text-emerald-600 dark:text-emerald-300">{message}</span> : null}
        </div>
        {showBoth ? (
          /* Desktop: left-right grid. Left = local dict, Right = AI contexts */
          <div className="vocab-detail-grid">
            <div className="vocab-detail-grid-left">
              <div className="vocab-detail-section">
                <p className="vocab-detail-section-title">本地词典</p>
                <div className="vocab-detail-local-body">
                  <p><span className="font-medium">查询词：</span>{localData!.lookup.query || word.word}</p>
                  {localData!.lemma ? <p><span className="font-medium">原形：</span>{localData!.lemma}</p> : null}
                  <p><span className="font-medium">命中方式：</span>
                    {localData!.lookup.entry ? (localData!.lookup.phraseMatch ? '短语命中' : localData!.lookup.matchedByLemma ? '词形还原命中' : '原词命中') : '旧数据 / 手动保存'}
                  </p>
                  {localData!.partOfSpeech ? <p><span className="font-medium">词性：</span>{localData!.partOfSpeech}</p> : null}
                  <VocabMarkdownBlock title="中文释义" markdown={localData!.meaningCn ?? ''} />
                  <VocabMarkdownBlock title="英文释义" markdown={localData!.meaningEn ?? ''} />
                  {localData!.definitions.length > 0 ? <VocabMarkdownBlock title="英文定义" markdown={listToMarkdownBullets(localData!.definitions)} /> : null}
                  {localData!.contextualHints.length > 0 ? <VocabMarkdownBlock title="语境提示" markdown={listToMarkdownBullets(localData!.contextualHints)} /> : null}
                  {localData!.collocations.length > 0 ? <VocabMarkdownBlock title="搭配" markdown={listToMarkdownBullets(localData!.collocations)} /> : null}
                  {localData!.examples.length > 0 ? <VocabMarkdownBlock title="例句" markdown={listToMarkdownBullets(localData!.examples)} /> : null}
                  {localData!.synonyms.length > 0 ? <VocabMarkdownBlock title="同义词" markdown={listToMarkdownBullets(localData!.synonyms)} /> : null}
                  {localData!.ieltsReplacements.length > 0 ? <VocabMarkdownBlock title="雅思替换" markdown={listToMarkdownBullets(localData!.ieltsReplacements)} /> : null}
                  {localData!.wordFamily.length > 0 ? <VocabMarkdownBlock title="词族" markdown={listToMarkdownBullets(localData!.wordFamily)} /> : null}
                  {localData!.antonyms.length > 0 ? <VocabMarkdownBlock title="反义词" markdown={listToMarkdownBullets(localData!.antonyms)} /> : null}
                  {localData!.source || localData!.attribution ? (
                    <div className="vocab-detail-source-block">
                      {localData!.source ? <p><span className="font-medium">来源：</span>{localData!.source}</p> : null}
                      {localData!.license ? <p><span className="font-medium">License：</span>{localData!.license}</p> : null}
                      {localData!.attribution ? <p>{localData!.attribution}</p> : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="vocab-detail-grid-right">
              {hasContexts ? (
                <div className="vocab-detail-section">
                  <p className="vocab-detail-section-title">
                    <Sparkles className="mr-1.5 h-4 w-4 text-purple-500" />
                    AI 语境解释（{aiContexts.length}）
                  </p>
                  <AiContextSwitcher contexts={aiContexts} />
                </div>
              ) : null}
              {hasLegacyAi ? (
                <div className="vocab-detail-section">
                  <p className="vocab-detail-section-title">
                    <Sparkles className="mr-1.5 h-4 w-4 text-purple-500" />
                    AI 语境解释
                  </p>
                  {word?.sourceText ? (
                    <div className="vocab-detail-source-block">
                      <p className="font-medium">原文句子：</p>
                      <p className="mt-1">{word.sourceText}</p>
                    </div>
                  ) : null}
                  <div className="vocab-md-body max-w-none text-sm leading-relaxed">
                    <MarkdownContent content={legacyAiContent} />
                  </div>
                  {word.aiContextMetadata ? (
                    <div className="vocab-detail-ai-meta">
                      {word.aiContextMetadata.provider ? <span>{word.aiContextMetadata.provider}</span> : null}
                      {word.aiContextMetadata.model ? <span>{word.aiContextMetadata.model}</span> : null}
                      {word.aiContextMetadata.generatedAt ? <span>{new Date(word.aiContextMetadata.generatedAt).toLocaleString('zh-CN')}</span> : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          /* Single column: local-only, AI-only, or neither */
          <div className="vocab-detail-single-col">
            {hasLocal ? (
              <div className="vocab-detail-section">
                <p className="vocab-detail-section-title">本地词典</p>
                <div className="vocab-detail-local-body">
                  <p><span className="font-medium">查询词：</span>{localData!.lookup.query || word.word}</p>
                  {localData!.lemma ? <p><span className="font-medium">原形：</span>{localData!.lemma}</p> : null}
                  <p><span className="font-medium">命中方式：</span>
                    {localData!.lookup.entry ? (localData!.lookup.phraseMatch ? '短语命中' : localData!.lookup.matchedByLemma ? '词形还原命中' : '原词命中') : '旧数据 / 手动保存'}
                  </p>
                  {localData!.partOfSpeech ? <p><span className="font-medium">词性：</span>{localData!.partOfSpeech}</p> : null}
                  <VocabMarkdownBlock title="中文释义" markdown={localData!.meaningCn ?? ''} />
                  <VocabMarkdownBlock title="英文释义" markdown={localData!.meaningEn ?? ''} />
                  {localData!.definitions.length > 0 ? <VocabMarkdownBlock title="英文定义" markdown={listToMarkdownBullets(localData!.definitions)} /> : null}
                  {localData!.contextualHints.length > 0 ? <VocabMarkdownBlock title="语境提示" markdown={listToMarkdownBullets(localData!.contextualHints)} /> : null}
                  {localData!.collocations.length > 0 ? <VocabMarkdownBlock title="搭配" markdown={listToMarkdownBullets(localData!.collocations)} /> : null}
                  {localData!.examples.length > 0 ? <VocabMarkdownBlock title="例句" markdown={listToMarkdownBullets(localData!.examples)} /> : null}
                  {localData!.synonyms.length > 0 ? <VocabMarkdownBlock title="同义词" markdown={listToMarkdownBullets(localData!.synonyms)} /> : null}
                  {localData!.ieltsReplacements.length > 0 ? <VocabMarkdownBlock title="雅思替换" markdown={listToMarkdownBullets(localData!.ieltsReplacements)} /> : null}
                  {localData!.wordFamily.length > 0 ? <VocabMarkdownBlock title="词族" markdown={listToMarkdownBullets(localData!.wordFamily)} /> : null}
                  {localData!.antonyms.length > 0 ? <VocabMarkdownBlock title="反义词" markdown={listToMarkdownBullets(localData!.antonyms)} /> : null}
                  {localData!.source || localData!.attribution ? (
                    <div className="vocab-detail-source-block">
                      {localData!.source ? <p><span className="font-medium">来源：</span>{localData!.source}</p> : null}
                      {localData!.license ? <p><span className="font-medium">License：</span>{localData!.license}</p> : null}
                      {localData!.attribution ? <p>{localData!.attribution}</p> : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {hasContexts ? (
              <div className="vocab-detail-section">
                <p className="vocab-detail-section-title">
                  <Sparkles className="mr-1.5 h-4 w-4 text-purple-500" />
                  AI 语境解释（{aiContexts.length}）
                </p>
                <AiContextSwitcher contexts={aiContexts} />
              </div>
            ) : null}

            {hasLegacyAi ? (
              <div className="vocab-detail-section">
                <p className="vocab-detail-section-title">
                  <Sparkles className="mr-1.5 h-4 w-4 text-purple-500" />
                  AI 语境解释
                </p>
                {word?.sourceText ? (
                  <div className="vocab-detail-source-block">
                    <p className="font-medium">原文句子：</p>
                    <p className="mt-1">{word.sourceText}</p>
                  </div>
                ) : null}
                <div className="vocab-md-body max-w-none text-sm leading-relaxed">
                  <MarkdownContent content={legacyAiContent} />
                </div>
                {word.aiContextMetadata ? (
                  <div className="vocab-detail-ai-meta">
                    {word.aiContextMetadata.provider ? <span>{word.aiContextMetadata.provider}</span> : null}
                    {word.aiContextMetadata.model ? <span>{word.aiContextMetadata.model}</span> : null}
                    {word.aiContextMetadata.generatedAt ? <span>{new Date(word.aiContextMetadata.generatedAt).toLocaleString('zh-CN')}</span> : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {!hasLocal && !hasAi ? (
              <div className="vocab-detail-section">
                <p className="vocab-detail-section-title">词条信息</p>
                <div className="vocab-detail-local-body">
                  <p><span className="font-medium">单词：</span>{word.word}</p>
                  <p><span className="font-medium">释义：</span>{word.definition || '暂无'}</p>
                  {word.sourceText ? (
                    <div className="vocab-detail-source-block">
                      <p className="font-medium">原文句子：</p>
                      <p className="mt-1">{word.sourceText}</p>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </PageShell>
  );
}
