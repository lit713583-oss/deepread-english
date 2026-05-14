import { mapTitleToCanonical } from './analysisFormatter';

export type AnalysisViewSection = {
  key: string;
  index: number;
  title: string;
  content: string;
};

export type AnalysisModuleGroupId =
  | 'original'
  | 'core'
  | 'structure'
  | 'exam'
  | 'transfer'
  | 'practice'
  | 'other';

export type AnalysisModuleView = {
  id: AnalysisModuleGroupId;
  label: string;
  subsections: AnalysisViewSection[];
  firstIndex: number;
};

const GROUP_LABEL: Record<AnalysisModuleGroupId, string> = {
  original: '原句',
  core: '核心理解',
  structure: '结构分析',
  exam: '应试与阅读',
  transfer: '写作迁移',
  practice: '仿写与练习',
  other: '其他',
};

function stripNumberedPrefix(title: string): string {
  return title.replace(/^\d+[.)、．]\s*/, '').trim();
}

function classifyCanonicalToGroup(canonical: string): AnalysisModuleGroupId {
  if (canonical === '原句') {
    return 'original';
  }
  if (canonical === '精准语境翻译' || canonical === '句子核心意思' || canonical === '精读笔记') {
    return 'core';
  }
  if (
    canonical === '句子主干' ||
    canonical === '细节拆解与语法分析' ||
    canonical === '长难句分层' ||
    canonical === '语法结构剖析' ||
    canonical === '逻辑关系' ||
    canonical === '关键词与短语精讲' ||
    canonical === '简化英文' ||
    canonical === '阅读方法提示'
  ) {
    return 'structure';
  }
  if (canonical === '雅思阅读重点' || canonical === '同义替换' || canonical === '考试同义替换与定位') {
    return 'exam';
  }
  if (
    canonical === '可积累表达' ||
    canonical === '写作可迁移表达' ||
    canonical === '句式模板' ||
    canonical === '雅思写作仿写示范'
  ) {
    return 'transfer';
  }
  if (canonical === '轮到你仿写') {
    return 'practice';
  }
  return 'other';
}

/**
 * 将平铺的 ## section 按学习语义归并为一级模块，顺序为「各模块首次出现」的文档序；模块内小节保持原顺序。
 */
export function groupAnalysisViewSections(sections: AnalysisViewSection[]): AnalysisModuleView[] {
  const buckets = new Map<AnalysisModuleGroupId, { subsections: AnalysisViewSection[]; first: number }>();

  sections.forEach((sec, docIndex) => {
    const stripped = stripNumberedPrefix(sec.title);
    const canonical = mapTitleToCanonical(stripped);
    const gid = classifyCanonicalToGroup(canonical);
    const existing = buckets.get(gid);
    if (!existing) {
      buckets.set(gid, { subsections: [sec], first: docIndex });
    } else {
      existing.subsections.push(sec);
    }
  });

  return [...buckets.entries()]
    .sort((a, b) => a[1].first - b[1].first)
    .map(([id, data]) => ({
      id,
      label: GROUP_LABEL[id],
      subsections: data.subsections,
      firstIndex: data.first,
    }));
}
