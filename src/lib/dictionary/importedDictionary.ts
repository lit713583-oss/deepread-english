import type { DictionaryEntry, DictionaryImportResult, DictionaryLevel, DictionaryProvider } from './types';

export const IMPORTED_DICTIONARY_STORAGE_KEY = 'deepread.importedDictionary';

type EntryInput = Partial<Record<keyof DictionaryEntry | 'audio', unknown>>;

const allowedLevels: DictionaryLevel[] = ['basic', 'cet4', 'cet6', 'ielts', 'academic'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toStringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
}

function splitListText(value: string): string[] {
  if (!value.trim()) {
    return [];
  }
  return value
    .split(/\s*(?:\||;|；|,|，)\s*/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

function toStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(toStringValue).filter(Boolean);
  }
  return splitListText(toStringValue(value));
}

function normalizeLevel(value: unknown): DictionaryLevel {
  const normalized = toStringValue(value).toLowerCase();
  return allowedLevels.includes(normalized as DictionaryLevel) ? (normalized as DictionaryLevel) : 'basic';
}

export function normalizeLocalDictionaryEntry(input: EntryInput): DictionaryEntry {
  const word = toStringValue(input.word);
  const lemma = toStringValue(input.lemma) || word.toLowerCase();
  const phonetic = toStringValue(input.phonetic);
  const ipa = toStringValue(input.ipa);
  const pronunciation = toStringValue(input.pronunciation);
  const audioUrl = toStringValue(input.audioUrl ?? input.audio);
  const meaningEn = toStringValue(input.meaningEn);
  const definitions = toStringList(input.definitions);

  return {
    word,
    normalizedWord: word.toLowerCase().trim().replace(/\s+/g, ' '),
    lemma,
    phonetic,
    ipa,
    pronunciation: pronunciation || phonetic || ipa,
    audioUrl: audioUrl || undefined,
    partOfSpeech: toStringValue(input.partOfSpeech),
    meaningCn: toStringValue(input.meaningCn),
    meaningEn,
    definitions: definitions.length ? definitions : meaningEn ? [meaningEn] : [],
    contextualHints: toStringList(input.contextualHints),
    collocations: toStringList(input.collocations),
    examples: toStringList(input.examples),
    synonyms: toStringList(input.synonyms),
    antonyms: toStringList(input.antonyms),
    ieltsReplacements: toStringList(input.ieltsReplacements),
    wordFamily: toStringList(input.wordFamily),
    level: normalizeLevel(input.level),
    tags: toStringList(input.tags),
    source: toStringValue(input.source) || 'Imported dictionary',
    license: toStringValue(input.license),
    attribution: toStringValue(input.attribution),
  };
}

export function validateLocalDictionaryEntry(entry: Partial<DictionaryEntry>): string[] {
  const errors: string[] = [];
  if (!entry.word?.trim()) {
    errors.push('word is required');
  }
  if (!entry.meaningCn?.trim() && !entry.meaningEn?.trim() && !(entry.definitions && entry.definitions.length > 0)) {
    errors.push('one of meaningCn, meaningEn, or definitions is required');
  }
  return errors;
}

