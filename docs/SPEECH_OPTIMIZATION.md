# 单词发音功能优化说明

## 改进概述

本次更新彻底重构了单词发音功能，从依赖浏览器 TTS 升级为**"真实音频优先，TTS 兜底"**的三层架构，显著提升了发音质量和可靠性。

## 核心改进

### 1. 三层发音架构（优先级从高到低）

#### 第一层：本地/导入词典音频（audioUrl）
- **来源**：ECDICT 词典、导入的自定义词典
- **格式**：MP3/WAV 等真实录音文件
- **优势**：真人发音，质量最高，最准确
- **示例**：ECDICT 中的 `audio` 字段自动转换为 `audioUrl`

#### 第二层：在线词典音频（Dictionary API）
- **来源**：https://api.dictionaryapi.dev/api/v2/entries/en/
- **特点**：免费开放 API，无需 API Key
- **缓存**：自动缓存查询结果，避免重复请求
- **容错**：网络失败时自动降级到第三层

#### 第三层：浏览器 TTS（Web Speech API）
- **用途**：当前两层都不可用时的兜底方案
- **优化**：根据音标数据调整语速和音调参数
- **参数**：
  - 有音标：语速 0.76，音调 1.03（更慢更清晰）
  - 无音标：语速 0.8，音调 1.05（标准优化）

### 2. 智能播放策略

新增 `playWordPronunciation` 函数实现智能降级：

```typescript
async function playWordPronunciation(
  word: string,
  audioUrl?: string,      // 第一层：本地音频
  phonetic?: string,      // 用于优化 TTS 参数
  options?: SpeechOptions
): Promise<boolean>
```

**执行流程**：
1. 尝试播放 `audioUrl`（如果有）
2. 失败则查询在线词典 API 获取音频
3. 再失败则使用 TTS 朗读（根据音标优化参数）
4. 每层失败都会自动无缝切换到下一层

### 3. 完整的数据链路打通

#### 词典层
- ✅ `src/lib/dictionary/types.ts` - DictionaryEntry 添加 `audioUrl` 字段
- ✅ `src/lib/dictionary/ecdictParser.ts` - ECDICT CSV 解析器提取 `audio` 列
- ✅ `src/lib/dictionary/importedDictionary.ts` - 导入词典支持 `audioUrl` 和 `audio` 字段

#### 存储层
- ✅ `src/types/index.ts` - WordEntry 类型定义包含 `audioUrl`
- ✅ `src/lib/storage.ts` - 生词本保存时保留 `audioUrl` 字段

#### 播放层
- ✅ `src/lib/speech.ts` - 核心播放逻辑
  - `isPronunciationPlaybackSupported()` - 检测是否支持发音播放（Audio 或 TTS）
  - `playWordPronunciation()` - 智能三层降级播放
  - `playAudioUrl()` - 播放本地/在线音频
  - `fetchOnlinePronunciationAudioUrl()` - 查询在线词典 API
  - `pronunciationAudioCache` - 音频 URL 缓存，避免重复请求
  - `activeAudio` - 管理当前播放的音频实例
  - `stopSpeech()` - 同时停止音频和 TTS

#### UI 层
- ✅ `src/pages/Reader.tsx` - 查词弹窗发音按钮
  - 使用 `isPronunciationPlaybackSupported()` 判断显示
  - 调用 `playWordPronunciation()` 智能播放
  - 传递 `audioUrl` 和 `phonetic` 参数
  
- ✅ `src/pages/VocabularyDetail.tsx` - 词汇详情页发音按钮
  - 优先使用 `localData.audioUrl` 或 `word.audioUrl`
  - 异步调用 `playWordPronunciation()`
  
- ✅ `src/pages/Vocabulary.tsx` - 词汇列表页发音按钮
  - 检测是否有可播放的音频源
  - 智能显示/隐藏发音按钮
  
- ✅ `src/pages/Settings.tsx` - 设置页面
  - 文案更新为"查词时自动播放发音（词典/在线音频优先，失败时回退朗读）"
  - 更准确地描述实际行为

## 技术说明

### 为什么放弃纯 TTS 方案？

Web Speech API（浏览器内置的语音合成）存在以下根本性限制：

1. **单词级发音质量差**：TTS 引擎针对句子优化，对单个单词的发音往往不自然
2. **可靠性问题**：某些浏览器环境下 TTS 可能完全无法工作
3. **不支持 IPA 符号**：TTS 引擎无法直接发音 IPA 音标符号（如 /ˈbjuːtɪfəl/）
4. **转换效果不佳**：即使将 IPA 转换为近似英文文本，TTS 仍会按普通单词方式朗读
5. **语音选择有限**：不同浏览器的英语语音质量和可用性差异很大

### 我们的解决方案：三层架构

采用"音频优先，TTS 兜底"策略：

1. **第一优先级：真实音频**
   - 利用 ECDICT 等词典中已有的真人发音音频
   - 支持导入自定义词典的音频资源
   - 质量最高，最可靠

2. **第二优先级：在线词典 API**
   - 集成免费的 Dictionary API (dictionaryapi.dev)
   - 自动缓存查询结果，减少网络请求
   - 覆盖大部分常用词汇

3. **第三优先级：TTS 兜底**
   - 当前两层都不可用时使用
   - 根据音标数据优化 TTS 参数
   - 确保至少有声音输出

