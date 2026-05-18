// ── Stepwise section classification ──

export type StepwiseSectionKind =
  | 'senseGroups'
  | 'coreMeaning'
  | 'grammarBreakdown'
  | 'ieltsReadingFocus'
  | 'synonymReplacements'
  | 'writingTransfer'
  | 'sentenceTemplates'
  | 'writingDemonstrations'
  | 'practiceTask';

export function classifyStepwiseSection(title: string): StepwiseSectionKind | null {
  const t = title.replace(/^\d+[.)、．]\s*/, '').trim();
  if (/意群拆分/i.test(t)) return 'senseGroups';
  if (/句子核心意思|核心意思|核心理解/i.test(t)) return 'coreMeaning';
  if (/细节拆解|语法拆解|语法分析/i.test(t)) return 'grammarBreakdown';
  if (/雅思阅读.*重点|阅读重点|阅读应试/i.test(t)) return 'ieltsReadingFocus';
  if (/同义替换/i.test(t)) return 'synonymReplacements';
  if (/写作可迁移|可迁移表达/i.test(t)) return 'writingTransfer';
  if (/句式模板/i.test(t)) return 'sentenceTemplates';
  if (/仿写示范|写作仿写/i.test(t)) return 'writingDemonstrations';
  if (/轮到你仿写|仿写练习/i.test(t)) return 'practiceTask';
  return null;
}

// Section keywords that signal a new stepwise module. Keep this shared between
// parsers so field extraction and display cleanup agree on where content ends.
export const STEPWISE_SECTION_KEYWORDS_RE =
  '(?:句子核心意思|核心意思|细节拆解|语法分析|语法拆解|雅思阅读|阅读重点|阅读应试|同义替换|写作可迁移|句式模板|仿写示范|轮到你仿写|意群拆分|可迁移表达)';

export function cleanStepwiseFieldContent(text: string): string {
  if (!text) return '';

  const sectionBoundaryRe = new RegExp(
    `(?:` +
    `\\s+[#＃]{1,6}\\s*(?:\\d+[.)、．]\\s*)?${STEPWISE_SECTION_KEYWORDS_RE}` + // inline: "... ## 2. 句子核心意思"
    `|(?:^|\\n)\\s*(?:[#＃]{1,6}\\s*)?(?:\\d+[.)、．]\\s*)?${STEPWISE_SECTION_KEYWORDS_RE}(?:\\s*$|\\s|[：:])` +
    `|(?:^|\\n)\\s*\\*{1,2}${STEPWISE_SECTION_KEYWORDS_RE}\\*{1,2}\\s*[：:]` +
    `|(?:^|\\n)\\s*【\\s*(?:\\d+[.)、．]\\s*)?${STEPWISE_SECTION_KEYWORDS_RE}` +
    `|(?:^|\\n)\\s*---\\s*(?:\\n|$)` +
    `|(?:^|\\n)\\s*<!--\\s*stepwise:` +
    `)`,
    'm',
  );

  const match = text.match(sectionBoundaryRe);
  const safe = match && match.index !== undefined && match.index > 0
    ? text.slice(0, match.index)
    : text;

  return safe
    .replace(/<!--\s*stepwise:\w+\s*-->/g, '')
    .replace(/^\s*[-*]\s*/gm, '')
    .trim();
}

