import { storage } from './storage';
import { preprocessCloseReadingText } from './text';
import {
  legacyDetailLevelToOutputDepth,
  legacyModeToAnalysisPurpose,
  resolveReaderPurposeDepth,
} from './readingModeCompat';
import { IELTS_READING_WRITING_COACH_PROMPT } from './prompts/ieltsReadingWritingCoach';
import { cleanStepwiseFieldContent, STEPWISE_SECTION_KEYWORDS_RE } from './stepwiseParsers';
import type { AiSettings, AnalysisPurpose, OutputDepth, SenseGroup, SentenceStructure, SentenceStructurePart, Settings } from '../types';

const VALID_STRUCTURE_KINDS = new Set<string>([
  'subject', 'verb', 'object', 'complement', 'modifier', 'clause', 'adverbial', 'attributive', 'other',
]);

type RawSentenceStructure = Record<string, unknown>;

function compactJsonContent(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json|sentenceStructure)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

function cleanJsonLikeText(raw: string): string {
  return compactJsonContent(raw)
    .replace(/,(\s*[}\]])/g, '$1')
    .replace(/\*\*([^*]{1,80})\*\*/g, '$1');
}

function asCleanString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed === '空' || trimmed.toLowerCase() === 'none' || trimmed.toLowerCase() === 'n/a') {
    return undefined;
  }
  return trimmed;
}

function normalizeStructureParts(rawParts: unknown): SentenceStructurePart[] | undefined {
  if (!Array.isArray(rawParts)) return undefined;
  const parts = rawParts
    .map((p): SentenceStructurePart | null => {
      if (!p || typeof p !== 'object') return null;
      const item = p as Record<string, unknown>;
      const label = asCleanString(item.label);
      const text = asCleanString(item.text);
      const kindRaw = typeof item.kind === 'string' ? item.kind : 'other';
      if (!label || !text) return null;
      return {
        label,
        kind: VALID_STRUCTURE_KINDS.has(kindRaw) ? kindRaw as SentenceStructurePart['kind'] : 'other',
        text,
      };
    })
    .filter((p): p is SentenceStructurePart => Boolean(p));
  return parts.length > 0 ? parts : undefined;
}

function normalizeClauseArray(value: unknown): SentenceStructure['clauses'] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const row = item as Record<string, unknown>;
      const text = asCleanString(row.text);
      if (!text) return null;
      return {
        type: asCleanString(row.type) ?? '从句',
        text,
        function: asCleanString(row.function) ?? '',
      };
    })
    .filter((item): item is NonNullable<SentenceStructure['clauses']>[number] => Boolean(item));
}

function normalizeModifierArray(value: unknown): SentenceStructure['modifiers'] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const row = item as Record<string, unknown>;
      const text = asCleanString(row.text);
      if (!text) return null;
      return {
        type: asCleanString(row.type) ?? '修饰成分',
        text,
        function: asCleanString(row.function) ?? '',
      };
    })
    .filter((item): item is NonNullable<SentenceStructure['modifiers']>[number] => Boolean(item));
}

export function parseSentenceStructureJson(raw: string): SentenceStructure {
  try {
    const parsed = JSON.parse(cleanJsonLikeText(raw)) as RawSentenceStructure;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('sentenceStructure JSON 不是对象。');
    }

    const fullCore = asCleanString(parsed.fullCore);
    if (!fullCore) {
      throw new Error('sentenceStructure JSON 缺少 fullCore。');
    }

    const result: SentenceStructure = {
      fullCore,
      subject: asCleanString(parsed.subject),
      predicate: asCleanString(parsed.predicate),
      object: asCleanString(parsed.object),
      predicative: asCleanString(parsed.predicative),
      complement: asCleanString(parsed.complement),
      realSubject: asCleanString(parsed.realSubject),
      clauses: normalizeClauseArray(parsed.clauses),
      modifiers: normalizeModifierArray(parsed.modifiers),
      parts: normalizeStructureParts(parsed.parts),
      notes: asCleanString(parsed.notes),
    };

    const hasV1Field = Boolean(
      result.subject ||
      result.predicate ||
      result.object ||
      result.predicative ||
      result.complement ||
      result.realSubject ||
      result.clauses?.length ||
      result.modifiers?.length,
    );

    if (!hasV1Field && !result.parts?.length) {
      throw new Error('sentenceStructure JSON 缺少可渲染的结构字段。');
    }

    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : '无法解析 sentenceStructure JSON。';
    throw new Error(`句子主干 JSON 生成失败：${message}`, { cause: error });
  }
}

/** Extract legacy sentenceStructure fenced JSON block from old AI markdown output. */
export function extractSentenceStructureFromRaw(raw: string): SentenceStructure | null {
  const fenceRe = /```\s*sentenceStructure\s*\n([\s\S]*?)\n\s*```/i;
  const match = raw.match(fenceRe);
  if (import.meta.env.DEV) {
    console.log('[AI raw] hasSentenceStructureFence:', !!match);
  }
  if (!match) return null;

  try {
    return parseSentenceStructureJson(match[1]!);
  } catch {
    return null;
  }
}

type ChatCompletionResponse = {
  choices?: Array<{
    finish_reason?: string;
    message?: {
      content?: unknown;
      reasoning_content?: unknown;
    };
  }>;
  error?: {
    message?: string;
    code?: string;
    type?: string;
  };
};

export type AnalyzeSentenceInput = {
  text: string;
  previousSentence?: string;
  nextSentence?: string;
  paragraphText?: string;
  articleTitle?: string;
  detailLevel?: Settings['closeReadingDetailLevel'];
  mode?: Settings['closeReadingMode'];
  analysisPurpose?: AnalysisPurpose;
  outputDepth?: OutputDepth;
  signal?: AbortSignal;
};

export type ReviewWritingPracticeInput = {
  prompt: string;
  userAnswer: string;
  sourceSentence?: string;
  sectionContent?: string;
};

export type GenerateSentenceStructureInput = {
  sentence: string;
  articleContext?: string;
  previousSentence?: string;
  nextSentence?: string;
  articleTitle?: string;
  signal?: AbortSignal;
};

