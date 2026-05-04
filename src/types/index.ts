export type Document = {
  id: string;
  title: string;
  author?: string;
  preview: string;
  content: string;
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
