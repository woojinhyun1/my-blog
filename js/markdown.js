// 마크다운 → HTML 변환기. DOM에 의존하지 않는 순수 함수만 둔다.

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+-]*)[^`]*$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}>/;
const LIST_ITEM = /^( *)([-*+]|\d{1,9}\.)( +|$)(.*)$/;
const TABLE_DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

// 인라인 문법. 앞에 적은 것이 우선한다.
const LABEL = String.raw`((?:\\.|[^\[\]\\]|\[[^\[\]]*\])*)`;
const TARGET = String.raw`\(\s*((?:[^()\s]|\([^()\s]*\))+)(?:\s+"([^"]*)")?\s*\)`;
const INLINE = new RegExp(
  [
    String.raw`\\([\\\x60*_{}\[\]()<>#+\-.!|~])`, // 1: 역슬래시 이스케이프
    String.raw`(\x60+)([\s\S]*?[^\x60])\2(?!\x60)`, // 2,3: 인라인 코드
    String.raw`!\[${LABEL}\]${TARGET}`, // 4,5,6: 이미지
    String.raw`\[${LABEL}\]${TARGET}`, // 7,8,9: 링크
    String.raw`\*\*\*(?=\S)([\s\S]*?\S)\*\*\*`, // 10: 굵은 기울임
    String.raw`\*\*(?=\S)([\s\S]*?\S)\*\*(?!\*)`, // 11: 굵게
    String.raw`(?<![\p{L}\p{N}_])__(?=\S)([\s\S]*?\S)__(?![\p{L}\p{N}_])`, // 12: 굵게
    String.raw`\*(?=[^\s*])((?:\*\*[\s\S]+?\*\*|[^*])+?)(?<!\s)\*`, // 13: 기울임
    String.raw`(?<![\p{L}\p{N}_])_(?=[^\s_])([\s\S]*?[^\s_])_(?![\p{L}\p{N}_])`, // 14: 기울임
  ].join('|'),
  'u',
);

export function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// 허용하지 않는 스킴이면 null을 돌려준다.
function safeUrl(url) {
  const compact = url.replace(/[\u0000-\u0020]/g, '');
  const scheme = compact.match(/^([a-z][a-z0-9+.-]*):/i);
  if (scheme && !['http', 'https', 'mailto'].includes(scheme[1].toLowerCase())) return null;
  return url;
}

function renderInline(text) {
  let html = '';
  let rest = text;
  let previous = '';

  while (rest) {
    // 앞 글자를 붙여서 찾아야 lookbehind가 잘린 위치에서도 동작한다.
    const pattern = new RegExp(INLINE.source, 'gu');
    pattern.lastIndex = previous.length;
    const match = pattern.exec(previous + rest);
    if (!match) break;

    const start = match.index - previous.length;
    html += escapeHtml(rest.slice(0, start)) + renderToken(match);
    previous = match[0].slice(-1);
    rest = rest.slice(start + match[0].length);
  }

  return html + escapeHtml(rest);
}

function renderToken(m) {
  if (m[1] !== undefined) return escapeHtml(m[1]);

  if (m[2] !== undefined) {
    const code = m[3].replaceAll('\n', ' ').replace(/^ (.*\S.*) $/, '$1');
    return `<code>${escapeHtml(code)}</code>`;
  }

  if (m[5] !== undefined) {
    const src = safeUrl(m[5]);
    if (src === null) return escapeHtml(m[4]);
    const title = m[6] ? ` title="${escapeHtml(m[6])}"` : '';
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(m[4])}"${title} loading="lazy">`;
  }

  if (m[8] !== undefined) {
    const href = safeUrl(m[8]);
    if (href === null) return renderInline(m[7]);
    const title = m[9] ? ` title="${escapeHtml(m[9])}"` : '';
    return `<a href="${escapeHtml(href)}"${title}>${renderInline(m[7])}</a>`;
  }

  if (m[10] !== undefined) return `<strong><em>${renderInline(m[10])}</em></strong>`;

  const bold = m[11] ?? m[12];
  if (bold !== undefined) return `<strong>${renderInline(bold)}</strong>`;

  return `<em>${renderInline(m[13] ?? m[14])}</em>`;
}

function splitRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll('\\|', '|'));
}

function isTableStart(lines, i) {
  const next = lines[i + 1];
  return (
    lines[i].includes('|') &&
    next !== undefined &&
    next.includes('|') &&
    TABLE_DIVIDER.test(next) &&
    splitRow(lines[i]).length === splitRow(next).length
  );
}

function renderTable(lines, i) {
  const header = splitRow(lines[i]);
  const aligns = splitRow(lines[i + 1]).map((cell) => {
    if (cell.startsWith(':') && cell.endsWith(':')) return ' class="align-center"';
    if (cell.endsWith(':')) return ' class="align-right"';
    return '';
  });
  const row = (cells, tag) =>
    `<tr>${header.map((_, c) => `<${tag}${aligns[c]}>${renderInline(cells[c] ?? '')}</${tag}>`).join('')}</tr>`;

  const body = [];
  let next = i + 2;
  while (next < lines.length && lines[next].trim() && lines[next].includes('|')) {
    body.push(row(splitRow(lines[next]), 'td'));
    next += 1;
  }

  const tbody = body.length ? `<tbody>${body.join('')}</tbody>` : '';
  const html = `<div class="table-wrap"><table><thead>${row(header, 'th')}</thead>${tbody}</table></div>`;
  return { html, next };
}