function normalizeForComparison(text: string): string {
  return cleanStepwiseFieldContent(text)
    .replace(/\*\*/g, '')
    .replace(/(?:句子)?核心意思[是为]?[：:]?/g, '')
    .replace(/(?:完整解释|详细说明|句子逻辑展开|补充解释)[：:]?/g, '')
    .replace(/[，。、；：,.!?！？;:\s"'“”‘’（）()【】[\]-]/g, '')
    .trim();
}

function isMeaningfullyNovel(candidate: string, visible: string): boolean {
  const c = normalizeForComparison(candidate);
  const v = normalizeForComparison(visible);
  if (c.length < 12) return false;
  if (!v) return true;
  if (v.includes(c) || c.includes(v)) return false;

  const candidateChars = Array.from(new Set(c));
  if (candidateChars.length < 8) return false;
  const overlap = candidateChars.filter((ch) => v.includes(ch)).length / candidateChars.length;
  return overlap < 0.72;
}

function extractLabeledField(text: string, fieldPattern: string): string {
  const re = new RegExp(
    `(?:^|\\n)\\s*(?:[-*]\\s*)?(?:\\*{1,2})(?:${fieldPattern})(?:\\*{1,2})\\s*[：:]\\s*([\\s\\S]*?)` +
    `(?=` +
    `\\n\\s*(?:[-*]\\s*)?(?:\\*{1,2})[^\\n*：:]{1,30}(?:\\*{1,2})\\s*[：:]` +
    `|\\s+[#＃]{1,6}\\s*(?:\\d+[.)、．]\\s*)?${STEPWISE_SECTION_KEYWORDS_RE}` +
    `|\\n\\s*(?:[#＃]{1,6}\\s*)?(?:\\d+[.)、．]\\s*)?${STEPWISE_SECTION_KEYWORDS_RE}` +
    `|\\n\\s*---\\s*(?:\\n|$)` +
    `|$)`,
    'i',
  );
  const match = text.match(re);
  return cleanStepwiseFieldContent(match?.[1]?.trim() ?? '');
}

// ── Core Meaning ──

export type CoreMeaningFields = {
  mainSummary: string;
  logicRelation: string;
  fullExplanation: string;
};

export function parseStepwiseCoreMeaning(content: string): CoreMeaningFields | null {
  const text = cleanStepwiseFieldContent(content.replace(/\r?\n/g, '\n')).trim();
  if (!text) return null;

  const labeledSummary = extractLabeledField(text, '(?:句子)?核心(?:意思|理解)|主要意思|核心内容');
  const labeledLogic = extractLabeledField(text, '逻辑关系|逻辑');
  const labeledExplanation = extractLabeledField(text, '完整解释|详细说明|句子逻辑展开|补充解释');

  if (labeledSummary) {
    const visible = [labeledSummary, labeledLogic].filter(Boolean).join(' ');
    return {
      mainSummary: labeledSummary,
      logicRelation: labeledLogic,
      fullExplanation: labeledExplanation && isMeaningfullyNovel(labeledExplanation, visible) ? labeledExplanation : '',
    };
  }

  const sentences = text
    .split(/(?<=[。！？.!?])\s*/)
    .map((s) => cleanStepwiseFieldContent(s).trim())
    .filter(Boolean);

  const logicKeywords = /对比|因果|转折|让步|递进|并列|条件|解释|举例|推论|承接/;
  let mainSummary = '';
  let logicRelation = '';
  const rest: string[] = [];

  for (const s of sentences) {
    if (!mainSummary) {
      mainSummary = s;
    } else if (!logicRelation && logicKeywords.test(s)) {
      logicRelation = s;
    } else {
      rest.push(s);
    }
  }

  if (!logicRelation) {
    const match = text.match(/(?:逻辑关系|逻辑)[：:]\s*(.+)/i);
    if (match) logicRelation = cleanStepwiseFieldContent(match[1]!.trim());
  }

  if (!mainSummary) return null;

  // Build fullExplanation only from genuinely novel sentences.
  // When rest is empty there is no additional content beyond mainSummary + logicRelation,
  // so leave it empty to avoid showing a redundant collapsible.
  const visible = [mainSummary, logicRelation].filter(Boolean).join(' ');
  const novelRest = rest.filter((s) => {
    // Skip sentences that are nearly identical to mainSummary or logicRelation
    if (s === mainSummary || s === logicRelation) return false;
    if (s.length < 8) return false;
    return isMeaningfullyNovel(s, visible);
  });
  const fullExplanation = novelRest.length > 0 ? novelRest.join('；') : '';

  return {
    mainSummary,
    logicRelation,
    fullExplanation,
  };
}

// ── Detail / Grammar Breakdown ──

export type DetailBreakdownSub = {
  category: string;
  content: string;
  colorClass: string;
};

function stripStepwiseLineChrome(line: string): string {
  return line
    .trim()
    .replace(/^#{1,6}\s*/, '')
    .replace(/^\d+[.)、．]?\s+/, '')
    .replace(/^\*{1,2}(.+?)\*{1,2}$/, '$1')
    .trim();
}

export function parseStepwiseDetailBreakdown(content: string): DetailBreakdownSub[] | null {
  const subs: DetailBreakdownSub[] = [];
  const categoryColors: Record<string, string> = {
    '关键词组': 'border-violet-200/50 bg-violet-50/20 dark:border-violet-800/25 dark:bg-violet-950/10',
    '语法结构': 'border-blue-200/50 bg-blue-50/20 dark:border-blue-800/25 dark:bg-blue-950/10',
    '修饰关系': 'border-purple-200/50 bg-purple-50/20 dark:border-purple-800/25 dark:bg-purple-950/10',
    '指代关系': 'border-cyan-200/50 bg-cyan-50/20 dark:border-cyan-800/25 dark:bg-cyan-950/10',
    '逻辑关系': 'border-orange-200/50 bg-orange-50/20 dark:border-orange-800/25 dark:bg-orange-950/10',
    '容易误读点': 'border-red-200/50 bg-red-50/20 dark:border-red-800/25 dark:bg-red-950/10',
    '阅读处理建议': 'border-emerald-200/50 bg-emerald-50/20 dark:border-emerald-800/25 dark:bg-emerald-950/10',
  };

  const catNames = Object.keys(categoryColors).join('|');
  // Match: **Category**：content  |  ### Category  |  - Category：content  |  1 Category  |  Category（content
  const altHeaderRe = new RegExp(
    `^(?:###\\s+|[-*]\\s*|\\d+[.)、．]?\\s*)?(?:\\*{1,2})?(${catNames})(?:\\*{1,2})?\\s*(?:[：:]|$|[（(])`,
    'i',
  );

  const lines = content.split(/\r?\n/);
  let currentCategory = '';
  let currentLines: string[] = [];
  let pendingNumberOnly = false;

  const flush = () => {
    if (currentCategory && currentLines.length > 0) {
      const body = currentLines.join('\n').trim();
      if (body) {
        subs.push({
          category: currentCategory,
          content: body,
          colorClass: categoryColors[currentCategory] || categoryColors['语法结构']!,
        });
      }
    }
    currentLines = [];
  };

  for (const line of lines) {
    const t = line.trim();
    const cleanLine = stripStepwiseLineChrome(t);
    if (/^\d+[.)、．]?$/.test(cleanLine)) {
      pendingNumberOnly = true;
      continue;
    }
    const m = (pendingNumberOnly ? cleanLine : t).match(altHeaderRe);
    if (m) {
      flush();
      currentCategory = m[1]!;
      // Extract content after the match
      const matchedSource = pendingNumberOnly ? cleanLine : t;
      const after = matchedSource.slice(m.index! + m[0].length).replace(/^[：:]\s*/, '').trim();
      if (after) currentLines.push(after);
      pendingNumberOnly = false;
    } else if (currentCategory) {
      pendingNumberOnly = false;
      currentLines.push(line);
    } else {
      pendingNumberOnly = false;
    }
  }
  flush();

  return subs.length >= 2 ? subs : null;
}

// ── IELTS Reading Focus ──

export type IeltsReadingFields = {
  positioningWords: string;
  synonymHints: string;
  easyMistakes: string;
  questionTypes: string;
  traps: string;
  examinerApproach: string;
};

export function parseStepwiseIeltsReading(content: string): IeltsReadingFields | null {
  const fields: IeltsReadingFields = {
    positioningWords: '',
    synonymHints: '',
    easyMistakes: '',
    questionTypes: '',
    traps: '',
    examinerApproach: '',
  };

  const labelMap: Array<{ key: keyof IeltsReadingFields; label: string; re: RegExp }> = [
    { key: 'positioningWords', label: '定位词', re: /定位词/ },
    { key: 'synonymHints', label: '可能同义替换', re: /可能同义替换/ },
    { key: 'easyMistakes', label: '容易误读点', re: /容易误读点|理解误区/ },
    { key: 'questionTypes', label: '可能对应题型', re: /可能对应题型|题型/ },
    { key: 'traps', label: '判断陷阱', re: /判断陷阱|陷阱/ },
    { key: 'examinerApproach', label: '出题人可能怎么考', re: /出题人可能怎么考|出题方式/ },
  ];

  let currentKey: keyof IeltsReadingFields | null = null;
  let currentLines: string[] = [];

  const flush = () => {
    if (currentKey && currentLines.length > 0) {
      fields[currentKey] = currentLines.join('\n').trim();
    }
    currentLines = [];
    currentKey = null;
  };

  for (const line of content.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    const cleanLine = stripStepwiseLineChrome(t);
    if (/^\d+[.)、．]?$/.test(cleanLine)) continue;
    let matched = false;
    for (const { key, label, re } of labelMap) {
      if (re.test(cleanLine)) {
        flush();
        currentKey = key;
        const after = cleanLine
          .replace(new RegExp(`^${label}\\s*[：:]?\\s*`), '')
          .trim();
        if (after) currentLines.push(after);
        matched = true;
        break;
      }
    }
    if (!matched && currentKey) {
      currentLines.push(line);
    }
  }
  flush();

  const hasAny = Object.values(fields).some((v) => v.length > 0);
  return hasAny ? fields : null;
}

