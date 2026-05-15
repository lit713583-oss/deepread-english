import type { DictionaryEntry, DictionaryProvider } from './types';
import { lookupIndexedDictionary, getDictionaryMeta } from './indexedDbDictionary';
import { normalizeTerm, buildLemmaCandidates } from './lookup';

const ATTRIBUTION = 'ECDICT (https://github.com/skywind3000/ECDICT) - MIT License';

// Cache for meta information to avoid repeated IndexedDB reads
let cachedMeta: Awaited<ReturnType<typeof getDictionaryMeta>> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 60000; // 1 minute

async function getCachedMeta() {
  const now = Date.now();
  if (cachedMeta === null || now - cacheTimestamp > CACHE_TTL) {
    cachedMeta = await getDictionaryMeta();
    cacheTimestamp = now;
  }
  return cachedMeta;
}

async function getEcdictEntry(term: string): Promise<DictionaryEntry | null> {
  const normalized = normalizeTerm(term);
  if (!normalized) {
    return null;
  }

  // Try exact match first
  const exactMatch = await lookupIndexedDictionary(normalized);
  if (exactMatch) {
    return exactMatch;
  }

  // Try lemma candidates
  const lemmaCandidates = buildLemmaCandidates(normalized);
  for (const lemma of lemmaCandidates) {
    const lemmaMatch = await lookupIndexedDictionary(lemma);
    if (lemmaMatch) {
      return lemmaMatch;
    }
  }

  return null;
}

export const indexedDbEcdictDictionaryProvider: DictionaryProvider = {
  id: 'indexedDbEcdictDictionary',
  name: 'ECDICT IndexedDB Dictionary',
  type: 'local',
  async lookup(term) {
    const normalizedQuery = normalizeTerm(term);
    if (!normalizedQuery) {
      return null;
    }

    const entry = await getEcdictEntry(normalizedQuery);
    if (!entry) {
      return null;
    }

    const phrase = normalizedQuery.includes(' ');
    const isExact = entry.word.toLowerCase() === normalizedQuery || entry.lemma.toLowerCase() === normalizedQuery;

    return {
      query: term.trim(),
      normalizedQuery,
      displayWord: entry.word,
      provider: indexedDbEcdictDictionaryProvider.id,
      matchType: phrase ? 'phrase' : isExact ? 'exact' : 'lemma',
      confidence: isExact ? 0.97 : 0.86,
      entry,
      attribution: entry.attribution || ATTRIBUTION,
    };
  },
  lookupSync() {
    // IndexedDB operations are async, so we can't provide sync lookup
    // Return null and let the async lookup handle it
    return null;
  },
  getAttribution() {
    // Use cached meta for synchronous access
    const meta = cachedMeta;
    if (meta) {
      return `ECDICT - ${meta.entriesCount.toLocaleString()} entries imported on ${new Date(meta.importedAt).toLocaleDateString()}. MIT License.`;
    }
    return ATTRIBUTION;
  },
  isEnabled() {
    // Use cached meta for synchronous access
    const meta = cachedMeta;
    return meta !== null && meta.entriesCount > 0;
  },
};

// Initialize cache on module load
void getCachedMeta();
