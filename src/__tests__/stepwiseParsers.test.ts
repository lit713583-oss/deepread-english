import { describe, expect, it } from 'vitest';
import {
  classifyStepwiseSection,
  parseStepwiseCoreMeaning,
  parseStepwiseDetailBreakdown,
  parseStepwiseIeltsReading,
  parseStepwiseSynonymCards,
} from '../lib/stepwiseParsers';
import { parseSenseGroupsFromRaw } from '../lib/ai';

// ── classifyStepwiseSection ──

describe('classifyStepwiseSection', () => {
  it('classifies sense groups', () => {
    expect(classifyStepwiseSection('意群拆分')).toBe('senseGroups');
    expect(classifyStepwiseSection('1. 意群拆分')).toBe('senseGroups');
  });

  it('classifies core meaning', () => {
    expect(classifyStepwiseSection('句子核心意思')).toBe('coreMeaning');
    expect(classifyStepwiseSection('核心意思')).toBe('coreMeaning');
    expect(classifyStepwiseSection('核心理解')).toBe('coreMeaning');
  });

  it('classifies grammar breakdown', () => {
    expect(classifyStepwiseSection('细节拆解与语法分析')).toBe('grammarBreakdown');
    expect(classifyStepwiseSection('3. 细节拆解与语法分析')).toBe('grammarBreakdown');
    expect(classifyStepwiseSection('语法拆解')).toBe('grammarBreakdown');
  });

  it('classifies IELTS reading focus', () => {
    expect(classifyStepwiseSection('雅思阅读重点')).toBe('ieltsReadingFocus');
    expect(classifyStepwiseSection('1. 雅思阅读重点')).toBe('ieltsReadingFocus');
  });

  it('classifies synonym replacements', () => {
    expect(classifyStepwiseSection('同义替换')).toBe('synonymReplacements');
    expect(classifyStepwiseSection('2. 同义替换')).toBe('synonymReplacements');
  });

  it('classifies writing transfer', () => {
    expect(classifyStepwiseSection('写作可迁移表达')).toBe('writingTransfer');
    expect(classifyStepwiseSection('可迁移表达')).toBe('writingTransfer');
  });

  it('classifies sentence templates', () => {
    expect(classifyStepwiseSection('句式模板')).toBe('sentenceTemplates');
  });

  it('classifies writing demonstrations', () => {
    expect(classifyStepwiseSection('雅思写作仿写示范')).toBe('writingDemonstrations');
    expect(classifyStepwiseSection('仿写示范')).toBe('writingDemonstrations');
  });

  it('classifies practice task', () => {
    expect(classifyStepwiseSection('轮到你仿写')).toBe('practiceTask');
    expect(classifyStepwiseSection('仿写练习')).toBe('practiceTask');
  });

  it('returns null for unknown titles', () => {
    expect(classifyStepwiseSection('词汇表')).toBeNull();
    expect(classifyStepwiseSection('原文')).toBeNull();
    expect(classifyStepwiseSection('')).toBeNull();
  });
});

// ── parseStepwiseCoreMeaning ──

describe('parseStepwiseCoreMeaning', () => {
  it('parses full core meaning with logic relation', () => {
    const input = `这句的核心意思是，尽管女性在职场中取得了进步，但性别薪酬差距依然存在。逻辑关系是对比和转折。在阅读时需要理解让步语气如何服务于主句论点。`;
    const result = parseStepwiseCoreMeaning(input);
    expect(result).not.toBeNull();
    expect(result!.mainSummary).toContain('核心意思');
    expect(result!.logicRelation).toContain('对比');
    expect(result!.fullExplanation).toBeTruthy();
  });

  it('parses when only main summary present', () => {
    const result = parseStepwiseCoreMeaning('这句话说明了阅读策略在雅思考试中的重要性。');
    expect(result).not.toBeNull();
    expect(result!.mainSummary).toBeTruthy();
    expect(result!.logicRelation).toBe('');
  });

  it('extracts logic relation from label format', () => {
    const input = `核心内容是关于环境保护的讨论。\n逻辑关系：递进和举例。\n进一步解释了这个概念在全文中的位置。`;
    const result = parseStepwiseCoreMeaning(input);
    expect(result).not.toBeNull();
    expect(result!.logicRelation).toContain('递进');
  });

  it('does not expose a full explanation when it only repeats the visible summary', () => {
    const input = `**核心意思**：这句话说明主动回忆信息能够带来更强的学习效果。

**逻辑关系**：结果，说明前面提到的行为导致学习效果。

**完整解释**：这句话说明主动回忆信息能够带来更强的学习效果。`;
    const result = parseStepwiseCoreMeaning(input);
    expect(result).not.toBeNull();
    expect(result!.mainSummary).toContain('主动回忆信息');
    expect(result!.logicRelation).toContain('结果');
    expect(result!.fullExplanation).toBe('');
  });

  it('returns null for empty input', () => {
    expect(parseStepwiseCoreMeaning('')).toBeNull();
    expect(parseStepwiseCoreMeaning('   \n  ')).toBeNull();
  });
});

