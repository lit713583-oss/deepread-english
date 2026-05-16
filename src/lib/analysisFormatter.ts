import type { AnalysisPurpose, CloseReadingMode } from '../types';

/** --- Types --- */

export type FormatterBlock =
  | { type: 'heading'; rawLine: string }
  | { type: 'paragraph'; lines: string[] }
  | { type: 'list'; lines: string[] }
  | { type: 'table'; lines: string[] }
  | { type: 'code'; lines: string[] };

export type FormatterSection = {
  originalTitle: string;
  normalizedTitle: string;
  canonicalKey: string;
  originalIndex: number;
  content: string;
  /** For output: preserve user's numbering in heading when present */
  displayHeading: string;
};

/** --- 1. normalizeInput --- */

export function normalizeInput(text: string): string {
  const unified = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return unified.replace(/^\uFEFF/, '').replace(/\n+$/g, '\n').replace(/^\n+/, '');
}

/** --- Title mapping (canonical labels) --- */

const CANONICAL_ORIGINAL = '原句';

const TITLE_SYNONYM_ENTRIES: Array<{ pattern: RegExp; canonical: string }> = [
  { pattern: /^(原句|待解析文本|original\s*sentence)$/i, canonical: CANONICAL_ORIGINAL },
  { pattern: /^(精准语境翻译|翻译解析|语境翻译|翻译|直译|意译|translation)$/i, canonical: '精准语境翻译' },
  { pattern: /^(句子主干|句子结构|核心结构|主谓宾|主干)$/i, canonical: '句子主干' },
  { pattern: /^(句子核心意思|句子大意|核心意思|主要意思|句子意思)$/i, canonical: '句子核心意思' },
  {
    pattern: /^(细节拆解与语法分析|细节拆解|语法分析|语法结构|语法结构剖析|长难句分析|长难句拆解)$/i,
    canonical: '细节拆解与语法分析',
  },
  { pattern: /^(雅思阅读重点|阅读重点|考试重点|出题点|阅读应试点|ielts\s*reading)$/i, canonical: '雅思阅读重点' },
  {
    pattern: /^(同义替换|定位替换|替换表达|paraphrase|synonymous\s*replacement)$/i,
    canonical: '同义替换',
  },
  {
    pattern: /^(写作可迁移表达|可积累表达|表达积累|写作表达|writing\s*transfer)$/i,
    canonical: '写作可迁移表达',
  },
  { pattern: /^(句式模板|模板句|句型模板|sentence\s*pattern)$/i, canonical: '句式模板' },
  {
    pattern: /^(雅思写作仿写示范|仿写示范|写作仿写|imitation\s*examples)$/i,
    canonical: '雅思写作仿写示范',
  },
  { pattern: /^(轮到你仿写|练习|输出练习|你来写|practice)$/i, canonical: '轮到你仿写' },
  { pattern: /^(长难句分层|分层)$/i, canonical: '长难句分层' },
  { pattern: /^(语法结构剖析|语法结构|语法)$/i, canonical: '语法结构剖析' },
  { pattern: /^(逻辑关系|句间逻辑|logical\s*relation)$/i, canonical: '逻辑关系' },
  { pattern: /^(关键词与短语精讲|核心词汇|词汇解析|vocabulary)$/i, canonical: '关键词与短语精讲' },
  { pattern: /^(简化英文|简化句)$/i, canonical: '简化英文' },
  { pattern: /^(阅读方法提示|阅读方法|方法提示)$/i, canonical: '阅读方法提示' },
  { pattern: /^(考试同义替换与定位|考试定位)$/i, canonical: '考试同义替换与定位' },
  { pattern: /^(容易误读|易误读|misread)$/i, canonical: '容易误读' },
  { pattern: /^(题型风险|题型陷阱|题型易错)$/i, canonical: '题型风险' },
];

export function stripHeadingDecorations(s: string): string {
  return s
    .replace(/^#+\s*/, '')
    .replace(/^\*\*(.+)\*\*$/, '$1')
    .replace(/^【(.+)】$/, '$1')
    .trim();
}

export function mapTitleToCanonical(rawInner: string): string {
  let t = stripHeadingDecorations(rawInner).trim();
  if (!t) {
    return rawInner.trim();
  }
  t = t.replace(/^\d+[.)、．]\s+/, '').trim();
  t = t.replace(/^[（(]?[一二三四五六七八九十百千]+[）)、.．]\s*/, '').trim();
  const hit = TITLE_SYNONYM_ENTRIES.find((e) => e.pattern.test(t));
  return hit ? hit.canonical : t;
}