// ── Synonym Cards ──

export type SynonymCard = {
  original: string;
  replacement: string;
  meaningCn: string;
  ieltsRole: string;
  highFreq: boolean;
};

export function parseStepwiseSynonymCards(content: string): SynonymCard[] | null {
  const cards: SynonymCard[] = [];
  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const t = line.trim();
    if (!t.startsWith('|') || t.includes('---')) continue;
    if (/原文表达|可能替换/.test(t)) continue;
    const cells = t.split('|').map((c) => c.trim()).filter(Boolean);
    if (cells.length >= 4) {
      cards.push({
        original: cells[0] ?? '',
        replacement: cells[1] ?? '',
        meaningCn: cells[2] ?? '',
        ieltsRole: cells[3] ?? '',
        highFreq: cells[4] ? /是|高|高频|常见|✔|✓|yes/i.test(cells[4]) : false,
      });
    }
  }
  return cards.length > 0 ? cards : null;
}

// ── Writing Transfer (reserved for round 2) ──

export type WritingExpressionCard = {
  expression: string;
  task: string;
  topics: string[];
  func: string;
  meaningCn: string;
  transferable: string;
  example: string;
};

export function parseStepwiseWritingExpressions(content: string): WritingExpressionCard[] | null {
  const cards: WritingExpressionCard[] = [];
  let cur: Partial<WritingExpressionCard> & { misc: string[] } = { misc: [] };
  let currentField: Exclude<keyof WritingExpressionCard, 'topics'> | null = null;

  const labelRe = /^(?:#{1,6}\s*)?(?:[-*]\s*)?(?:\*{1,2})?(原文表达|适合\s*Task|适合话题|表达功能|中文含义|可迁移写法|IELTS\s*写作例句|IELTS 写作例句)(?:\*{1,2})?\s*[：:]?\s*(.*)$/i;

  const flush = () => {
    if (cur.expression || cur.func || cur.transferable) {
      cards.push({
        expression: cur.expression ?? '',
        task: cur.task ?? '',
        topics: cur.topics ?? [],
        func: cur.func ?? '',
        meaningCn: cur.meaningCn ?? '',
        transferable: cur.transferable ?? '',
        example: cur.example ?? '',
      });
    }
    cur = { misc: [] };
    currentField = null;
  };

  const appendToCurrentField = (line: string) => {
    if (!currentField) return;
    const previous = cur[currentField];
    if (Array.isArray(previous)) return;
    cur[currentField] = previous ? `${previous}\n${line}` : line;
  };

  for (const line of content.split(/\r?\n/)) {
    const t = line.trim();
    const m = t.match(labelRe);
    if (m) {
      const label = m[1]!.trim();
      const body = m[2]!.trim();
      if (/原文表达/i.test(label)) {
        if (cur.expression || cur.func || cur.transferable) flush();
        cur.expression = body;
        currentField = 'expression';
      } else if (/适合\s*Task/i.test(label)) {
        cur.task = body;
        currentField = 'task';
      } else if (/适合话题/i.test(label)) {
        cur.topics = body.split(/[,，、;；/]\s*/).map((s) => s.trim()).filter(Boolean);
        currentField = null;
      } else if (/表达功能/i.test(label)) {
        cur.func = body;
        currentField = 'func';
      } else if (/中文含义/i.test(label)) {
        cur.meaningCn = body;
        currentField = 'meaningCn';
      } else if (/可迁移写法/i.test(label)) {
        cur.transferable = body;
        currentField = 'transferable';
      } else if (/IELTS\s*写作例句/i.test(label)) {
        cur.example = body;
        currentField = 'example';
      }
    } else if (t) {
      appendToCurrentField(t);
    }
  }
  flush();

  return cards.length > 0 ? cards : null;
}

// ── Sentence Templates (reserved for round 2) ──

export type TemplateCard = {
  template: string;
  func: string;
  example: string;
};

export function parseStepwiseTemplates(content: string): TemplateCard[] | null {
  const cards: TemplateCard[] = [];
  let cur: Partial<TemplateCard> = {};
  let currentField: keyof TemplateCard | null = null;
  const labelRe = /^(?:#{1,6}\s*)?(?:[-*]\s*)?(?:\*{1,2})?(模板|功能说明|例句)(?:\*{1,2})?\s*[：:]?\s*(.*)$/i;

  const flush = () => {
    if (cur.template) {
      cards.push({
        template: cur.template ?? '',
        func: cur.func ?? '',
        example: cur.example ?? '',
      });
    }
    cur = {};
    currentField = null;
  };

  const appendToCurrentField = (line: string) => {
    if (!currentField) return;
    const previous = cur[currentField];
    cur[currentField] = previous ? `${previous}\n${line}` : line;
  };

  for (const line of content.split(/\r?\n/)) {
    const t = line.trim();
    const m = t.match(labelRe);
    if (m) {
      const label = m[1]!.trim();
      const body = m[2]!.trim();
      if (/模板/i.test(label)) {
        if (cur.template) flush();
        cur.template = body;
        currentField = 'template';
      } else if (/功能说明/i.test(label)) {
        cur.func = body;
        currentField = 'func';
      } else if (/例句/i.test(label)) {
        cur.example = body;
        currentField = 'example';
      }
    } else if (t) {
      appendToCurrentField(t);
    }
  }
  flush();

  return cards.length > 0 ? cards : null;
}

// ── Writing Demonstrations (reserved for round 2) ──

export type WritingDemoCard = {
  topic: string;
  sentence: string;
  context: string;
};

export function parseStepwiseWritingDemos(content: string): WritingDemoCard[] | null {
  const cards: WritingDemoCard[] = [];

  // Strategy 1: **Topic**：sentence format (bold topic with colon-separated value)
  const topicSentenceRe = /^(?:[-*\d]+[.)、．]\s*)?(?:\*{1,2})([^*\n]{1,60})(?:\*{1,2})\s*[：:]\s*(.+)$/;
  // Strategy 2: explicit label format: **话题**：Topic
  const labelTopicRe = /^(?:[-*]\s*)?(?:\*{1,2})(?:话题|Topic)(?:\*{1,2})\s*[：:]\s*(.+)$/i;
  const labelSentenceRe = /^(?:[-*]\s*)?(?:\*{1,2})(?:示范句?|英文示范|例句|Sentence)(?:\*{1,2})\s*[：:]\s*(.+)$/i;

  let curTopic = '';
  let curSentence = '';
  let curContext = '';

  const flush = () => {
    if (curTopic && curSentence) {
      cards.push({ topic: curTopic, sentence: curSentence, context: curContext });
    }
    curTopic = ''; curSentence = ''; curContext = '';
  };

  for (const line of content.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) { flush(); continue; }

    // Try label format first
    const ltm = t.match(labelTopicRe);
    if (ltm) {
      flush();
      curTopic = ltm[1]!.trim();
      continue;
    }
    const lsm = t.match(labelSentenceRe);
    if (lsm) {
      curSentence = lsm[1]!.trim();
      continue;
    }

    // Try combined **Topic**：sentence format
    const tsm = t.match(topicSentenceRe);
    if (tsm) {
      const maybeTopic = tsm[1]!.trim();
      const rest = tsm[2]!.trim();
      // Heuristic: if "maybeTopic" looks like a topic label (not a full sentence)
      const isTopicLike = /^(?:教育|科技|环境|政府|社会|健康|经济|文化|媒体|犯罪|全球化|城市|家庭|Education|Technology|Environment|Government|Society|Health|Economy|Culture|Media|Crime|Globalization|Urban|Family)/i.test(maybeTopic) || maybeTopic.length < 20;
      if (isTopicLike && rest.length > 15) {
        flush();
        cards.push({ topic: maybeTopic, sentence: rest, context: '' });
        continue;
      }
    }

    // Accumulate context
    if (curTopic) {
      curContext = (curContext ? curContext + '\n' : '') + t;
    }
  }
  flush();

  if (cards.length > 0) return cards;

  return null;
}