// ── parseStepwiseDetailBreakdown ──

describe('parseStepwiseDetailBreakdown', () => {
  it('parses multiple sub-categories', () => {
    const input = `**关键词组**：retrieve information 检索信息

**语法结构**：how引导的宾语从句，主句为现在时

**修饰关系**：from memory 作状语修饰 retrieve

**指代关系**：it 指代前文的 information

**逻辑关系**：因果逻辑，because从句解释原因

**容易误读点**：retrieve 不要理解为"恢复"

**阅读处理建议**：先抓主句再处理从句`;
    const result = parseStepwiseDetailBreakdown(input);
    expect(result).not.toBeNull();
    expect(result!.length).toBeGreaterThanOrEqual(2);
    const categories = result!.map((s) => s.category);
    expect(categories).toContain('关键词组');
    expect(categories).toContain('语法结构');
  });

  it('returns null for fewer than 2 sub-categories', () => {
    const input = `**关键词组**：只有一个类别的分析。`;
    const result = parseStepwiseDetailBreakdown(input);
    expect(result).toBeNull();
  });

  it('each sub has colorClass', () => {
    const input = `**关键词组**：test content

**语法结构**：test grammar content`;
    const result = parseStepwiseDetailBreakdown(input);
    expect(result).not.toBeNull();
    for (const sub of result!) {
      expect(sub.colorClass).toBeTruthy();
      expect(sub.category).toBeTruthy();
      expect(sub.content).toBeTruthy();
    }
  });

  it('returns null for empty input', () => {
    expect(parseStepwiseDetailBreakdown('')).toBeNull();
  });
});

// ── parseStepwiseIeltsReading ──

describe('parseStepwiseIeltsReading', () => {
  it('parses all IELTS reading fields', () => {
    const input = `**定位词**：gender pay gap, women, workplace

**可能同义替换**：earnings difference, wage disparity

**容易误读点**：progress不表示问题已解决

**可能对应题型**：True/False/Not Given, Summary Completion

**判断陷阱**：原文是"进步"但结论是"仍存在"，容易误判为False

**出题人可能怎么考**：将句子的让步关系改为选择题的迷惑选项`;
    const result = parseStepwiseIeltsReading(input);
    expect(result).not.toBeNull();
    expect(result!.positioningWords).toBeTruthy();
    expect(result!.synonymHints).toBeTruthy();
    expect(result!.easyMistakes).toBeTruthy();
    expect(result!.questionTypes).toBeTruthy();
    expect(result!.traps).toBeTruthy();
    expect(result!.examinerApproach).toBeTruthy();
  });

  it('parses partial fields', () => {
    const input = `**定位词**：climate change

**可能同义替换**：global warming`;
    const result = parseStepwiseIeltsReading(input);
    expect(result).not.toBeNull();
    expect(result!.positioningWords).toBeTruthy();
    expect(result!.synonymHints).toBeTruthy();
    expect(result!.traps).toBe('');
  });

  it('returns null for empty input', () => {
    expect(parseStepwiseIeltsReading('')).toBeNull();
  });
});

// ── parseStepwiseSynonymCards ──

describe('parseStepwiseSynonymCards', () => {
  it('parses markdown table rows', () => {
    const input = `| 原文表达 | 可能替换 | 中文含义 | 雅思作用 | 是否高频 |
| --- | --- | --- | --- | --- |
| retrieve information | recall data | 检索信息 | 阅读题同义替换 | 是 |
| from memory | from recollection | 从记忆中 | 听力题同义替换 | 否 |`;
    const result = parseStepwiseSynonymCards(input);
    expect(result).not.toBeNull();
    expect(result!.length).toBe(2);
    expect(result![0]!.original).toBe('retrieve information');
    expect(result![0]!.replacement).toBe('recall data');
    expect(result![0]!.meaningCn).toBe('检索信息');
    expect(result![0]!.highFreq).toBe(true);
    expect(result![1]!.highFreq).toBe(false);
  });

  it('skips header row', () => {
    const input = `| 原文表达 | 可能替换 | 中文含义 | 雅思作用 | 是否高频 |
| --- | --- | --- | --- | --- |
| take part in | participate | 参加 | 阅读题 | 是 |`;
    const result = parseStepwiseSynonymCards(input);
    expect(result).not.toBeNull();
    expect(result!.length).toBe(1);
  });

  it('returns null for empty input', () => {
    expect(parseStepwiseSynonymCards('')).toBeNull();
  });

  it('returns null for non-table content', () => {
    expect(parseStepwiseSynonymCards('这是普通的文本，不是表格。')).toBeNull();
  });
});