/** --- 3. detectHeading --- */

export type HeadingDetectResult = {
  rawLine: string;
  inner: string;
  displayInner: string;
};

export function detectHeading(line: string): HeadingDetectResult | null {
  const trimmed = line.trim();
  if (!trimmed) {
    return null;
  }

  if (/^[-*+]\s+/.test(trimmed) || /^\|/.test(trimmed)) {
    return null;
  }

  const md = trimmed.match(/^(#{1,3})\s+(.+)$/);
  if (md) {
    return { rawLine: line, inner: md[2].trim(), displayInner: md[2].trim() };
  }

  const bracket = trimmed.match(/^【(.+)】$/);
  if (bracket) {
    return { rawLine: line, inner: bracket[1].trim(), displayInner: bracket[1].trim() };
  }

  const bold = trimmed.match(/^\*\*(.+?)\*\*[:：]?\s*$/);
  if (bold) {
    return { rawLine: line, inner: bold[1].trim(), displayInner: bold[1].trim() };
  }

  const cnNum = trimmed.match(/^([（(]?[一二三四五六七八九十百千]+[）)、.．\s]+)(.+)$/);
  if (cnNum && cnNum[2].trim().length >= 2) {
    return { rawLine: line, inner: cnNum[2].trim(), displayInner: `${cnNum[1].replace(/[.\s]+$/, '')}${cnNum[1].endsWith('、') || cnNum[1].endsWith('。') ? '' : ' '}${cnNum[2].trim()}`.trim() };
  }

  const digit = trimmed.match(/^(\d+)[.)、．]\s*(.+)$/);
  if (digit && digit[2].trim().length >= 2) {
    return { rawLine: line, inner: digit[2].trim(), displayInner: `${digit[1]}. ${digit[2].trim()}` };
  }

  const digitCn = trimmed.match(/^(\d+)、\s*(.+)$/);
  if (digitCn && digitCn[2].trim().length >= 2) {
    return { rawLine: line, inner: digitCn[2].trim(), displayInner: `${digitCn[1]}、${digitCn[2].trim()}` };
  }

  const parenCn = trimmed.match(/^[（(]([一二三四五六七八九十]+)[）)]\s*(.+)$/);
  if (parenCn && parenCn[2].trim().length >= 2) {
    return { rawLine: line, inner: parenCn[2].trim(), displayInner: `（${parenCn[1]}）${parenCn[2].trim()}` };
  }

  const colon = trimmed.match(/^(.{2,48})[:：]\s*$/);
  if (colon && !/^https?:/i.test(trimmed)) {
    return { rawLine: line, inner: colon[1].trim(), displayInner: colon[1].trim() };
  }

  if (trimmed.length >= 2 && trimmed.length <= 18 && !/[。！？；]$/.test(trimmed) && !trimmed.includes('，')) {
    return { rawLine: line, inner: trimmed, displayInner: trimmed };
  }

  return null;
}

function isTableLine(line: string): boolean {
  const t = line.trim();
  return t.startsWith('|') && t.includes('|', 1);
}

function isListLine(line: string): boolean {
  const t = line.trim();
  return /^[-*+]\s+/.test(t) || /^\d+[.)]\s+/.test(t) || /^[一二三四五六七八九十]+[、.)]\s+/.test(t);
}

/** 讲义式 `1. 句子主干` 应与 bullet 列表区分：优先识别为标题 */
function isLikelySectionHeadingLine(line: string): boolean {
  const d = detectHeading(line);
  if (!d) {
    return false;
  }
  const t = line.trim();
  if (/^【.+】$/.test(t)) {
    return true;
  }
  if (/^#{1,3}\s/.test(t)) {
    return true;
  }
  if (/^\*\*.+\*\*[:：]?\s*$/.test(t)) {
    return true;
  }
  if (/^[（(]?[一二三四五六七八九十百千]+[）)、.．]/.test(t)) {
    return true;
  }
  const stripped = stripHeadingDecorations(d.inner);
  if (mapTitleToCanonical(stripped) !== stripped) {
    return true;
  }
  if (/^\d+[.)、．]\s+/.test(t) && stripped.length < 44 && !stripped.includes('，')) {
    return true;
  }
  if (/[:：]\s*$/.test(t) && t.length <= 48) {
    return true;
  }
  return stripped.length > 0 && stripped.length <= 18;
}