export function readImportedDictionary(): DictionaryEntry[] {
  try {
    const raw = localStorage.getItem(IMPORTED_DICTIONARY_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(isRecord)
      .map((entry) => normalizeLocalDictionaryEntry(entry as EntryInput))
      .filter((entry) => validateLocalDictionaryEntry(entry).length === 0);
  } catch {
    return [];
  }
}

export function saveImportedDictionary(entries: DictionaryEntry[]): void {
  localStorage.setItem(IMPORTED_DICTIONARY_STORAGE_KEY, JSON.stringify(entries.map(normalizeLocalDictionaryEntry)));
}

export function clearImportedDictionary(): void {
  localStorage.removeItem(IMPORTED_DICTIONARY_STORAGE_KEY);
}

function mergeImportedEntries(nextEntries: DictionaryEntry[]): DictionaryEntry[] {
  const merged = new Map<string, DictionaryEntry>();
  for (const entry of readImportedDictionary()) {
    merged.set(entry.word.trim().toLowerCase(), entry);
  }
  for (const entry of nextEntries) {
    merged.set(entry.word.trim().toLowerCase(), entry);
  }
  return [...merged.values()];
}

export function importLocalDictionaryJson(text: string): DictionaryImportResult {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { imported: 0, skipped: 0, errors: ['JSON parse failed'], entries: [] };
  }

  if (!Array.isArray(parsed)) {
    return { imported: 0, skipped: 0, errors: ['JSON root must be an array'], entries: [] };
  }

  const entries: DictionaryEntry[] = [];
  parsed.forEach((item, index) => {
    if (!isRecord(item)) {
      errors.push(`row ${index + 1}: object expected`);
      return;
    }
    const entry = normalizeLocalDictionaryEntry(item as EntryInput);
    const entryErrors = validateLocalDictionaryEntry(entry);
    if (entryErrors.length) {
      errors.push(`row ${index + 1}: ${entryErrors.join(', ')}`);
      return;
    }
    entries.push(entry);
  });

  const merged = mergeImportedEntries(entries);
  saveImportedDictionary(merged);
  return { imported: entries.length, skipped: parsed.length - entries.length, errors, entries: merged };
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (char === '"' && inQuotes && next === '"') {
      field += '"';
      i += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (char === ',' && !inQuotes) {
      row.push(field.trim());
      field = '';
      continue;
    }
    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') {
        i += 1;
      }
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      field = '';
      row = [];
      continue;
    }
    field += char;
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }
  return rows;
}

export function importLocalDictionaryCsv(text: string): DictionaryImportResult {
  const rows = parseCsvRows(text);
  if (rows.length < 2) {
    return { imported: 0, skipped: 0, errors: ['CSV must include a header row and at least one data row'], entries: [] };
  }

  const headers = rows[0].map((header) => header.trim());
  const entries: DictionaryEntry[] = [];
  const errors: string[] = [];

  rows.slice(1).forEach((row, index) => {
    const record: Record<string, unknown> = {};
    headers.forEach((header, cellIndex) => {
      record[header] = row[cellIndex] ?? '';
    });
    const entry = normalizeLocalDictionaryEntry(record as EntryInput);
    const entryErrors = validateLocalDictionaryEntry(entry);
    if (entryErrors.length) {
      errors.push(`row ${index + 2}: ${entryErrors.join(', ')}`);
      return;
    }
    entries.push(entry);
  });

  const merged = mergeImportedEntries(entries);
  saveImportedDictionary(merged);
  return { imported: entries.length, skipped: rows.length - 1 - entries.length, errors, entries: merged };
}

function getImportedEntry(term: string): DictionaryEntry | null {
  const normalized = term.toLowerCase();
  return (
    readImportedDictionary().find((entry) => {
      return entry.word.toLowerCase() === normalized || entry.lemma.toLowerCase() === normalized;
    }) ?? null
  );
}

export const importedDictionaryProvider: DictionaryProvider = {
  id: 'importedDictionary',
  name: 'Imported dictionary',
  type: 'imported',
  lookup: async (term) => importedDictionaryProvider.lookupSync?.(term) ?? null,
  lookupSync(term) {
    const normalizedQuery = term.trim().toLowerCase().replace(/\s+/g, ' ');
    const entry = getImportedEntry(normalizedQuery);
    if (!entry) {
      return null;
    }
    return {
      query: term.trim(),
      normalizedQuery,
      displayWord: entry.word,
      provider: importedDictionaryProvider.id,
      matchType: normalizedQuery.includes(' ') ? 'phrase' : entry.word.toLowerCase() === normalizedQuery ? 'exact' : 'lemma',
      confidence: 0.98,
      entry,
      attribution: entry.attribution || entry.source,
    };
  },
  getAttribution: () => 'Imported dictionary entries are supplied by the user. Please only import data you have the right to use.',
  isEnabled: () => readImportedDictionary().length > 0,
};
