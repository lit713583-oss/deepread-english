/** 文章来源（本地 Alpha）；旧数据无此字段时在 storage 中归一化 */
export type DocumentSourceType = 'sample' | 'pasted' | 'imported' | 'manual';

export type DocumentFileType = 'text' | 'markdown';

/** 文章分类（统一小写存储；旧版 IELTS 大写在 normalize 时映射为 ielts） */
export type DocumentCategory = 'ielts' | 'article' | 'novel' | 'academic' | 'custom';

export type Document = {
  id: string;
  title: string;
  /** 导入时的原始标题，用于 heading fallback */
  originalTitle?: string;
  author?: string;
  source?: string;
  preview: string;
  content: string;
  /** 兼容旧数据：曾使用 IELTS 大写 */
  category?: DocumentCategory | 'IELTS';
  paragraphs?: string[];
  wordCount?: number;
  sentenceCount?: number;
  paragraphCount?: number;
  sourceType?: DocumentSourceType;
  fileType?: DocumentFileType;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
  lastOpenedAt?: string;
  lastReadSentenceId?: string;
  lastReadParagraphIndex?: number;
  /** 0–100，按当前句在全文句序中的位置估算 */
  readingProgress?: number;
  readingTimeMinutes?: number;
  /** 内容哈希，用于同标题同内容去重 */
  contentHash?: string;
};

export type WordContext = {
  id: string;
  sourceType: 'local_dictionary' | 'ai_context' | 'manual';
  articleId: string;
  sentenceId?: string;
  selectedText: string;
  sourceSentence: string;
  aiContextExplanation?: string;
  aiContextMetadata?: {
    provider?: string;
    model?: string;
    generatedAt?: string;
  };
  createdAt: string;
  updatedAt?: string;
};

export type WordEntry = {
  id: string;
  word: string;
  pronunciation?: string;
  /** 可选 IPA，与 phonetic 二选一或并存；旧数据可无 */
  ipa?: string;
  lemma?: string;
  phonetic?: string;
  partOfSpeech?: string;
  meaningCn?: string;
  meaningEn?: string;
  definitions?: string[];
  contextualHints?: string[];
  definition: string;
  examples: string[];
  collocations?: string[];
  synonyms?: string[];
  antonyms?: string[];
  ieltsReplacements?: string[];
  wordFamily?: string[];
  level?: 'basic' | 'cet4' | 'cet6' | 'ielts' | 'academic';
  dictionarySource?: string;
  dictionaryLicense?: string;
  dictionaryAttribution?: string;
  tags?: string[];
  difficulty: 'basic' | 'intermediate' | 'advanced';
  addedAt: Date | string;
  articleId?: string;
  sourceArticleId?: string;
  sourceArticleTitle?: string;
  sourceText?: string;
  sourceSentence?: string;
  selectedText?: string;
  contextualMeaning?: string;
  aiExplanation?: string;
  /** 生词来源：local_dictionary=本地词典, ai_context=AI语境, manual=手动, imported=导入 */
  sourceType?: 'local_dictionary' | 'ai_context' | 'manual' | 'imported';
  /** 词典 provider：imported / ecdict / built-in / ai */
  dictionaryProvider?: string;
  /** AI 语境解释的元数据 */
  aiContextMetadata?: {
    provider?: string;
    model?: string;
    generatedAt?: string;
  };
  /** 多个上下文中该词的解释（不同句子不互相覆盖） */
  contexts?: WordContext[];
  /** 状态变更等更新时间，旧数据可无 */
  updatedAt?: string | Date;
  /** 复习次数，Review Center 轻量 SRS 使用 */
  reviewCount?: number;
  /** 连续答对次数，Review Center 轻量 SRS 使用 */
  reviewStreak?: number;
  /** 最近一次复习时间 */
  lastReviewedAt?: string;
  /** 下一次到期复习时间 */
  nextReviewAt?: string;
  /** 预留：未来朗读/发音链接；无则不展示图标 */
  audioUrl?: string;
  status?: 'new' | 'learning' | 'mastered' | 'needs_review' | 'ignored';
};

export type AnalysisPurpose =
  | 'comprehension'
  | 'grammar'
  | 'ielts_reading'
  | 'writing_transfer'
  | 'ielts_reading_writing_coach'
  | 'custom_note';

export type OutputDepth = 'quick' | 'standard' | 'deep' | 'full' | 'stepwise';
export type SentenceStructureStatus = 'idle' | 'loading' | 'success' | 'failed';

/** 全局 UI 字号（html rem 基准）；正文另见 fontSize */
export type GlobalFontSize = 'small' | 'medium' | 'large' | 'extraLarge';

export type InterfaceDensity = 'comfortable' | 'compact' | 'spacious';

