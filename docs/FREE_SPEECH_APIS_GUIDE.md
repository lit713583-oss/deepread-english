# 免费发音 API 完整指南

## 📋 目录

- [单词发音 API](#单词发音-api)
- [句子朗读 API](#句子朗读-api)
- [当前实现架构](#当前实现架构)
- [API 对比表](#api-对比表)
- [使用建议](#使用建议)

---

## 🎯 单词发音 API

### ✅ 已集成的免费源（按优先级）

#### 1. DictionaryAPI.dev（主要源）
- **URL**: `https://api.dictionaryapi.dev/api/v2/entries/en/{word}`
- **费用**: 完全免费，无需 API Key
- **限制**: 无明确限制，合理调用即可
- **音质**: ⭐⭐⭐⭐⭐（真实真人录音）
- **覆盖率**: ~80% 常用词汇
- **延迟**: ~200-500ms
- **优点**: 
  - 最可靠的免费源
  - 高质量真人发音
  - 提供美式和英式发音
- **缺点**: 
  - 不覆盖所有词汇
  - 偶尔返回多个发音，需要选择

**示例响应**:
```json
[
  {
    "word": "hello",
    "phonetics": [
      {
        "audio": "https://api.dictionaryapi.dev/media/pronunciations/en/hello-us.mp3",
        "text": "/həˈloʊ/"
      }
    ]
  }
]
```

---

#### 2. Cambridge Dictionary（备用源）
- **URL Pattern**: 
  - 美式: `https://dictionary.cambridge.org/media/english/us_pron/u/uss/uss01/uss01_{word}.mp3`
  - 英式: `https://dictionary.cambridge.org/media/english/uk_pron/u/uku/uku01/uku01_{word}.mp3`
- **费用**: 免费（直接访问音频文件）
- **限制**: 无 API，直接猜测 URL
- **音质**: ⭐⭐⭐⭐⭐（专业录音）
- **覆盖率**: ~70% 常用词汇
- **延迟**: ~100-300ms（如果 URL 正确）
- **优点**: 
  - 剑桥权威发音
  - 无需 API 调用
  - 速度快
- **缺点**: 
  - URL 模式可能变化
  - 需要清理特殊字符
  - 不是官方 API，可能失效

**使用方法**:
```typescript
// 清理单词，只保留字母
const cleanWord = word.replace(/[^a-z]/g, '');
const usUrl = `https://dictionary.cambridge.org/media/english/us_pron/u/uss/uss01/uss01_${cleanWord}.mp3`;
```

---

#### 3. Google Translate TTS（最后备选）
- **URL**: `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q={text}`
- **费用**: 免费（非官方）
- **限制**: 
  - 有速率限制
  - 可能被 CORS 阻止
  - 长度限制 ~200 字符
- **音质**: ⭐⭐⭐⭐（神经 TTS，质量好）
- **覆盖率**: ~99%（任何文本）
- **延迟**: ~300-800ms
- **优点**: 
  - 几乎覆盖所有内容
  - Google 神经语音质量高
- **缺点**: 
  - 非官方 API，不稳定
  - 可能被封锁
  - 有使用限制

**注意**: 这个端点在浏览器中可能因 CORS 问题无法直接使用。

---

### 🔮 其他可选的免费源（未集成）

#### 4. Forvo API
- **网站**: https://forvo.com/api/
- **费用**: 免费额度（需注册获取 API Key）
- **限制**: 每月 1000 次请求（免费版）
- **音质**: ⭐⭐⭐⭐⭐（真人母语者录音）
- **覆盖率**: ~95%
- **优点**: 真人发音，多口音
- **缺点**: 需要 API Key，有配额限制

**集成建议**: 如果用户量大，可以考虑集成作为高级选项。

---

#### 5. Merriam-Webster API
- **网站**: https://dictionaryapi.dev/
- **费用**: 免费（需注册 API Key）
- **限制**: 每天 1000 次请求
- **音质**: ⭐⭐⭐⭐⭐
- **覆盖率**: ~85%
- **优点**: 权威美式发音
- **缺点**: 需要 API Key

---

#### 6. Oxford Learner's Dictionaries
- **方法**: 网页抓取音频 URL
- **费用**: 免费
- **限制**: 非官方，可能失效
- **音质**: ⭐⭐⭐⭐⭐
- **优点**: 英式发音权威
- **缺点**: 需要解析 HTML，不稳定

---

## 🗣️ 句子朗读 API

### ⚠️ 现实情况

**几乎没有完全免费的句子级 TTS API**，原因：
1. 句子 TTS 需要大量计算资源
2. 高质量神经 TTS 成本高
3. 免费服务通常有严格限制

### 可用方案对比

#### 1. Web Speech API（当前主要方案）✅
- **类型**: 浏览器内置
- **费用**: 完全免费
- **限制**: 无
- **音质**: ⭐⭐~⭐⭐⭐⭐（取决于系统和语音）
- **优点**: 
  - 无需网络请求
  - 无限制使用
  - 离线可用
- **缺点**: 
  - 音质参差不齐
  - 人机感重
  - 不支持 SSML

**优化后效果**: 通过极慢语速（0.6）、低沉音调（0.9）、慷慨停顿，可以达到可接受的自然度。

---

#### 2. Google Translate TTS（非官方）🔮
- **URL**: `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q={text}`
- **费用**: 免费
- **限制**: 
  - 长度限制 ~200 字符
  - 速率限制
  - CORS 问题
- **音质**: ⭐⭐⭐⭐（Google 神经语音）
- **优点**: 质量较好
- **缺点**: 不稳定，可能被封锁

**已实现**: 代码中添加了 `speakSentenceWithGoogleTTS` 函数作为备选，但默认不使用。

---

#### 3. VoiceRSS（有限免费）💰
- **网站**: http://www.voicerss.org/
- **费用**: 免费 500 次/天
- **限制**: 需要 API Key，每日限额
- **音质**: ⭐⭐⭐⭐
- **优点**: 稳定可靠
- **缺点**: 配额有限，超出后付费

**集成建议**: 如果日活用户 < 100，可以考虑集成。

---

#### 4. Azure Cognitive Services TTS（付费但优质）💰💰
- **网站**: https://azure.microsoft.com/en-us/services/cognitive-services/text-to-speech/
- **费用**: 
  - 免费额度: 50 万字符/月
  - 超出后: $4-16 / 百万字符
- **音质**: ⭐⭐⭐⭐⭐（顶级神经语音）
- **优点**: 
  - 极致自然
  - 支持 SSML
  - 多种语言和声音
- **缺点**: 需要 Azure 账户，超出免费额度后付费

**推荐**: 如果追求极致自然度，这是最佳选择。

---

#### 5. Google Cloud Text-to-Speech（付费但优质）💰💰
- **网站**: https://cloud.google.com/text-to-speech
- **费用**: 
  - 免费额度: 100 万字符/月（前 12 个月）
  - 标准语音: $4 / 百万字符
  - WaveNet 语音: $16 / 百万字符
- **音质**: ⭐⭐⭐⭐⭐
- **优点**: WaveNet 技术，非常自然
- **缺点**: 需要 Google Cloud 账户

---

#### 6. Amazon Polly（付费）💰💰
- **网站**: https://aws.amazon.com/polly/
- **费用**: 
  - 免费额度: 500 万字符/月（前 12 个月）
  - 标准: $4 / 百万字符
  - Neural: $16 / 百万字符
- **音质**: ⭐⭐⭐⭐⭐
- **优点**: AWS 生态，稳定可靠
- **缺点**: 需要 AWS 账户

---

## 🏗️ 当前实现架构

### 单词发音：三层降级架构

```
用户点击单词
    ↓
第一层：ECDICT 本地音频 (audioUrl)
    ↓ 失败
第二层：在线词典 API
    ├─ DictionaryAPI.dev（主要）
    ├─ Cambridge Dictionary（备用）
    └─ Google Translate TTS（最后）
    ↓ 全部失败
第三层：浏览器 TTS（兜底）
    └─ speakWithPhoneticOptimization()
```

**代码位置**: `src/lib/speech.ts` - `playWordPronunciation()` 函数

---

### 句子朗读：优化后的浏览器 TTS

```
用户点击句子
    ↓
浏览器 Web Speech API（唯一方案）
    ├─ 智能分块（标点处分割）
    ├─ 极慢语速（0.6）
    ├─ 低沉音调（0.9）
    ├─ 慷慨停顿（逗号 450ms，句号 1200ms）
    └─ 优先选择神经语音
```

**代码位置**: `src/lib/speech.ts` - `speakSentence()` 函数

**备选方案**: `speakSentenceWithGoogleTTS()` 已实现但未启用

---

## 📊 API 对比表

### 单词发音

| API | 费用 | 音质 | 覆盖率 | 稳定性 | 需要 Key | 推荐度 |
|-----|------|------|--------|--------|----------|--------|
| **DictionaryAPI.dev** | 免费 | ⭐⭐⭐⭐⭐ | 80% | ⭐⭐⭐⭐⭐ | ❌ | ⭐⭐⭐⭐⭐ |
| **Cambridge** | 免费 | ⭐⭐⭐⭐⭐ | 70% | ⭐⭐⭐ | ❌ | ⭐⭐⭐⭐ |
| **Google TTS** | 免费 | ⭐⭐⭐⭐ | 99% | ⭐⭐ | ❌ | ⭐⭐⭐ |
| ECDICT 本地 | 免费 | ⭐⭐⭐⭐⭐ | 取决于导入 | ⭐⭐⭐⭐⭐ | ❌ | ⭐⭐⭐⭐⭐ |
| Forvo | 免费额度 | ⭐⭐⭐⭐⭐ | 95% | ⭐⭐⭐⭐ | ✅ | ⭐⭐⭐ |
| Merriam-Webster | 免费额度 | ⭐⭐⭐⭐⭐ | 85% | ⭐⭐⭐⭐ | ✅ | ⭐⭐⭐ |

### 句子朗读

| API | 费用 | 音质 | 限制 | 稳定性 | 需要 Key | 推荐度 |
|-----|------|------|------|--------|----------|--------|
| **Web Speech API** | 免费 | ⭐⭐~⭐⭐⭐⭐ | 无 | ⭐⭐⭐⭐⭐ | ❌ | ⭐⭐⭐⭐ |
| Google TTS | 免费 | ⭐⭐⭐⭐ | 200 字符 | ⭐⭐ | ❌ | ⭐⭐ |
| VoiceRSS | 500次/天 | ⭐⭐⭐⭐ | 每日限额 | ⭐⭐⭐⭐ | ✅ | ⭐⭐⭐ |
| Azure TTS | 50万字符/月 | ⭐⭐⭐⭐⭐ | 月度限额 | ⭐⭐⭐⭐⭐ | ✅ | ⭐⭐⭐⭐⭐ |
| Google Cloud | 100万字符/月 | ⭐⭐⭐⭐⭐ | 月度限额 | ⭐⭐⭐⭐⭐ | ✅ | ⭐⭐⭐⭐⭐ |
| Amazon Polly | 500万字符/月 | ⭐⭐⭐⭐⭐ | 月度限额 | ⭐⭐⭐⭐⭐ | ✅ | ⭐⭐⭐⭐⭐ |

---

## 💡 使用建议

### 对于单词发音

**当前实现已经是最优解**：
1. ✅ 优先使用 ECDICT 本地音频（最快、最可靠）
2. ✅ 回退到 DictionaryAPI.dev（高质量免费源）
3. ✅ 再回退到 Cambridge（额外保障）
4. ✅ 最后用 Google TTS 或浏览器 TTS

**无需进一步优化**，除非：
- 用户反馈某些单词仍然没有发音
- 想要添加 Forvo 作为第四层（需要 API Key）

---

### 对于句子朗读

**现状**：Web Speech API 是唯一可行的免费方案。

**如果仍然觉得人机感重，有以下选择**：

#### 方案 A：继续优化 Web Speech API（推荐短期）
- ✅ 已实现：极慢语速、低沉音调、慷慨停顿
- ✅ 已实现：智能语音选择（优先神经语音）
- ✅ 已实现：文本预处理（展开缩写）
- 🔧 可调：根据用户反馈微调参数

**优点**: 完全免费，无限制  
**缺点**: 自然度有天花板

---

#### 方案 B：集成 VoiceRSS（中期，适合小用户量）
- 免费额度：500 次/天
- 适合日活 < 100 的应用
- 音质明显优于 Web Speech API

**集成步骤**:
1. 注册 http://www.voicerss.org/ 获取 API Key
2. 在 `speech.ts` 中添加 `fetchFromVoiceRSS()` 函数
3. 在 `speakSentence()` 中优先尝试 VoiceRSS

**成本**: 免费（如果日调用 < 500）

---

#### 方案 C：接入 Azure TTS（长期，追求极致）
- 免费额度：50 万字符/月
- 适合大多数应用场景
- 音质接近真人

**集成步骤**:
1. 创建 Azure 账户并开通 Cognitive Services
2. 获取 API Key 和 Endpoint
3. 在 `speech.ts` 中添加 `fetchFromAzureTTS()` 函数
4. 设置环境变量存储 API Key

**成本**: 
- 小规模使用：免费
- 中等规模：约 $4-16 / 月
- 大规模：按需付费

---

#### 方案 D：混合方案（最佳实践）
```
句子朗读请求
    ↓
第一层：Azure TTS（如果配置了 API Key）
    ↓ 失败或未配置
第二层：VoiceRSS（如果配置了 API Key）
    ↓ 失败或未配置
第三层：Web Speech API（兜底）
    └─ 使用当前优化的参数
```

**优点**: 
- 有 API Key 的用户享受高质量
- 没有 API Key 的用户仍可使用
- 渐进式增强

---

## 🔧 如何添加新的 API 源

### 示例：添加 VoiceRSS

1. **在 `speech.ts` 中添加 fetcher 函数**:

```typescript
async function fetchFromVoiceRSS(text: string, apiKey: string): Promise<string | null> {
  const url = `http://api.voicerss.org/?key=${apiKey}&hl=en-us&src=${encodeURIComponent(text)}`;
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    
    if (response.ok) {
      // VoiceRSS returns audio directly, need to create blob URL
      const blob = await response.blob();
      return URL.createObjectURL(blob);
    }
  } catch {
    return null;
  }
  
  return null;
}
```

2. **在 `speakSentence()` 中集成**:

```typescript
export async function speakSentence(text: string, options: SpeechOptions = {}): Promise<boolean> {
  // Try VoiceRSS first (if API key is configured)
  const voiceRSSKey = getVoiceRSSApiKey(); // From settings or env
  if (voiceRSSKey) {
    const audioUrl = await fetchFromVoiceRSS(text, voiceRSSKey);
    if (audioUrl && await playAudioUrl(audioUrl, options)) {
      return true;
    }
  }
  
  // Fallback to browser TTS
  return speakSentenceWithBrowserTTS(text, options);
}
```

---

## 📝 总结

### 单词发音
✅ **当前实现已经很完善**，使用了三个免费源 + 本地音频 + TTS 兜底

### 句子朗读
⚠️ **免费方案有限**，Web Speech API 是唯一完全免费且无限制的选择

**建议行动**:
1. **短期**：继续使用当前优化的 Web Speech API
2. **中期**：如果用户量少，考虑集成 VoiceRSS（500 次/天免费）
3. **长期**：如果追求极致自然度，接入 Azure TTS（50 万字符/月免费）

**关键认知**：
- 完美的句子 TTS 自然度需要付费服务
- 免费的浏览器 TTS 有其天花板
- 可以通过参数优化达到"可接受"的自然度
- 单词发音已经有完善的免费解决方案