// ── parseSenseGroupsFromRaw: section leak prevention ──

describe('parseSenseGroupsFromRaw', () => {
  it('parses sense groups and stops at next ## heading', () => {
    const input = `**英文片段**：The testing effect is a psychological phenomenon.

**中文意思**：测试效应是一种心理现象。

**功能**：提出核心概念

**阅读提示**：注意"testing effect"是专业术语

**逻辑关系**：因果关系，说明测试行为导致的学习效果

## 2. 句子核心意思

这句话的核心意思是：主动从记忆中检索信息能够带来更强大的学习效果。

## 3. 细节拆解与语法分析

**关键词组**：testing effect 测试效应`;
    const result = parseSenseGroupsFromRaw(input);
    expect(result).toBeTruthy();
    expect(result.length).toBe(1);
    // Logic relation must NOT contain section heading
    const g = result[0]!;
    expect(g.logicRelation).not.toMatch(/##/);
    expect(g.logicRelation).not.toMatch(/句子核心意思/);
    expect(g.logicRelation).not.toMatch(/细节拆解/);
    expect(g.logicRelation).toContain('因果关系');
    // Chinese meaning must be clean
    expect(g.chineseMeaning).not.toMatch(/##/);
    expect(g.chineseMeaning).not.toMatch(/句子核心意思/);
  });

  it('parses multiple sense groups without section leak', () => {
    const input = `**英文片段**：Retrieval practice enhances long-term memory.

**中文意思**：检索练习增强长期记忆。

**逻辑关系**：结果，说明前面提到的行为导致的学习效果

**英文片段**：This occurs because recall strengthens neural pathways.

**中文意思**：这是因为回忆会加强神经通路。

**逻辑关系**：原因，解释了为什么测试效应有效

## 2. 句子核心意思

这句话的核心意思是：反复回忆信息比反复阅读信息更有利于记忆保持。

**关键词组**：retrieval practice 检索练习`;
    const result = parseSenseGroupsFromRaw(input);
    expect(result).toBeTruthy();
    expect(result.length).toBe(2);
    // Both groups must be clean
    for (const g of result) {
      expect(g.logicRelation).not.toMatch(/##/);
      expect(g.logicRelation).not.toMatch(/句子核心意思/);
      expect(g.chineseMeaning).not.toMatch(/##/);
      expect(g.readingTip).not.toMatch(/##/);
    }
    expect(result[1]!.logicRelation).toContain('原因');
    // The ## section heading and subsequent content must not leak into any field
    expect(result[1]!.logicRelation).not.toMatch(/##/);
    expect(result[1]!.logicRelation).not.toMatch(/检索练习/);
  });

  it('parses inline ## heading that follows field content', () => {
    // Worst case: ## heading on same line as field content (no newline before ##)
    const input = `**英文片段**：Spaced repetition improves retention.

**中文意思**：间隔重复提高记忆保持。

**逻辑关系**：递进关系，进一步强化学习效果 ## 3. 细节拆解与语法分析`;
    const result = parseSenseGroupsFromRaw(input);
    expect(result).toBeTruthy();
    expect(result.length).toBe(1);
    expect(result[0]!.logicRelation).not.toMatch(/##/);
    expect(result[0]!.logicRelation).not.toMatch(/细节拆解/);
    expect(result[0]!.logicRelation).toContain('递进关系');
  });

  it('keeps logic relation clean when following sections are glued to the same line', () => {
    const input = `**英文片段**：Retrieval practice improves learning.

**中文意思**：检索练习提升学习效果。

**功能**：说明结果

**逻辑关系**：结果，说明前面提到的行为导致的学习效果 ## 2. 句子核心意思 这句话的核心意思是主动回忆更有效。 ## 3. 细节拆解与语法分析 **关键词组**：retrieval practice`;
    const result = parseSenseGroupsFromRaw(input);
    expect(result).toHaveLength(1);
    expect(result[0]!.logicRelation).toBe('结果，说明前面提到的行为导致的学习效果');
    expect(result[0]!.logicRelation).not.toMatch(/句子核心意思|细节拆解|##/);
  });

  it('handles empty input gracefully', () => {
    expect(parseSenseGroupsFromRaw('')).toEqual([]);
  });
});
