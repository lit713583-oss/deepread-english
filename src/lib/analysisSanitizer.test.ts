import { describe, expect, it } from 'vitest';
import { sanitizeAnalysisContent } from './analysisSanitizer';

describe('sanitizeAnalysisContent', () => {
  it('strips Chinese preamble before 【原句】', () => {
    const input = '好的，我们开始分析这个句子。\n\n【原句】\nThis is a sentence.\n';
    expect(sanitizeAnalysisContent(input)).toBe('【原句】\nThis is a sentence.');
  });

  it('strips Chinese preamble before ## heading', () => {
    const input = '当然可以，以下是分析：\n\n## 原句\nThis is a sentence.\n';
    expect(sanitizeAnalysisContent(input)).toBe('## 原句\nThis is a sentence.');
  });

  it('does not remove Good in sentence body after 【原句】', () => {
    const input = '【原句】\nGood, clear water was important.\n\n## Next\n';
    expect(sanitizeAnalysisContent(input)).toBe(input.trim());
  });

  it('strips English preamble before ##', () => {
    const input = "Sure, here is the analysis.\n\n## Original\nBody\n";
    expect(sanitizeAnalysisContent(input)).toBe('## Original\nBody');
  });

  it('returns original when stripping would empty non-empty input', () => {
    const only = '好的，我们开始分析这个句子。';
    expect(sanitizeAnalysisContent(only)).toBe(only);
  });
});
