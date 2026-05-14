import { lookupLocalTermDetailed } from './localDictionary';
import type { WordEntry } from '../types';

export type WordLocalBundle = {
  lookup: ReturnType<typeof lookupLocalTermDetailed>;
  lemma?: string;
  phonetic?: string;
  partOfSpeech?: string;
  meaningCn?: string;
  meaningEn?: string;
  collocations: string[];
  examples: string[];
  synonyms: string[];
};

export function buildWordLocalBundle(word: WordEntry): WordLocalBundle {
  const lookup = lookupLocalTermDetailed(word.word);
  const entry = lookup.entry;

  const phonetic =
    word.phonetic?.trim() ||
    word.ipa?.trim() ||
    word.pronunciation?.trim() ||
    entry?.phonetic?.trim() ||
    '';

  return {
    lookup,
    lemma: word.lemma ?? entry?.lemma,
    phonetic: phonetic || undefined,
    partOfSpeech: word.partOfSpeech ?? entry?.partOfSpeech,
    meaningCn: word.meaningCn ?? entry?.meaningCn ?? word.definition,
    meaningEn: word.meaningEn ?? entry?.meaningEn,
    collocations: word.collocations ?? entry?.collocations ?? [],
    examples: word.examples.length ? word.examples : entry?.examples ?? [],
    synonyms: word.synonyms ?? entry?.synonyms ?? [],
  };
}
