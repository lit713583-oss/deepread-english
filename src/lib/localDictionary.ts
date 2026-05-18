import type { WordEntry } from '../types';
import { readImportedDictionary } from './dictionary/importedDictionary';
import { localBuiltInDictionaryEntries } from './dictionary/localBuiltInDictionary';
import { buildLemmaCandidates, lookupDictionary, lookupDictionarySync, normalizeTerm } from './dictionary/lookup';
import type { DictionaryEntry, DictionaryLookupResult } from './dictionary/types';
import { cleanLiteralNewlines } from './dictionary/formatDictionaryDisplay';

export type LocalDictionaryEntry = DictionaryEntry;

/** Validate that a phonetic string is not a URL, license, or other garbage */
export function isValidPhonetic(value: string | undefined | null): boolean {
  if (!value || !value.trim()) return false;
  const v = value.trim().toLowerCase();
  // Reject URLs and known garbage patterns
  if (v.includes('github.com') || v.includes('http://') || v.includes('https://')) return false;
  if (v.includes('license') || v.includes('mit') || v.includes('ecdict')) return false;
  // Length sanity check
  if (v.length > 80) return false;
  // Must contain IPA-like characters or be a reasonable phonetic representation
  // Allow: letters, IPA chars, slashes, brackets, colons, stress marks, spaces, dashes
  const stripped = v.replace(/[/[\]]/g, '').replace(/[ˈˌ:.\- ]/g, '');
  if (!/[a-zɑɒəɛɔɪʊʌæʃʒθðŋɡɹɾʔʧʤɜɝɨʉɘɵɐɶɑɒɔɘəɛɜɞɤɥɯɰɹɺɻɽɾʀʁʂʃʄʅʆʇʈʉʊʋʌʍʎʏʐʑʒʔʕʖʗʘʙʚʛʜʝʞʟʠʡʢʰʲʳʴʵʶʷʸʹʺʻʼʽʾʿˀˁˆˇˈˉˊˋˌˍˎˏːˑˠˡˢˣˤˬ˭ˮ˯ᵻ]/.test(stripped)) {
    // If no IPA chars found, reject (it's probably a URL or description)
    return false;
  }
  return true;
}

/** Sanitize phonetic display — returns empty string if invalid */
export function sanitizePhoneticDisplay(value: string | undefined | null): string {
  if (!isValidPhonetic(value)) return '';
  return value!.trim();
}

export type LocalDictionaryLookupResult = {
  query: string;
  normalizedQuery: string;
  lemma: string;
  matchedByLemma: boolean;
  exactMatch: boolean;
  lemmaMatch: boolean;
  phraseMatch: boolean;
  displayWord: string;
  confidence: number;
  provider?: string;
  attribution?: string;
  matchType: DictionaryLookupResult['matchType'];
  entry: LocalDictionaryEntry | null;
};

export type LocalDictionaryTextHit = {
  word: string;
  lemma: string;
  partOfSpeech: string;
  meaningCn: string;
  meaningEn: string;
};

export { normalizeTerm };

export function lemmatizeTerm(term: string): string {
  const normalized = normalizeTerm(term);
  return buildLemmaCandidates(normalized)[0] ?? normalized;
}

export function lookupLocalTermDetailed(term: string): LocalDictionaryLookupResult {
  const normalizedQuery = normalizeTerm(term);
  const result = lookupDictionarySync(term);
  const lemma = result?.entry?.lemma || lemmatizeTerm(term);

  return {
    query: term.trim(),
    normalizedQuery,
    lemma,
    matchedByLemma: result?.matchType === 'lemma',
    exactMatch: result?.matchType === 'exact',
    lemmaMatch: result?.matchType === 'lemma',
    phraseMatch: result?.matchType === 'phrase',
    displayWord: result?.displayWord ?? term.trim(),
    confidence: result?.confidence ?? 0,
    provider: result?.provider,
    attribution: result?.attribution,
    matchType: result?.matchType ?? 'none',
    entry: result?.entry ?? null,
  };
}

