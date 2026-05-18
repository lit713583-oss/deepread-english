import type { DictionaryEntry, DictionaryLevel, PosGroup } from './types';
import { normalizeTerm } from './lookup';
import { cleanLiteralNewlines } from './formatDictionaryDisplay';

type EcdictRow = Record<string, string>;

function normalizeCsvHeaderKey(key: string): string {
  return key.replace(/^\uFEFF/, '').trim();
}

// Part of speech inference patterns from translation
const POS_PATTERNS = [
  /^n\.\s*/i,
  /^v\.\s*/i,
  /^adj\.\s*/i,
  /^adv\.\s*/i,
  /^prep\.\s*/i,
  /^conj\.\s*/i,
  /^pron\.\s*/i,
  /^interj\.\s*/i,
  /^art\.\s*/i,
  /^num\.\s*/i,
  /^aux\.\s*/i,
  /^suf\.\s*/i,
  /^pref\.\s*/i,
];

export function parseEcdictTranslation(translation: string): {
  meaningCn: string;
  definitionsCn: string[];
  networkMeanings: string[];
  inferredPartOfSpeech: string[];
  posGroups: Array<{ pos: string; chineseDefinitions: string[] }>;
} {
  if (!translation || !translation.trim()) {
    return {
      meaningCn: '',
      definitionsCn: [],
      networkMeanings: [],
      inferredPartOfSpeech: [],
      posGroups: [],
    };
  }

  const lines = translation.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const definitionsCn: string[] = [];
  const networkMeanings: string[] = [];
  const inferredPartOfSpeech: string[] = [];
  const posGroupsMap = new Map<string, string[]>();

  let currentPos: string | null = null;

  for (const line of lines) {
    // Check for [网络] tag
    if (line.startsWith('[网络]')) {
      networkMeanings.push(line.replace(/^\[网络\]\s*/, '').trim());
      continue;
    }

    // Try to detect POS prefix
    let matchedPos: string | null = null;
    let matchedPattern: RegExp | null = null;
    for (const pattern of POS_PATTERNS) {
      const match = line.match(pattern);
      if (match) {
        matchedPos = match[0].trim().toLowerCase();
        matchedPattern = pattern;
        break;
      }
    }

    if (matchedPos && matchedPattern) {
      currentPos = matchedPos;
      if (!inferredPartOfSpeech.includes(matchedPos)) {
        inferredPartOfSpeech.push(matchedPos);
      }
      
      // Initialize POS group if not exists
      if (!posGroupsMap.has(matchedPos)) {
        posGroupsMap.set(matchedPos, []);
      }
      
      // Add definition without the POS prefix
      const cleanLine = line.replace(matchedPattern, '').trim();
      if (cleanLine) {
        posGroupsMap.get(matchedPos)!.push(cleanLine);
      }
    } else {
      // No POS prefix - add to current POS group or general definitions
      definitionsCn.push(line);
      
      if (currentPos && posGroupsMap.has(currentPos)) {
        posGroupsMap.get(currentPos)!.push(line);
      }
    }
  }

  const meaningCn = definitionsCn.join('; ');
  
  // Convert map to array
  const posGroups = Array.from(posGroupsMap.entries()).map(([pos, defs]) => ({
    pos,
    chineseDefinitions: defs,
  }));

  return {
    meaningCn,
    definitionsCn,
    networkMeanings,
    inferredPartOfSpeech,
    posGroups,
  };
}

export function parseEcdictDefinition(definition: string): string[] {
  if (!definition || !definition.trim()) {
    return [];
  }
  
  // Filter out invalid placeholders and clean up
  return definition
    .split(/[;；]|\r?\n/)
    .map((d) => d.trim())
    .filter((d) => {
      if (!d) return false;
      
      // Remove common ECDICT placeholders and corrupted data
      // Single letter + dot like "s.", "a.", "v." etc. (but not valid abbreviations)
      if (/^[a-z]\.\s*$/.test(d)) return false;
      
      // Excel corruption markers
      if (d === '#NAME?' || d === '#name?') return false;
      
      // Remove entries that are just punctuation or too short to be meaningful
      if (d.length < 2) return false;
      
      // Filter out entries that start with obvious garbage patterns
      if (/^(s|a|v|n|adj|adv)\.\s*$/.test(d.toLowerCase())) return false;
      
      return true;
    })
    // Deduplicate while preserving order
    .filter((d, index, self) => self.findIndex(t => t === d) === index);
}

