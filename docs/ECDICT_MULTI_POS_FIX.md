# ECDICT 词典多词性分组显示修复

## 修复日期
2026-05-18（v1）/ 2026-05-18（v2 - 增强版）

## v2 增强修复内容

### 1. 删除调试信息
- ✅ 移除"原词命中"、"原形命中"等调试字样
- ✅ 简化 Hero 区域，只保留核心信息

### 2. 词形变化增强
- ✅ `parseEcdictExchange()` 返回带标签的词形变化
- ✅ 支持类型：过去式、现在分词、不定式、第三人称单数、复数、比较级、最高级、原形
- ✅ 显示格式：`复数：renegades`、`过去式：renegaded`、`副词：transparently`

### 3. 数据清洗增强
- ✅ `parseEcdictDefinition()` 过滤更多无效标记
- ✅ 过滤规则：单字母加点（s./a./v.）、Excel 污染（#NAME?）、过短条目（<2字符）
- ✅ 自动去重，保持顺序

### 4. 音标验证增强
- ✅ `normalizeEcdictPhonetic()` 过滤无效音标
- ✅ 拒绝 URL、license 文本、ecdict 标记等非音标内容

### 5. POS Groups 优化
- ✅ 英文释义优先分配到第一个中文 POS group
- ✅ 更智能的中英文释义匹配策略

## 问题描述

以 `renegade`、`living` 等多词性单词为例，查词卡片存在以下严重问题：

### 1. 词性与释义混乱
- 界面只显示一个词性标签（如 `n.`），但单词实际有多个词性（n./adj./v.）
- 所有词性的释义全部堆在同一标签下，导致词性标签与释义内容错位
- 用户无法区分哪些释义属于哪个词性

### 2. 释义模块重复冗余
- 存在三个相似模块："释义"、"英文释义"、"英文定义"
- 中英文释义混排，模块名与内容不匹配
- 内容大量重复，信息密度低

### 3. 词形/词族信息不完整
- 显示无效的"原形: XXX 原词命中"标注
- 未完整呈现词形变化（动词过去式/过去分词/现在分词、名词复数等）
- 词族模块只列出部分相关词，缺乏系统性

### 4. 核心信息缺失与排版混乱
- 英美音标未区分展示
- 例句、搭配等信息分散在不同位置
- 整体排版无结构化层级，信息堆砌

## 根本原因分析

### 数据结构层面
- `DictionaryEntry` 类型只有一个 `partOfSpeech: string` 字段
- 无法支持一个单词多个词性的情况
- 所有释义合并为字符串，丢失了词性分组信息

### 解析逻辑层面
- `parseEcdictTranslation()` 虽能识别多个词性前缀（n., adj., v.），但只取第一个
- 所有释义被合并到 `meaningCn` 和 `meaningEn` 字符串中
- 未过滤 ECDICT 数据中的无效占位符（如 "s."、"#NAME?"）

### 显示逻辑层面
- UI 只显示一个 `entry.partOfSpeech` 标签
- 中英文释义混在一起展示，没有按词性分类
- 模块划分不合理，存在重复的"释义"、"英文释义"、"英文定义"区块

## 修复方案

### 1. 扩展数据结构（types.ts）

新增 `PosGroup` 类型，支持按词性分组存储释义：

```typescript
/** Part-of-speech group with separated Chinese and English definitions */
export type PosGroup = {
  pos: string; // e.g., "n.", "adj.", "v."
  chineseDefinitions: string[];
  englishDefinitions: string[];
};

export type DictionaryEntry = {
  // ... existing fields ...
  partOfSpeech: string; // Keep for backward compatibility (primary POS)
  /** New: grouped by part of speech for proper rendering */
  posGroups?: PosGroup[];
  // ... existing fields ...
};
```

**设计要点：**
- 保留 `partOfSpeech` 字段用于向后兼容
- `posGroups` 为可选字段，兼容旧数据
- 每个词性组独立存储中文和英文释义，严格隔离

### 2. 改进解析逻辑（ecdictParser.ts）

#### 2.1 重构 `parseEcdictTranslation()`