export type PageMarginPreset = 'narrow' | 'normal' | 'wide';

export type Settings = {
  /** 阅读区正文字号 */
  fontSize: 'small' | 'medium' | 'large' | 'extraLarge';
  lineHeight: 'comfortable' | 'spacious';
  theme: 'light' | 'dark' | 'auto';
  /** 全局 UI 字号 */
  globalFontSize: GlobalFontSize;
  /** 界面疏密（卡片 padding、按钮高度等） */
  interfaceDensity: InterfaceDensity;
  /** 非 Reader 页与阅读区左右留白 */
  pageMargin: PageMarginPreset;
  /** 查词时自动朗读音标；无音标时回退到单词 */
  autoPronounceOnLookup: boolean;
  /** TTS 语音语言偏好 */
  speechVoiceLang: 'en-US' | 'en-GB' | 'default';
  /** 精读卡片章节默认是否折叠（首次展开前） */
  closeReadingDefaultCollapsed: boolean;
  translationMode: 'ai' | 'local';
  /** v0.3.8+：分析目的（与 closeReadingMode 同步） */
  analysisPurpose: AnalysisPurpose;
  /** v0.3.8+：输出深度（与 closeReadingDetailLevel 同步） */
  outputDepth: OutputDepth;
  /** 兼容旧版与部分 UI：由 outputDepth 映射 */
  closeReadingDetailLevel: 'concise' | 'standard' | 'detailed' | 'exam';
  /** 兼容旧版：由 analysisPurpose 映射 */
  closeReadingMode: 'close_reading' | 'deep_sentence' | 'ielts_reading' | 'writing_transfer' | 'ielts_reading_writing_coach';
  wordsPerPage: number;
  /** VoiceRSS API Key（用于句子朗读，500次/天免费） */
  voiceRssApiKey?: string;
};

export type CloseReadingDetailLevel = Settings['closeReadingDetailLevel'];
export type CloseReadingMode = Settings['closeReadingMode'];

export type AiProvider = 'openai' | 'deepseek' | 'glm' | 'custom';

export type AiSettings = {
  provider: AiProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
};

export type SentenceNote = {
  id: string;
  sentenceId?: string;
  sentence: string;
  analysis?: string;
  analysisPurpose?: AnalysisPurpose;
  outputDepth?: OutputDepth;
  analysisVersion?: string;
  analysisDetailLevel?: CloseReadingDetailLevel;
  analysisMode?: CloseReadingMode;
  analysisGeneratedAt?: string;
  analysisEditedAt?: string;
  analysisEditedManually?: boolean;
  analysisModel?: string;
  analysisProvider?: string;
  /** AI 输出的 sentenceStructure JSON — 优先于 markdown regex fallback */
  sentenceStructure?: SentenceStructure;
  sentenceStructureStatus?: SentenceStructureStatus;
  sentenceStructureError?: string;
  /** 超深度分步精读模块数据 */
  stepwiseSections?: StepwiseSectionData;
  stepwiseStatus?: StepwiseStatus;
  stepwiseErrors?: StepwiseErrors;
  translation?: string;
  localTranslationHint?: string;
  sourceArticleId: string;
  sourceArticleTitle: string;
  createdAt: string;
  reviewCount?: number;
  reviewStreak?: number;
  lastReviewedAt?: string;
  nextReviewAt?: string;
  tags: string[];
  status: 'new' | 'learning' | 'mastered' | 'needs_review' | 'ignored';
};

export type ReaderNote = {
  id: string;
  articleId: string;
  sentenceId?: string;
  text: string;
  selectedText: string;
  note?: string;
  noteType: 'bold' | 'highlight' | 'note';
  styleType: 'bold' | 'highlight' | 'note';
  startOffset?: number;
  endOffset?: number;
  highlightColor?: 'yellow' | 'green' | 'pink' | 'blue';
  createdAt: string;
  updatedAt?: string;
};

export type TermAnnotation = {
  id: string;
  sourceArticleId: string;
  sourceArticleTitle?: string;
  sentenceId?: string;
  sentence: string;
  selectedText: string;
  startOffset?: number;
  endOffset?: number;
  phonetic?: string;
  ipa?: string;
  pronunciation?: string;
  aiExplanation: string;
  provider?: string;
  model?: string;
  createdAt: string;
  updatedAt?: string;
};

export type WritingPracticeReview = {
  id: string;
  articleId?: string;
  sentenceId?: string;
  sectionTitle: string;
  prompt: string;
  userAnswer: string;
  review: string;
  provider?: string;
  model?: string;
  createdAt: string;
  updatedAt?: string;
};

export type ReaderLayoutSettings = {
  leftWidth: number;
  rightWidth: number;
};

// ==================== Deep Reading Analysis Types ====================

