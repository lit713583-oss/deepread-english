import type { DictionaryEntry } from './types';

const DB_NAME = 'deepread-dictionary';
const DB_VERSION = 1;
const ENTRIES_STORE = 'entries';
const META_STORE = 'meta';

type DictionaryMeta = {
  id: string;
  source: string;
  license: string;
  entriesCount: number;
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
    const transaction = db.transaction([ENTRIES_STORE, META_STORE], 'readwrite');
    const entriesStore = transaction.objectStore(ENTRIES_STORE);
    const metaStore = transaction.objectStore(META_STORE);

    entriesStore.clear();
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

  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([ENTRIES_STORE], 'readwrite');
    const store = transaction.objectStore(ENTRIES_STORE);

    for (const entry of entries) {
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
    return new Promise((resolve, reject) => {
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
  } catch {
    return null;
  }
}

export async function updateDictionaryMeta(meta: Partial<DictionaryMeta>): Promise<void> {
  const db = await openDb();
  const existing = await getDictionaryMeta();
  const updated: DictionaryMeta = {
    id: 'ecdict',
    source: 'ECDICT',
    license: 'MIT',
    entriesCount: 0,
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