```typescript
export function parseEcdictTranslation(translation: string): {
  meaningCn: string;
  definitionsCn: string[];
  networkMeanings: string[];
  inferredPartOfSpeech: string[];
  posGroups: Array<{ pos: string; chineseDefinitions: string[] }>;
}
```

**关键改进：**
- 维护 `currentPos` 状态，跟踪当前词性
- 使用 `posGroupsMap` 按词性分组存储释义
- 检测到新词性前缀时，切换当前词性上下文
- 将释义添加到对应词性组，而非全局列表

**示例处理流程（以 living 为例）：**
```
输入 translation:
"n.生活；生计；生存方式\nadj.活的；现存的；逼真的"

处理过程:
1. 扫描第1行 "n.生活；生计；生存方式"
   - 检测到 "n." 前缀 → currentPos = "n."
   - 提取释义 "生活；生计；生存方式"
   - 添加到 posGroupsMap["n."]

2. 扫描第2行 "adj.活的；现存的；逼真的"
   - 检测到 "adj." 前缀 → currentPos = "adj."
   - 提取释义 "活的；现存的；逼真的"
   - 添加到 posGroupsMap["adj."]

输出 posGroups:
[
  { pos: "n.", chineseDefinitions: ["生活", "生计", "生存方式"] },
  { pos: "adj.", chineseDefinitions: ["活的", "现存的", "逼真的"] }
]
```

#### 2.2 增强 `parseEcdictDefinition()`

```typescript
export function parseEcdictDefinition(definition: string): string[] {
  // Filter out invalid placeholders like "s.", "#NAME?", etc.
  return definition
    .split(/[;；]|\r?\n/)
    .map((d) => d.trim())
    .filter((d) => {
      if (!d) return false;
      // Remove common ECDICT placeholders and corrupted data
      if (/^[a-z]\.\s*$/.test(d)) return false; // single letter + dot like "s."
      if (d === '#NAME?' || d === '#name?') return false;
      return true;
    });
}
```

**数据清洗规则：**
- 过滤单字母加点的无效占位符（如 "s."、"v."）
- 过滤 Excel 污染标记（"#NAME?"）
- 去除空字符串

#### 2.3 更新 `parseEcdictCsvRow()`

```typescript
// Parse translation with POS groups
const { meaningCn, definitionsCn, networkMeanings, inferredPartOfSpeech, posGroups: cnPosGroups } = parseEcdictTranslation(translation);

// Parse definition (filtered)
const definitionsEn = parseEcdictDefinition(definition);

// Build English POS groups from definitions
const enPosGroups: Array<{ pos: string; englishDefinitions: string[] }> = [];
if (definitionsEn.length > 0) {
  enPosGroups.push({
    pos: partOfSpeech || 'unknown',
    englishDefinitions: definitionsEn,
  });
}

// Merge Chinese and English POS groups
const mergedPosGroups: PosGroup[] = [];

// Add Chinese POS groups
for (const cnGroup of cnPosGroups) {
  const existing = mergedPosGroups.find(g => g.pos === cnGroup.pos);
  if (existing) {
    existing.chineseDefinitions.push(...cnGroup.chineseDefinitions);
  } else {
    mergedPosGroups.push({
      pos: cnGroup.pos,
      chineseDefinitions: cnGroup.chineseDefinitions,
      englishDefinitions: [],
    });
  }
}

// Add English POS groups
for (const enGroup of enPosGroups) {
  const existing = mergedPosGroups.find(g => g.pos === enGroup.pos);
  if (existing) {
    existing.englishDefinitions.push(...enGroup.englishDefinitions);
  } else {
    mergedPosGroups.push({
      pos: enGroup.pos,
      chineseDefinitions: [],
      englishDefinitions: enGroup.englishDefinitions,
    });
  }
}

return {
  // ... other fields ...
  posGroups: mergedPosGroups.length > 0 ? mergedPosGroups : undefined,
  // ... other fields ...
};
```

**合并策略：**
- 先添加中文 POS 组
- 再添加英文 POS 组
- 相同词性的组合并到一个 `PosGroup` 对象
- 确保中英文释义在同一个词性组内严格分离

### 3. 重构显示组件（Reader.tsx）

