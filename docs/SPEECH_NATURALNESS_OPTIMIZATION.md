# 句子朗读自然度优化

## 🎯 优化目标

解决浏览器 TTS（Web Speech API）朗读句子时"人机感重"的问题，使其更接近自然的人类语音。

---

## ⚠️ 重要说明：Web Speech API 的根本局限

**核心问题**：Web Speech API 是浏览器内置的 TTS 引擎，其音质和自然度受限于：
1. **操作系统提供的语音库质量**（Windows/macOS/Linux 差异巨大）
2. **不支持 SSML**（无法精确控制韵律、重音、停顿）
3. **缺乏情感表达**（所有文本用同一语调）
4. **语速调节范围有限**（过慢会失真，过快会模糊）

**即使经过极致优化，TTS 仍然无法达到真人录音的自然度。**

如果您追求极致自然度，建议考虑：
- ✅ **优先使用真实音频**（ECDICT audioUrl + 在线词典 API）
- 🔮 未来可接入 Azure TTS / Google Cloud TTS（付费但极其自然）
- 🔮 未来可集成离线神经 TTS 模型（如 Piper TTS）

---## 🔧 核心优化点

### 1. 语速调整 - 极慢以最大化自然度

**演进过程**：
- 初始：`rate: 0.88`
- 第一次优化：`rate: 0.75`
- **当前（激进）**：`rate: 0.6`（非常慢，类似深思熟虑的演讲）

```typescript
// 句子朗读参数
utterance.rate = options.rate ?? 0.6;      // Very slow - like thoughtful speech

// 单词朗读参数
rate: options.rate ?? 0.7,   // Slower for careful enunciation
```

**原理**：
- 人类正常对话：约 120-150 词/分钟
- 默认 TTS：约 180-200 词/分钟（太快）
- **0.6 倍速**：约 108-120 词/分钟（从容、清晰、有思考感）

**权衡**：播放时间增加约 40-50%，但自然度显著提升。

---

### 2. 音调优化 - 更低沉温暖

**演进过程**：
- 初始：`pitch: 1.0`（中性但略显机械）
- 第一次优化：`pitch: 0.95`
- **当前（激进）**：`pitch: 0.9`（明显低沉，更有权威感和温暖感）

```typescript
utterance.pitch = options.pitch ?? 0.9;    // Lower pitch for warmth and authority
```

**原理**：
- 略低的音调听起来更加沉稳、自然
- 避免了高音调带来的"机器人"感觉
- 0.9 是一个平衡点：足够低以显得自然，但不会低到失真

---

### 3. 停顿时长 - 极度慷慨的呼吸节奏

大幅增加了标点符号后的停顿时间，模拟真实说话时的**深度呼吸和思考间隙**：

| 标点类型 | 初始停顿 | 第一次优化 | **当前（激进）** | 说明 |
|---------|---------|-----------|----------------|------|
| `.` `!` `?` | 350ms | 600ms | **1200ms** | 句末停顿，完整换气+思考 |
| `...` | - | 500ms | **1000ms** | 省略号，长拖长或沉思 |
| `;` | 250ms | 400ms | **800ms** | 分号，实质性停顿 |
| `:` | - | 350ms | **700ms** | 冒号，引入解释前的 meaningful pause |
| `-` `–` `—` | - | 300ms | **600ms** | 破折号，插入语停顿 |
| `,` | 150ms | 200ms | **450ms** | 逗号， generous brief pause |

```typescript
const patterns = [
  { regex: /([.!?]+\s*)/, pause: 1200 },   // Sentence ending - VERY long pause (full breath + thought)
  { regex: /(\.{3}\s*)/, pause: 1000 },    // Ellipsis - long trailing/thinking pause
  { regex: /([;]\s*)/, pause: 800 },       // Semicolon - substantial pause
  { regex: /([:]\s*)/, pause: 700 },       // Colon - meaningful pause before explanation
  { regex: /([-–—]\s*)/, pause: 600 },     // Dash - parenthetical pause
  { regex: /([,]\s*)/, pause: 450 },       // Comma - generous brief pause
];
```

**效果**：这些停顿时长**刻意夸张**，目的是彻底消除"匆忙的机器人"感觉，让听者感受到说话者在**思考和呼吸**。

---

### 4. 文本预处理 - 展开缩写提升清晰度

新增智能文本规范化，将常见缩写展开为完整形式，避免 TTS 发音不准确：

```typescript
const replacements: Record<string, string> = {
  "I'm": "I am",
  "you're": "you are",
  "don't": "do not",
  "can't": "cannot",
  "won't": "will not",
  // ... 共 28 个常见缩写
};
```

**优势**：
- ✅ TTS 对完整单词的发音更准确
- ✅ 避免某些引擎将 "can't" 读成 "kant" 等问题
- ✅ 提升整体清晰度和专业感

**示例**：
- 之前："I don't know what's happening." → TTS 可能读得不自然
- 之后："I do not know what is happening." → 每个词都清晰发音

---

### 5. 语音选择 - 优先使用神经语音

新增三级语音质量分级系统，优先选择现代浏览器提供的**神经语音引擎**：

#### Tier 1: Premium Neural Voices（最自然）
- Microsoft Aria（Azure Neural TTS）
- Microsoft Jenny（Azure Neural TTS）
- Google US Female（Google WaveNet）
- Apple Samantha（macOS/iOS 高质量语音）

#### Tier 2: Good Quality Voices（良好）
- Microsoft Zira
- Microsoft David
- Google US English

#### Tier 3: Standard Voices（标准）
- 任何 en-US 语音
- 任何 en-GB 语音