export function isLikelyUnsupportedStructureModel(settings: Pick<AiSettings, 'provider' | 'model'>): boolean {
  const model = settings.model.toLowerCase();
  return (
    /\bvision\b/i.test(model) ||
    /\bvl\b/i.test(model) ||
    /glm-4\.?6?v/i.test(model) ||
    /4\.6v/i.test(model) ||
    /gemini.*vision/i.test(model)
  );
}

type ChatCompletionOptions = {
  temperature?: number;
  maxTokens?: number;
  taskLabel?: string;
  signal?: AbortSignal;
  systemContent?: string;
};

const DEPTH_INSTRUCTIONS: Record<OutputDepth, string> = {
  quick: '输出深度 quick：每个 section 简短，以要点为主，避免长段展开。',
  standard: '输出深度 standard：正常讲解，每节有清晰论据与例子，篇幅适中。',
  deep: '输出深度 deep：细致展开，结构分层清楚，重点词与难点讲透。',
  full: '输出深度 full：尽可能完整；可覆盖更多替换、定位与仿写点；篇幅更长，token 消耗更高，请在完整度与长度间平衡。',
  stepwise: '输出深度 stepwise：分步生成，每个模块独立 prompt 输出，token 消耗最高。不计入此 prompt 的 normal 路径使用。',
};

const PURPOSE_INSTRUCTIONS: Record<AnalysisPurpose, string> = {
  comprehension:
    '分析目的：精读理解。优先覆盖：精准语境翻译、句子核心意思、细节拆解与语法分析、逻辑关系、关键词与短语、阅读方法提示。句子主干由独立结构卡片展示。',
  grammar:
    '分析目的：长难句语法。优先覆盖：句子核心意思、修饰成分拆解、从句/非谓语/介词短语、意群分层、简化英文、结构化说明（可用小标题分层）。不要重复主干结构标签。',
  ielts_reading:
    '分析目的：雅思阅读。优先覆盖：句子核心意思、定位词、同义替换、容易误读点、True/False/Not Given 风险、题干可能如何改写、阅读应试点。',
  writing_transfer:
    '分析目的：写作迁移。优先覆盖：写作可迁移表达、句式模板、可替换表达、IELTS Task 2 可用场景、仿写示范、轮到你仿写。',
  ielts_reading_writing_coach:
    '分析目的：雅思读写迁移。先做雅思阅读精读，再提炼写作表达、句式模板和仿写任务。',
  custom_note:
    '分析目的：自定义讲义。沿用通用 Markdown 结构即可，不强制固定模板；尊重上下文，避免无依据重排章节。',
};

const DETAIL_LEVEL_INSTRUCTIONS: Record<Settings['closeReadingDetailLevel'], string> = {
  concise: 'concise：每个板块 1-2 行，保留固定结构，避免展开过多例子。',
  standard: 'standard：每个板块 2-4 行，讲清主干、难点和关键词。',
  detailed: 'detailed：每个板块讲清楚，重点词必须展开，适合认真精读。',
  exam: 'exam：在 detailed 基础上增加同义替换、定位词、出题点，并输出第 10 板块。',
};

const MODE_INSTRUCTIONS: Record<Settings['closeReadingMode'], string> = {
  close_reading: `精读理解：重点输出精准语境翻译、句子核心意思、细节拆解与语法分析、逻辑关系、关键词与短语、阅读方法提示。句子主干由独立结构卡片展示。`,
  deep_sentence: `长难句拆解：重点输出句子核心意思、修饰成分拆解、从句/非谓语/介词短语、意群分层、简化英文、结构图式化说明。不要重复主干结构标签。`,
  ielts_reading: `雅思阅读：重点输出句子核心意思、定位词、同义替换、容易误读点、True/False/Not Given 风险、题干可能如何改写、阅读应试点。`,
  writing_transfer: `写作迁移：重点输出可积累表达、句式模板、可替换表达、IELTS Task 2 可用场景、仿写示范、轮到你仿写。`,
  ielts_reading_writing_coach: `雅思读写迁移：重点输出主干、核心意思、语法、雅思阅读重点、同义替换、写作迁移表达、句式模板、仿写示范、轮到你仿写。`,
};

function formatList(values: string[]): string {
  return values.length > 0 ? values.join('；') : '无明显候选';
}

function formatPreprocessForPrompt(input: AnalyzeSentenceInput): string {
  const preprocess = preprocessCloseReadingText(
    input.text,
    [input.previousSentence, input.nextSentence, input.paragraphText].filter(Boolean).join(' '),
  );
  const punctuationHints = [
    preprocess.punctuationHints.hasComma ? '有逗号' : '',
    preprocess.punctuationHints.hasDash ? '有破折号' : '',
    preprocess.punctuationHints.hasParentheses ? '有括号' : '',
    preprocess.punctuationHints.hasSemicolon ? '有分号' : '',
    preprocess.punctuationHints.hasColon ? '有冒号' : '',
  ].filter(Boolean);

  return [
    `wordCount: ${preprocess.wordCount}`,
    `sentenceCount: ${preprocess.sentenceCount}`,
    `possibleKeywords: ${formatList(preprocess.possibleKeywords)}`,
    `punctuationHints: ${punctuationHints.length ? punctuationHints.join('；') : '无明显复杂标点'}`,
    'localDictionaryHits:',
    preprocess.localDictionaryHits.length
      ? preprocess.localDictionaryHits
          .map((hit) => `- ${hit.word} | lemma: ${hit.lemma} | pos: ${hit.partOfSpeech} | 中文: ${hit.meaningCn} | English: ${hit.meaningEn}`)
          .join('\n')
      : '- 无',
  ].join('\n');
}

