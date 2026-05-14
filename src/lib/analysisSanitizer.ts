/**
 * 移除 Close Reading / AI 精读正文开头 1–5 行内的寒暄、对话式开场，不触碰正文中的同类措辞。
 * 设计为幂等：对已干净的内容重复调用应无变化。
 */

const MAX_PREAMBLE_LINES = 5;

function stripTrailingPunct(s: string): string {
  return s.replace(/[：:；;，,。.!！?？…]+$/u, '').trim();
}

/** 正式板块起始行：遇到则停止向前剥离（保留该行及之后全文） */
function isFormalOpeningLine(line: string): boolean {
  const t = line.trim();
  if (!t) {
    return false;
  }
  if (/^【[^】]+】/.test(t)) {
    return true;
  }
  if (/^#{1,6}\s*\S/.test(t)) {
    return true;
  }
  if (/^\d+[.)、]\s*\S/.test(t)) {
    return true;
  }
  if (/^\*\*[^*\n]+\*\*\s*$/.test(t)) {
    return true;
  }
  return false;
}

function matchesPreambleLine(trimmedLine: string): boolean {
  const t = stripTrailingPunct(trimmedLine);
  if (!t) {
    return false;
  }

  const zh: RegExp[] = [
    /^好的[，,]?\s*(我(们)?|大家)?\s*(现在|下面|接下来)?\s*(来)?\s*(开始|继续)?\s*分析\s*(这个句子|该句|以下句子|句子)?/,
    /^下面(来)?\s*(我们)?\s*来?\s*分析\s*(这个句子|该句|以下句子|句子)?/,
    /^现在(我(们)?)?\s*来\s*分析\s*(这个句子|该句)?/,
    /^接下来(我们)?\s*分析\s*(这个句子|该句)?/,
    /^当然可以[，,]?\s*(以下|下面|我来)?/,
    /^以下(是|为)?\s*(对这个句子|对该句)?的?\s*分析/,
    /^以下(是|为)?\s*(分析|讲解|内容)/,
    /^以下(给出|提供)/,
    /^这(里|篇)?(是|为)?\s*(分析|对)\s*(这个句子|该句)?/,
    /^来[，,]?\s*分析\s*(这个句子|该句)?/,
    /^(现在)?\s*我们\s*一步(步)?\s*分析/,
    /^下面(来)?\s*我们\s*开始\s*分析/,
    /^现在(我们)?\s*来\s*一步步\s*分析/,
  ];

  const en: RegExp[] = [
    /^sure[,.]?\s*(here|i\s*can|i\s*will)/i,
    /^certainly[,.]?\s*(here|i\s*can|below)/i,
    /^of course[,.]?\s*(here|below|i\s*can)/i,
    /^ok(ay)?[,.]?\s*(here|let'?s|i\s*can)/i,
    /^here\s*(is|'s)\s*(the\s*)?analysis\b/i,
    /^let'?s\s+analyze\b/i,
    /^let\s+us\s+analyze\b/i,
  ];

  return [...zh, ...en].some((re) => re.test(t));
}

export function sanitizeAnalysisContent(input: string): string {
  const original = input ?? '';
  const lines = original.split(/\r?\n/);
  let i = 0;

  while (i < lines.length && lines[i].trim() === '') {
    i++;
  }

  let preambleStripped = 0;
  while (i < lines.length && preambleStripped < MAX_PREAMBLE_LINES) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed === '') {
      i++;
      continue;
    }
    if (isFormalOpeningLine(line)) {
      break;
    }
    if (matchesPreambleLine(trimmed)) {
      i++;
      preambleStripped++;
      continue;
    }
    break;
  }

  while (i < lines.length && lines[i].trim() === '') {
    i++;
  }

  let out = lines.slice(i).join('\n');
  out = out.replace(/\n{3,}/g, '\n\n').trim();

  if (!out) {
    return original;
  }
  return out;
}
