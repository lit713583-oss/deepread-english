import { getDictionaryProviders } from './providers';
import type { DictionaryLookupResult, DictionaryMatchType, DictionaryProvider } from './types';

const LEMMA_OVERRIDES: Record<string, string> = {
  analyses: 'analysis',
  children: 'child',
  changing: 'change',
  changed: 'change',
  changes: 'change',
  developed: 'develop',
  developing: 'develop',
  studies: 'study',
  studied: 'study',
  studying: 'study',
};

const DO_NOT_SINGULARIZE = new Set([
  'species',
  'series',
  'news',
  'evidence',
  'analysis',
  'basis',
  'thesis',
  'process',
]);

export function normalizeTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .replace(/^[“”"'.()[\],!?;:]+/g, '')
    .replace(/[“”"'.()[\],!?;:]+$/g, '')
    .replace(/\s+/g, ' ');
}

export const normalizeDictionaryTerm = normalizeTerm;

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

function hasVowel(value: string): boolean {
  return /[aeiou]/.test(value);
}

function doubledFinalConsonant(value: string): string {
  if (value.length < 2) {
    return value;
  }
  const last = value[value.length - 1];
  const prev = value[value.length - 2];
  if (last === prev && /[bcdfghjklmnpqrstvwxyz]/.test(last)) {
    return value.slice(0, -1);
  }
  return value;
}

export function generateLemmaCandidates(term: string): string[] {
  const normalized = normalizeDictionaryTerm(term);
  if (!normalized || normalized.includes(' ')) {
    return [];
  }

  const candidates: string[] = [];
  if (LEMMA_OVERRIDES[normalized]) {
    candidates.push(LEMMA_OVERRIDES[normalized]);
  }

  if (!DO_NOT_SINGULARIZE.has(normalized)) {
    if (normalized.endsWith('ies') && normalized.length > 4) {
      candidates.push(`${normalized.slice(0, -3)}y`);
    }
    if (normalized.endsWith('ied') && normalized.length > 4) {
      candidates.push(`${normalized.slice(0, -3)}y`);
    }
    if (normalized.endsWith('es') && normalized.length > 4) {
      candidates.push(normalized.slice(0, -1));
      candidates.push(normalized.slice(0, -2));
    }
    if (normalized.endsWith('s') && normalized.length > 3) {
      candidates.push(normalized.slice(0, -1));
    }
  }

  if (normalized.endsWith('ing') && normalized.length > 5) {
    const stem = normalized.slice(0, -3);
    candidates.push(stem);
    candidates.push(`${stem}e`);
    candidates.push(doubledFinalConsonant(stem));
  }

  if (normalized.endsWith('ed') && normalized.length > 4) {
    const stem = normalized.slice(0, -2);
    candidates.push(stem);
    candidates.push(`${stem}e`);
    candidates.push(doubledFinalConsonant(stem));
  }

  if (normalized.endsWith('ier') && normalized.length > 4) {
    candidates.push(`${normalized.slice(0, -3)}y`);
  }
  if (normalized.endsWith('iest') && normalized.length > 5) {
    candidates.push(`${normalized.slice(0, -4)}y`);
  }
  if (normalized.endsWith('er') && normalized.length > 4) {
    const stem = normalized.slice(0, -2);
    candidates.push(stem);
    candidates.push(`${stem}e`);
    candidates.push(doubledFinalConsonant(stem));
  }
  if (normalized.endsWith('est') && normalized.length > 5) {
    const stem = normalized.slice(0, -3);
    candidates.push(stem);
    candidates.push(`${stem}e`);
    candidates.push(doubledFinalConsonant(stem));
  }

  return unique(candidates).filter((candidate) => candidate !== normalized && hasVowel(candidate));
}

function withMatch(result: DictionaryLookupResult, matchType: DictionaryMatchType, confidence: number, normalizedQuery: string): DictionaryLookupResult {
  return {
    ...result,
    normalizedQuery,
    matchType,
    confidence: Math.min(result.confidence, confidence),
  };
}

function lookupProviderSync(provider: DictionaryProvider, candidate: string): DictionaryLookupResult | null {
  if (provider.isEnabled && !provider.isEnabled()) {
    return null;
  }
  return provider.lookupSync?.(candidate) ?? null;
}

export function lookupProviderWithCandidates(provider: DictionaryProvider, term: string): DictionaryLookupResult | null {
  const normalizedQuery = normalizeDictionaryTerm(term);
  const phrase = normalizedQuery.includes(' ');
  const exact = lookupProviderSync(provider, normalizedQuery);
  if (exact?.entry) {
    return withMatch(exact, phrase ? 'phrase' : 'exact', phrase ? 0.97 : 0.99, normalizedQuery);
  }
  if (phrase) {
    return null;
  }
  for (const lemma of generateLemmaCandidates(normalizedQuery)) {
    const lemmaResult = lookupProviderSync(provider, lemma);
    if (lemmaResult?.entry) {
      return withMatch(lemmaResult, 'lemma', 0.86, normalizedQuery);
    }
  }
  return null;
}

export const buildLemmaCandidates = generateLemmaCandidates;

export function lookupDictionarySync(term: string): DictionaryLookupResult | null {
  const normalizedQuery = normalizeDictionaryTerm(term);
  if (!normalizedQuery) {
    return null;
  }

  const providers = getDictionaryProviders();
  const phrase = normalizedQuery.includes(' ');

  for (const provider of providers) {
    const exact = lookupProviderSync(provider, normalizedQuery);
    if (exact?.entry) {
      return withMatch(exact, phrase ? 'phrase' : 'exact', phrase ? 0.97 : 0.99, normalizedQuery);
    }
  }

  if (!phrase) {
    for (const lemma of generateLemmaCandidates(normalizedQuery)) {
      for (const provider of providers) {
        const lemmaResult = lookupProviderSync(provider, lemma);
        if (lemmaResult?.entry) {
          return withMatch(lemmaResult, 'lemma', 0.86, normalizedQuery);
        }
      }
    }
  }

  return null;
}

export async function lookupDictionary(term: string): Promise<DictionaryLookupResult | null> {
  return lookupDictionarySync(term);
}