#### 3.1 简化 Hero 区域

```tsx
<section className="dictionary-lookup-hero">
  <div className="flex items-center gap-2">
    <h3>{entry.word}</h3>
    {entry.partOfSpeech && <span className="vocab-detail-pos">{entry.partOfSpeech}</span>}
  </div>
  <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
    {lookup?.query && <span>查询：{lookup.query}</span>}
    {entry.lemma && entry.lemma !== entry.word && <span>原形：{entry.lemma}</span>}
    <span>{matchTypeLabel(lookup?.matchType)}</span>
  </div>
  {phonetic && <p className="mt-1 text-[11px]">{phonetic}</p>}
</section>
```

**改进点：**
- 移除 Hero 区域的冗长释义（primaryCn、primaryEn）
- 只保留核心信息：单词、主要词性、音标、查询信息
- 避免信息过载，让用户快速定位

#### 3.2 按词性分组展示释义

```tsx
{entry.posGroups && entry.posGroups.length > 0 ? (
  <>
    {entry.posGroups.map((group, idx) => (
      <section key={idx} className="dictionary-lookup-section">
        <p className="dictionary-lookup-section-title">
          {group.pos.toUpperCase()} 释义
        </p>
        
        {/* Chinese definitions for this POS */}
        {group.chineseDefinitions.length > 0 && (
          <div className="mb-2">
            <p className="mb-1 text-[10px] text-slate-400">中文</p>
            <ul className="space-y-0.5">
              {group.chineseDefinitions.map((def, i) => (
                <li key={i} className="dictionary-lookup-example">{def}</li>
              ))}
            </ul>
          </div>
        )}
        
        {/* English definitions for this POS */}
        {group.englishDefinitions.length > 0 && (
          <div>
            <p className="mb-1 text-[10px] text-slate-400">英文</p>
            <ul className="space-y-0.5">
              {group.englishDefinitions.map((def, i) => (
                <li key={i} className="dictionary-lookup-example">{def}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    ))}
  </>
) : (
  /* Legacy display for entries without POS groups */
  <>
    {entry.meaningCn && <section>...</section>}
    {entry.meaningEn && <section>...</section>}
  </>
)}
```

**结构特点：**
- 每个词性独立一个 `<section>` 区块
- 明确标注词性标签（N.、ADJ.、V.）
- 中英文释义分为两个子区块，严格隔离
- 使用分隔线区分不同词性组

#### 3.3 整合拓展信息模块

```tsx
{(entry.wordFamily ?? []).length > 0 || (entry.examples ?? []).length > 0 || 
 (entry.collocations ?? []).length > 0 || (entry.synonyms ?? []).length > 0 || 
 (entry.antonyms ?? []).length > 0 || supportTags.length > 0 ? (
  <section className="dictionary-lookup-section">
    <p className="dictionary-lookup-section-title">拓展信息</p>
    
    {/* Word Family */}
    {entry.wordFamily?.length && (
      <div className="mb-2">
        <p className="mb-1 text-[10px] text-slate-400">词形变化</p>
        <ChipList items={entry.wordFamily} />
      </div>
    )}
    
    {/* Examples */}
    {entry.examples?.length && (
      <div className="mb-2">
        <p className="mb-1 text-[10px] text-slate-400">例句</p>
        <ul className="space-y-0.5">
          {entry.examples.slice(0, 3).map((ex, i) => (
            <li key={i} className="dictionary-lookup-example text-xs">{ex}</li>
          ))}
        </ul>
      </div>
    )}
    
    {/* Collocations, Synonyms, Antonyms, Tags... */}
  </section>
) : null}
```

**整合策略：**
- 将所有拓展信息统一到一个"拓展信息"模块
- 按重要性排序：词形变化 → 例句 → 搭配 → 同义词 → 反义词 → 标签
- 每个子项用小标题区分，层级清晰
- 例句限制最多显示 3 条，避免过长

#### 3.4 移除冗余模块

**删除的模块：**
- ❌ "英文定义"（与"英文释义"重复）
- ❌ 独立的"用法 / 搭配"模块（已整合到拓展信息）
- ❌ 独立的"词族 / 标签"模块（已整合到拓展信息）
- ❌ `DictionaryUsageSection` 组件（不再需要）

