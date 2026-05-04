import { storage } from './storage';
import { preprocessCloseReadingText } from './text';
import type { AiSettings, Settings } from '../types';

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
  signal?: AbortSignal;
};

type ChatCompletionOptions = {
  temperature?: number;
  maxTokens?: number;
  taskLabel?: string;
  signal?: AbortSignal;
};

const DETAIL_LEVEL_INSTRUCTIONS: Record<Settings['closeReadingDetailLevel'], string> = {
  concise: 'concise：每个板块 1-2 行，保留固定结构，避免展开过多例子。',
  standard: 'standard：每个板块 2-4 行，讲清主干、难点和关键词。',
  detailed: 'detailed：每个板块讲清楚，重点词必须展开，适合认真精读。',
  exam: 'exam：在 detailed 基础上增加同义替换、定位词、出题点，并输出第 10 板块。',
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
  if (typeof input === 'string') {
    return {
      text: input,
      paragraphText: context,
      detailLevel: storage.getReaderSettings().closeReadingDetailLevel,
    };
  }

  return {
    ...input,
    detailLevel: input.detailLevel ?? storage.getReaderSettings().closeReadingDetailLevel,
  };
}

function createPrompt(input: AnalyzeSentenceInput): string {
  const detailLevel = input.detailLevel ?? 'detailed';
  const examSection = detailLevel === 'exam'
    ? `
## 10. 考试同义替换与定位
| 原文表达 | 可能替换 | 考点 |
|---|---|---|
| ... | ... | ... |`
    : '';

  return `你是面向中国英语学习者的专业英文精读老师，熟悉雅思、考研、长难句教学和英文阅读训练。你的任务是输出适合右侧精读卡片展示的深度 Close Reading。

强制要求：
- 禁止聊天式开场白。
- 禁止使用“当然可以”“下面是分析”“这句话的意思是”等对话口吻。
- 禁止简略概括，禁止只给翻译。
- 必须使用固定 Markdown 结构，标题必须完全保留。
- 每个板块必须有实质内容；如果句子很简单，也要解释为什么简单。
- 必须充分利用上下文、段落、前后句和本地预处理信息，不要泛泛讲。
- 对中国学习者友好：中文解释为主，英文表达保留原文。
- 输出详略级别：${DETAIL_LEVEL_INSTRUCTIONS[detailLevel]}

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

请严格按以下 Markdown 结构输出：

## 1. 精准语境翻译
- 直译：
- 意译：
- 语境补充：

## 2. 句子主干
- 主语：
- 谓语：
- 宾语 / 表语 / 补足语：
- 修饰成分：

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
${examSection}`;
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
- 必须简短、结构化。
- 不要输出“好的”“当然”“下面是”等聊天语言。
- 严格按以下 Markdown 结构输出：

## 当前语境意思

## 中文释义

## 英文释义

## 搭配/用法

## 这个句子里为什么这样理解

词/短语：
${term}

当前句子：
${sentence}

上下文：
${context?.trim() || '无'}`;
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
