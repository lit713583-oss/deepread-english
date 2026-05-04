import type { WordEntry } from '../types';

export type LocalDictionaryEntry = {
  word: string;
  lemma: string;
  phonetic: string;
  partOfSpeech: string;
  meaningCn: string;
  meaningEn: string;
  collocations: string[];
  examples: string[];
  synonyms: string[];
  difficulty: WordEntry['difficulty'];
  tags: string[];
};

export type LocalDictionaryLookupResult = {
  query: string;
  normalizedQuery: string;
  lemma: string;
  matchedByLemma: boolean;
  entry: LocalDictionaryEntry | null;
};

export type LocalDictionaryTextHit = {
  word: string;
  lemma: string;
  partOfSpeech: string;
  meaningCn: string;
  meaningEn: string;
};

const LOCAL_DICTIONARY: Record<string, LocalDictionaryEntry> = {
  'artificial intelligence': {
    word: 'artificial intelligence',
    lemma: 'artificial intelligence',
    phonetic: '/ˌɑːr.təˈfɪʃ.əl ɪnˈtel.ə.dʒəns/',
    partOfSpeech: 'noun phrase',
    meaningCn: '人工智能',
    meaningEn: 'computer systems that can perform tasks usually requiring human intelligence',
    collocations: ['AI applications', 'AI development', 'artificial intelligence systems'],
    examples: ['Artificial intelligence is transforming healthcare.'],
    synonyms: ['AI', 'machine intelligence'],
    difficulty: 'intermediate',
    tags: ['technology', 'academic'],
  },
  algorithm: {
    word: 'algorithm',
    lemma: 'algorithm',
    phonetic: '/ˈæl.ɡə.rɪ.ðəm/',
    partOfSpeech: 'noun',
    meaningCn: '算法',
    meaningEn: 'a step-by-step process for solving a problem or completing a task',
    collocations: ['machine learning algorithm', 'search algorithm', 'algorithm design'],
    examples: ['The algorithm can recognize patterns in data.'],
    synonyms: ['procedure', 'method'],
    difficulty: 'intermediate',
    tags: ['technology', 'academic'],
  },
  application: {
    word: 'application',
    lemma: 'application',
    phonetic: '/ˌæp.ləˈkeɪ.ʃən/',
    partOfSpeech: 'noun',
    meaningCn: '应用；申请',
    meaningEn: 'a practical use of something, or a formal request',
    collocations: ['practical application', 'potential application', 'application process'],
    examples: ['One promising application of AI is in healthcare.'],
    synonyms: ['use', 'implementation'],
    difficulty: 'basic',
    tags: ['academic', 'reading'],
  },
  approach: {
    word: 'approach',
    lemma: 'approach',
    phonetic: '/əˈproʊtʃ/',
    partOfSpeech: 'noun / verb',
    meaningCn: '方法；接近；处理',
    meaningEn: 'a way of dealing with a problem or situation',
    collocations: ['effective approach', 'new approach', 'approach a problem'],
    examples: ['Researchers proposed a new approach to the problem.'],
    synonyms: ['method', 'strategy'],
    difficulty: 'basic',
    tags: ['academic', 'reading'],
  },
  assess: {
    word: 'assess',
    lemma: 'assess',
    phonetic: '/əˈses/',
    partOfSpeech: 'verb',
    meaningCn: '评估，评价',
    meaningEn: 'to judge or decide the value, quality, or importance of something',
    collocations: ['assess impact', 'assess risk', 'assess performance'],
    examples: ['The study assesses the impact of social media.'],
    synonyms: ['evaluate', 'measure'],
    difficulty: 'intermediate',
    tags: ['academic'],
  },
  bias: {
    word: 'bias',
    lemma: 'bias',
    phonetic: '/ˈbaɪ.əs/',
    partOfSpeech: 'noun',
    meaningCn: '偏见；偏差',
    meaningEn: 'a tendency to support or oppose something unfairly',
    collocations: ['algorithmic bias', 'confirmation bias', 'reduce bias'],
    examples: ['Algorithmic bias can affect hiring decisions.'],
    synonyms: ['prejudice', 'distortion'],
    difficulty: 'intermediate',
    tags: ['academic', 'society'],
  },
  comprehensive: {
    word: 'comprehensive',
    lemma: 'comprehensive',
    phonetic: '/ˌkɑːm.prəˈhen.sɪv/',
    partOfSpeech: 'adjective',
    meaningCn: '全面的，综合的',
    meaningEn: 'complete and including everything that is necessary',
    collocations: ['comprehensive review', 'comprehensive analysis', 'comprehensive plan'],
    examples: ['The article provides a comprehensive overview of AI development.'],
    synonyms: ['complete', 'thorough'],
    difficulty: 'intermediate',
    tags: ['academic', 'reading'],
  },
  consequence: {
    word: 'consequence',
    lemma: 'consequence',
    phonetic: '/ˈkɑːn.sə.kwens/',
    partOfSpeech: 'noun',
    meaningCn: '结果，后果',
    meaningEn: 'a result of a particular action or situation',
    collocations: ['serious consequence', 'long-term consequence', 'consequence of change'],
    examples: ['The consequences of climate change are far-reaching.'],
    synonyms: ['result', 'outcome'],
    difficulty: 'intermediate',
    tags: ['academic', 'reading'],
  },
  context: {
    word: 'context',
    lemma: 'context',
    phonetic: '/ˈkɑːn.tekst/',
    partOfSpeech: 'noun',
    meaningCn: '语境；背景',
    meaningEn: 'the situation in which something exists or happens',
    collocations: ['historical context', 'social context', 'understand context'],
    examples: ['The word has a different meaning in this context.'],
    synonyms: ['setting', 'background'],
    difficulty: 'basic',
    tags: ['reading', 'language'],
  },
  change: {
    word: 'change',
    lemma: 'change',
    phonetic: '/tʃeɪndʒ/',
    partOfSpeech: 'noun / verb',
    meaningCn: '变化；改变',
    meaningEn: 'to become different, or the process of becoming different',
    collocations: ['significant change', 'climate change', 'drive change'],
    examples: ['Technological progress can drive real-world change.'],
    synonyms: ['shift', 'alteration'],
    difficulty: 'basic',
    tags: ['academic', 'reading'],
  },
  demonstrate: {
    word: 'demonstrate',
    lemma: 'demonstrate',
    phonetic: '/ˈdem.ən.streɪt/',
    partOfSpeech: 'verb',
    meaningCn: '证明；展示',
    meaningEn: 'to show clearly that something exists or is true',
    collocations: ['demonstrate ability', 'demonstrate effectiveness', 'demonstrate a link'],
    examples: ['The data demonstrate a clear relationship.'],
    synonyms: ['show', 'prove'],
    difficulty: 'intermediate',
    tags: ['academic'],
  },
  derive: {
    word: 'derive',
    lemma: 'derive',
    phonetic: '/dɪˈraɪv/',
    partOfSpeech: 'verb',
    meaningCn: '获得；源自',
    meaningEn: 'to get something from a particular source',
    collocations: ['derive benefit', 'derive from evidence', 'derive meaning'],
    examples: ['The conclusion is derived from experimental data.'],
    synonyms: ['obtain', 'come from'],
    difficulty: 'advanced',
    tags: ['academic'],
  },
  detect: {
    word: 'detect',
    lemma: 'detect',
    phonetic: '/dɪˈtekt/',
    partOfSpeech: 'verb',
    meaningCn: '发现，检测',
    meaningEn: 'to notice or discover something that is difficult to see',
    collocations: ['detect disease', 'detect fraud', 'detect a pattern'],
    examples: ['AI systems can detect diseases earlier than traditional methods.'],
    synonyms: ['discover', 'identify'],
    difficulty: 'basic',
    tags: ['academic', 'technology'],
  },
  effective: {
    word: 'effective',
    lemma: 'effective',
    phonetic: '/ɪˈfek.tɪv/',
    partOfSpeech: 'adjective',
    meaningCn: '有效的',
    meaningEn: 'successful in producing the intended result',
    collocations: ['effective strategy', 'effective learning', 'effective method'],
    examples: ['Active recall is an effective learning method.'],
    synonyms: ['efficient', 'successful'],
    difficulty: 'basic',
    tags: ['academic', 'learning'],
  },
  elaborate: {
    word: 'elaborate',
    lemma: 'elaborate',
    phonetic: '/iˈlæb.ə.reɪt/',
    partOfSpeech: 'verb',
    meaningCn: '详细说明，阐述',
    meaningEn: 'to add more information or explain something in more detail',
    collocations: ['elaborate on an idea', 'elaborate explanation', 'elaborate theory'],
    examples: ['The author elaborates on the implications of the discovery.'],
    synonyms: ['explain', 'expand'],
    difficulty: 'advanced',
    tags: ['academic', 'writing'],
  },
  evidence: {
    word: 'evidence',
    lemma: 'evidence',
    phonetic: '/ˈev.ə.dəns/',
    partOfSpeech: 'noun',
    meaningCn: '证据',
    meaningEn: 'facts or information showing whether something is true',
    collocations: ['strong evidence', 'empirical evidence', 'evidence suggests'],
    examples: ['The evidence for climate change is overwhelming.'],
    synonyms: ['proof', 'support'],
    difficulty: 'basic',
    tags: ['academic'],
  },
  factor: {
    word: 'factor',
    lemma: 'factor',
    phonetic: '/ˈfæk.tɚ/',
    partOfSpeech: 'noun',
    meaningCn: '因素',
    meaningEn: 'one of the things that influences a situation or result',
    collocations: ['key factor', 'risk factor', 'contributing factor'],
    examples: ['Sleep is a key factor in memory consolidation.'],
    synonyms: ['element', 'cause'],
    difficulty: 'basic',
    tags: ['academic', 'reading'],
  },
  fundamental: {
    word: 'fundamental',
    lemma: 'fundamental',
    phonetic: '/ˌfʌn.dəˈmen.təl/',
    partOfSpeech: 'adjective',
    meaningCn: '根本的，基础的',
    meaningEn: 'relating to the most basic and important parts of something',
    collocations: ['fundamental change', 'fundamental principle', 'fundamental question'],
    examples: ['These changes represent a fundamental alteration of the climate system.'],
    synonyms: ['basic', 'essential'],
    difficulty: 'intermediate',
    tags: ['academic'],
  },
  implication: {
    word: 'implication',
    lemma: 'implication',
    phonetic: '/ˌɪm.pləˈkeɪ.ʃən/',
    partOfSpeech: 'noun',
    meaningCn: '影响；含义；暗示',
    meaningEn: 'a possible effect or result of an action or decision',
    collocations: ['practical implication', 'social implication', 'consider the implications'],
    examples: ['We must consider the implications for society.'],
    synonyms: ['effect', 'consequence'],
    difficulty: 'advanced',
    tags: ['academic', 'reading'],
  },
  insight: {
    word: 'insight',
    lemma: 'insight',
    phonetic: '/ˈɪn.saɪt/',
    partOfSpeech: 'noun',
    meaningCn: '洞见，深刻理解',
    meaningEn: 'a clear and deep understanding of a complicated problem',
    collocations: ['valuable insight', 'gain insight', 'provide insight'],
    examples: ['The research provides insights into how memory works.'],
    synonyms: ['understanding', 'perception'],
    difficulty: 'intermediate',
    tags: ['academic', 'learning'],
  },
  mechanism: {
    word: 'mechanism',
    lemma: 'mechanism',
    phonetic: '/ˈmek.ə.nɪ.zəm/',
    partOfSpeech: 'noun',
    meaningCn: '机制，原理',
    meaningEn: 'a process or system by which something happens',
    collocations: ['underlying mechanism', 'learning mechanism', 'biological mechanism'],
    examples: ['Neuroscience has shed light on the mechanisms of learning.'],
    synonyms: ['process', 'system'],
    difficulty: 'intermediate',
    tags: ['academic', 'science'],
  },
  make: {
    word: 'make',
    lemma: 'make',
    phonetic: '/meɪk/',
    partOfSpeech: 'verb',
    meaningCn: '制造；使得；做出',
    meaningEn: 'to create something or cause something to happen',
    collocations: ['make progress', 'make decisions', 'make something possible'],
    examples: ['Researchers make progress by testing clear hypotheses.'],
    synonyms: ['create', 'produce'],
    difficulty: 'basic',
    tags: ['reading'],
  },
  mitigate: {
    word: 'mitigate',
    lemma: 'mitigate',
    phonetic: '/ˈmɪt.ə.ɡeɪt/',
    partOfSpeech: 'verb',
    meaningCn: '减轻，缓解',
    meaningEn: 'to make something less severe or harmful',
    collocations: ['mitigate risks', 'mitigate the effects', 'mitigate climate change'],
    examples: ['Renewable energy can mitigate climate change.'],
    synonyms: ['reduce', 'ease'],
    difficulty: 'advanced',
    tags: ['academic', 'climate'],
  },
  nuance: {
    word: 'nuance',
    lemma: 'nuance',
    phonetic: '/ˈnuː.ɑːns/',
    partOfSpeech: 'noun',
    meaningCn: '细微差别',
    meaningEn: 'a small difference in meaning, expression, or feeling',
    collocations: ['subtle nuance', 'understand nuance', 'semantic nuance'],
    examples: ['The translation misses some nuance.'],
    synonyms: ['subtlety', 'shade'],
    difficulty: 'intermediate',
    tags: ['language', 'reading'],
  },
  potential: {
    word: 'potential',
    lemma: 'potential',
    phonetic: '/pəˈten.ʃəl/',
    partOfSpeech: 'noun / adjective',
    meaningCn: '潜力；潜在的',
    meaningEn: 'the possibility that something can develop or happen in the future',
    collocations: ['potential impact', 'potential benefit', 'realize potential'],
    examples: ['AI has the potential to save millions of lives.'],
    synonyms: ['possibility', 'capacity'],
    difficulty: 'basic',
    tags: ['academic', 'reading'],
  },
  principle: {
    word: 'principle',
    lemma: 'principle',
    phonetic: '/ˈprɪn.sə.pəl/',
    partOfSpeech: 'noun',
    meaningCn: '原则，原理',
    meaningEn: 'a basic rule or belief that explains how something works',
    collocations: ['basic principle', 'ethical principle', 'learning principle'],
    examples: ['Spaced repetition is an important learning principle.'],
    synonyms: ['rule', 'basis'],
    difficulty: 'basic',
    tags: ['academic', 'learning'],
  },
  process: {
    word: 'process',
    lemma: 'process',
    phonetic: '/ˈprɑː.ses/',
    partOfSpeech: 'noun / verb',
    meaningCn: '过程；处理',
    meaningEn: 'a series of actions or changes, or to deal with information',
    collocations: ['learning process', 'process data', 'decision-making process'],
    examples: ['The brain processes and strengthens memories during sleep.'],
    synonyms: ['procedure', 'handle'],
    difficulty: 'basic',
    tags: ['academic', 'reading'],
  },
  reinforce: {
    word: 'reinforce',
    lemma: 'reinforce',
    phonetic: '/ˌriː.ɪnˈfɔːrs/',
    partOfSpeech: 'verb',
    meaningCn: '加强，巩固',
    meaningEn: 'to make an idea, feeling, or structure stronger',
    collocations: ['reinforce learning', 'reinforce memory', 'reinforce a belief'],
    examples: ['Repeated exposure reinforces memory over time.'],
    synonyms: ['strengthen', 'support'],
    difficulty: 'intermediate',
    tags: ['academic', 'learning'],
  },
  relevant: {
    word: 'relevant',
    lemma: 'relevant',
    phonetic: '/ˈrel.ə.vənt/',
    partOfSpeech: 'adjective',
    meaningCn: '相关的',
    meaningEn: 'closely connected with the subject being discussed',
    collocations: ['relevant evidence', 'relevant information', 'highly relevant'],
    examples: ['Only relevant evidence should be included in the review.'],
    synonyms: ['related', 'applicable'],
    difficulty: 'basic',
    tags: ['academic'],
  },
  retrieve: {
    word: 'retrieve',
    lemma: 'retrieve',
    phonetic: '/rɪˈtriːv/',
    partOfSpeech: 'verb',
    meaningCn: '取回；检索',
    meaningEn: 'to find and bring back information or objects',
    collocations: ['retrieve information', 'retrieve from memory', 'data retrieval'],
    examples: ['Active recall means trying to retrieve information from memory.'],
    synonyms: ['recover', 'recall'],
    difficulty: 'intermediate',
    tags: ['academic', 'learning'],
  },
  robust: {
    word: 'robust',
    lemma: 'robust',
    phonetic: '/roʊˈbʌst/',
    partOfSpeech: 'adjective',
    meaningCn: '强健的，稳健的',
    meaningEn: 'strong and able to continue working well under difficult conditions',
    collocations: ['robust system', 'robust evidence', 'robust design'],
    examples: ['The system needs a robust design.'],
    synonyms: ['strong', 'resilient'],
    difficulty: 'intermediate',
    tags: ['academic', 'technology'],
  },
  strategy: {
    word: 'strategy',
    lemma: 'strategy',
    phonetic: '/ˈstræt̬.ə.dʒi/',
    partOfSpeech: 'noun',
    meaningCn: '策略，方法',
    meaningEn: 'a plan for achieving a particular goal',
    collocations: ['learning strategy', 'effective strategy', 'business strategy'],
    examples: ['Students need effective strategies for long-term learning.'],
    synonyms: ['plan', 'approach'],
    difficulty: 'basic',
    tags: ['academic', 'learning'],
  },
  study: {
    word: 'study',
    lemma: 'study',
    phonetic: '/ˈstʌd.i/',
    partOfSpeech: 'noun / verb',
    meaningCn: '研究；学习',
    meaningEn: 'to learn about a subject, or a piece of research',
    collocations: ['research study', 'study results', 'study effectively'],
    examples: ['The study validates the spacing effect.'],
    synonyms: ['research', 'learn'],
    difficulty: 'basic',
    tags: ['academic', 'learning'],
  },
  significant: {
    word: 'significant',
    lemma: 'significant',
    phonetic: '/sɪɡˈnɪf.ə.kənt/',
    partOfSpeech: 'adjective',
    meaningCn: '重要的；显著的',
    meaningEn: 'important or large enough to be noticed',
    collocations: ['significant change', 'significant effect', 'statistically significant'],
    examples: ['The study found a significant increase in performance.'],
    synonyms: ['important', 'substantial'],
    difficulty: 'intermediate',
    tags: ['academic'],
  },
  sophisticated: {
    word: 'sophisticated',
    lemma: 'sophisticated',
    phonetic: '/səˈfɪs.tə.keɪ.t̬ɪd/',
    partOfSpeech: 'adjective',
    meaningCn: '复杂精密的；成熟的',
    meaningEn: 'advanced, complex, and often effective',
    collocations: ['sophisticated algorithm', 'sophisticated system', 'sophisticated analysis'],
    examples: ['Search engines use sophisticated algorithms to rank websites.'],
    synonyms: ['advanced', 'complex'],
    difficulty: 'advanced',
    tags: ['academic', 'technology'],
  },
  transition: {
    word: 'transition',
    lemma: 'transition',
    phonetic: '/trænˈzɪʃ.ən/',
    partOfSpeech: 'noun / verb',
    meaningCn: '过渡，转变',
    meaningEn: 'a change from one state or form to another',
    collocations: ['energy transition', 'transition to renewable energy', 'smooth transition'],
    examples: ['Societies need to transition to renewable energy sources.'],
    synonyms: ['change', 'shift'],
    difficulty: 'intermediate',
    tags: ['academic', 'climate'],
  },
  unprecedented: {
    word: 'unprecedented',
    lemma: 'unprecedented',
    phonetic: '/ʌnˈpres.ə.den.t̬ɪd/',
    partOfSpeech: 'adjective',
    meaningCn: '前所未有的',
    meaningEn: 'never having happened or existed before',
    collocations: ['unprecedented rate', 'unprecedented change', 'unprecedented growth'],
    examples: ['The city experienced unprecedented growth.'],
    synonyms: ['extraordinary', 'novel'],
    difficulty: 'advanced',
    tags: ['academic', 'reading'],
  },
  validate: {
    word: 'validate',
    lemma: 'validate',
    phonetic: '/ˈvæl.ə.deɪt/',
    partOfSpeech: 'verb',
    meaningCn: '验证；确认有效',
    meaningEn: 'to prove that something is correct or useful',
    collocations: ['validate a theory', 'validate findings', 'validate results'],
    examples: ['The principle has been validated in countless studies.'],
    synonyms: ['confirm', 'verify'],
    difficulty: 'advanced',
    tags: ['academic'],
  },
  variation: {
    word: 'variation',
    lemma: 'variation',
    phonetic: '/ˌver.iˈeɪ.ʃən/',
    partOfSpeech: 'noun',
    meaningCn: '变化；差异',
    meaningEn: 'a difference or change in amount, level, or form',
    collocations: ['natural variation', 'individual variation', 'variation in results'],
    examples: ['These changes are not natural variations.'],
    synonyms: ['difference', 'change'],
    difficulty: 'intermediate',
    tags: ['academic'],
  },
};