export function parseEcdictTags(
  tag: string,
  collins: string,
  oxford: string,
  bnc: string,
  frq: string
): { tags: string[]; level: DictionaryLevel } {
  const tags: string[] = [];
  let level: DictionaryLevel = 'basic';

  // Parse exam tags
  if (tag) {
    const tagParts = tag.split('/').map((t) => t.trim()).filter(Boolean);
    for (const t of tagParts) {
      const lower = t.toLowerCase();
      tags.push(t);

      // Map to level
      if (lower === 'cet4' || lower === '四级') level = 'cet4';
      else if (lower === 'cet6' || lower === '六级') level = 'cet6';
      else if (lower === 'ielts' || lower === '雅思') level = 'ielts';
      else if (lower === 'toefl' || lower === '托福') level = 'ielts';
      else if (lower === 'gre' || lower === 'gmat') level = 'academic';
      else if (lower === 'zk' || lower === '中考') level = 'basic';
      else if (lower === 'gk' || lower === '高考') level = 'basic';
      else if (lower === 'ky' || lower === '考研') level = 'cet6';
    }
  }

  // Use collins/oxford scores to determine level
  const collinsScore = parseInt(collins || '0', 10);
  const oxfordScore = parseInt(oxford || '0', 10);

  if (oxfordScore > 0) {
    tags.push('Oxford 3000');
    if (level === 'basic') level = 'cet6';
  }
  if (collinsScore >= 4) {
    tags.push(`Collins ${collinsScore}`);
    if (level === 'basic') level = 'cet6';
  } else if (collinsScore >= 2) {
    if (level === 'basic') level = 'cet4';
  }

  // Add frequency-based tags
  const bncFreq = parseInt(bnc || '0', 10);
  const frqFreq = parseInt(frq || '0', 10);

  if (bncFreq > 0 && bncFreq <= 1000) {
    tags.push('BNC high-freq');
  }
  if (frqFreq > 0 && frqFreq <= 5000) {
    tags.push('common');
  }

  return { tags: [...new Set(tags)], level };
}

function isValidEcdictWord(s: string): boolean {
  if (!s || !s.trim()) return false;
  const trimmed = s.trim();
  if (trimmed === '#NAME?' || trimmed === '#name?' || trimmed === '') return false;
  return true;
}

/**
 * Parse ECDICT exchange field with type labels
 * Exchange format: p:past/d:present/i:infinitive/3:third/s:plural/r:comparative/t:superlative/0:lemma
 */
export function parseEcdictExchange(exchange: string): {
  lemma?: string;
  aliases: string[];
  wordFamilyWithLabels: Array<{ type: string; label: string; word: string }>;
} {
  if (!exchange || !exchange.trim()) {
    return { aliases: [], wordFamilyWithLabels: [] };
  }

  const aliases: string[] = [];
  const wordFamilyWithLabels: Array<{ type: string; label: string; word: string }> = [];
  let lemma: string | undefined;

  // Type code to label mapping
  const typeLabels: Record<string, string> = {
    'p': '过去式',
    'd': '现在分词',
    'i': '不定式',
    '3': '第三人称单数',
    's': '复数',
    'r': '比较级',
    't': '最高级',
    '0': '原形',
  };

  const parts = exchange.split('/');
  for (const part of parts) {
    const colonIndex = part.indexOf(':');
    if (colonIndex !== -1 && colonIndex < part.length - 1) {
      const type = part.substring(0, colonIndex).trim();
      const word = part.substring(colonIndex + 1).trim();
      if (isValidEcdictWord(word)) {
        aliases.push(word);

        // Add labeled word family entry
        const label = typeLabels[type] || type;
        wordFamilyWithLabels.push({ type, label, word });

        // Type '0' indicates the lemma
        if (type === '0') {
          lemma = word;
        }
      }
    }
  }

  return { lemma, aliases, wordFamilyWithLabels };
}