function isFenceStart(line: string): boolean {
  return line.trim().startsWith('```');
}

/** --- 2. detectBlocks --- */

export function detectBlocks(text: string): FormatterBlock[] {
  const lines = text.split('\n');
  const blocks: FormatterBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      if (blocks.length === 0 || blocks[blocks.length - 1].type !== 'paragraph') {
        blocks.push({ type: 'paragraph', lines: [line] });
      } else {
        (blocks[blocks.length - 1] as { type: 'paragraph'; lines: string[] }).lines.push(line);
      }
      i += 1;
      continue;
    }

    if (isFenceStart(line)) {
      const chunk: string[] = [line];
      i += 1;
      while (i < lines.length && !isFenceStart(lines[i]!)) {
        chunk.push(lines[i]!);
        i += 1;
      }
      if (i < lines.length) {
        chunk.push(lines[i]!);
        i += 1;
      }
      blocks.push({ type: 'code', lines: chunk });
      continue;
    }

    if (isTableLine(line)) {
      const chunk: string[] = [];
      while (i < lines.length && isTableLine(lines[i]!)) {
        chunk.push(lines[i]!);
        i += 1;
      }
      blocks.push({ type: 'table', lines: chunk });
      continue;
    }

    if (isLikelySectionHeadingLine(line)) {
      blocks.push({ type: 'heading', rawLine: line });
      i += 1;
      continue;
    }

    if (isListLine(line)) {
      const chunk: string[] = [];
      while (i < lines.length && (isListLine(lines[i]!) || (lines[i]!.trim() !== '' && /^ {2,4}\S/.test(lines[i]!)))) {
        chunk.push(lines[i]!);
        i += 1;
      }
      blocks.push({ type: 'list', lines: chunk });
      continue;
    }

    const para: string[] = [line];
    i += 1;
    while (i < lines.length) {
      const next = lines[i]!;
      const nt = next.trim();
      if (!nt) {
        para.push(next);
        i += 1;
        continue;
      }
      if (isFenceStart(next) || isTableLine(next) || isListLine(next)) {
        break;
      }
      if (isLikelySectionHeadingLine(next)) {
        break;
      }
      para.push(next);
      i += 1;
    }
    blocks.push({ type: 'paragraph', lines: para });
  }

  return blocks;
}

function blockToString(block: FormatterBlock): string {
  switch (block.type) {
    case 'heading':
      return block.rawLine;
    case 'code':
    case 'table':
    case 'list':
    case 'paragraph':
      return block.lines.join('\n');
    default:
      return '';
  }
}

/** --- 4. createSections --- */

export function createSections(blocks: FormatterBlock[]): FormatterSection[] {
  const sections: FormatterSection[] = [];
  let pendingPreface: FormatterBlock[] = [];
  let sectionIndex = 0;

  const flushPrefaceAsNote = () => {
    if (pendingPreface.length === 0) {
      return;
    }
    const content = pendingPreface.map(blockToString).join('\n\n').trimEnd();
    pendingPreface = [];
    if (!content.trim()) {
      return;
    }
    sectionIndex += 1;
    sections.push({
      originalTitle: '精读笔记',
      normalizedTitle: '精读笔记',
      canonicalKey: '__preface__',
      originalIndex: sectionIndex,
      content,
      displayHeading: '精读笔记',
    });
  };

  let current: FormatterSection | null = null;

  const pushContent = (chunk: string) => {
    if (!current) {
      pendingPreface.push({ type: 'paragraph', lines: chunk.split('\n') });
      return;
    }
    current.content = current.content ? `${current.content}\n\n${chunk}` : chunk;
  };

  for (const block of blocks) {
    if (block.type === 'heading') {
      const det = detectHeading(block.rawLine);
      if (!det) {
        pushContent(block.rawLine);
        continue;
      }
      flushPrefaceAsNote();
      const canonicalKey = mapTitleToCanonical(det.inner);
      const normalizedTitle = canonicalKey;
      sectionIndex += 1;
      current = {
        originalTitle: det.inner,
        normalizedTitle,
        canonicalKey,
        originalIndex: sectionIndex,
        content: '',
        displayHeading: buildDisplayHeading(det.displayInner, normalizedTitle),
      };
      sections.push(current);
      continue;
    }

    const piece = blockToString(block);
    if (!current) {
      pendingPreface.push(block);
    } else {
      pushContent(piece);
    }
  }

  flushPrefaceAsNote();

  if (sections.length === 0) {
    const all = blocks.map(blockToString).join('\n\n').trimEnd();
    if (!all.trim()) {
      return [];
    }
    return [
      {
        originalTitle: '精读笔记',
        normalizedTitle: '精读笔记',
        canonicalKey: '__single__',
        originalIndex: 1,
        content: all,
        displayHeading: '精读笔记',
      },
    ];
  }

  return sections.sort((a, b) => a.originalIndex - b.originalIndex);
}

