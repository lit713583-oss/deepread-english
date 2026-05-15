import type { DictionaryEntry, DictionaryLevel } from './types';

type EcdictRow = Record<string, string>;

function splitListText(value: string): string[] {
  if (!value.trim()) {
    return [];
  }
  return value
    .split(/\s*(?:\||;|；|,|，)\s*/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseExchangeField(exchange: string): string[] {
  if (!exchange || !exchange.trim()) {
    return [];
  }
  // ECDICT exchange field format: p:past tense,r:present participle,etc.
  // We extract the word forms after the colon
  const parts = exchange.split(',');
  const forms: string[] = [];
  for (const part of parts) {
    const colonIndex = part.indexOf(':');
    if (colonIndex !== -1 && colonIndex < part.length - 1) {
      const form = part.substring(colonIndex + 1).trim();
      if (form) {
        forms.push(form);
      }
    }
  }
  return forms.filter(Boolean);
}

function mapEcdictTagToLevel(tag: string): DictionaryLevel | null {
  const lower = tag.toLowerCase();
  if (lower.includes('zk') || lower.includes('中考')) return 'basic';
  if (lower.includes('gk') || lower.includes('高考')) return 'basic';
  if (lower.includes('cet4') || lower.includes('四级')) return 'cet4';
  if (lower.includes('cet6') || lower.includes('六级')) return 'cet6';
  if (lower.includes('ielts') || lower.includes('雅思')) return 'ielts';
  if (lower.includes('toefl') || lower.includes('托福')) return 'ielts';
  if (lower.includes('gre')) return 'academic';
  return null;
}

function extractTagsFromRow(row: EcdictRow): { tags: string[]; level: DictionaryLevel } {
  const tags: string[] = [];
  let level: DictionaryLevel = 'basic';

  // Parse tag field
  const tagField = row.tag || '';
  if (tagField) {
    const tagParts = splitListText(tagField);
    tags.push(...tagParts);

    // Try to map tags to level
    for (const tag of tagParts) {
      const mappedLevel = mapEcdictTagToLevel(tag);
      if (mappedLevel) {
        level = mappedLevel;
        break;
      }
    }
  }

  // Use collins/oxford scores to determine level
  const collins = parseInt(row.collins || '0', 10);
  const oxford = parseInt(row.oxford || '0', 10);
  
  if (collins >= 4 || oxford > 0) {
    level = 'cet6';
  } else if (collins >= 2) {
    level = 'cet4';
  }

  // Add frequency-based tags
  const bnc = parseInt(row.bnc || '0', 10);
  const frq = parseInt(row.frq || '0', 10);
  
  if (bnc > 0 && bnc <= 1000) {
    tags.push('high-frequency');
  }
  if (frq > 0 && frq <= 5000) {
    tags.push('common');
  }

  return { tags: [...new Set(tags)], level };
}

export function parseEcdictCsvRow(row: EcdictRow): DictionaryEntry | null {
  const word = (row.word || '').trim();
  if (!word) {
    return null;
  }

  const phonetic = (row.phonetic || '').trim();
  const translation = (row.translation || '').trim();
  const definition = (row.definition || '').trim();
  const pos = (row.pos || '').trim();
  
  const { tags, level } = extractTagsFromRow(row);
  const wordFamily = parseExchangeField(row.exchange || '');

  // Build definitions array from definition field
  const definitions: string[] = [];
  if (definition) {
    // Split by semicolons or newlines
    definitions.push(...splitListText(definition));
  }

  // Parse detail field for examples and collocations
  const examples: string[] = [];
  const collocations: string[] = [];
  
  if (row.detail) {
    try {
      const detailObj = JSON.parse(row.detail);
      if (Array.isArray(detailObj.examples)) {
        examples.push(...detailObj.examples.map((e: string) => String(e).trim()).filter(Boolean));
      }
      if (Array.isArray(detailObj.collocations)) {
        collocations.push(...detailObj.collocations.map((c: string) => String(c).trim()).filter(Boolean));
      }
    } catch {
      // If detail is not valid JSON, ignore it
    }
  }

  const lemma = word.toLowerCase();
  const meaningCn = translation;
  const meaningEn = definitions.length > 0 ? definitions.join('; ') : definition;

  return {
    word,
    lemma,
    phonetic,
    ipa: phonetic,
    pronunciation: phonetic,
    partOfSpeech: pos,
    meaningCn,
    meaningEn,
    definitions,
    contextualHints: [],
    collocations,
    examples,
    synonyms: [],
    antonyms: [],
    ieltsReplacements: [],
    wordFamily,
    level,
    tags,
    source: 'ecdict',
    license: 'MIT',
    attribution: 'ECDICT (https://github.com/skywind3000/ECDICT)',
  };
}

export async function importEcdictCsv(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<{ imported: number; errors: string[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };

    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) {
          reject(new Error('File is empty'));
          return;
        }

        // Dynamically import PapaParse
        const Papa = await import('papaparse');
        
        const parseResult = Papa.default.parse(text, {
          header: true,
          skipEmptyLines: true,
          dynamicTyping: false,
        });

        if (parseResult.errors.length > 0) {
          console.warn('CSV parsing warnings:', parseResult.errors.slice(0, 5));
        }

        const rows = parseResult.data as EcdictRow[];
        const total = rows.length;
        const batchSize = 1000;
        const errors: string[] = [];

        // Process in batches
        for (let i = 0; i < rows.length; i += batchSize) {
          const batch = rows.slice(i, i + batchSize);
          const entries: DictionaryEntry[] = [];

          for (let j = 0; j < batch.length; j++) {
            const rowIndex = i + j;
            try {
              const entry = parseEcdictCsvRow(batch[j]);
              if (entry) {
                entries.push(entry);
              } else {
                errors.push(`Row ${rowIndex + 1}: Invalid entry`);
              }
            } catch (error) {
              errors.push(`Row ${rowIndex + 1}: Parse error - ${error instanceof Error ? error.message : String(error)}`);
            }
          }

          if (entries.length > 0) {
            const { upsertDictionaryEntriesBatch } = await import('./indexedDbDictionary');
            await upsertDictionaryEntriesBatch(entries);
          }

          if (onProgress) {
            onProgress(Math.min(i + batchSize, total), total);
          }
        }

        // Update meta
        const { updateDictionaryMeta } = await import('./indexedDbDictionary');
        await updateDictionaryMeta({
          entriesCount: total - errors.length,
          importedAt: new Date().toISOString(),
          version: 'ECDICT v770k',
        });

        resolve({ imported: total - errors.length, errors });
      } catch (error) {
        reject(error);
      }
    };

    reader.readAsText(file);
  });
}