function normalizeAnalyzeInput(input: string | AnalyzeSentenceInput, context?: string): AnalyzeSentenceInput {
  const rs = storage.getReaderSettings();
  const resolved = resolveReaderPurposeDepth(rs);

  if (typeof input === 'string') {
    return {
      text: input,
      paragraphText: context,
      detailLevel: rs.closeReadingDetailLevel,
      mode: rs.closeReadingMode,
      analysisPurpose: resolved.purpose,
      outputDepth: resolved.depth,
    };
  }

  return {
    ...input,
    detailLevel: input.detailLevel ?? rs.closeReadingDetailLevel,
    mode: input.mode ?? rs.closeReadingMode,
    analysisPurpose: input.analysisPurpose ?? resolved.purpose,
    outputDepth: input.outputDepth ?? resolved.depth,
  };
}

function createPrompt(input: AnalyzeSentenceInput): string {
  const detailLevel = input.detailLevel ?? 'detailed';
  const mode = input.mode ?? 'close_reading';
  const purpose = input.analysisPurpose ?? legacyModeToAnalysisPurpose(mode);
  const depth = input.outputDepth ?? legacyDetailLevelToOutputDepth(detailLevel);
  const examSection = depth === 'full'
    ? `
## 10. 考试同义替换与定位
| 原文表达 | 可能替换 | 考点 |
|---|---|---|
| ... | ... | ... |`
    : '';

  const legacyModeHint = MODE_INSTRUCTIONS[mode];
  const purposeHint = PURPOSE_INSTRUCTIONS[purpose];
  const depthHint = DEPTH_INSTRUCTIONS[depth];
  const legacyDetailHint = DETAIL_LEVEL_INSTRUCTIONS[detailLevel];

  if (purpose === 'ielts_reading_writing_coach') {
    return `${IELTS_READING_WRITING_COACH_PROMPT}

请基于以下当前材料输出。句子主干已经由独立 JSON API 生成，本次普通 Close Reading Markdown 禁止输出【1. 句子主干】板块，禁止输出“主语：/谓语：/宾语：/表语：/补语：/真正主语：”这些结构行。若输入是单句，从【1. 句子核心意思】开始，继续覆盖细节拆解、雅思阅读、写作迁移和仿写；若材料明显是段落，可按段落结构回答，但仍需包含可解析的【...】标题。禁止输出【原句】或【原段落】板块（原句已在界面单独显示）。

当前句子 / 片段：
${input.text}

文章标题：
${input.articleTitle?.trim() || '未提供'}

前一句：
${input.previousSentence?.trim() || '无'}

后一句：
${input.nextSentence?.trim() || '无'}

所在段落：
${input.paragraphText?.trim() || '无'}

本地预处理信息：
${formatPreprocessForPrompt(input)}

输出必须包含：核心意思、细节拆解与语法分析、雅思阅读重点、同义替换、写作可迁移表达、句式模板、雅思写作仿写示范、轮到你仿写。不要在 Markdown 中重复句子主干。

【输出收尾 — 必须遵守】
- 禁止寒暄、致谢、对话式回应。
- 禁止输出「好的，我们开始分析」「下面开始分析」「以下是对这个句子的分析」及同类开场。
- 禁止英文开场如 Sure / Certainly / Of course / Here is the analysis / Let's analyze this sentence。
- 与上方固定模板冲突时，以本段为准：禁止输出【1. 句子主干】，第一个非空行必须从【1. 句子核心意思】或第一个非主干正式【...】板块标题开始。
- 禁止在任何板块标题前写导入段。`;
  }

  const structurePreamble =
    purpose === 'custom_note'
      ? `请输出 Markdown。可使用 ## / ### 小标题组织；不强制固定编号结构，但需有实质分析。`
      : `请严格按以下 Markdown 结构输出（使用 ## 编号小标题；若某结构不适用，写“本句无明显...”并简述原因，不要整段留空）：`;

  return `你是面向中国英语学习者的专业英文精读老师，熟悉雅思、考研、长难句教学和英文阅读训练。你的任务是输出适合右侧精读卡片展示的深度 Close Reading。

强制要求：
- 禁止聊天式开场白。
- 禁止使用”当然可以””下面是分析””这句话的意思是”等对话口吻。
- 禁止简略概括，禁止只给翻译。
- 禁止输出”原句””原文””原段落”等板块；原句已在界面的 Current Sentence 区域单独显示。
- 必须使用 Markdown；${purpose === 'custom_note' ? '小标题可灵活' : '标题层级需清晰可读'}。
- 每个板块必须有实质内容；如果句子很简单，也要解释为什么简单。
- 必须充分利用上下文、段落、前后句和本地预处理信息，不要泛泛讲。
- 对中国学习者友好：中文解释为主，英文表达保留原文。
- ${depthHint}
- ${purposeHint}
- （兼容字段）legacy 详度：${legacyDetailHint}
- （兼容字段）legacy 模式：${legacyModeHint}

选中文本：
${input.text}

文章标题：
${input.articleTitle?.trim() || '未提供'}

前一句：
${input.previousSentence?.trim() || '无'}

后一句：
${input.nextSentence?.trim() || '无'}

所在段落：
${input.paragraphText?.trim() || '无'}

本地预处理信息：
${formatPreprocessForPrompt(input)}

${structurePreamble}

如果分析目的是 writing_transfer，优先使用这些 section：写作可迁移表达、句式模板、雅思写作仿写示范、轮到你仿写。
如果分析目的是 ielts_reading，优先使用这些 section：雅思阅读重点、同义替换、容易误读点、句子核心意思。
如果分析目的是 grammar，优先使用这些 section：句子核心意思、细节拆解与语法分析、长难句分层。

## 1. 精准语境翻译
- 直译：
- 意译：
- 语境补充：

## 2. 句子核心意思
用 2-4 句说明这句话在当前语境中的核心意思。不要输出主语、谓语、宾语等结构标签；句子主干由独立结构卡片展示。

## 3. 长难句分层
把原句按意群拆开：
1. ...
2. ...
3. ...

然后说明每一层在句中承担什么作用。短句也至少拆出核心层，并说明为什么结构简单。

## 4. 语法结构剖析
必须指出：
- 主句：
- 从句：
- 非谓语 / 介词短语 / 插入语：
- 定语 / 状语 / 同位语：

如果没有某类结构，写“本句无明显...”，不要省略板块。

## 5. 关键词与短语精讲
用 Markdown 表格：
| 表达 | 词性/结构 | 语境含义 | 搭配/用法 | 为什么重要 |
|---|---|---|---|---|

至少提取 3 个重点表达；如果句子很短，至少提取 1 个。优先结合 localDictionaryHits、possibleKeywords、长词、逻辑词和考试定位词。

## 6. 逻辑关系
说明本句内部或与上下文之间的逻辑：
- 因果 / 转折 / 递进 / 对比 / 举例 / 解释 / 时间顺序
- 结合前后句说明为什么这样判断

## 7. 简化英文
把原句改写成 1-2 句更简单的英文。

## 8. 阅读方法提示
告诉学习者下次遇到类似句子应该怎么读：
- 先找什么
- 再拆什么
- 哪些词要警惕
- 雅思/考试中可能如何考

## 9. 可积累表达
列出 2-4 个值得保存的表达：
- expression:
- meaning:
- example:
${examSection}

【输出收尾 — 必须遵守】
- 不要输出寒暄、致谢、对话式开场。
- 不要输出「好的，我们开始分析」「下面开始分析」「以下是对这个句子的分析」及同类句式。
- 不要输出英文开场如 Sure / Here is the analysis / Let's analyze this sentence。
- 不要在普通 Markdown 中输出 sentenceStructure JSON、代码块或“主语：/谓语：/宾语：”结构行。
- 正文必须从「## 1. 精准语境翻译」起笔（custom_note 模式则从第一个实质 ## 标题或要点起笔）；禁止在第一个正式 ## 标题前写任何导入段。`;
}

