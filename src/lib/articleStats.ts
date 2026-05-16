import type { DocumentCategory } from '../types';
import { splitIntoSentences } from './text';

export type DocumentStats = {
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
};

/** 英文词数（与导入页一致的正则统计） */
export function countEnglishWords(content: string): number {
  return content.match(/[A-Za-z]+(?:[-'][A-Za-z]+)*/g)?.length ?? 0;
}

/** 段落：双换行分段；无分段但有内容则 1 段 */
export function splitParagraphBlocks(content: string): string[] {
  const blocks = content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (blocks.length > 0) {
    return blocks;
  }

  const trimmed = content.trim();
  return trimmed ? [trimmed] : [];
}

export function computeDocumentStats(content: string): DocumentStats {
  const paragraphs = splitParagraphBlocks(content);
  const paragraphCount = paragraphs.length;

  let sentenceCount = 0;
  for (const paragraph of paragraphs) {
    const sentences = splitIntoSentences(paragraph);
    sentenceCount += sentences.length > 0 ? sentences.length : paragraph ? 1 : 0;
  }

  return {
    wordCount: countEnglishWords(content),
    sentenceCount,
    paragraphCount,
  };
}

/** 从正文首行取标题（去掉 # 等 Markdown 标题符号）。拒绝看起来像正文句子的首行。 */
export function deriveTitleFromFirstLine(content: string): string {
  const first = content
    .trim()
    .split(/\r?\n/)
    .find((line) => line.trim().length > 0);

  if (!first) {
    return 'Untitled article';
  }

  const cleaned = first
    .replace(/^#+\s*/, '')
    .replace(/[*_`]+/g, '')
    .trim();

  // If the first line looks like a sentence rather than a title, reject it
  const sentenceEnders = /[.!?…]$/;
  const looksLikeSentence = /[,;:—]/.test(cleaned) || cleaned.split(/\s+/).length > 8;
  if (sentenceEnders.test(cleaned) && cleaned.length > 60) return 'Untitled article';
  if (looksLikeSentence && cleaned.length > 80) return 'Untitled article';

  return cleaned.slice(0, 80);
}

export const DOCUMENT_CATEGORY_LABEL: Record<DocumentCategory, string> = {
  ielts: 'IELTS',
  article: 'Article',
  novel: 'Novel',
  academic: 'Academic',
  custom: 'Custom',
};

/** 同标题不覆盖：追加 (2)、(3)… */
export function uniquifyArticleTitle(title: string, existingTitles: Iterable<string>): string {
  const taken = new Set(existingTitles);
  if (!taken.has(title)) {
    return title;
  }

  let index = 2;
  let candidate = `${title} (${index})`;
  while (taken.has(candidate)) {
    index += 1;
    candidate = `${title} (${index})`;
  }

  return candidate;
}
