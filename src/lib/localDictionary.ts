export type LocalDictionaryEntry = {
  term: string;
  partOfSpeech: string;
  chinese: string;
  english: string;
  collocations?: string[];
  examples?: string[];
};

const LOCAL_DICTIONARY: Record<string, LocalDictionaryEntry> = {
  'artificial intelligence': {
    term: 'artificial intelligence',
    partOfSpeech: 'noun phrase',
    chinese: '人工智能',
    english: 'computer systems that can perform tasks usually requiring human intelligence',
    collocations: ['AI applications', 'AI development', 'artificial intelligence systems'],
    examples: ['Artificial intelligence is transforming healthcare.'],
  },
  algorithm: {
    term: 'algorithm',
    partOfSpeech: 'noun',
    chinese: '算法',
    english: 'a step-by-step process for solving a problem or completing a task',
    collocations: ['machine learning algorithm', 'search algorithm'],
    examples: ['The algorithm can recognize patterns in data.'],
  },
  unprecedented: {
    term: 'unprecedented',
    partOfSpeech: 'adjective',
    chinese: '前所未有的',
    english: 'never having happened or existed before',
    collocations: ['unprecedented rate', 'unprecedented change'],
    examples: ['The city experienced unprecedented growth.'],
  },
  mitigate: {
    term: 'mitigate',
    partOfSpeech: 'verb',
    chinese: '减轻，缓解',
    english: 'to make something less severe or harmful',
    collocations: ['mitigate risks', 'mitigate the effects'],
    examples: ['Renewable energy can mitigate climate change.'],
  },
  nuance: {
    term: 'nuance',
    partOfSpeech: 'noun',
    chinese: '细微差别',
    english: 'a small difference in meaning, expression, or feeling',
    collocations: ['subtle nuance', 'understand nuance'],
    examples: ['The translation misses some nuance.'],
  },
  robust: {
    term: 'robust',
    partOfSpeech: 'adjective',
    chinese: '强健的，稳健的',
    english: 'strong and able to continue working well under difficult conditions',
    collocations: ['robust system', 'robust evidence'],
    examples: ['The system needs a robust design.'],
  },
};

function normalizeTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .replace(/^[“”"'.(),!?;:]+/g, '')
    .replace(/[“”"'.(),!?;:]+$/g, '');
}

export function lookupLocalTerm(term: string): LocalDictionaryEntry | null {
  return LOCAL_DICTIONARY[normalizeTerm(term)] ?? null;
}

export function formatLocalDictionaryEntry(entry: LocalDictionaryEntry): string {
  return [
    `## ${entry.term}`,
    `- 词性：${entry.partOfSpeech}`,
    `- 中文释义：${entry.chinese}`,
    `- 英文释义：${entry.english}`,
    entry.collocations?.length ? `- 常见搭配：${entry.collocations.join('；')}` : '',
    entry.examples?.length ? `- 例句：${entry.examples.join(' / ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function createLocalTranslationHint(sentence: string): string {
  const hits = Object.values(LOCAL_DICTIONARY).filter((entry) => {
    return sentence.toLowerCase().includes(entry.term.toLowerCase());
  });

  if (hits.length === 0) {
    return '本地模式仅提供词义辅助，不调用 AI。本地词典暂未命中该句中的关键词。';
  }

  return [
    '本地模式仅提供词义辅助，不调用 AI。',
    '',
    ...hits.map((entry) => `- ${entry.term}（${entry.partOfSpeech}）：${entry.chinese}；${entry.english}`),
  ].join('\n');
}