function createSentenceStructurePrompt(input: GenerateSentenceStructureInput): string {
  return `Analyze the sentence structure for a Chinese English learner.

Return ONLY valid JSON. No markdown. No code fence. No explanation outside JSON.

JSON schema:
{
  "fullCore": "",
  "subject": "",
  "predicate": "",
  "object": "",
  "predicative": "",
  "complement": "",
  "realSubject": "",
  "clauses": [
    {
      "type": "",
      "text": "",
      "function": ""
    }
  ],
  "modifiers": [
    {
      "type": "",
      "text": "",
      "function": ""
    }
  ],
  "notes": ""
}

Rules:
- Use English text from the sentence for subject, predicate, object, predicative, complement, realSubject, clause text, and modifier text.
- If a field is not applicable, use an empty string.
- If "it" is a formal subject, put "It" in subject and the real logical subject in realSubject.
- predicate should contain the finite verb phrase, including auxiliaries/passive markers when present.
- predicative is for subject complement after linking verbs; complement is for object complement or another required complement.
- clauses and modifiers must be arrays; use [] when none.
- notes must be a concise Chinese explanation.
- Do not include markdown labels such as 主语： or 谓语：.

Sentence:
${input.sentence}

Article title:
${input.articleTitle?.trim() || '未提供'}

Previous sentence:
${input.previousSentence?.trim() || '无'}

Next sentence:
${input.nextSentence?.trim() || '无'}

Article / paragraph context:
${input.articleContext?.trim() || '无'}`;
}

function createSentenceStructureRetryPrompt(input: GenerateSentenceStructureInput): string {
  return `你是英语句子结构 JSON API。请只返回一个 JSON 对象，不要 Markdown，不要代码块，不要解释。

必须使用下面这些字段，字段名不能改：
{
  "fullCore": "",
  "subject": "",
  "predicate": "",
  "object": "",
  "predicative": "",
  "complement": "",
  "realSubject": "",
  "clauses": [],
  "modifiers": [],
  "notes": ""
}

clauses 数组元素格式：
{"type": "", "text": "", "function": ""}

modifiers 数组元素格式：
{"type": "", "text": "", "function": ""}

规则：
- subject / predicate / object / predicative / complement / realSubject / text 字段尽量使用原句中的连续英文。
- 不适用的字符串字段填 ""。
- 没有从句或修饰成分时填 []。
- notes 用简短中文说明。
- 不要输出“主语：”“谓语：”等 Markdown 文本。

原句：
${input.sentence}

上下文：
${input.articleContext?.trim() || '无'}

前一句：
${input.previousSentence?.trim() || '无'}

后一句：
${input.nextSentence?.trim() || '无'}`;
}

function createTranslationPrompt(text: string, context?: string): string {
  return `请把下面英文自然翻译成中文，面向中国英语学习者。只输出中文翻译，不要解释。

英文：
${text}

上下文：
${context?.trim() || '无'}`;
}

function createTermPrompt(term: string, sentence: string, context?: string): string {
  return `你是英语精读工具中的词义解释引擎，不是聊天助手。
请解释词/短语在当前句子里的意思，面向中国英语学习者。

输出要求：
- 必须使用 Markdown，简短、结构化。
- 不要输出“好的”“当然”“下面是”等聊天语言。
- 严格按以下 **6 个二级标题** 输出（标题文字必须一致，便于解析），每个标题下至少有一小段内容，不要留空节：

## 当前语境意思

## 音标

## 中文释义

## 英文释义

## 搭配/用法

## 这个句子里为什么这样理解

音标（## 音标）要求：
- 若是普通英文单词或常见短语，请给出 IPA，单独一行，使用 /.../ 或 [...] 格式，例如：/ˈfiːnɒlədʒi/。
- 若是专有名词、缩写、数字、混合语、或不适合给出稳定 IPA 的表达，本节也必须写清楚，例如说明「无稳定 IPA」及原因；不要省略本节，也不要只写「见上文」。

词/短语：
${term}

当前句子：
${sentence}

上下文：
${context?.trim() || '无'}`;
}

