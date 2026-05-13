export type Document = {
  id: string;
  title: string;
  author?: string;
  source?: string;
  preview: string;
  content: string;
  category?: 'IELTS' | 'article' | 'novel' | 'academic';
  paragraphs?: string[];
  wordCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type WordEntry = {
  id: string;
  word: string;
  pronunciation?: string;
  lemma?: string;
  phonetic?: string;
  partOfSpeech?: string;
  meaningCn?: string;
  meaningEn?: string;
  definition: string;
  examples: string[];
  collocations?: string[];
  synonyms?: string[];
  tags?: string[];
  difficulty: 'basic' | 'intermediate' | 'advanced';
  addedAt: Date | string;
  articleId?: string;
  sourceArticleTitle?: string;
  sourceText?: string;
  contextualMeaning?: string;
  aiExplanation?: string;
  status?: 'new' | 'learning' | 'mastered' | 'needs_review' | 'ignored';
};

export type Settings = {
  fontSize: 'small' | 'medium' | 'large' | 'extraLarge';
  lineHeight: 'comfortable' | 'spacious';
  theme: 'light' | 'dark' | 'auto';
  translationMode: 'ai' | 'local';
  closeReadingDetailLevel: 'concise' | 'standard' | 'detailed' | 'exam';
  wordsPerPage: number;
};

export type CloseReadingDetailLevel = Settings['closeReadingDetailLevel'];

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
  analysisDetailLevel?: CloseReadingDetailLevel;
  analysisGeneratedAt?: string;
  analysisModel?: string;
  analysisProvider?: string;
  translation?: string;
  localTranslationHint?: string;
  sourceArticleId: string;
  sourceArticleTitle: string;
  createdAt: string;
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
  styleType: 'bold' | 'note';
  startOffset?: number;
  endOffset?: number;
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

  // AI metadata
  analysisDetailLevel?: DetailLevel;
  analysisGeneratedAt?: string;
  analysisModel?: string;
  analysisProvider?: string;
  analysisVersion?: number;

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