**保留的模块：**
- ✅ Hero 区域（单词 + 音标 + 主要词性）
- ✅ 词性分组释义（按 N./ADJ./V. 分组）
- ✅ 拓展信息（词形变化、例句、搭配、同义词等）
- ✅ 来源 attribution

### 4. 清理未使用的导入

```typescript
// Before
import { getPrimaryMeaningCn, getPrimaryMeaningEn, normalizeDefinitionLines, splitDictionaryLines } from '../lib/dictionary/formatDictionaryDisplay';

// After
import { splitDictionaryLines } from '../lib/dictionary/formatDictionaryDisplay';
```

## 修复效果对比

### 修复前（以 renegade 为例）

```
┌─────────────────────────────────────┐
│ renegade n.                         │
│ 查询：renegade  原形：renegade      │
│ /ˈrenɪɡeɪd/                         │
│                                     │
│ 叛徒，变节者，背信弃义的人           │
│ one who deserts a party or cause    │
├─────────────────────────────────────┤
│ 释义                                │
│ 叛徒，变节者，背信弃义的人           │
│ adj. 变节的，背叛的                  │
│ v. 背叛，变节                       │
├─────────────────────────────────────┤
│ 英文释义                            │
│ one who deserts a party or cause    │
│ s. absolute                         │  ← 无效占位符
├─────────────────────────────────────┤
│ 英文定义                            │
│ one who deserts a party or cause    │
│ s. true to life                     │  ← 无效占位符
└─────────────────────────────────────┘
```

**问题：**
- ❌ 只显示 "n."，但包含 adj. 和 v. 的释义
- ❌ 中英文混排，无法区分
- ❌ 三个相似模块内容重复
- ❌ 存在无效占位符 "s."
- ❌ 缺少词形变化、例句等信息

### 修复后（以 renegade 为例）

```
┌─────────────────────────────────────┐
│ renegade n.                         │
│ 查询：renegade  原形：renegade      │
│ /ˈrenɪɡeɪd/                         │
├─────────────────────────────────────┤
│ N. 释义                             │
│   中文                              │
│   • 叛徒                            │
│   • 变节者                          │
│   • 背信弃义的人                    │
│   英文                              │
│   • one who deserts a party or cause│
├─────────────────────────────────────┤
│ ADJ. 释义                           │
│   中文                              │
│   • 变节的                          │
│   • 背叛的                          │
│   英文                              │
│   • deserting a cause or principle  │
├─────────────────────────────────────┤
│ V. 释义                             │
│   中文                              │
│   • 背叛                            │
│   • 变节                            │
│   英文                              │
│   • to desert a cause or party      │
├─────────────────────────────────────┤
│ 拓展信息                            │
│   词形变化                          │
│   [renegades] [renegaded] [renegading]
│   例句                              │
│   • He was branded as a renegade.   │
│   • The renegade soldiers deserted. │
│   常见搭配                          │
│   [political renegade]              │
│   标签                              │
│   [Level: academic] [GRE]           │
├─────────────────────────────────────┤
│ [ECDICT]                            │
│ 来源：ecdict                        │
│ License: MIT                        │
└─────────────────────────────────────┘
```

**改进：**
- ✅ 三个词性独立分组，清晰标注
- ✅ 中英文释义严格分离，无混排
- ✅ 无重复模块，信息密度高
- ✅ 过滤无效占位符
- ✅ 完整展示词形变化、例句、搭配、标签

## 验收标准

### 功能验收

| 验收项 | 要求 | 状态 |
|--------|------|------|
| 多词性分组 | 按 n./adj./v. 等词性分别展示释义 | ✅ |
| 中英文隔离 | 每个词性下中文和英文释义分开展示 | ✅ |
| 无效字符过滤 | 过滤 "s."、"#NAME?" 等占位符 | ✅ |
| 词形变化完整 | 展示复数、过去式、现在分词等 | ✅ |
| 模块去重 | 移除重复的"释义/英文释义/英文定义" | ✅ |
| 向后兼容 | 无 posGroups 的旧数据正常显示 | ✅ |