function createWritingPracticeReviewPrompt(input: ReviewWritingPracticeInput): string {
  return `你是 IELTS Task 2 写作老师。请批改学习者根据精读句式做的仿写练习。

要求：
- 使用中文。
- 不要聊天式开场。
- 结构清晰，使用 Markdown。
- 既要指出问题，也要给出可执行修改。

请严格按以下结构输出：

## 总体评价

## 模板套用情况
说明是否正确套用了模板 / 句式骨架。

## 语法问题
列出主要语法问题；如果没有明显问题，也要说明。

## 词汇与表达优化
指出更自然、更学术或更适合 IELTS 的表达。

## 更自然版本
给出 1 个改写后的英文句子。

## IELTS 写作可用度评分
给 1-5 分，并说明理由。

## 下一步建议
一句鼓励 + 一个具体练习建议。

仿写任务：
${input.prompt.trim() || '请基于当前精读句式写 1 个 IELTS Task 2 句子。'}

原句 / 来源句：
${input.sourceSentence?.trim() || '未提供'}

练习区内容：
${input.sectionContent?.trim() || '未提供'}

学习者仿写：
${input.userAnswer.trim()}`;
}

function createChatCompletionsUrl(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
}

function extractMessageText(content: unknown): string {
  if (typeof content === 'string') {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (!part || typeof part !== 'object') return '';
        const record = part as Record<string, unknown>;
        if (typeof record.text === 'string') return record.text;
        if (typeof record.content === 'string') return record.content;
        if (typeof record.value === 'string') return record.value;
        return '';
      })
      .join('')
      .trim();
  }

  if (content && typeof content === 'object') {
    const record = content as Record<string, unknown>;
    if (typeof record.text === 'string') return record.text.trim();
    if (typeof record.content === 'string') return record.content.trim();
    if (typeof record.value === 'string') return record.value.trim();
  }

  return '';
}

function getApiErrorMessage(status: number, response: ChatCompletionResponse, settings: AiSettings): string {
  const code = response.error?.code;
  const type = response.error?.type;
  const message = response.error?.message;
  const normalizedMessage = message?.toLowerCase() ?? '';

  if (status === 401 || status === 403) {
    return `${settings.provider} API Key 无效或没有权限，请检查 Settings 中的 AI Provider 和 API Key。`;
  }

  if (status === 429 || code === 'insufficient_quota' || type === 'insufficient_quota') {
    return `${settings.provider} 额度不足或请求受限，请检查账号额度和账单状态。`;
  }

  if (normalizedMessage.includes('max_tokens') || normalizedMessage.includes('maximum context') || normalizedMessage.includes('context length')) {
    return `${settings.provider} API 请求失败：当前模型可能不支持 max_tokens 参数，或上下文超过模型限制。请切换 concise/standard 详细程度，或在 Settings 中换用兼容的模型后重试。原始信息：${message}`;
  }

  return message
    ? `${settings.provider} API 请求失败：${message}`
    : `${settings.provider} API 请求失败，状态码：${status}`;
}

export async function analyzeSentence(input: string | AnalyzeSentenceInput, context?: string): Promise<string> {
  const normalizedInput = normalizeAnalyzeInput(input, context);

  return callChatCompletion(createPrompt(normalizedInput), {
    temperature: 0.2,
    maxTokens: 4096,
    taskLabel: '精读',
    signal: normalizedInput.signal,
  });
}

export async function generateSentenceStructure(
  input: string | GenerateSentenceStructureInput,
  articleContext?: string,
): Promise<SentenceStructure> {
  const normalizedInput: GenerateSentenceStructureInput = typeof input === 'string'
    ? { sentence: input, articleContext }
    : input;
  const settings = storage.getAiSettings();
  const isVision = isLikelyUnsupportedStructureModel(settings);
  let raw: string;

  if (import.meta.env.DEV) {
    console.log('[SentenceStructure request]', {
      provider: settings.provider,
      model: settings.model,
      isVisionModel: isVision,
      shouldSkip: isVision,
      statusBefore: undefined,
      sentenceId: undefined,
      usingCachedStatus: false,
      timeoutMs: undefined,
    });
  }

  if (isVision) {
    if (import.meta.env.DEV) {
      console.warn('[SentenceStructure API] skipped for vision/multimodal model.', {
        provider: settings.provider,
        model: settings.model,
      });
    }
    throw new Error(`当前模型 ${settings.model} 为视觉/多模态模型，不适合生成句子主干 JSON。建议在 Settings 中改用普通文本模型（如 GLM-4、DeepSeek 或 OpenAI）。`);
  }

  try {
    raw = await callChatCompletion(createSentenceStructurePrompt(normalizedInput), {
      temperature: 0,
      maxTokens: 1200,
      taskLabel: '句子主干结构',
      signal: normalizedInput.signal,
      systemContent:
        'You are a strict JSON API for English sentence structure analysis. Return only valid JSON matching the requested schema. Do not use markdown.',
    });
  } catch (firstError) {
    if (normalizedInput.signal?.aborted) {
      if (import.meta.env.DEV) {
        console.log('[SentenceStructure result]', {
          status: 'timeout',
          error: firstError instanceof Error ? firstError.message : String(firstError),
          hasStructure: false,
          source: 'aborted',
        });
      }
      throw firstError;
    }

    if (import.meta.env.DEV) {
      console.warn('[SentenceStructure API] first attempt failed; retrying with Chinese JSON prompt.', firstError);
    }

    raw = await callChatCompletion(createSentenceStructureRetryPrompt(normalizedInput), {
      temperature: 0.2,
      maxTokens: 1400,
      taskLabel: '句子主干结构',
      signal: normalizedInput.signal,
      systemContent: '你是严格的 JSON API。只返回合法 JSON 对象，不要 Markdown，不要解释文字。',
    });
  }

  if (import.meta.env.DEV) {
    console.log('[SentenceStructure API] raw preview:', raw.slice(0, 500));
  }

  const parsed = parseSentenceStructureJson(raw);
  if (import.meta.env.DEV) {
    console.log('[SentenceStructure result]', {
      status: 'success',
      error: undefined,
      hasStructure: true,
      source: 'api',
    });
    console.log('[SentenceStructure API] fields:', {
      subject: parsed.subject,
      predicate: parsed.predicate,
      object: parsed.object,
      predicative: parsed.predicative,
      complement: parsed.complement,
      realSubject: parsed.realSubject,
      clauses: parsed.clauses?.length ?? 0,
      modifiers: parsed.modifiers?.length ?? 0,
    });
  }
  return parsed;
}

