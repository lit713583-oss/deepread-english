import type { DictionaryEntry } from './types';

const DB_NAME = 'deepread-dictionary';
const DB_VERSION = 2; // Incremented for aliases store
const ENTRIES_STORE = 'entries';
const ALIASES_STORE = 'aliases';
const META_STORE = 'meta';

export type DictionaryMeta = {
  id: string;
  source: string;
  license: string;
  entriesCount: number;
  aliasesCount: number;
  corruptedRows: number;
  importedAt: string;
  version?: string;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(request.error || new Error('Failed to open IndexedDB'));
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(ENTRIES_STORE)) {
        const entriesStore = db.createObjectStore(ENTRIES_STORE, { keyPath: 'normalizedWord' });
        entriesStore.createIndex('word', 'word', { unique: false });
        entriesStore.createIndex('lemma', 'lemma', { unique: false });
        entriesStore.createIndex('phonetic', 'phonetic', { unique: false });
        entriesStore.createIndex('level', 'level', { unique: false });
        entriesStore.createIndex('tags', 'tags', { unique: false, multiEntry: true });
      }

      if (!db.objectStoreNames.contains(ALIASES_STORE)) {
        const aliasesStore = db.createObjectStore(ALIASES_STORE, { keyPath: 'normalizedAlias' });
        aliasesStore.createIndex('normalizedWord', 'normalizedWord', { unique: false });
      }

      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'id' });
      }
    };
  });
}

export async function getDictionaryMeta(): Promise<DictionaryMeta | null> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([META_STORE], 'readonly');
      const store = transaction.objectStore(META_STORE);
      const request = store.get('ecdict');

      request.onerror = () => {
        reject(request.error || new Error('Failed to read meta'));
      };

      request.onsuccess = () => {
        resolve(request.result || null);
      };
    });
  } catch {
    return null;
  }
}

export async function clearIndexedDictionary(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([ENTRIES_STORE, ALIASES_STORE, META_STORE], 'readwrite');
    const entriesStore = transaction.objectStore(ENTRIES_STORE);
    const aliasesStore = transaction.objectStore(ALIASES_STORE);
    const metaStore = transaction.objectStore(META_STORE);

    entriesStore.clear();
    aliasesStore.clear();
    metaStore.delete('ecdict');

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => {
      reject(transaction.error || new Error('Failed to clear dictionary'));
    };
  });
}

export async function upsertDictionaryEntriesBatch(entries: DictionaryEntry[]): Promise<void> {
  if (entries.length === 0) {
    return;
  }

  const validEntries = entries.filter((e) => {
    if (!e.normalizedWord || e.normalizedWord === '#name?') {
      console.error('Skipping entry with missing normalizedWord', e.word);
      return false;
    }
    return true;
  });

  if (validEntries.length === 0) {
    return;
  }

  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([ENTRIES_STORE], 'readwrite');
    const store = transaction.objectStore(ENTRIES_STORE);

    for (const entry of validEntries) {
      store.put(entry);
    }

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => {
      reject(transaction.error || new Error('Failed to insert entries'));
    };
  });
}

export async function lookupIndexedDictionary(term: string): Promise<DictionaryEntry | null> {
  const normalizedQuery = term.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalizedQuery) {
    return null;
  }

  try {
    const db = await openDb();
    
    // First try exact match
    const entry = await new Promise<DictionaryEntry | null>((resolve, reject) => {
      const transaction = db.transaction([ENTRIES_STORE], 'readonly');
      const store = transaction.objectStore(ENTRIES_STORE);
      const request = store.get(normalizedQuery);

      request.onerror = () => {
        reject(request.error || new Error('Failed to lookup entry'));
      };

      request.onsuccess = () => {
        resolve(request.result || null);
      };
    });

    if (entry) {
      return entry;
    }

    // Then try alias lookup
    const alias = await new Promise<string | null>((resolve, reject) => {
      const transaction = db.transaction([ALIASES_STORE], 'readonly');
      const store = transaction.objectStore(ALIASES_STORE);
      const request = store.get(normalizedQuery);

      request.onerror = () => {
        reject(request.error || new Error('Failed to lookup alias'));
      };

      request.onsuccess = () => {
        resolve(request.result ? request.result.normalizedWord : null);
      };
    });

    if (alias) {
      const aliasedEntry = await new Promise<DictionaryEntry | null>((resolve, reject) => {
        const transaction = db.transaction([ENTRIES_STORE], 'readonly');
        const store = transaction.objectStore(ENTRIES_STORE);
        const request = store.get(alias);

        request.onerror = () => {
          reject(request.error || new Error('Failed to lookup aliased entry'));
        };

        request.onsuccess = () => {
          resolve(request.result || null);
        };
      });

      return aliasedEntry;
    }

    return null;
  } catch {
    return null;
  }
}

export async function upsertAliasBatch(aliases: Array<{ normalizedAlias: string; normalizedWord: string }>): Promise<void> {
  if (aliases.length === 0) {
    return;
  }

  const validAliases = aliases.filter((a) => {
    if (!a.normalizedAlias || a.normalizedAlias === '#name?') {
      console.error('Skipping alias with missing normalizedAlias', a);
      return false;
    }
    if (!a.normalizedWord || a.normalizedWord === '#name?') {
      console.error('Skipping alias with missing normalizedWord', a);
      return false;
    }
    return true;
  });

  if (validAliases.length === 0) {
    return;
  }

  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([ALIASES_STORE], 'readwrite');
    const store = transaction.objectStore(ALIASES_STORE);

    for (const alias of validAliases) {
      store.put(alias);
    }

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => {
      reject(transaction.error || new Error('Failed to insert aliases'));
    };
  });
}

export async function updateDictionaryMeta(meta: Partial<DictionaryMeta>): Promise<void> {
  const db = await openDb();
  const existing = await getDictionaryMeta();
  const updated: DictionaryMeta = {
    id: 'ecdict',
    source: 'ECDICT',
    license: 'MIT',
    entriesCount: 0,
    aliasesCount: 0,
    corruptedRows: 0,
    importedAt: new Date().toISOString(),
    ...existing,
    ...meta,
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([META_STORE], 'readwrite');
    const store = transaction.objectStore(META_STORE);
    const request = store.put(updated);

    request.onerror = () => {
      reject(request.error || new Error('Failed to update meta'));
    };

    request.onsuccess = () => resolve();
  });
}
