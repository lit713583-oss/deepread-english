import { useState, useCallback, useRef } from 'react';
import { Settings, ChevronDown } from 'lucide-react';
import { PageShell, PageHeader, PageSection } from './PageShell';
import { DeepReadAnalysisCard } from './DeepReadAnalysisCard';
import { DeepReadSentenceToolbar, type DeepReadToolbarAction } from './DeepReadSentenceToolbar';
import { createDeepReadActions } from './deepReadToolbarActions';
import type { SentenceAnalysis, DetailLevel } from '../types';

interface DeepReadPageProps {
  articleTitle?: string;
  articleAuthor?: string;
  sentences?: SentenceAnalysis[];
  onSentenceSave?: (sentenceId: string) => void;
  onGenerateAnalysis?: (
    sentenceId: string,
    detailLevel: DetailLevel,
    abortSignal: AbortSignal
  ) => Promise<void>;
  onUpdateAnalysis?: (sentenceId: string, data: Partial<SentenceAnalysis>) => void;
  className?: string;
}

// Mock data for demo
const MOCK_SENTENCES: SentenceAnalysis[] = [
  {
    id: 'sent-1',
    text: 'The rapid advancement of artificial intelligence has fundamentally altered the landscape of technological innovation, presenting both unprecedented opportunities and complex challenges.',
    sentenceIndex: 0,
    learningStatus: 'learning',
    saved: false,
    translation:
      '人工智能的快速发展从根本上改变了科技创新的格局，既带来了前所未有的机遇，也带来了复杂的挑战。',
    splitSentences: [
      'The rapid advancement of artificial intelligence = AI的快速发展 (主语)',
      'has fundamentally altered the landscape = 从根本上改变了...格局 (谓语)',
      'of technological innovation = 科技创新的 (定语)',
      'presenting both unprecedented opportunities and complex challenges = 呈现出前所未有的机遇和复杂的挑战 (现在分词短语，作结果状语)',
    ],
    grammar:
      '**主句结构：** The rapid advancement (S) + has altered (V) + the landscape (O)\n\n**从句分析：** presenting...是现在分词短语，作结果状语\n\n**时态分析：** 现在完成时表示从过去到现在的动作，强调现在的影响',
    analysis:
      '这是一个包含现在分词短语的复杂句。\n\n**难点分析：**\n- "fundamentally altered" 中 "fundamentally" 是副词修饰谓语动词\n- "presenting both opportunities and challenges" 需要理解为结果状语，而非并列成分',
    vocabs: [
      {
        word: 'advancement',
        meaning: '进步、发展',
        pos: 'n.',
        collocation: 'rapid/technological/scientific advancement',
        example: 'Recent advancements in medicine have saved many lives.',
      },
      {
        word: 'fundamentally',
        meaning: '从根本上、本质上',
        pos: 'adv.',
        collocation: 'fundamentally different/altered/changed',
        example: 'This decision fundamentally changes our strategy.',
      },
      {
        word: 'landscape',
        meaning: '格局、版图（引申义）',
        pos: 'n.',
        collocation: 'landscape of innovation/business/education',
        example: 'The political landscape has shifted dramatically.',
      },
      {
        word: 'unprecedented',
        meaning: '前所未有的',
        pos: 'adj.',
        collocation: 'unprecedented opportunities/growth/scale',
        example: 'We are experiencing unprecedented growth.',
      },
    ],
    collocation:
      '- **rapid advancement** = 快速发展\n- **alter the landscape** = 改变格局\n- **technological innovation** = 科技创新\n- **unprecedented opportunities** = 前所未有的机遇\n- **complex challenges** = 复杂的挑战',
    logic: '句子展现了AI发展的**两面性**：\n- **因**：AI发展迅速\n- **果**：改变了科技创新格局、带来机遇和挑战\n\n这种对比式的逻辑在议论文中常见，用于阐述事物的全面影响。',
    examTips:
      '**阅读理解考点：**\n1. 理解 "fundamentally altered" 表示深远的影响\n2. 识别 "presenting" 短语的语法功能\n3. 理解 "both...and" 的对比结构\n\n**词汇题常考：** advancement、fundamentally、landscape、unprecedented',
    analysisDetailLevel: 'detailed',
    analysisGeneratedAt: new Date().toISOString(),
    analysisProvider: 'openai',
    analysisModel: 'gpt-4',
  },
  {
    id: 'sent-2',
    text: 'Despite the potential risks, stakeholders must embrace this transformation to remain competitive in an increasingly digital world.',
    sentenceIndex: 1,
    learningStatus: 'new',
    saved: false,
    translation: '尽管存在潜在风险，利益相关者必须拥抱这一变革，以在日益数字化的世界中保持竞争力。',
    splitSentences: [
      'Despite the potential risks = 尽管存在潜在风险 (介词短语作让步状语)',
      'stakeholders = 利益相关者 (主语)',
      'must embrace this transformation = 必须拥抱这一变革 (谓语)',
      'to remain competitive = 为了保持竞争力 (不定式短语作目的状语)',
      'in an increasingly digital world = 在日益数字化的世界中 (介词短语作地点状语)',
    ],
    grammar:
      '**复杂句分析：**\n- Despite + N = 尽管...（让步关系）\n- must + V = 必须做...\n- to + V = 为了...\n- in increasingly digital world 中，increasingly 修饰 digital',
    analysis:
      '**难点：**\n1. Despite 是介词，不是连接词\n2. "embrace transformation" 中 embrace 表示接受、拥抱（抽象意义）\n3. "remain competitive" 中 remain 是系动词',
    vocabs: [
      {
        word: 'embrace',
        meaning: '拥抱、接受、采纳',
        pos: 'v.',
        collocation: 'embrace change/challenge/opportunity',
        example: 'We should embrace new technologies.',
      },
      {
        word: 'stakeholder',
        meaning: '利益相关者、股东',
        pos: 'n.',
        collocation: 'key stakeholders/stakeholder engagement',
        example: 'We need to consult all stakeholders.',
      },
      {
        word: 'competitive',
        meaning: '有竞争力的',
        pos: 'adj.',
        collocation: 'remain competitive/competitive advantage',
        example: 'Our products remain competitive in the market.',
      },
    ],
    examTips:
      '**高频考点：**\n1. Despite vs Although - Despite 后接名词，Although 后接句子\n2. Remain 作系动词用法\n3. 不定式短语表示目的',
    analysisDetailLevel: 'standard',
    analysisGeneratedAt: new Date(Date.now() - 3600000).toISOString(),
    analysisProvider: 'deepseek',
    analysisModel: 'deepseek-coder',
  },
  {
    id: 'sent-3',
    text: 'The implications of this shift are profound, requiring society to reconsider its fundamental values and priorities.',
    sentenceIndex: 2,
    learningStatus: 'new',
    saved: false,
    translation: '这一转变的影响深远，要求社会重新思考其基本价值观和优先事项。',
    splitSentences: [
      'The implications of this shift = 这一转变的影响',
      'are profound = 深远的（表语）',
      'requiring society = 要求社会（现在分词短语作结果状语）',
      'to reconsider = 重新思考',
      'its fundamental values and priorities = 其基本价值观和优先事项',
    ],
    grammar:
      '**句式结构：**\nMain clause: The implications ... are profound\nParticiple phrase: requiring society to reconsider...',
    vocabs: [
      {
        word: 'implication',
        meaning: '含义、暗示、影响',
        pos: 'n.',
        collocation: 'implications of/political/social implications',
      },
      {
        word: 'profound',
        meaning: '深远的、深刻的',
        pos: 'adj.',
        collocation: 'profound impact/change/influence',
      },
    ],
    examTips: '这是 IELTS 阅读常见的考查句式，考查现在分词短语的理解。',
    analysisDetailLevel: 'concise',
    analysisGeneratedAt: new Date(Date.now() - 7200000).toISOString(),
    analysisProvider: 'openai',
  },
];

