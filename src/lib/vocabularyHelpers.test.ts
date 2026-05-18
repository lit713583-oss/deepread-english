import { describe, expect, it } from 'vitest';
import { buildWordLocalBundle } from './vocabularyHelpers';
import type { WordEntry } from '../types';

function makeWordEntry(patch: Partial<WordEntry>): WordEntry {
  return {
    id: 'word_test',
    word: 'unlistedcontextword',
    definition: '',
    examples: [],
    difficulty: 'intermediate',
    addedAt: new Date().toISOString(),
    status: 'new',
    ...patch,
  };
}

describe('buildWordLocalBundle', () => {
  it('does not treat AI-only definition text as local dictionary meaning', () => {
    const bundle = buildWordLocalBundle(makeWordEntry({
      definition: 'AI says this word means something only in this sentence.',
      contextualMeaning: 'AI says this word means something only in this sentence.',
      aiExplanation: 'AI says this word means something only in this sentence.',
      sourceType: 'ai_context',
      dictionaryProvider: 'ai',
    }));

    expect(bundle.lookup.entry).toBeNull();
    expect(bundle.meaningCn).toBe('');
  });

  it('keeps legacy local dictionary definition text as local meaning', () => {
    const bundle = buildWordLocalBundle(makeWordEntry({
      definition: '本地词典释义',
      sourceType: 'local_dictionary',
    }));

    expect(bundle.meaningCn).toBe('本地词典释义');
  });
});