function buildDisplayHeading(displayInner: string, canonical: string): string {
  const stripped = stripHeadingDecorations(displayInner);
  const num = stripped.match(/^(\d+)[.)、．]\s*(.+)$/);
  if (num) {
    return `${num[1]}. ${num[2].trim()}`;
  }
  if (canonical === CANONICAL_ORIGINAL) {
    return CANONICAL_ORIGINAL;
  }
  return canonical === stripped ? canonical : stripped;
}

/** --- 5. outputFormattedMarkdown --- */

export function outputFormattedMarkdown(sections: FormatterSection[]): string {
  if (sections.length === 0) {
    return '';
  }

  let autoNum = 0;
  const parts: string[] = [];

  for (const sec of sections.sort((a, b) => a.originalIndex - b.originalIndex)) {
    const isOriginal = sec.canonicalKey === CANONICAL_ORIGINAL || sec.normalizedTitle === CANONICAL_ORIGINAL;
    let headingLine: string;
    if (sec.canonicalKey === '__preface__' || sec.canonicalKey === '__single__') {
      headingLine = '## 精读笔记';
    } else if (isOriginal) {
      headingLine = '## 原句';
    } else {
      const hasUserNumber = /^\d+[.)、．]/.test(sec.displayHeading.trim());
      if (hasUserNumber) {
        headingLine = `## ${sec.displayHeading.trim()}`;
      } else {
        autoNum += 1;
        headingLine = `## ${autoNum}. ${sec.displayHeading.trim()}`;
      }
    }
    const body = beautifySubheadingsInContent(sec.content.trimEnd());
    parts.push(body ? `${headingLine}\n${body}` : headingLine);
  }

  return parts.join('\n\n');
}

/** Promote standalone **标题：** lines to ### headings without removing originals' meaning */
/** Wrap Chinese grammar term labels in ** markers so they render as bold. */
function boldGrammarTerms(text: string): string {
  const terms = [
    '从句\\d*', '主句', '非谓语结构', '介词短语', '修饰成分', '指代关系',
    '逻辑关系', '重要语法点', '段落功能', '核心意思', '主旨信息', '细节信息',
    '主题句', '核心观点', '支撑信息', '结论', '定位词', '同义替换',
    '表达功能', '适合\\s*Task\\s*\\d*', '适合话题', '表达',
    '主语', '谓语', '宾语', '表语', '补语', '定语', '状语', '同位语',
    '完整主干', '句子主干',
  ];
  const re = new RegExp(`(^|[\\n；;，,。．])(${terms.join('|')})(\\s*[:：])`, 'gm');
  return text.replace(re, (_full, prefix, term, colon) => {
    return `${prefix}**${term}**${colon}`;
  });
}

export function beautifySubheadingsInContent(content: string): string {
  if (!content.trim()) {
    return content;
  }
  const result = content
    .split('\n')
    .map((line) => {
      const t = line.trim();
      const m = t.match(/^\*\*(.+?)\*\*[:：]?\s*$/);
      if (m) {
        const inner = m[1].trim();
        if (inner.length > 0 && inner.length < 80) {
          return `### ${inner}`;
        }
      }
      const plain = t.match(/^(\d+[.)、．]\s*.+)$/);
      if (plain && t.length < 60 && !t.includes('：') && !t.includes(':')) {
        return `### ${t}`;
      }
      return line;
    })
    .join('\n');
  return boldGrammarTerms(result);
}