export function DeepReadPage({
  articleTitle = 'The Future of Artificial Intelligence',
  articleAuthor = 'Tech Insights',
  sentences = MOCK_SENTENCES,
  onSentenceSave,
  onGenerateAnalysis,
  onUpdateAnalysis,
  className = '',
}: DeepReadPageProps) {
  const [sentenceList, setSentenceList] = useState<SentenceAnalysis[]>(sentences);
  const [selectedSentenceId, setSelectedSentenceId] = useState<string | null>(null);
  const [selectedText, setSelectedText] = useState<string>('');
  const [selectedIndex, setSelectedIndex] = useState<number | undefined>(undefined);
  const [expandAll, setExpandAll] = useState(true);
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('detailed');
  const [showDetailSettings, setShowDetailSettings] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const selectedSentence = sentenceList.find((s) => s.id === selectedSentenceId);

  const handleSentenceSelect = (id: string, text: string) => {
    if (selectedSentenceId === id) {
      setSelectedSentenceId(null);
      setSelectedText('');
      setSelectedIndex(undefined);
    } else {
      setSelectedSentenceId(id);
      setSelectedText(text);
      const idx = sentenceList.findIndex((s) => s.id === id);
      setSelectedIndex(idx);
    }
  };

  const handleSentenceDeselect = () => {
    setSelectedSentenceId(null);
    setSelectedText('');
    setSelectedIndex(undefined);
  };

  const handleSentenceSave = (sentenceId: string) => {
    setSentenceList((prev) =>
      prev.map((s) =>
        s.id === sentenceId
          ? { ...s, saved: !s.saved }
          : s
      )
    );
    onSentenceSave?.(sentenceId);
  };

  const generateAnalysis = useCallback(
    async () => {
      if (!selectedSentence) return;

      // Show confirmation if already has analysis
      if (selectedSentence.analysis && !confirm('这会覆盖现有的精读内容，是否继续？')) {
        return;
      }

      abortControllerRef.current = new AbortController();

      setSentenceList((prev) =>
        prev.map((s) =>
          s.id === selectedSentenceId
            ? { ...s, isGenerating: true, generationError: undefined }
            : s
        )
      );

      try {
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1500));

        if (abortControllerRef.current.signal.aborted) {
          setSentenceList((prev) =>
            prev.map((s) =>
              s.id === selectedSentenceId
                ? { ...s, generationError: '已取消生成' }
                : s
            )
          );
          return;
        }

        // Call the async generation function if provided
        if (onGenerateAnalysis) {
          await onGenerateAnalysis(
            selectedSentenceId!,
            detailLevel,
            abortControllerRef.current.signal
          );
        }

        setSentenceList((prev) =>
          prev.map((s) =>
            s.id === selectedSentenceId
              ? {
                  ...s,
                  isGenerating: false,
                  analysisDetailLevel: detailLevel,
                  analysisGeneratedAt: new Date().toISOString(),
                }
              : s
          )
        );

        onUpdateAnalysis?.(selectedSentenceId!, {
          analysisDetailLevel: detailLevel,
          analysisGeneratedAt: new Date().toISOString(),
        });
      } catch (error) {
        if (error instanceof Error && error.name !== 'AbortError') {
          setSentenceList((prev) =>
            prev.map((s) =>
              s.id === selectedSentenceId
                ? { ...s, generationError: error.message }
                : s
            )
          );
        }
      } finally {
        setSentenceList((prev) =>
          prev.map((s) =>
            s.id === selectedSentenceId ? { ...s, isGenerating: false } : s
          )
        );
      }
    },
    [selectedSentenceId, selectedSentence, detailLevel, onGenerateAnalysis, onUpdateAnalysis]
  );

  const toolbarActions: DeepReadToolbarAction[] = createDeepReadActions({
    onTranslate: () => generateAnalysis(),
    onStructure: () => generateAnalysis(),
    onLogic: () => generateAnalysis(),
    onLearn: () => {
      if (selectedSentenceId) {
        setSentenceList((prev) =>
          prev.map((s) =>
            s.id === selectedSentenceId
              ? { ...s, learningStatus: 'learning' }
              : s
          )
        );
      }
    },
    onAddNote: () => {
      const note = prompt('输入你的笔记：');
      if (note && selectedSentenceId) {
        setSentenceList((prev) =>
          prev.map((s) =>
            s.id === selectedSentenceId
              ? { ...s, userNote: note }
              : s
          )
        );
      }
    },
    onReread: () => generateAnalysis(),
  });

  return (
    <PageShell className={className}>
      <PageHeader
        title={articleTitle}
        subtitle={articleAuthor && `来源：${articleAuthor}`}
      >
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setExpandAll(!expandAll)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-100/60 px-3 py-1.5 text-sm font-medium text-slate-700 transition-all hover:bg-slate-200/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-700/60"
            >
              <ChevronDown
                size={16}
                className={`transition-transform ${expandAll ? 'rotate-180' : ''}`}
              />
              {expandAll ? '全部收起' : '全部展开'}
            </button>

            <button
              onClick={() => setShowDetailSettings(!showDetailSettings)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-100/60 px-3 py-1.5 text-sm font-medium text-slate-700 transition-all hover:bg-slate-200/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-700/60"
            >
              <Settings size={16} />
              精读等级
            </button>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-400">
            共 <span className="font-semibold">{sentenceList.length}</span> 条句子 • 已保存{' '}
            <span className="font-semibold">{sentenceList.filter((s) => s.saved).length}</span>
          </div>
        </div>

        {/* Detail level settings */}
        {showDetailSettings && (
          <div className="mt-3 rounded-lg bg-slate-50/50 p-3 dark:bg-slate-800/50">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              精读等级
            </p>
            <div className="flex flex-wrap gap-2">
              {(['concise', 'standard', 'detailed', 'exam'] as const).map((level) => (
                <button
                  key={level}
                  onClick={() => {
                    setDetailLevel(level);
                    setShowDetailSettings(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    detailLevel === level
                      ? 'bg-blue-100/60 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                      : 'bg-slate-100/60 text-slate-700 hover:bg-slate-200/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-700/60'
                  }`}
                >
                  {level === 'concise'
                    ? '简洁'
                    : level === 'standard'
                      ? '标准'
                      : level === 'detailed'
                        ? '详细'
                        : 'IELTS'}
                </button>
              ))}
            </div>
          </div>
        )}
      </PageHeader>

      <PageSection className="pb-32">
        <div className="space-y-4">
          {sentenceList.map((sentence) => (
            <DeepReadAnalysisCard
              key={sentence.id}
              data={sentence}
              isSelected={selectedSentenceId === sentence.id}
              onSelect={() => handleSentenceSelect(sentence.id, sentence.text)}
              onDeselect={handleSentenceDeselect}
              onSave={() => handleSentenceSave(sentence.id)}
            />
          ))}
        </div>
      </PageSection>

      {/* Toolbar */}
      <DeepReadSentenceToolbar
        isVisible={selectedSentenceId !== null}
        selectedText={selectedText}
        sentenceIndex={selectedIndex}
        actions={toolbarActions}
        onClose={handleSentenceDeselect}
        abortController={abortControllerRef.current || undefined}
      />
    </PageShell>
  );
}

export default DeepReadPage;
