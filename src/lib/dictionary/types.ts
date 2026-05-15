export type DictionaryLevel = 'basic' | 'cet4' | 'cet6' | 'ielts' | 'academic';

export type DictionaryProviderType = 'local' | 'imported' | 'online';

export type DictionaryMatchType = 'exact' | 'lemma' | 'phrase' | 'fuzzy' | 'none';

export type DictionaryEntry = {
  word: string;
  normalizedWord: string;
  lemma: string;
  phonetic: string;
  ipa: string;
  pronunciation: string;
  partOfSpeech: string;
  meaningCn: string;
  meaningEn: string;
  definitions: string[];
  contextualHints: string[];
  collocations: string[];
  examples: string[];
  synonyms: string[];
  antonyms: string[];
  ieltsReplacements: string[];
  wordFamily: string[];
  level: DictionaryLevel;
  tags: string[];
  source: string;
  license: string;
  attribution: string;
};

export type DictionaryLookupResult = {
  query: string;
  normalizedQuery: string;
  displayWord: string;
  provider: string;
  matchType: DictionaryMatchType;
  confidence: number;
  entry: DictionaryEntry | null;
  attribution: string;
};

export type DictionaryProvider = {
  id: string;
  name: string;
  type: DictionaryProviderType;
  lookup(term: string): Promise<DictionaryLookupResult | null>;
  lookupSync?(term: string): DictionaryLookupResult | null;
  getAttribution?: () => string;
  isEnabled?: () => boolean;
};

export type DictionaryImportResult = {
  imported: number;
  skipped: number;
  errors: string[];
  entries: DictionaryEntry[];
};