/** Full pipeline: normalize → blocks → sections → markdown */
export function formatAnalysisMarkdown(raw: string): string {
  const n = normalizeInput(raw);
  if (!n.trim()) {
    return '';
  }
  const blocks = detectBlocks(n);
  const sections = createSections(blocks);
  if (sections.length === 0) {
    return `## 精读笔记\n${n}`;
  }
  const hasRealHeading = sections.some((s) => s.canonicalKey !== '__preface__' && s.canonicalKey !== '__single__');
  if (!hasRealHeading && sections.length === 1) {
    return `## 精读笔记\n${sections[0].content}`;
  }
  return outputFormattedMarkdown(sections);
}

/** --- Display: split existing ## markdown by document order (no mode sort) --- */

export type AnalysisViewSection = {
  key: string;
  index: number;
  title: string;
  content: string;
};

type OutlineBlock = {
  title: string;
  canonicalTitle: string;
  displayTitle: string;
  level: number;
  bodyLines: string[];
  order: number;
};

type AnalysisTreeNode = {
  title: string;
  canonicalTitle: string;
  displayTitle: string;
  level: number;
  content: string;
  children: AnalysisTreeNode[];
  order: number;
};

/** 粘贴讲义体预处理：【标题】与正文挤在同一行时拆行，便于解析 */
export function normalizeRawAnalysisForParsing(text: string): string {
  let s = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  s = s.replace(/(【[^】\n]{1,160}】)\s*([^\n\r])/gu, '$1\n$2');
  return s;
}

/**
 * 按独占行的【…】标题切分讲义（不依赖 Markdown ##）。
 * 至少 2 个小节才返回；否则返回 null 以便走 detectBlocks 路径。
 */
export function parseBracketOutlineSections(raw: string): AnalysisViewSection[] | null {
  const normalized = normalizeInput(normalizeRawAnalysisForParsing(raw));
  const lines = normalized.split('\n');

  type Piece = { title: string; bodyLines: string[] };
  const pieces: Piece[] = [];
  let currentTitle: string | null = null;
  let buf: string[] = [];

  const pushBuf = () => {
    if (currentTitle === null) {
      if (buf.some((l) => l.trim())) {
        pieces.push({ title: '精读笔记', bodyLines: [...buf] });
      }
      buf = [];
      return;
    }
    pieces.push({ title: currentTitle, bodyLines: [...buf] });
    buf = [];
  };

  for (const line of lines) {
    const t = line.trim();
    const bm = t.match(/^【([^】]{1,200})】$/);
    if (bm) {
      pushBuf();
      currentTitle = bm[1].trim();
    } else {
      buf.push(line);
    }
  }
  pushBuf();

  if (pieces.length < 2) {
    return null;
  }

  return pieces.map((p, i) => ({
    key: `bracket-${i}-${p.title.slice(0, 24)}`,
    index: i + 1,
    title: p.title,
    content: p.bodyLines.join('\n').trim(),
  }));
}

export function normalizeRawAnalysisInput(text: string): string {
  return normalizeInput(normalizeRawAnalysisForParsing(text))
    .replace(/^[\t ]+/gm, '')
    .replace(/\n{3,}/g, '\n\n');
}

function headingLevelFromRaw(rawLine: string, canonicalTitle: string): number {
  const trimmed = rawLine.trim();
  if (/^#{1,2}\s/.test(trimmed) || /^【/.test(trimmed) || canonicalTitle === '原句') {
    return 1;
  }
  if (/^#{3}\s/.test(trimmed) || /^\*\*.+\*\*[:：]?\s*$/.test(trimmed)) {
    return 2;
  }
  if (/[:：]\s*$/.test(trimmed)) {
    return 3;
  }
  return 2;
}

export function detectOutlineBlocks(raw: string): OutlineBlock[] {
  const normalized = normalizeRawAnalysisInput(raw);
  const blocks = detectBlocks(normalized);
  const outline: OutlineBlock[] = [];
  let current: OutlineBlock | null = null;
  let order = 0;

  const pushContent = (content: string) => {
    if (!content.trim()) {
      return;
    }
    if (!current) {
      order += 1;
      current = {
        title: '精读笔记',
        canonicalTitle: '精读笔记',
        displayTitle: '精读笔记',
        level: 1,
        bodyLines: [],
        order,
      };
      outline.push(current);
    }
    current.bodyLines.push(content);
  };

  for (const block of blocks) {
    if (block.type === 'heading') {
      const detected = detectHeading(block.rawLine);
      if (!detected) {
        pushContent(block.rawLine);
        continue;
      }
      const canonicalTitle = mapTitleToCanonical(detected.inner);
      order += 1;
      current = {
        title: detected.inner,
        canonicalTitle,
        displayTitle: buildDisplayHeading(detected.displayInner, canonicalTitle),
        level: headingLevelFromRaw(block.rawLine, canonicalTitle),
        bodyLines: [],
        order,
      };
      outline.push(current);
      continue;
    }

    pushContent(blockToString(block));
  }

  return outline;
}

