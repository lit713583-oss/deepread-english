import { storage } from './storage';
import type { AiSettings } from '../types';

type ChatCompletionResponse = {
  choices?: Array<{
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

function createPrompt(selectedText: string, context?: string): string {
  return `请用中文解释下面这段英文，面向中国英语学习者。请严格按以下结构输出：

1. 句子大意
2. 句子主干
3. 意群划分
4. 关键词与短语
5. 简化英文
6. 学习建议

选中文本：
${selectedText}

上下文：
${context?.trim() || '无'}`;
}

function createTranslationPrompt(text: string, context?: string): string {
  return `请把下面英文自然翻译成中文，面向中国英语学习者。只输出中文翻译，不要解释。

英文：
${text}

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

  if (status === 401 || status === 403) {
    return `${settings.provider} API Key 无效或没有权限，请检查 Settings 中的 AI Provider 和 API Key。`;
  }

  if (status === 429 || code === 'insufficient_quota' || type === 'insufficient_quota') {
    return `${settings.provider} 额度不足或请求受限，请检查账号额度和账单状态。`;
  }

  return message
    ? `${settings.provider} API 请求失败：${message}`
    : `${settings.provider} API 请求失败，状态码：${status}`;
}

export async function analyzeSentence(selectedText: string, context?: string): Promise<string> {
  return callChatCompletion(createPrompt(selectedText, context));
}

export async function translateText(text: string, context?: string): Promise<string> {
  return callChatCompletion(createTranslationPrompt(text, context));
}

async function callChatCompletion(prompt: string): Promise<string> {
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
              '你是一位耐心、清晰的英语阅读老师。你的回答必须使用中文，帮助中国英语学习者理解英文句子。',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.2,
      }),
    });
  } catch {
    throw new Error('网络请求失败，请检查网络连接、baseUrl 或供应商服务状态后重试。');
  }

  const data = (await response.json().catch(() => ({}))) as ChatCompletionResponse;

  if (!response.ok) {
    throw new Error(getApiErrorMessage(response.status, data, settings));
  }

  const content = data.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new Error(`${settings.provider} API 没有返回可用的精读内容，请稍后重试。`);
  }

  return content;
}