export async function translateText(text: string, context?: string): Promise<string> {
  return callChatCompletion(createTranslationPrompt(text, context), {
    temperature: 0.2,
    maxTokens: 1200,
    taskLabel: '翻译',
  });
}

export async function explainTermInSentence(term: string, sentence: string, context?: string): Promise<string> {
  return callChatCompletion(createTermPrompt(term, sentence, context), {
    temperature: 0.2,
    maxTokens: 1400,
    taskLabel: '词义解释',
  });
}

export async function reviewWritingPractice(input: ReviewWritingPracticeInput): Promise<string> {
  return callChatCompletion(createWritingPracticeReviewPrompt(input), {
    temperature: 0.2,
    maxTokens: 1800,
    taskLabel: '仿写批改',
  });
}

// ==================== Stepwise Close Reading (超深度分步精读) ====================

export type StepwiseGenerateInput = {
  sentence: string;
  articleContext?: string;
  previousSentence?: string;
  nextSentence?: string;
  articleTitle?: string;
  paragraphText?: string;
  signal?: AbortSignal;
};

// ---- Request #2: Sense Groups + Core Meaning + Grammar Breakdown ----

function createSenseCoreGrammarPrompt(input: StepwiseGenerateInput): string {
  return `你是面向中国英语学习者的英文精读老师。请对下面这句英文做分层精读，严格按以下结构输出 Markdown。禁止聊天开场，禁止英文开场，直接从第一个 ## 标题开始。

## 1. 意群拆分

把原句按阅读理解的自然意群切开，不要机械按单词切。每个意群用分隔线分开。

对每个意群必须输出：
- **英文片段**：<原句英文片段>
- **中文意思**：<该片段的中文含义>
- **在句子中的功能**：<主语/谓语/宾语/状语/插入语/从句/...>
- **阅读提示**：<怎么停顿、哪些词一起看、不要逐词翻译>
- **与前后意群的逻辑关系**：<承接/转折/因果/递进/解释/...>

## 2. 句子核心意思

用 2-4 句中文解释整句核心意思。先给一句话概括，再解释句子背后的逻辑。如果句子包含对比、因果、转折、让步，要明确指出。

## 3. 细节拆解与语法分析

必须详细分析，每一项写清楚：
- 关键词组（英文是什么、中文意思、在句中作用）
- 语法结构（主句、从句类型、非谓语、介词短语）
- 修饰关系（定语、状语、同位语、插入语分别修饰什么）
- 指代关系（代词指什么）
- 逻辑关系（因果、转折、递进等）
- 容易误读点（哪里容易断错句、哪个词容易被误解）
- 阅读处理建议（这么长的句子怎么一步步读）

原句：
${input.sentence}

前一句：
${input.previousSentence?.trim() || '无'}

后一句：
${input.nextSentence?.trim() || '无'}

所在段落：
${input.paragraphText?.trim() || '无'}

文章标题：
${input.articleTitle?.trim() || '未提供'}`
    .replace(/\n{4,}/g, '\n\n\n');
}

// ---- Request #3: IELTS Reading Focus + Synonym Replacements ----

function createIeltsSynonymPrompt(input: StepwiseGenerateInput): string {
  return `你是面向中国英语学习者的雅思阅读老师。请对下面这句英文做雅思阅读精讲，严格按以下结构输出 Markdown。禁止聊天开场，禁止英文开场，直接从第一个 ## 标题开始。

## 1. 雅思阅读重点

包含：
- **定位词**：列出能在题干中定位的关键词
- **可能同义替换**：哪些表达可能在题干或选项中换成别的说法
- **容易误读点**：哪里最容易在阅读时理解错
- **可能对应题型**：True/False/Not Given / Summary Completion / Matching Information / Heading 等
- **判断陷阱**：考 True/False/Not Given 时哪里最容易判断错
- **出题人可能怎么考**：这句可能怎么变成选择题的某个选项

## 2. 同义替换

用表格输出（每条一行）：

| 原文表达 | 可能替换 | 中文含义 | 雅思作用 | 是否高频 |
|---|---|---|---|---|
| ... | ... | ... | ... | 是/否 |

至少列出 3 条。每条必须准确反映原文用法。

原句：
${input.sentence}

前一句：
${input.previousSentence?.trim() || '无'}

后一句：
${input.nextSentence?.trim() || '无'}

所在段落：
${input.paragraphText?.trim() || '无'}

文章标题：
${input.articleTitle?.trim() || '未提供'}`
    .replace(/\n{4,}/g, '\n\n\n');
}

// ---- Request #4: Writing Transfer + Templates + Demonstrations + Practice ----

function createWritingTransferStepwisePrompt(input: StepwiseGenerateInput): string {
  return `你是面向中国英语学习者的 IELTS Task 2 写作老师。请基于下面这句英文做写作迁移教学，严格按以下结构输出 Markdown。禁止聊天开场，禁止英文开场，直接从第一个 ## 标题开始。

## 1. 写作可迁移表达

对每个可迁移表达分别输出（用分隔线隔开），每项包含这 4 个字段，顺序不能乱：

**原文表达**：<原文英文短语/句式>

**适合 Task**：Task 1 / Task 2

**适合话题**：education / technology / government / health / environment / society 等

**表达功能**：<在写作中可以用来做什么，中文说明>

**中文含义**：<该表达的中文含义>

**可迁移写法**：<稍微调整后的通用写法和使用方式>

**IELTS 写作例句**：<一句完整的 IELTS 写作例句，不是直接抄原句>

## 2. 句式模板

从原句抽象出 1-3 个可用于 IELTS Task 2 的句式模板。每个模板：
- **模板**：用 ... 或 ___ 表示可替换部分
- **功能说明**：这个模板适合什么样的论述
- **例句**：一个简短的示范句

## 3. 雅思写作仿写示范

给至少 3 个不同话题的完整句子示例（education / technology / government/society/health 等），每个自然流畅，不是机械替换原句词汇。

## 4. 轮到你仿写

输出格式：
**Task**：请用以下模板写一个 IELTS Task 2 句子：

**Template**：<给出模板>

**Topic**：<指定话题，中文>

**Your sentence**：（这里留给用户填写）

原句：
${input.sentence}

前一句：
${input.previousSentence?.trim() || '无'}

后一句：
${input.nextSentence?.trim() || '无'}

所在段落：
${input.paragraphText?.trim() || '无'}

文章标题：
${input.articleTitle?.trim() || '未提供'}`
    .replace(/\n{4,}/g, '\n\n\n');
}

