import { findLocalDictionaryHits } from './localDictionary';
import type { LocalDictionaryTextHit } from './localDictionary';

const ABBREVIATIONS = [
  'Mr.',
  'Mrs.',
  'Ms.',
  'Dr.',
  'Prof.',
  'Sr.',
  'Jr.',
  'St.',
  'e.g.',
  'i.e.',
  'U.S.',
  'U.K.',
  'etc.',
];

function protectAbbreviations(text: string): string {
  return ABBREVIATIONS.reduce((result, abbreviation) => {
    return result.replaceAll(abbreviation, abbreviation.replaceAll('.', '<DOT>'));
  }, text);
}

function restoreAbbreviations(text: string): string {
  return text.replaceAll('<DOT>', '.');
}

export function splitIntoSentences(paragraph: string): string[] {
  const trimmedParagraph = paragraph.trim();

  if (!trimmedParagraph) {
    return [];
  }

  const protectedText = protectAbbreviations(trimmedParagraph);

  return protectedText
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => restoreAbbreviations(sentence).trim())
    .filter(Boolean);
}

export type PunctuationHints = {
  hasComma: boolean;
  hasDash: boolean;
  hasParentheses: boolean;
  hasSemicolon: boolean;
  hasColon: boolean;
};

export type CloseReadingPreprocessResult = {
  wordCount: number;
  sentenceCount: number;
  possibleKeywords: string[];
  localDictionaryHits: LocalDictionaryTextHit[];
  punctuationHints: PunctuationHints;
};

const COMMON_WORDS = new Set([
  'about',
  'after',
  'again',
  'also',
  'because',
  'before',
  'between',
  'could',
  'every',
  'first',
  'from',
  'have',
  'into',
  'more',
  'other',
  'their',
  'there',
  'these',
  'those',
  'through',
  'under',
  'which',
  'while',
  'with',
  'would',
]);

function uniqueValues(values: string[]): string[] {
  return Array.from(new Set(values));
}

function extractLongWords(text: string): string[] {
  const words = text.toLowerCase().match(/[a-z][a-z-]{5,}/g) ?? [];

  return uniqueValues(words)
    .filter((word) => word.length >= 8 && !COMMON_WORDS.has(word))
    .slice(0, 10);
}

export function preprocessCloseReadingText(text: string, contextText = ''): CloseReadingPreprocessResult {
  const targetText = text.trim();
  const combinedText = [targetText, contextText.trim()].filter(Boolean).join(' ');
  const words = targetText.match(/[A-Za-z]+(?:[-'][A-Za-z]+)?/g) ?? [];
  const localDictionaryHits = findLocalDictionaryHits(combinedText);
  const longWords = extractLongWords(combinedText);
  const possibleKeywords = uniqueValues([
    ...localDictionaryHits.map((hit) => hit.word),
    ...longWords,
  ]).slice(0, 14);

  return {
    wordCount: words.length,
    sentenceCount: splitIntoSentences(targetText).length || (targetText ? 1 : 0),
    possibleKeywords,
    localDictionaryHits,
    punctuationHints: {
      hasComma: /,/.test(targetText),
      hasDash: /[-–—]/.test(targetText),
      hasParentheses: /[()]/.test(targetText),
      hasSemicolon: /;/.test(targetText),
      hasColon: /:/.test(targetText),
    },
  };
}