const LEMMA_OVERRIDES: Record<string, string> = {
  processing: 'process',
  algorithms: 'algorithm',
  studied: 'study',
  making: 'make',
  changes: 'change',
};

export function normalizeTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .replace(/^[“”"'.(),!?;:]+/g, '')
    .replace(/[“”"'.(),!?;:]+$/g, '')
    .replace(/\s+/g, ' ');
}

export function lemmatizeTerm(term: string): string {
  const normalized = normalizeTerm(term);

  if (!normalized || normalized.includes(' ')) {
    return normalized;
  }

  if (LEMMA_OVERRIDES[normalized]) {
    return LEMMA_OVERRIDES[normalized];
  }

  if (normalized.endsWith('ies') && normalized.length > 4) {
    return `${normalized.slice(0, -3)}y`;
  }

  if (normalized.endsWith('ied') && normalized.length > 4) {
    return `${normalized.slice(0, -3)}y`;
  }

  if (normalized.endsWith('ing') && normalized.length > 5) {
    const stem = normalized.slice(0, -3);
    if (LOCAL_DICTIONARY[stem]) {
      return stem;
    }
    if (LOCAL_DICTIONARY[`${stem}e`]) {
      return `${stem}e`;
    }
    return stem;
  }

  if (normalized.endsWith('ed') && normalized.length > 4) {
    const stem = normalized.slice(0, -2);
    if (LOCAL_DICTIONARY[stem]) {
      return stem;
    }
    if (LOCAL_DICTIONARY[`${stem}e`]) {
      return `${stem}e`;
    }
    return stem;
  }

  if (normalized.endsWith('es') && normalized.length > 4) {
    const withoutS = normalized.slice(0, -1);
    const withoutEs = normalized.slice(0, -2);
    if (LOCAL_DICTIONARY[withoutS]) {
      return withoutS;
    }
    if (LOCAL_DICTIONARY[withoutEs]) {
      return withoutEs;
    }
    return withoutS;
  }

  if (normalized.endsWith('s') && normalized.length > 3) {
    return normalized.slice(0, -1);
  }

  return normalized;
}

export function lookupLocalTermDetailed(term: string): LocalDictionaryLookupResult {
  const normalizedQuery = normalizeTerm(term);
  const directEntry = LOCAL_DICTIONARY[normalizedQuery] ?? null;
  const lemma = lemmatizeTerm(normalizedQuery);
  const lemmaEntry = directEntry ? null : LOCAL_DICTIONARY[lemma] ?? null;

  return {
    query: term.trim(),
    normalizedQuery,
    lemma,
    matchedByLemma: !directEntry && Boolean(lemmaEntry),
    entry: directEntry ?? lemmaEntry,
  };
}

export function lookupLocalTerm(term: string): LocalDictionaryEntry | null {
  return lookupLocalTermDetailed(term).entry;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findLocalDictionaryHits(text: string): LocalDictionaryTextHit[] {
  const normalizedText = normalizeTerm(text);

  if (!normalizedText) {
    return [];
  }

  const hits = Object.values(LOCAL_DICTIONARY).filter((entry) => {
    const pattern = new RegExp(`(^|\\W)${escapeRegExp(entry.word)}($|\\W)`, 'i');
    return pattern.test(normalizedText);
  });

  return hits
    .sort((a, b) => b.word.length - a.word.length)
    .slice(0, 12)
    .map((entry) => ({
      word: entry.word,
      lemma: entry.lemma,
      partOfSpeech: entry.partOfSpeech,
      meaningCn: entry.meaningCn,
      meaningEn: entry.meaningEn,
    }));
}

export function getVocabularyPatchFromLocalDictionary(term: string): Partial<WordEntry> {
  const lookup = lookupLocalTermDetailed(term);

  if (!lookup.entry) {
    return {
      lemma: lookup.lemma || undefined,
    };
  }

  return {
    lemma: lookup.entry.lemma,
    pronunciation: lookup.entry.phonetic,
    phonetic: lookup.entry.phonetic,
    partOfSpeech: lookup.entry.partOfSpeech,
    meaningCn: lookup.entry.meaningCn,
    meaningEn: lookup.entry.meaningEn,
    definition: lookup.entry.meaningCn,
    collocations: lookup.entry.collocations,
    examples: lookup.entry.examples,
    synonyms: lookup.entry.synonyms,
    difficulty: lookup.entry.difficulty,
    tags: lookup.entry.tags,
  };
}

export function formatLocalDictionaryEntry(resultOrEntry: LocalDictionaryLookupResult | LocalDictionaryEntry): string {
  const isLookupResult = 'entry' in resultOrEntry;
  const result = isLookupResult ? resultOrEntry : null;
  const entry: LocalDictionaryEntry | null = isLookupResult ? resultOrEntry.entry : resultOrEntry;

  if (!entry) {
    return result
      ? [
          `## ${result.query}`,
          `- 查询词：${result.query}`,
          `- 原形：${result.lemma || '未识别'}`,
          '- 命中方式：未命中',
          '',
          '本地词典暂无该词，可使用 AI 语境解释。',
        ].join('\n')
      : '本地词典暂无该词，可使用 AI 语境解释。';
  }

  return [
    `## ${entry.word}`,
    result ? `- 查询词：${result.query}` : '',
    result ? `- 原形：${result.lemma}` : `- 原形：${entry.lemma}`,
    result ? `- 命中方式：${result.matchedByLemma ? '词形还原命中' : '原词命中'}` : '',
    `- 音标：${entry.phonetic}`,
    `- 词性：${entry.partOfSpeech}`,
    `- 中文释义：${entry.meaningCn}`,
    `- 英文释义：${entry.meaningEn}`,
    entry.collocations.length ? `- 常见搭配：${entry.collocations.join('；')}` : '',
    entry.examples.length ? `- 例句：${entry.examples.join(' / ')}` : '',
    entry.synonyms.length ? `- 同义词：${entry.synonyms.join('；')}` : '',
    entry.tags.length ? `- 标签：${entry.tags.join('；')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function createLocalTranslationHint(sentence: string): string {
  const hits = findLocalDictionaryHits(sentence);

  if (hits.length === 0) {
    return '本地模式仅提供词义辅助，不调用 AI。本地词典暂未命中该句中的关键词。';
  }

  return [
    '本地模式仅提供词义辅助，不调用 AI。',
    '',
    ...hits.map((entry) => `- ${entry.word}（${entry.partOfSpeech}）：${entry.meaningCn}；${entry.meaningEn}`),
  ].join('\n');
}