/** Async version that includes IndexedDB-based providers (e.g. ECDICT). */
export async function lookupLocalTermDetailedAsync(term: string): Promise<LocalDictionaryLookupResult> {
  const normalizedQuery = normalizeTerm(term);
  const result = await lookupDictionary(term);
  const lemma = result?.entry?.lemma || lemmatizeTerm(term);

  return {
    query: term.trim(),
    normalizedQuery,
    lemma,
    matchedByLemma: result?.matchType === 'lemma',
    exactMatch: result?.matchType === 'exact',
    lemmaMatch: result?.matchType === 'lemma',
    phraseMatch: result?.matchType === 'phrase',
    displayWord: result?.displayWord ?? term.trim(),
    confidence: result?.confidence ?? 0,
    provider: result?.provider,
    attribution: result?.attribution,
    matchType: result?.matchType ?? 'none',
    entry: result?.entry ?? null,
  };
}

export function lookupLocalDictionary(term: string): LocalDictionaryLookupResult {
  return lookupLocalTermDetailed(term);
}

export function lookupLocalTerm(term: string): LocalDictionaryEntry | null {
  return lookupLocalTermDetailed(term).entry;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getAllLocalEntries(): DictionaryEntry[] {
  const imported = readImportedDictionary();
  const merged = new Map<string, DictionaryEntry>();
  for (const entry of [...localBuiltInDictionaryEntries, ...imported]) {
    merged.set(entry.word.toLowerCase(), entry);
  }
  return [...merged.values()];
}

export function findLocalDictionaryHits(text: string): LocalDictionaryTextHit[] {
  const normalizedText = normalizeTerm(text);

  if (!normalizedText) {
    return [];
  }

  const hits = getAllLocalEntries().filter((entry) => {
    const pattern = new RegExp(`(^|\\W)${escapeRegExp(entry.word)}($|\\W)`, 'i');
    return pattern.test(normalizedText);
  });

  return hits
    .sort((a, b) => b.word.length - a.word.length)
    .slice(0, 12)
    .map((entry) => ({
      word: entry.word,
      lemma: entry.lemma,
      partOfSpeech: entry.partOfSpeech,
      meaningCn: entry.meaningCn,
      meaningEn: entry.meaningEn,
    }));
}

function mapLevelToDifficulty(level?: DictionaryEntry['level']): WordEntry['difficulty'] {
  if (level === 'basic' || level === 'cet4') {
    return 'basic';
  }
  if (level === 'academic') {
    return 'advanced';
  }
  return 'intermediate';
}

/** Sync patch for read-time normalization (built-in + imported only, no ECDICT). */
export function getVocabularyPatchFromLocalDictionary(term: string): Partial<WordEntry> {
  const lookup = lookupLocalTermDetailed(term);

  if (!lookup.entry) {
    return {
      lemma: lookup.lemma || undefined,
    };
  }

  return buildPatchFromEntry(lookup.entry, lookup.provider);
}

/** Async patch for write-time enrichment (includes ECDICT via IndexedDB). */
export async function getVocabularyPatchFromLocalDictionaryAsync(term: string): Promise<Partial<WordEntry>> {
  const lookup = await lookupLocalTermDetailedAsync(term);

  if (!lookup.entry) {
    return {
      lemma: lookup.lemma || undefined,
    };
  }

  return buildPatchFromEntry(lookup.entry, lookup.provider);
}

function buildPatchFromEntry(entry: DictionaryEntry, provider?: string): Partial<WordEntry> {
  const phonetic = sanitizePhoneticDisplay(entry.phonetic);
  const ipa = sanitizePhoneticDisplay(entry.ipa);
  const pronunciation = sanitizePhoneticDisplay(entry.pronunciation);
  return {
    lemma: entry.lemma,
    pronunciation: pronunciation || phonetic || ipa || undefined,
    phonetic: phonetic || ipa || undefined,
    ipa: ipa || phonetic || undefined,
    audioUrl: entry.audioUrl || undefined,
    partOfSpeech: entry.partOfSpeech,
    meaningCn: entry.meaningCn,
    meaningEn: entry.meaningEn,
    definition: entry.meaningCn || entry.meaningEn,
    definitions: entry.definitions,
    contextualHints: entry.contextualHints,
    collocations: entry.collocations,
    examples: entry.examples,
    synonyms: entry.synonyms,
    antonyms: entry.antonyms,
    ieltsReplacements: entry.ieltsReplacements,
    wordFamily: entry.wordFamily,
    level: entry.level,
    dictionarySource: entry.source,
    dictionaryLicense: entry.license,
    dictionaryAttribution: entry.attribution,
    dictionaryProvider: provider || entry.source || undefined,
    difficulty: mapLevelToDifficulty(entry.level),
    tags: entry.tags,
  };
}

function listLine(label: string, items: string[]): string {
  return items.length ? `- ${label}：${items.join('；')}` : '';
}

export function formatLocalDictionaryEntry(resultOrEntry: LocalDictionaryLookupResult | LocalDictionaryEntry): string {
  const isLookupResult = 'entry' in resultOrEntry;
  const result = isLookupResult ? resultOrEntry : null;
  const entry: LocalDictionaryEntry | null = isLookupResult ? resultOrEntry.entry : resultOrEntry;

  if (!entry) {
    if (result) {
      const tried: string[] = [];
      if (result.matchType === 'none') {
        tried.push('exact');
        if (result.lemma !== result.normalizedQuery) tried.push('lemma');
        tried.push('built-in');
      }
      return [
        `## ${result.query}`,
        `- 查询词：${result.query}`,
        `- 规范化：${result.normalizedQuery}`,
        `- 原形：${result.lemma || '未识别'}`,
        `- 命中方式：未命中`,
        `- 尝试：${tried.join(' → ') || 'exact / alias / lemma'}`,
        `- Provider：${result.provider || 'none'}`,
        '',
        '本地词典未收录，可使用 AI 语境解释。',
      ].join('\n');
    }
    return '本地词典未收录，可使用 AI 语境解释。';
  }

  return [
    `## ${entry.word}`,
    result ? `- 查询词：${result.query}` : '',
    `- 原形：${entry.lemma}`,
    result ? `- 命中方式：${result.matchType === 'lemma' ? '词形还原命中' : result.matchType === 'phrase' ? '短语命中' : '原词命中'}` : '',
    entry.phonetic || entry.ipa ? `- 音标：${entry.phonetic || entry.ipa}` : '',
    entry.partOfSpeech ? `- 词性：${entry.partOfSpeech}` : '',
    entry.meaningCn ? `- 中文释义：${cleanLiteralNewlines(entry.meaningCn)}` : '',
    entry.meaningEn ? `- 英文释义：${cleanLiteralNewlines(entry.meaningEn)}` : '',
    listLine('常见搭配', entry.collocations),
    listLine('例句', entry.examples),
    listLine('同义词', entry.synonyms),
    listLine('雅思替换', entry.ieltsReplacements),
    entry.source ? `- 来源：${entry.source}` : '',
    entry.attribution ? `- Attribution：${entry.attribution}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function createLocalTranslationHint(sentence: string): string {
  const hits = findLocalDictionaryHits(sentence);

  if (hits.length === 0) {
    return '本地模式仅提供词义辅助，不调用 AI。本地词典暂未命中该句中的关键词。';
  }

  return [
    '本地模式仅提供词义辅助，不调用 AI。',
    '',
    ...hits.map((entry) => `- ${entry.word}（${entry.partOfSpeech}）：${entry.meaningCn}；${entry.meaningEn}`),
  ].join('\n');
}
