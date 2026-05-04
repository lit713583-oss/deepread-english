import type { AiProvider, AiSettings, Document, SentenceNote, WordEntry } from '../types';

const STORAGE_KEYS = {
  articles: 'deepread.articles',
  vocabulary: 'deepread.vocabulary',
  currentArticleId: 'deepread.currentArticleId',
  openaiApiKey: 'deepread.openaiApiKey',
  aiSettings: 'deepread.aiSettings',
  sentenceNotes: 'deepread.sentenceNotes',
} as const;

export const DEFAULT_AI_SETTINGS: Record<AiProvider, AiSettings> = {
  openai: {
    provider: 'openai',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  deepseek: {
    provider: 'deepseek',
    apiKey: '',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  glm: {
    provider: 'glm',
    apiKey: '',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4-flash',
  },
  custom: {
    provider: 'custom',
    apiKey: '',
    baseUrl: '',
    model: '',
  },
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizeWordEntry(entry: WordEntry): WordEntry {
  return {
    ...entry,
    addedAt: new Date(entry.addedAt),
    status: entry.status ?? 'new',
  };
}

function normalizeAiSettings(settings: Partial<AiSettings> | null): AiSettings {
  const provider = settings?.provider ?? 'openai';
  const defaults = DEFAULT_AI_SETTINGS[provider];

  return {
    provider,
    apiKey: settings?.apiKey ?? '',
    baseUrl: settings?.baseUrl ?? defaults.baseUrl,
    model: settings?.model ?? defaults.model,
  };
}

export const storage = {
  getArticles(): Document[] {
    return readJson<Document[]>(STORAGE_KEYS.articles, []);
  },

  saveArticles(articles: Document[]): void {
    writeJson(STORAGE_KEYS.articles, articles);
  },

  addArticle(article: Document): void {
    storage.saveArticles([article, ...storage.getArticles()]);
  },

  removeArticle(id: string): Document[] {
    const remainingArticles = storage.getArticles().filter((article) => article.id !== id);
    storage.saveArticles(remainingArticles);
    return remainingArticles;
  },

  initializeArticles(mockArticles: Document[]): Document[] {
    const existingArticles = storage.getArticles();
    if (existingArticles.length > 0) {
      return existingArticles;
    }

    storage.saveArticles(mockArticles);
    return mockArticles;
  },

  getVocabulary(): WordEntry[] {
    return readJson<WordEntry[]>(STORAGE_KEYS.vocabulary, []).map(normalizeWordEntry);
  },

  saveVocabulary(vocabulary: WordEntry[]): void {
    writeJson(STORAGE_KEYS.vocabulary, vocabulary);
  },

  addWordEntry(params: {
    word: string;
    definition: string;
    articleId: string;
    sourceText: string;
  }): WordEntry {
    const entry: WordEntry = {
      id: `word_${Date.now()}`,
      word: params.word,
      definition: params.definition,
      pronunciation: '',
      examples: [params.sourceText],
      difficulty: 'intermediate',
      addedAt: new Date(),
      articleId: params.articleId,
      sourceText: params.sourceText,
      status: 'new',
    };

    const vocabulary = storage.getVocabulary();
    storage.saveVocabulary([entry, ...vocabulary]);
    return entry;
  },

  removeWordEntry(id: string): void {
    storage.saveVocabulary(storage.getVocabulary().filter((word) => word.id !== id));
  },

  clearVocabulary(): void {
    storage.saveVocabulary([]);
  },

  getSentenceNotes(): SentenceNote[] {
    return readJson<SentenceNote[]>(STORAGE_KEYS.sentenceNotes, []);
  },

  saveSentenceNote(note: SentenceNote): void {
    storage.saveSentenceNotes([note, ...storage.getSentenceNotes()]);
  },

  saveSentenceNotes(notes: SentenceNote[]): void {
    writeJson(STORAGE_KEYS.sentenceNotes, notes);
  },

  deleteSentenceNote(id: string): void {
    storage.saveSentenceNotes(storage.getSentenceNotes().filter((note) => note.id !== id));
  },

  clearSentenceNotes(): void {
    storage.saveSentenceNotes([]);
  },

  getCurrentArticleId(): string | null {
    return localStorage.getItem(STORAGE_KEYS.currentArticleId);
  },

  saveCurrentArticleId(id: string): void {
    localStorage.setItem(STORAGE_KEYS.currentArticleId, id);
  },

  getApiKey(): string {
    return localStorage.getItem(STORAGE_KEYS.openaiApiKey) ?? '';
  },

  saveApiKey(apiKey: string): void {
    localStorage.setItem(STORAGE_KEYS.openaiApiKey, apiKey);
  },

  clearApiKey(): void {
    localStorage.removeItem(STORAGE_KEYS.openaiApiKey);
  },

  getDefaultAiSettings(provider: AiProvider): AiSettings {
    return { ...DEFAULT_AI_SETTINGS[provider] };
  },

  getAiSettings(): AiSettings {
    const existingSettings = readJson<Partial<AiSettings> | null>(STORAGE_KEYS.aiSettings, null);

    if (existingSettings) {
      return normalizeAiSettings(existingSettings);
    }

    const legacyApiKey = storage.getApiKey();
    const migratedSettings = {
      ...DEFAULT_AI_SETTINGS.openai,
      apiKey: legacyApiKey,
    };

    if (legacyApiKey) {
      storage.saveAiSettings(migratedSettings);
    }

    return migratedSettings;
  },

  saveAiSettings(settings: AiSettings): void {
    writeJson(STORAGE_KEYS.aiSettings, normalizeAiSettings(settings));
  },

  clearAiSettings(): void {
    localStorage.removeItem(STORAGE_KEYS.aiSettings);
    storage.clearApiKey();
  },
};