### 关键技术实现

#### 音频播放管理
```typescript
let activeAudio: HTMLAudioElement | null = null;

// 统一管理音频和 TTS 的停止
export function stopSpeech(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
```

#### 音频 URL 规范化
```typescript
function normalizeAudioUrl(url: string | undefined | null): string {
  const trimmed = url?.trim();
  if (!trimmed) return '';
  // 处理相对协议 URL（如 //example.com/audio.mp3）
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  return trimmed;
}
```

#### 在线音频查询与缓存
```typescript
const pronunciationAudioCache = new Map<string, string | null>();

async function fetchOnlinePronunciationAudioUrl(word: string): Promise<string | null> {
  const normalizedWord = word.trim().toLowerCase();
  
  // 检查缓存
  if (pronunciationAudioCache.has(normalizedWord)) {
    return pronunciationAudioCache.get(normalizedWord) ?? null;
  }
  
  // 查询在线词典 API
  try {
    const response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(normalizedWord)}`
    );
    // ... 解析并缓存结果
  } catch {
    pronunciationAudioCache.set(normalizedWord, null);
    return null;
  }
}
```

#### 智能降级播放
```typescript
export async function playWordPronunciation(
  word: string,
  audioUrl?: string,
  phonetic?: string,
  options: SpeechOptions = {}
): Promise<boolean> {
  // 第一层：本地/导入音频
  const directAudioUrl = normalizeAudioUrl(audioUrl);
  if (directAudioUrl && await playAudioUrl(directAudioUrl, options)) {
    return true;
  }

  // 第二层：在线词典音频
  const onlineAudioUrl = await fetchOnlinePronunciationAudioUrl(word);
  if (onlineAudioUrl && await playAudioUrl(onlineAudioUrl, options)) {
    return true;
  }

  // 第三层：TTS 兜底
  return speakWithPhoneticOptimization(word, phonetic, options);
}
```

## 用户体验改进

### 使用前（纯 TTS 方案）
- ❌ 所有单词使用浏览器 TTS 朗读
- ❌ 发音质量不稳定，有时很生硬
- ❌ 某些浏览器环境下可能完全不发声
- ❌ 无法利用词典中的真实音频资源
- ❌ 按钮显示条件过于严格（仅检测 speechSynthesis）

### 使用后（三层架构）
- ✅ 优先使用真人发音音频（ECDICT/导入词典）
- ✅ 无本地音频时自动查询在线词典
- ✅ 前两层失败时才使用优化的 TTS
- ✅ 发音质量显著提升，更接近真实发音
- ✅ 可靠性大幅提高，多层兜底保障
- ✅ 按钮显示更合理（检测 Audio 或 TTS 任一可用）
- ✅ 自动缓存在线音频 URL，减少重复请求
- ✅ 无缝降级，用户感知不到切换过程

## 测试建议

### 1. 测试 ECDICT 音频播放
1. 确保已导入 ECDICT 词典
2. 在 Reader 页面点击常见单词（如 "apple", "beautiful"）
3. 点击喇叭图标，应该听到真人发音
4. 观察网络请求，确认是否使用了本地音频

### 2. 测试在线词典 API 降级
1. 点击一个 ECDICT 中没有音频的单词
2. 系统应自动查询 dictionaryapi.dev
3. 如果在线 API 有音频，应该能正常播放
4. 再次点击同一单词，应该使用缓存（更快）

### 3. 测试 TTS 兜底
1. 断开网络连接
2. 点击一个没有本地音频的单词
3. 系统应自动降级到 TTS 朗读
4. 验证 TTS 是否根据音标优化了参数

### 4. 测试自动播放
1. 在 Settings 中启用"查词时自动播放发音"
2. 在 Reader 中点击单词
3. 验证是否自动播放（优先音频，失败则 TTS）
4. 检查控制台是否有错误信息

### 5. 测试多页面一致性
- **Reader 页面**：查词弹窗的发音按钮
- **Vocabulary 列表**：词汇卡片上的发音按钮
- **Vocabulary 详情**：词汇详情页的发音按钮
- 所有页面的发音行为应该一致

## 后续优化方向

### 短期优化（已完成✅）
- ✅ 接入 ECDICT 音频字段
- ✅ 集成在线词典 API
- ✅ 实现三层降级架构
- ✅ 音频 URL 缓存机制
- ✅ 统一音频和 TTS 管理

### 中期优化（可选）
1. **预加载热门词汇音频**
   - 在后台预加载常用单词的在线音频
   - 提升首次播放体验

2. **离线音频包**
   - 提供常用词汇的音频包下载
   - 完全离线环境下也能听到真人发音

3. **多口音支持**
   - 支持美式/英式发音切换
   - Dictionary API 已提供多种口音音频

4. **音频质量评估**
   - 记录每层播放的成功率
   - 智能选择最优音频源

### 长期优化（需要额外资源）
1. **专业 TTS 服务集成**
   - Google Cloud Text-to-Speech
   - Amazon Polly
   - Microsoft Azure Cognitive Services
   - 提供更自然的 AI 发音

2. **社区音频贡献**
   - 允许用户上传单词发音
   - 建立社区发音库

3. **音标可视化发音指导**
   - 点击音标符号播放对应音素
   - 帮助用户学习 IPA 发音规则