export function buildHierarchicalAnalysisTree(blocks: OutlineBlock[]): AnalysisTreeNode[] {
  const roots: AnalysisTreeNode[] = [];
  const stack: AnalysisTreeNode[] = [];

  for (const block of blocks) {
    const node: AnalysisTreeNode = {
      title: block.title,
      canonicalTitle: block.canonicalTitle,
      displayTitle: block.displayTitle,
      level: block.level,
      content: beautifySubheadingsInContent(block.bodyLines.join('\n\n').trim()),
      children: [],
      order: block.order,
    };

    while (stack.length && stack[stack.length - 1]!.level >= node.level) {
      stack.pop();
    }

    const parent = stack[stack.length - 1];
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
    stack.push(node);
  }

  return roots;
}

function treeNodeToSections(nodes: AnalysisTreeNode[], depth = 0): AnalysisViewSection[] {
  const sections: AnalysisViewSection[] = [];

  for (const node of nodes) {
    const childContent = node.children
      .map((child) => {
        const heading = `${'#'.repeat(Math.min(4, depth + 3))} ${child.displayTitle}`;
        const nested = treeNodeToSections(child.children, depth + 1)
          .map((section) => `${'#'.repeat(Math.min(5, depth + 4))} ${section.title}\n${section.content}`.trim())
          .join('\n\n');
        return [heading, child.content, nested].filter(Boolean).join('\n\n');
      })
      .filter(Boolean)
      .join('\n\n');
    const content = [node.content, childContent].filter(Boolean).join('\n\n').trim();

    sections.push({
      key: `direct-${node.order}-${node.canonicalTitle}-${node.displayTitle.slice(0, 18)}`,
      index: sections.length + 1,
      title: node.displayTitle || node.canonicalTitle || node.title,
      content,
    });
  }

  return sections;
}

export function mapTreeToViewSections(tree: AnalysisTreeNode[]): AnalysisViewSection[] {
  return treeNodeToSections(tree).map((section, index) => ({
    ...section,
    index: index + 1,
  }));
}

/**
 * 从原始精读文本直接解析小节（【原句】、# / ##、1. xxx、**标题** 等），不依赖先「规范化为 Markdown」。
 * 与 `formatAnalysisMarkdown` 共用 `detectBlocks` + `createSections` 管线，保文档顺序。
 */
export function parseRawAnalysisToViewSections(markdown?: string): AnalysisViewSection[] {
  if (!markdown?.trim()) {
    return [];
  }

  const outlineBlocks = detectOutlineBlocks(markdown);
  const tree = buildHierarchicalAnalysisTree(outlineBlocks);
  const directSections = mapTreeToViewSections(tree);

  if (directSections.length > 0) {
    return directSections;
  }

  return [];
}