// ---- Generation functions ----

export async function generateSenseCoreGrammar(
  input: StepwiseGenerateInput | string,
  articleContext?: string,
): Promise<string> {
  const normalized: StepwiseGenerateInput = typeof input === 'string'
    ? { sentence: input, articleContext }
    : input;

  return callChatCompletion(createSenseCoreGrammarPrompt(normalized), {
    temperature: 0.2,
    maxTokens: 4096,
    taskLabel: '意群+核心意思+语法拆解',
    signal: normalized.signal,
    systemContent:
      '你是严格的专业英语精读老师。只输出结构化 Markdown，不要聊天开场白，不要英文开场。',
  });
}

export async function generateIeltsReadingSynonym(
  input: StepwiseGenerateInput | string,
  articleContext?: string,
): Promise<string> {
  const normalized: StepwiseGenerateInput = typeof input === 'string'
    ? { sentence: input, articleContext }
    : input;

  return callChatCompletion(createIeltsSynonymPrompt(normalized), {
    temperature: 0.2,
    maxTokens: 3072,
    taskLabel: '雅思阅读+同义替换',
    signal: normalized.signal,
    systemContent:
      '你是严格的雅思阅读老师。只输出结构化 Markdown，不要聊天开场白，不要英文开场。',
  });
}

export async function generateWritingTransferPractice(
  input: StepwiseGenerateInput | string,
  articleContext?: string,
): Promise<string> {
  const normalized: StepwiseGenerateInput = typeof input === 'string'
    ? { sentence: input, articleContext }
    : input;

  return callChatCompletion(createWritingTransferStepwisePrompt(normalized), {
    temperature: 0.3,
    maxTokens: 4096,
    taskLabel: '写作迁移+模板+仿写',
    signal: normalized.signal,
    systemContent:
      '你是严格的 IELTS 写作老师。只输出结构化 Markdown，不要聊天开场白，不要英文开场。',
  });
}

// ---- Parsers ----

export function parseSenseGroupsFromRaw(raw: string): SenseGroup[] {
  // Truncate at first section heading that follows the sense groups block.
  // The senseCoreGrammar prompt may produce 意群拆分 + 句子核心意思 + 细节拆解
  // in one response, so we must stop before the next section.
  const sectionCutRe = new RegExp(
    `\\n` +
    `(?:` +
    `#{1,6}\\s+\\d+[.)、．]\\s*${SECTION_KEYWORDS_RE}` + // ## 2. 句子核心意思
    `|#{1,6}\\s+${SECTION_KEYWORDS_RE}` +                // ## 句子核心意思 (no number)
    `|\\d+[.)、．]\\s*${SECTION_KEYWORDS_RE}` +           // 2. 句子核心意思 (no #)
    `|${SECTION_KEYWORDS_RE}\\s*[：:]` +                  // 句子核心意思：
    `)`,
  );
  const sectionMatch = raw.match(sectionCutRe);
  const safeRaw = sectionMatch && sectionMatch.index !== undefined && sectionMatch.index > 0
    ? raw.slice(0, sectionMatch.index).trim()
    : raw;

  const groups: SenseGroup[] = [];
  // Try numbered pattern first: 意群 N： or 意群 N:
  const numberedRe = /意群\s*\d+\s*[：:]/;
  if (numberedRe.test(safeRaw)) {
    const blocks = safeRaw.split(numberedRe).filter(Boolean);
    for (let i = 0; i < blocks.length; i++) {
      const group = parseSingleSenseGroup(blocks[i]!, i);
      if (group) groups.push(group);
    }
    return groups.length > 0 ? groups : [];
  }
  // Split by **英文片段** boundaries — each block from one fragment header
  // to just before the next, or to end of raw.
  const fragmentHeaderRe = /\*\*英文片段\*\*\s*[：:]/g;
  const boundaries: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = fragmentHeaderRe.exec(safeRaw)) !== null) {
    boundaries.push(m.index);
  }
  if (boundaries.length > 0) {
    for (let i = 0; i < boundaries.length; i++) {
      const start = boundaries[i];
      const end = i + 1 < boundaries.length ? boundaries[i + 1] : safeRaw.length;
      const block = safeRaw.slice(start, end);
      const group = parseSingleSenseGroup(block, i);
      if (group) groups.push(group);
    }
  }
  return groups;
}

// Section keywords that signal a new analysis module — used in boundary regexes.
const SECTION_KEYWORDS_RE = STEPWISE_SECTION_KEYWORDS_RE;

/** Truncate text at the first occurrence of a section heading marker.
 *  Catches ##-######, numbered headings with/without #, Chinese 【】 headings,
 *  Chinese section title keywords, bold-wrapped keywords, --- separators,
 *  stepwise markers. Returns the sanitized text (or empty if nothing before marker). */
function sanitizeFieldContent(text: string): string {
  return cleanStepwiseFieldContent(text);
}

