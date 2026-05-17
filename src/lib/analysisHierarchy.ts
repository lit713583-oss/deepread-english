import { mapTitleToCanonical, stripHeadingDecorations } from './analysisFormatter';

export type AnalysisViewSection = {
  key: string;
  index: number;
  title: string;
  content: string;
};

/** 中文精读讲义一级模块（顺序由各模块在文中首次出现决定） */
export type AnalysisModuleGroupId =
  | 'original'
  | 'core_understanding'
  | 'detail_breakdown'
  | 'ielts_reading'
  | 'writing_migration'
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
  core_understanding: '核心理解',
  detail_breakdown: '细节拆解',
  ielts_reading: '雅思阅读',
  writing_migration: '写作迁移',
  practice: '轮到你仿写',
  other: '其他',
};

function stripNumberedPrefix(title: string): string {
  return title.replace(/^\d+[.)、．]\s*/, '').trim();
}

/**
 * 将 canonical 标题归入讲义一级模块（与常见【1. 句子主干】…【9. 轮到你仿写】结构一致）。
 * 未命中专用讲义的章节进入「其他」，不丢内容、不改变相对顺序。
 */
function classifyCanonicalToGroup(canonical: string): AnalysisModuleGroupId {
  if (canonical === '原句') {
    return 'other';
  }
  if (canonical === '句子主干' || canonical === '精准语境翻译') {
    return 'core_understanding';
  }
  if (
    canonical === '句子核心意思' ||
    canonical === '细节拆解与语法分析' ||
    canonical === '语法结构剖析' ||
    canonical === '长难句分层' ||
    canonical === '意群拆分' ||
    canonical === '逻辑关系' ||
    canonical === '关键词与短语精讲' ||
    canonical === '简化英文' ||
    canonical === '阅读方法提示'
  ) {
    return 'detail_breakdown';
  }
  if (
    canonical === '雅思阅读重点' ||
    canonical === '同义替换' ||
    canonical === '考试同义替换与定位' ||
    canonical === '容易误读' ||
    canonical === '题型风险'
  ) {
    return 'ielts_reading';
  }
  if (
    canonical === '写作可迁移表达' ||
    canonical === '句式模板' ||
    canonical === '雅思写作仿写示范' ||
    canonical === '可积累表达'
  ) {
    return 'writing_migration';
  }
  if (canonical === '轮到你仿写') {
    return 'practice';
  }
  return 'other';
}

/**
 * 将平铺的 ## section 按讲义语义归并为一级模块，顺序为「各模块首次出现」的文档序；模块内小节保持原顺序。
 */
export function groupAnalysisViewSections(sections: AnalysisViewSection[]): AnalysisModuleView[] {
  const buckets = new Map<AnalysisModuleGroupId, { subsections: AnalysisViewSection[]; first: number }>();

  sections.forEach((sec, docIndex) => {
    const stripped = stripNumberedPrefix(stripHeadingDecorations(sec.title));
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