export function splitMarkdownSectionsInDocumentOrder(markdown?: string): AnalysisViewSection[] {
  if (!markdown?.trim()) {
    return [];
  }

  const lines = markdown.split(/\r?\n/);
  const out: AnalysisViewSection[] = [];
  let currentTitle = '';
  let currentLines: string[] = [];
  let si = 0;

  const push = () => {
    const content = currentLines.join('\n').trim();
    if (!content && !currentTitle) {
      return;
    }
    si += 1;
    const title = currentTitle.trim() || 'Section';
    out.push({
      key: `${si}-${title}-${content.slice(0, 12)}`,
      index: si,
      title,
      content: content || '',
    });
  };

  for (const line of lines) {
    const m = line.match(/^##\s+(.+)$/);
    if (m) {
      const nextTitle = m[1].trim();
      if (/^(close reading|精读卡片|ai 精读)$/i.test(nextTitle)) {
        continue;
      }
      if (currentTitle || currentLines.length) {
        push();
      }
      currentTitle = nextTitle.trim();
      currentLines = [];
      continue;
    }
    currentLines.push(line);
  }
  push();

  return out.length > 0
    ? out
    : [
        {
          key: '1-body',
          index: 1,
          title: '精读笔记',
          content: markdown,
        },
      ];
}

/** --- Optional: reorder by mode / purpose --- */

const purposePriority: Record<AnalysisPurpose, string[]> = {
  comprehension: [
    '精准语境翻译',
    '句子主干',
    '句子核心意思',
    '细节拆解与语法分析',
    '逻辑关系',
    '关键词与短语精讲',
    '阅读方法提示',
  ],
  grammar: [
    '句子主干',
    '细节拆解与语法分析',
    '长难句分层',
    '语法结构剖析',
    '修饰成分',
    '简化英文',
    '逻辑关系',
  ],
  ielts_reading: [
    '句子核心意思',
    '雅思阅读重点',
    '同义替换',
    '考试同义替换与定位',
    '关键词与短语精讲',
    '细节拆解与语法分析',
  ],
  writing_transfer: [
    '写作可迁移表达',
    '句式模板',
    '雅思写作仿写示范',
    '轮到你仿写',
    '同义替换',
    '关键词与短语精讲',
  ],
  ielts_reading_writing_coach: [
    '句子主干',
    '句子核心意思',
    '细节拆解与语法分析',
    '雅思阅读重点',
    '同义替换',
    '写作可迁移表达',
    '句式模板',
    '雅思写作仿写示范',
    '轮到你仿写',
  ],
  custom_note: [],
};

const legacyModePriority: Record<CloseReadingMode, string[]> = {
  close_reading: purposePriority.comprehension,
  deep_sentence: purposePriority.grammar,
  ielts_reading: purposePriority.ielts_reading,
  writing_transfer: purposePriority.writing_transfer,
  ielts_reading_writing_coach: purposePriority.ielts_reading_writing_coach,
};

function sectionPriorityIndex(title: string, priority: string[]): number {
  const t = title.toLowerCase();
  const idx = priority.findIndex((p) => title.includes(p) || t.includes(p.toLowerCase()));
  return idx === -1 ? 1000 + title.charCodeAt(0) : idx;
}

export function reorderAnalysisMarkdownByPurpose(markdown: string, purpose: AnalysisPurpose): string {
  const priority = purposePriority[purpose];
  if (priority.length === 0) {
    return markdown;
  }
  const secs = splitMarkdownSectionsInDocumentOrder(markdown);
  const sorted = [...secs].sort((a, b) => {
    const da = sectionPriorityIndex(a.title, priority);
    const db = sectionPriorityIndex(b.title, priority);
    if (da !== db) {
      return da - db;
    }
    return a.index - b.index;
  });
  let autoNum = 0;
  return sorted
    .map((s) => {
      const stripped = s.title.replace(/^\d+[.)、．]\s*/, '').trim();
      const hasNum = /^\d+[.)、．]/.test(s.title.trim());
      const isOriginal = /^原句$/i.test(stripped) || stripped === '原句';
      const head = isOriginal ? '## 原句' : hasNum ? `## ${s.title.trim()}` : `## ${(autoNum += 1)}. ${stripped}`;
      return s.content.trim() ? `${head}\n${s.content.trim()}` : head;
    })
    .join('\n\n');
}

export function reorderAnalysisMarkdownByLegacyMode(markdown: string, mode: CloseReadingMode): string {
  const priority = legacyModePriority[mode];
  const secs = splitMarkdownSectionsInDocumentOrder(markdown);
  const sorted = [...secs].sort((a, b) => {
    const da = sectionPriorityIndex(a.title, priority);
    const db = sectionPriorityIndex(b.title, priority);
    if (da !== db) {
      return da - db;
    }
    return a.index - b.index;
  });
  let n = 0;
  return sorted
    .map((s) => {
      const stripped = s.title.replace(/^\d+[.)、．]\s*/, '').trim();
      const hasNum = /^\d+[.)、．]/.test(s.title.trim());
      const head = hasNum ? `## ${s.title.trim()}` : `## ${(n += 1)}. ${stripped}`;
      return s.content.trim() ? `${head}\n${s.content.trim()}` : head;
    })
    .join('\n\n');
}
