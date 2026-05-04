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
  definition: string;
  examples: string[];
  difficulty: 'basic' | 'intermediate' | 'advanced';
  addedAt: Date | string;
  articleId?: string;
  sourceArticleTitle?: string;
  sourceText?: string;
  contextualMeaning?: string;
  aiExplanation?: string;
  status?: 'new' | 'learning' | 'mastered';
};

export type Settings = {
  fontSize: 'small' | 'medium' | 'large';
  lineHeight: 'comfortable' | 'spacious';
  theme: 'light' | 'dark' | 'auto';
  translationMode: 'ai' | 'local';
  wordsPerPage: number;
};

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
  translation?: string;
  localTranslationHint?: string;
  sourceArticleId: string;
  sourceArticleTitle: string;
  createdAt: string;
  tags: string[];
  status: 'new' | 'learning' | 'mastered';
};

export type ReaderLayoutSettings = {
  leftWidth: number;
  rightWidth: number;
};