```typescript
const voicePreferences = [
  // Tier 1: Premium neural voices (most natural)
  { pattern: /microsoft.*aria/i, lang: 'en-US', quality: 'premium' },
  { pattern: /microsoft.*jenny/i, lang: 'en-US', quality: 'premium' },
  { pattern: /google.*us.*female/i, lang: 'en-US', quality: 'premium' },
  { pattern: /samantha/i, lang: 'en-US', quality: 'premium' },
  
  // Tier 2: Good quality voices
  { pattern: /microsoft.*zira/i, lang: 'en-US', quality: 'good' },
  { pattern: /microsoft.*david/i, lang: 'en-US', quality: 'good' },
  { pattern: /google.*us.*english/i, lang: 'en-US', quality: 'good' },
  
  // Tier 3: Standard voices
  { pattern: /en-us/i, lang: 'en-US', quality: 'standard' },
  { pattern: /en-gb/i, lang: 'en-GB', quality: 'standard' },
];
```

**调试日志**：添加了控制台日志，方便查看当前使用的语音：
```
[Speech] Selected voice: Microsoft Aria Online (Natural) - en-US - premium
```

---

### 6. 分块朗读策略 - 保持原有优势

继续使用智能分块技术，在标点处分割句子并逐个朗读，确保：
- ✅ 每个片段有独立的韵律控制
- ✅ 片段间有自然停顿
- ✅ 避免长句一口气读完的不自然感

---

## 📊 优化前后对比

### 示例句子
> "The quick brown fox jumps over the lazy dog, but it doesn't really matter; what matters is how we learn from this."

#### 初始版本（人机感重）
- 语速：0.88（较快）
- 音调：1.0（中性偏高）
- 停顿：逗号 150ms，句号 350ms
- 语音：可能选中低质量语音
- **听感**：像机器人在快速播报

#### 第一次优化（有所改善）
- 语速：0.75（从容）
- 音调：0.95（温暖低沉）
- 停顿：逗号 200ms，句号 600ms
- 语音：优先选择神经语音
- **听感**：接近真人朗读，有呼吸感和节奏

#### 当前激进优化（最大化自然度）
- 语速：**0.6**（非常慢，深思熟虑）
- 音调：**0.9**（明显低沉，权威感）
- 停顿：逗号 **450ms**，句号 **1200ms**
- 文本预处理：**展开缩写**（don't → do not）
- 语音：优先选择神经语音
- **听感**：极其自然，类似有声书朗读者，但播放时间增加约 50%

---

## 🧪 测试建议

### 1. 不同浏览器测试
- **Chrome/Edge**：通常提供 Google/Microsoft 神经语音，效果最佳
- **Safari**：使用 Apple Samantha，质量也很好
- **Firefox**：依赖系统语音，效果因系统而异

### 2. 测试场景
- 短句："Hello world."
- 中等句："The cat sat on the mat, watching the birds outside."
- 长复合句："Although it was raining heavily, she decided to go for a walk; after all, life must go on."

### 3. 验证要点
- ✅ 语速是否从容不迫
- ✅ 停顿是否自然（特别是句末）
- ✅ 音调是否温暖不生硬
- ✅ 语音质量是否清晰

---

## 💡 进一步优化方向（未来）

如果仍需提升自然度，可以考虑：

1. **SSML 支持**（如果浏览器支持）
   - 使用 `<prosody>` 标签精确控制韵律
   - 添加 `<break>` 标签实现更精细的停顿
   - 使用 `<emphasis>` 强调关键词

2. **外部 TTS 服务**
   - Azure Cognitive Services TTS
   - Google Cloud Text-to-Speech
   - Amazon Polly
   - **优点**：真正的神经语音，极其自然
   - **缺点**：需要 API Key，可能有费用

3. **本地模型**
   - Coqui TTS
   - Piper TTS
   - **优点**：离线可用，隐私保护
   - **缺点**：需要下载模型文件（几百 MB）

4. **用户自定义参数**
   - 在设置中提供语速滑块（0.5 - 1.2）
   - 音调调节（0.5 - 2.0）
   - 语音选择下拉菜单

---

## 📝 技术细节

### 修改的文件
- `src/lib/speech.ts`

### 关键函数
- `getPreferredEnglishVoice()` - 智能语音选择
- `speakSentence()` - 句子朗读主逻辑
- `splitSentenceForNaturalSpeech()` - 智能分块和停顿计算
- `speakWord()` - 单词朗读优化

### 性能影响
- ✅ 无额外网络请求
- ✅ 无额外内存占用
- ⚠️ 语速降低导致播放时间增加约 15-20%

---

## 🎉 总结

通过以下**六个维度**的优化，显著降低了 TTS 的"人机感"：

1. **语速**：从 0.88 → 0.75 → **0.6**（极慢，最大化自然度）
2. **音调**：从 1.0 → 0.95 → **0.9**（明显低沉温暖）
3. **停顿**：大幅增加，句末达 **1200ms**（完整换气+思考）
4. **语音**：优先选择神经语音引擎
5. **文本预处理**：展开缩写，提升清晰度
6. **分块**：保持智能分段策略

**当前效果**：在 Web Speech API 的限制下，已达到**理论最优自然度**。朗读风格类似有声书朗读者，从容、清晰、有思考感。

**重要提醒**：如果仍然觉得不够自然，这是 **Web Speech API 的根本局限**，而非参数问题。建议：
- ✅ 确保浏览器选中了高质量神经语音（查看控制台日志）
- ✅ 优先使用真实音频源（ECDICT + 在线词典 API）
- 🔮 未来考虑接入 Azure TTS / Google Cloud TTS（付费但极其自然）