function parseSingleSenseGroup(block: string, groupIndex?: number): SenseGroup | null {
  const english = extractField(block, '英文片段');
  if (!english) return null;
  let chinese = extractField(block, '中文意思') ?? '';
  const func = extractField(block, '(?:在句子中的)?功能') ?? '';
  let tip = extractField(block, '阅读提示') ?? '';
  let logic = extractField(block, '(?:与前后意群的)?逻辑关系');

  // Post-extraction sanitization: truncate fields that leaked into subsequent sections
  chinese = sanitizeFieldContent(chinese);
  tip = sanitizeFieldContent(tip);
  if (logic) logic = sanitizeFieldContent(logic);

  // Final scrub: belt-and-suspenders check across ALL text fields
  // to catch any remaining section markers that survived the layers above.
  const scrub = (val: string) => {
    if (!val) return val;
    // Try sanitizeFieldContent first, then also check for inline section patterns
    const s = sanitizeFieldContent(val);
    // Also truncate at any inline ##/###/#### heading even without newline
    const inlineCut = s.match(new RegExp(`[#＃]{1,6}\\s*(?:\\d+[.)、．]\\s*)?${SECTION_KEYWORDS_RE}|[#＃]{2,6}\\s`));
    if (inlineCut && inlineCut.index !== undefined && inlineCut.index > 0) {
      return s.slice(0, inlineCut.index).trim();
    }
    return s;
  };
  chinese = scrub(chinese);
  tip = scrub(tip);
  if (logic) logic = scrub(logic);

  // DEV diagnostic: detect heading leaks in fields
  if (import.meta.env.DEV) {
    const headingLeakRe = new RegExp(
      `[#＃]{1,6}\\s|【\\d+[.)、．]|` +
      `(?:^|\\n)\\s*\\d+[.)、．]\\s*${SECTION_KEYWORDS_RE}|` +
      `(?:^|\\n)\\s*${SECTION_KEYWORDS_RE}`,
      'm',
    );
    const leakedTokens: string[] = [];
    for (const [name, val] of [['logicRelation', logic], ['readingTip', tip], ['chineseMeaning', chinese]] as const) {
      if (val && headingLeakRe.test(val)) {
        leakedTokens.push(name);
      }
    }
    const idx = groupIndex !== undefined ? groupIndex : '?';
    console.log('[SenseGroups parse detail]', {
      groupIndex: idx,
      fragment: english.slice(0, 40),
      meaningCnLength: chinese.length,
      logicRelationLength: logic?.length || 0,
      readingTipLength: tip.length,
      containsHeadingLeak: leakedTokens.length > 0,
      leakedTokens,
    });
  }

  return {
    englishFragment: english.trim(),
    chineseMeaning: chinese.trim(),
    function: func.trim(),
    readingTip: tip.trim(),
    logicRelation: logic?.trim() || undefined,
  };
}

function extractField(text: string, fieldPattern: string): string | undefined {
  // Stop at: next bold field, any markdown heading (# through ######),
  // numbered heading (with or without # prefix), Chinese bracket heading,
  // section separator, stepwise marker, or end of string.
  const re = new RegExp(
    `\\*\\*${fieldPattern}\\*\\*\\s*[：:]\\s*(.+?)` +
    `(?=\\n(?:[-*]\\s*)?\\*\\*` +               // next bold field
    `|\\n#{1,4}\\s` +                             // markdown heading on new line
    `|[#＃]{1,6}\\s*(?:\\d+[.)、．]\\s*)?${SECTION_KEYWORDS_RE}` + // markdown heading inline
    `|#{1,4}\\s` +                                // markdown heading inline
    `|\\n\\d+[.)、．]\\s*${SECTION_KEYWORDS_RE}` + // numbered heading w/o # (e.g. "2. 句子核心意思")
    `|\\n${SECTION_KEYWORDS_RE}\\s*[：:]` +        // Chinese keyword heading at line start
    `|\\n【` +                                     // Chinese bracket heading
    `|\\n---\\s*\\n` +                             // section separator (standalone ---)
    `|\\n<!--\\s*stepwise:` +                      // stepwise marker
    `|$)`,
    's',
  );
  const match = text.match(re);
  return match?.[1]?.trim() || undefined;
}

/** Strip stepwise internal marker comments from markdown before rendering or parsing. */
export function stripStepwiseMarkers(raw: string): string {
  return raw.replace(/<!--\s*stepwise:\w+\s*-->\s*/g, '').trim();
}

async function callChatCompletion(prompt: string, options: ChatCompletionOptions = {}): Promise<string> {
  const settings = storage.getAiSettings();
  const apiKey = settings.apiKey.trim();
  const baseUrl = settings.baseUrl.trim();
  const model = settings.model.trim();

  if (!apiKey) {
    throw new Error('请先去 Settings 配置 AI Provider 和 API Key。');
  }

  if (!baseUrl || !model) {
    throw new Error('请先去 Settings 配置完整的 baseUrl 和 model。');
  }

  let response: Response;

  try {
    response = await fetch(createChatCompletionsUrl(baseUrl), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: options.systemContent ??
              '你是一位专业、严谨的英语阅读老师。你的回答必须使用中文，帮助中国英语学习者理解英文句子。禁止聊天式开场白，必须遵守用户要求的 Markdown 结构。',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 4096,
      }),
      signal: options.signal,
    });
  } catch {
    if (options.signal?.aborted) {
      throw new Error('请求已取消。');
    }

    throw new Error('网络请求失败，请检查网络连接、baseUrl 或供应商服务状态后重试。');
  }

  const data = (await response.json().catch(() => ({}))) as ChatCompletionResponse;

  if (!response.ok) {
    throw new Error(getApiErrorMessage(response.status, data, settings));
  }

  const firstChoice = data.choices?.[0];
  const content = extractMessageText(firstChoice?.message?.content);

  if (!content) {
    if (import.meta.env.DEV) {
      const message = firstChoice?.message;
      console.warn('[AI empty content]', {
        provider: settings.provider,
        model,
        taskLabel: options.taskLabel,
        finishReason: firstChoice?.finish_reason,
        choiceCount: data.choices?.length ?? 0,
        messageKeys: message ? Object.keys(message) : [],
        contentType: typeof message?.content,
        hasReasoningContent: Boolean(extractMessageText(message?.reasoning_content)),
      });
    }
    throw new Error(`${settings.provider} API 没有返回可用的${options.taskLabel ?? 'AI'}内容，请稍后重试。`);
  }

  if (firstChoice?.finish_reason === 'length') {
    return `${content}\n\n> 输出可能被模型截断。可以重新生成，或在 Settings 中切换 concise / standard 后再试。`;
  }

  return content;
}
