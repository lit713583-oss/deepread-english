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
  sourceText?: string;
  status?: 'new' | 'learning' | 'mastered';
};

export type Settings = {
  fontSize: 'small' | 'normal' | 'large';
  theme: 'light' | 'dark' | 'auto';
  wordsPerPage: number;
};
