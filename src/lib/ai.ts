import { storage } from './storage';
import { preprocessCloseReadingText } from './text';
import {
  legacyDetailLevelToOutputDepth,
  legacyModeToAnalysisPurpose,
  resolveReaderPurposeDepth,
} from './readingModeCompat';
import { IELTS_READING_WRITING_COACH_PROMPT } from './prompts/ieltsReadingWritingCoach';
import type { AiSettings, AnalysisPurpose, OutputDepth, Settings } from '../types';

type ChatCompletionResponse = {
  choices?: Array<{
    finish_reason?: string;
    message?: {
      content?: string;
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

type ChatCompletionOptions = {
  temperature?: number;
  maxTokens?: number;
  taskLabel?: string;
  signal?: AbortSignal;
};

const DEPTH_INSTRUCTIONS: Record<OutputDepth, string> = {
  quick: '输出深度 quick：每个 section 简短，以要点为主，避免长段展开。',
  standard: '输出深度 standard：正常讲解，每节有清晰论据与例子，篇幅适中。',
  deep: '输出深度 deep：细致展开，结构分层清楚，重点词与难点讲透。',
  full: '输出深度 full：尽可能完整；可覆盖更多替换、定位与仿写点；篇幅更长，token 消耗更高，请在完整度与长度间平衡。',
};

const PURPOSE_INSTRUCTIONS: Record<AnalysisPurpose, string> = {
  comprehension:
    '分析目的：精读理解。优先覆盖：精准语境翻译、句子核心意思、句子主干、细节拆解与语法分析、逻辑关系、关键词与短语、阅读方法提示。',
  grammar:
    '分析目的：长难句语法。优先覆盖：原句、句子主干、修饰成分拆解、从句/非谓语/介词短语、意群分层、简化英文、结构化说明（可用小标题分层）。',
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
  close_reading: `精读理解：重点输出精准语境翻译、句子主干、细节拆解与语法分析、逻辑关系、关键词与短语、阅读方法提示。`,
  deep_sentence: `长难句拆解：重点输出原句、句子主干、修饰成分拆解、从句/非谓语/介词短语、意群分层、简化英文、结构图式化说明。`,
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

请基于以下当前材料输出。若输入是单句，优先按【1. 句子主干】到【9. 轮到你仿写】结构回答；若材料明显是段落，可按段落结构回答，但仍需包含可解析的【...】标题。禁止输出【原句】或【原段落】板块（原句已在界面单独显示）。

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

输出必须包含：主干、核心意思、细节拆解与语法分析、雅思阅读重点、同义替换、写作可迁移表达、句式模板、雅思写作仿写示范、轮到你仿写。

【输出收尾 — 必须遵守】
- 禁止寒暄、致谢、对话式回应。
- 禁止输出「好的，我们开始分析」「下面开始分析」「以下是对这个句子的分析」及同类开场。
- 禁止英文开场如 Sure / Certainly / Of course / Here is the analysis / Let's analyze this sentence。
- 第一个非空行必须从第一个正式【...】板块标题开始；禁止在任何板块标题前写导入段。`;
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
如果分析目的是 grammar，优先使用这些 section：句子主干、细节拆解与语法分析、长难句分层。

## 1. 精准语境翻译
- 直译：
- 意译：
- 语境补充：

## 2. 句子主干（必须严格按以下格式输出，每个字段独占一行）

- 主语：[exact text，从原句中复制]
- 谓语：[exact text]
- 宾语：[exact text，没有则写"无"]
- 表语/补语：[exact text，没有则写"无"]
- 从句：[exact text，没有则写"无"]
- 完整主干：[主语+谓语+宾语/表语组装后的英文主干句]

【重要】禁止以下行为：
- 禁止把多个字段合并成一行（如"主语：xxx；谓语：xxx"）。
- 禁止在主语/谓语框里写自然语言解释（如"这个句子的主语是..."）。
- 禁止把"完整主干"当成主语或谓语的内容。
- 禁止在字段值中添加中文注释，所有中文解释放在单独的"解释"行。

如有语法要点需解释，在字段后另起一行：
解释：[用中文简要说明]

analysisHighlights 必须逐行输出（每行一个 JSON 对象，严格格式如下）：
- {"type":"subject","text":"exact text from original"}
- {"type":"predicate","text":"exact text from original"}
- {"type":"object","text":"exact text from original"}
- {"type":"complement","text":"exact text from original"}
- {"type":"clause","text":"exact text from original"}

analysisHighlights 中每行的 text 必须是原句中可以找到的连续英文字符串。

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
- 正文必须从「## 1. 精准语境翻译」起笔（custom_note 模式则从第一个实质 ## 标题或要点起笔）；禁止在第一个正式 ## 标题前写任何导入段。`;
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
            content:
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
  const content = firstChoice?.message?.content?.trim();

  if (!content) {
    throw new Error(`${settings.provider} API 没有返回可用的${options.taskLabel ?? 'AI'}内容，请稍后重试。`);
  }

  if (firstChoice?.finish_reason === 'length') {
    return `${content}\n\n> 输出可能被模型截断。可以重新生成，或在 Settings 中切换 concise / standard 后再试。`;
  }

  return content;
}