export type DetailLevel = 'concise' | 'standard' | 'detailed' | 'exam';

export interface VocabItem {
  word: string;
  meaning: string;
  pos: string; // part of speech
  collocation?: string;
  example?: string;
}

/** Single part within a sentence-structure analysis (AI JSON output). */
export interface SentenceStructurePart {
  label: string;
  kind: 'subject' | 'verb' | 'object' | 'complement' | 'clause' | 'modifier' | 'adverbial' | 'attributive' | 'other';
  text: string;
}

export interface SentenceStructureClause {
  type: string;
  text: string;
  function: string;
}

export interface SentenceStructureModifier {
  type: string;
  text: string;
  function: string;
}

/** AI sentence-structure JSON block — preferred rendering source for 句子主干. */
export interface SentenceStructure {
  fullCore: string;
  subject?: string;
  predicate?: string;
  object?: string;
  predicative?: string;
  complement?: string;
  realSubject?: string;
  clauses?: SentenceStructureClause[];
  modifiers?: SentenceStructureModifier[];
  /** Legacy r24-r26 fenced JSON shape. Kept for old saved notes and pasted analysis. */
  parts?: SentenceStructurePart[];
  notes?: string;
}

// ==================== Stepwise Close Reading Types ====================

export type StepwiseModuleKey =
  | 'senseGroups'
  | 'coreMeaning'
  | 'grammarBreakdown'
  | 'ieltsReadingFocus'
  | 'synonymReplacements'
  | 'writingTransfer'
  | 'sentenceTemplates'
  | 'writingDemonstrations'
  | 'practiceTask';

export type StepwiseModuleStatus = 'idle' | 'loading' | 'success' | 'failed';

export interface SenseGroup {
  englishFragment: string;
  chineseMeaning: string;
  function: string;
  readingTip: string;
  logicRelation?: string;
}

export interface StepwiseSectionData {
  /** Raw markdown for each module. Sense groups also have parsed structured form. */
  senseGroupsMarkdown?: string;
  senseGroups?: SenseGroup[];
  coreMeaningMarkdown?: string;
  grammarBreakdownMarkdown?: string;
  ieltsReadingFocusMarkdown?: string;
  synonymReplacementsMarkdown?: string;
  writingTransferMarkdown?: string;
  sentenceTemplatesMarkdown?: string;
  writingDemonstrationsMarkdown?: string;
  practiceTaskMarkdown?: string;
}

export interface StepwiseStatus {
  sentenceStructure: StepwiseModuleStatus;
  senseCoreGrammar: StepwiseModuleStatus;
  ieltsSynonym: StepwiseModuleStatus;
  writingTransferPractice: StepwiseModuleStatus;
}

export interface StepwiseErrors {
  sentenceStructure?: string;
  senseCoreGrammar?: string;
  ieltsSynonym?: string;
  writingTransferPractice?: string;
}

export interface SentenceAnalysis {
  // Basic info
  id: string;
  text: string;
  sentenceIndex?: number;
  paragraphIndex?: number;
  sourceArticleTitle?: string;
  sourcePosition?: string;

  // User state
  saved?: boolean;
  learningStatus?: 'new' | 'learning' | 'mastered' | 'needs_review' | 'ignored';

  // Analysis content
  translation?: string;
  splitSentences?: string[]; // 长难句拆解
  grammar?: string; // 语法结构分析
  analysis?: string; // Markdown 内容 (句式难点等)
  vocabs?: VocabItem[]; // 核心词汇
  collocation?: string; // 短语固定搭配
  logic?: string; // 句间逻辑
  examTips?: string; // 阅读应试点/考试提示
  /** AI 输出的 sentenceStructure JSON — preferred over regex parsing */
  sentenceStructure?: SentenceStructure;
  sentenceStructureStatus?: SentenceStructureStatus;
  sentenceStructureError?: string;

  // Stepwise sections
  stepwiseSections?: StepwiseSectionData;
  stepwiseStatus?: StepwiseStatus;
  stepwiseErrors?: StepwiseErrors;

  // AI metadata
  analysisPurpose?: AnalysisPurpose;
  outputDepth?: OutputDepth;
  analysisDetailLevel?: DetailLevel;
  analysisMode?: CloseReadingMode;
  analysisGeneratedAt?: string;
  analysisEditedAt?: string;
  analysisEditedManually?: boolean;
  analysisModel?: string;
  analysisProvider?: string;
  analysisVersion?: string | number;

  // User notes
  userNote?: string;

  // Generation state
  isGenerating?: boolean;
  generationError?: string;
  abortController?: AbortController;
}

export interface DeepReadPage {
  articleId: string;
  articleTitle: string;
  articleAuthor?: string;
  sentences: SentenceAnalysis[];
  createdAt: string;
  updatedAt: string;
}
