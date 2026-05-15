import { lookupLocalTermDetailed, sanitizePhoneticDisplay } from './localDictionary';
import type { WordEntry } from '../types';

export type WordLocalBundle = {
  lookup: ReturnType<typeof lookupLocalTermDetailed>;
  lemma?: string;
  phonetic?: string;
  partOfSpeech?: string;
  meaningCn?: string;
  meaningEn?: string;
  definitions: string[];
  contextualHints: string[];
  collocations: string[];
  examples: string[];
  synonyms: string[];
  antonyms: string[];
  ieltsReplacements: string[];
  wordFamily: string[];
  level?: WordEntry['level'];
  source?: string;
  license?: string;
  attribution?: string;
};

export function buildWordLocalBundle(word: WordEntry): WordLocalBundle {
  const lookup = lookupLocalTermDetailed(word.word);
  const entry = lookup.entry;

  const phonetic =
    sanitizePhoneticDisplay(word.phonetic) ||
    sanitizePhoneticDisplay(word.ipa) ||
    sanitizePhoneticDisplay(word.pronunciation) ||
    sanitizePhoneticDisplay(entry?.phonetic) ||
    '';

  return {
    lookup,
    lemma: word.lemma ?? entry?.lemma,
    phonetic: phonetic || undefined,
    partOfSpeech: word.partOfSpeech ?? entry?.partOfSpeech,
    meaningCn: word.meaningCn ?? entry?.meaningCn ?? word.definition,
    meaningEn: word.meaningEn ?? entry?.meaningEn,
    definitions: word.definitions ?? entry?.definitions ?? [],
    contextualHints: word.contextualHints ?? entry?.contextualHints ?? [],
    collocations: word.collocations ?? entry?.collocations ?? [],
    examples: word.examples.length ? word.examples : entry?.examples ?? [],
    synonyms: word.synonyms ?? entry?.synonyms ?? [],
    antonyms: word.antonyms ?? entry?.antonyms ?? [],
    ieltsReplacements: word.ieltsReplacements ?? entry?.ieltsReplacements ?? [],
    wordFamily: word.wordFamily ?? entry?.wordFamily ?? [],
    level: word.level ?? entry?.level,
    source: word.dictionarySource ?? entry?.source,
    license: word.dictionaryLicense ?? entry?.license,
    attribution: word.dictionaryAttribution ?? entry?.attribution,
  };
}