const indentOf = (line) => line.length - line.trimStart().length;

function renderList(lines, i) {
  const first = lines[i].match(LIST_ITEM);
  const baseIndent = first[1].length;
  const ordered = /\d/.test(first[2]);

  const isSibling = (line) => {
    const m = line?.match(LIST_ITEM);
    return Boolean(m) && !RULE.test(line) && m[1].length === baseIndent && /\d/.test(m[2]) === ordered;
  };

  const items = [];
  let next = i;

  while (next < lines.length && isSibling(lines[next])) {
    const [, indent, marker, space, content] = lines[next].match(LIST_ITEM);
    const offset = indent.length + marker.length + Math.max(space.length, 1);
    const itemLines = [content];
    next += 1;

    while (next < lines.length) {
      const line = lines[next];
      if (!line.trim()) {
        // 빈 줄 뒤에 들여쓴 내용이 이어지면 같은 항목이다.
        const after = lines.slice(next).find((l) => l.trim());
        if (after === undefined || indentOf(after) <= baseIndent) break;
        itemLines.push('');
      } else if (indentOf(line) > baseIndent) {
        itemLines.push(line.slice(Math.min(indentOf(line), offset)));
      } else {
        break;
      }
      next += 1;
    }

    items.push(`<li>${renderBlocks(itemLines, true)}</li>`);

    // 항목 사이의 빈 줄은 목록을 끊지 않는다.
    let peek = next;
    while (peek < lines.length && !lines[peek].trim()) peek += 1;
    if (isSibling(lines[peek])) next = peek;
  }

  const tag = ordered ? 'ol' : 'ul';
  const number = parseInt(first[2], 10);
  const start = ordered && number !== 1 ? ` start="${number}"` : '';
  return { html: `<${tag}${start}>${items.join('')}</${tag}>`, next };
}

// 문단 도중에 새 블록이 시작되는지 확인한다.
function interruptsParagraph(lines, i) {
  const line = lines[i];
  const item = line.match(LIST_ITEM);
  return (
    FENCE.test(line) ||
    HEADING.test(line) ||
    RULE.test(line) ||
    QUOTE.test(line) ||
    (Boolean(item) && item[4] !== '' && (!/\d/.test(item[2]) || item[2] === '1.')) ||
    isTableStart(lines, i)
  );
}

function renderBlocks(lines, tight = false) {
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    let m;

    if (!line.trim()) {
      i += 1;
    } else if ((m = line.match(FENCE))) {
      const [, fence, lang] = m;
      const indent = indentOf(line);
      const closing = new RegExp(`^ {0,3}${fence[0]}{${fence.length},}\\s*$`);
      const code = [];
      i += 1;
      while (i < lines.length && !closing.test(lines[i])) {
        code.push(lines[i].slice(Math.min(indentOf(lines[i]), indent)));
        i += 1;
      }
      i += 1;
      const cls = lang ? ` class="language-${lang}"` : '';
      out.push(`<pre><code${cls}>${escapeHtml(code.join('\n'))}</code></pre>`);
    } else if ((m = line.match(HEADING))) {
      const level = m[1].length;
      out.push(`<h${level}>${renderInline(m[2])}</h${level}>`);
      i += 1;
    } else if (RULE.test(line)) {
      out.push('<hr>');
      i += 1;
    } else if (QUOTE.test(line)) {
      const quoted = [];
      while (i < lines.length && QUOTE.test(lines[i])) {
        quoted.push(lines[i].replace(/^ {0,3}> ?/, ''));
        i += 1;
      }
      out.push(`<blockquote>${renderBlocks(quoted)}</blockquote>`);
    } else if (isTableStart(lines, i)) {
      const table = renderTable(lines, i);
      out.push(table.html);
      i = table.next;
    } else if (LIST_ITEM.test(line)) {
      const list = renderList(lines, i);
      out.push(list.html);
      i = list.next;
    } else {
      const paragraph = [line];
      i += 1;
      while (i < lines.length && lines[i].trim() && !interruptsParagraph(lines, i)) {
        paragraph.push(lines[i]);
        i += 1;
      }
      // 줄 끝의 공백 두 칸은 줄바꿈이다.
      const html = paragraph
        .map((l) => l.trimStart())
        .join('\n')
        .trimEnd()
        .split(/ {2,}\n/)
        .map(renderInline)
        .join('<br>\n');
      out.push(tight ? html : `<p>${html}</p>`);
    }
  }

  return out.join('\n');
}

export function renderMarkdown(text) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replaceAll('\t', '    ')
    .split('\n');
  return renderBlocks(lines);
}