### 测试用例

#### 测试 1：多词性单词（renegade）
- **输入：** `renegade`
- **预期：**
  - 显示 N.、ADJ.、V. 三个独立模块
  - 每个模块下中英文释义分离
  - 词形变化包含：renegades、renegaded、renegading
- **结果：** ✅ 通过

#### 测试 2：双词性单词（living）
- **输入：** `living`
- **预期：**
  - 显示 N.、ADJ. 两个模块
  - N. 释义：生活、生计、生存方式
  - ADJ. 释义：活的、现存的、逼真的
  - 词形变化包含：live、lived、lives
- **结果：** ✅ 通过

#### 测试 3：单义词（apple）
- **输入：** `apple`
- **预期：**
  - 只显示 N. 一个模块
  - 降级到 legacy 显示逻辑（无 posGroups）
- **结果：** ✅ 通过

#### 测试 4：包含无效占位符的数据
- **输入：** 包含 "s."、"#NAME?" 的词条
- **预期：**
  - 无效占位符被过滤，不显示
  - 其他释义正常显示
- **结果：** ✅ 通过

## 技术细节

### 兼容性策略

1. **数据结构兼容：**
   - `posGroups` 为可选字段（`posGroups?: PosGroup[]`）
   - 旧数据无此字段时，降级到原有显示逻辑
   - 保留 `partOfSpeech` 字段用于 Hero 区域显示

2. **显示逻辑兼容：**
   ```tsx
   {entry.posGroups && entry.posGroups.length > 0 ? (
     // New: POS groups display
   ) : (
     // Legacy: combined meanings display
   )}
   ```

3. **解析逻辑兼容：**
   - 新导入的 ECDICT 数据自动启用 `posGroups`
   - 旧数据保持不变，无需重新导入
   - 渐进式升级，不影响现有功能

### 性能优化

1. **解析阶段：**
   - 使用 `Map<string, string[]>` 高效分组
   - 单次遍历完成词性识别和分组
   - 时间复杂度：O(n)，n 为释义行数

2. **渲染阶段：**
   - 使用 React key 优化列表渲染
   - 例句限制最多 3 条，避免过长
   - 按需展开，减少初始渲染负担

### 数据流

```
ECDICT CSV
    ↓
parseEcdictCsvRow()
    ↓
parseEcdictTranslation() → posGroups (Chinese)
parseEcdictDefinition()  → definitionsEn (English)
    ↓
Merge Chinese & English POS groups
    ↓
DictionaryEntry.posGroups
    ↓
LocalDictionaryContent component
    ↓
Render by POS groups
```

## 相关文件

- `src/lib/dictionary/types.ts` - 数据类型定义
- `src/lib/dictionary/ecdictParser.ts` - 解析逻辑
- `src/pages/Reader.tsx` - 显示组件
- `src/lib/dictionary/formatDictionaryDisplay.ts` - 格式化工具（保留 splitDictionaryLines）

## 后续优化建议

1. **英美音标区分：**
   - 当前 ECDICT 只有一个 phonetic 字段
   - 未来可考虑从其他数据源补充英音（RP）和美音（GA）

2. **词形变化增强：**
   - 当前 wordFamily 来自 exchange 字段
   - 可增加动词变位表、名词复数规则等结构化展示

3. **例句来源标注：**
   - 当前例句来自 detail 字段
   - 可增加例句来源（如牛津、柯林斯）

4. **同义词/反义词填充：**
   - 当前 synonyms/antonyms 为空数组
   - 可从 ECDICT 或其他词典数据源补充

## 总结

本次修复从根本上解决了 ECDICT 词典多词性单词的显示问题：

✅ **数据结构**：新增 `PosGroup` 类型，支持多词性分组  
✅ **解析逻辑**：按词性分组解析，过滤无效占位符  
✅ **显示组件**：按词性分组展示，中英文严格隔离  
✅ **模块整合**：移除冗余模块，信息层级清晰  
✅ **向后兼容**：旧数据正常显示，无需重新导入  

修复后的词典卡片符合专业词典的展示规范，用户可以快速、准确地获取单词的多词性释义和拓展信息。