export function normalizeEcdictPhonetic(phonetic: string): string {
  if (!phonetic || !phonetic.trim()) {
    return '';
  }
  const trimmed = phonetic.trim();
  
  // Filter out invalid phonetic data (URLs, license text, etc.)
  const lower = trimmed.toLowerCase();
  if (lower.includes('github.com') || lower.includes('http://') || lower.includes('https://')) {
    return '';
  }
  if (lower.includes('license') || lower.includes('mit') || lower.includes('ecdict')) {
    return '';
  }
  
  // Don't double-wrap with slashes
  if (trimmed.startsWith('/') && trimmed.endsWith('/')) {
    return trimmed;
  }
  return `/${trimmed}/`;
}

export function parseEcdictCsvRow(row: EcdictRow): DictionaryEntry | null {
  const word = (row.word || '').trim();
  
  // Handle Excel corruption
  if (word === '#NAME?') {
    return null; // Will be counted as corrupted row
  }
  
  if (!word) {
    return null;
  }

  const rawPhonetic = (row.phonetic || '').trim();
  const phonetic = normalizeEcdictPhonetic(rawPhonetic);
  const audioUrl = (row.audio || '').trim() || undefined;

  const translation = cleanLiteralNewlines(row.translation || '');
  const definition = cleanLiteralNewlines(row.definition || '');
  const pos = (row.pos || '').trim();
  
  const { tags, level } = parseEcdictTags(
    row.tag || '',
    row.collins || '0',
    row.oxford || '0',
    row.bnc || '0',
    row.frq || '0'
  );
  
  const { lemma, wordFamilyWithLabels } = parseEcdictExchange(row.exchange || '');
  // Use labeled word family, filter out the current word itself
  const wordFamily = wordFamilyWithLabels
    .filter(item => item.word.toLowerCase() !== word.toLowerCase())
    .map(item => `${item.label}：${item.word}`);

  // Parse translation
  const { meaningCn, definitionsCn, networkMeanings, inferredPartOfSpeech, posGroups: cnPosGroups } = parseEcdictTranslation(translation);
  
  // Parse definition (filtered and deduplicated)
  const definitionsEn = parseEcdictDefinition(definition);

  // Determine part of speech
  let partOfSpeech = pos;
  if (!partOfSpeech && inferredPartOfSpeech.length > 0) {
    partOfSpeech = inferredPartOfSpeech[0];
  }

  const normalizedWord = normalizeTerm(word);
  if (!normalizedWord || normalizedWord === '#name?') {
    return null;
  }
  const meaningEn = definitionsEn.length > 0 ? definitionsEn.join('; ') : definition;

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

  // Build English POS groups from definitions
  // Try to match English definitions with Chinese POS groups by analyzing the definition content
  const enPosGroups: Array<{ pos: string; englishDefinitions: string[] }> = [];
  
  if (definitionsEn.length > 0) {
    // If we have Chinese POS groups, distribute English definitions accordingly
    if (cnPosGroups.length > 0) {
      // For now, assign all English definitions to the first/main POS group
      // In future, could use NLP to better match definitions to POS
      enPosGroups.push({
        pos: cnPosGroups[0].pos,
        englishDefinitions: definitionsEn,
      });
    } else {
      // No Chinese POS groups, use primary POS
      enPosGroups.push({
        pos: partOfSpeech || 'unknown',
        englishDefinitions: definitionsEn,
      });
    }
  }

  // Merge Chinese and English POS groups
  const mergedPosGroups: PosGroup[] = [];
  
  // Add Chinese POS groups first
  for (const cnGroup of cnPosGroups) {
    const existing = mergedPosGroups.find(g => g.pos === cnGroup.pos);
    if (existing) {
      existing.chineseDefinitions.push(...cnGroup.chineseDefinitions);
    } else {
      mergedPosGroups.push({
        pos: cnGroup.pos,
        chineseDefinitions: cnGroup.chineseDefinitions,
        englishDefinitions: [],
      });
    }
  }
  
  // Add English POS groups
  for (const enGroup of enPosGroups) {
    const existing = mergedPosGroups.find(g => g.pos === enGroup.pos);
    if (existing) {
      existing.englishDefinitions.push(...enGroup.englishDefinitions);
    } else {
      mergedPosGroups.push({
        pos: enGroup.pos,
        chineseDefinitions: [],
        englishDefinitions: enGroup.englishDefinitions,
      });
    }
  }

  return {
    word,
    normalizedWord,
    lemma: lemma || normalizedWord,
    phonetic,
    ipa: phonetic,
    pronunciation: phonetic,
    audioUrl,
    partOfSpeech,
    posGroups: mergedPosGroups.length > 0 ? mergedPosGroups : undefined,
    meaningCn,
    meaningEn,
    definitions: [...definitionsCn, ...definitionsEn],
    contextualHints: networkMeanings,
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
): Promise<{ 
  imported: number; 
  skipped: number;
  corrupted: number;
  aliasesCount: number;
  errors: string[] 
}> {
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

        // Clear any stale data before importing
        const { clearIndexedDictionary } = await import('./indexedDbDictionary');
        await clearIndexedDictionary();

        // Dynamically import PapaParse
        const Papa = await import('papaparse');
        
        const parseResult: Papa.ParseResult<EcdictRow> = Papa.default.parse(text, {
          header: true,
          skipEmptyLines: true,
          dynamicTyping: false,
          transformHeader: normalizeCsvHeaderKey,
        });

        if (parseResult.errors.length > 0) {
          console.warn('CSV parsing warnings:', parseResult.errors.slice(0, 5));
        }

        const rows = parseResult.data as EcdictRow[];
        const total = rows.length;
        const batchSize = 1000;
        let imported = 0;
        let skipped = 0;
        let corrupted = 0;
        let aliasesCount = 0;
        const errors: string[] = [];

        // Process in batches
        for (let i = 0; i < rows.length; i += batchSize) {
          const batch = rows.slice(i, i + batchSize);
          const entries: DictionaryEntry[] = [];
          const allAliases: Array<{ normalizedAlias: string; normalizedWord: string }> = [];

          for (let j = 0; j < batch.length; j++) {
            const rowIndex = i + j;
            try {
              const row = batch[j];
              
              // Check for Excel corruption
              if (row.word === '#NAME?') {
                corrupted++;
                continue;
              }
              
              const entry = parseEcdictCsvRow(row);
              if (entry) {
                entries.push(entry);
                imported++;
                
                // Collect aliases from exchange field
                const { aliases } = parseEcdictExchange(row.exchange || '');
                for (const alias of aliases) {
                  const normalizedAlias = normalizeTerm(alias);
                  const normalizedWord = normalizeTerm(entry.word);
                  if (
                    normalizedAlias &&
                    normalizedWord &&
                    normalizedAlias !== normalizedWord &&
                    normalizedAlias !== '#name?' &&
                    normalizedWord !== '#name?'
                  ) {
                    allAliases.push({
                      normalizedAlias,
                      normalizedWord,
                    });
                  }
                }
              } else {
                skipped++;
                errors.push(`Row ${rowIndex + 1}: Invalid entry`);
              }
            } catch (error) {
              skipped++;
              errors.push(`Row ${rowIndex + 1}: Parse error - ${error instanceof Error ? error.message : String(error)}`);
            }
          }

          if (entries.length > 0) {
            const { upsertDictionaryEntriesBatch } = await import('./indexedDbDictionary');
            await upsertDictionaryEntriesBatch(entries);
          }

          if (allAliases.length > 0) {
            const { upsertAliasBatch } = await import('./indexedDbDictionary');
            await upsertAliasBatch(allAliases);
            aliasesCount += allAliases.length;
          }

          if (onProgress) {
            onProgress(Math.min(i + batchSize, total), total);
          }
        }

        // Update meta
        const { updateDictionaryMeta } = await import('./indexedDbDictionary');
        await updateDictionaryMeta({
          entriesCount: imported,
          aliasesCount,
          corruptedRows: corrupted,
          importedAt: new Date().toISOString(),
          version: 'ECDICT v770k',
        });

        // Validate that we actually imported something
        if (imported === 0) {
          reject(new Error('没有成功导入任何 ECDICT 词条，请检查 CSV 文件是否为原始 ECDICT CSV。'));
          return;
        }

        resolve({ imported, skipped, corrupted, aliasesCount, errors });
      } catch (error) {
        reject(error);
      }
    };

    reader.readAsText(file);
  });
}
