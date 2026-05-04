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
