import type { DictionaryEntry } from './types';

/** Convert literal \n (backslash-n string) to real newlines. */
export function cleanLiteralNewlines(text: string): string {
  return text.replace(/\\n/g, '\n').replace(/\r/g, '').trim();
}

/**
 * Split display text by real newlines, Chinese/English semicolons,
 * and common ECDICT part-of-speech prefix boundaries.
 */
export function splitDictionaryLines(text: string): string[] {
  const cleaned = cleanLiteralNewlines(text);
  const parts: string[] = [];
  // Split on common POS prefixes
  const posSplit = cleaned.split(/(?<=\s|^)(?:n\.|v\.|a\.|adj\.|adv\.|prep\.|conj\.|phr\.|vi\.|vt\.)\s*/g);
  for (const chunk of posSplit) {
    const subLines = chunk.split(/[\n;；]/).map((s) => s.trim()).filter(Boolean);
    parts.push(...subLines);
  }
  return parts;
}

/** Normalize definition lines: split each, trim, remove empty. */
export function normalizeDefinitionLines(lines: string[]): string[] {
  return lines.flatMap((line) => splitDictionaryLines(line)).filter((s) => s.length > 0);
}

/** First 1-2 short Chinese meanings as a concise summary. */
export function getPrimaryMeaningCn(entry: DictionaryEntry | null): string {
  if (!entry?.meaningCn) return '';
  const lines = splitDictionaryLines(entry.meaningCn);
  return lines.slice(0, 2).join('；');
}

/** First 1-2 short English meanings as a concise summary. */
export function getPrimaryMeaningEn(entry: DictionaryEntry | null): string {
  if (!entry?.meaningEn) return '';
  const lines = splitDictionaryLines(entry.meaningEn);
  return lines.slice(0, 2).join('; ');
}
