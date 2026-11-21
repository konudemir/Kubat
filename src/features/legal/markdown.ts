/** Tiny Markdown parser for the legal texts (pure, tested): #/##/### headings, paragraphs, "- " lists, **bold**, "> " quotes. */
export type MdInline = { text: string; bold?: boolean };
export type MdBlock =
  | { kind: 'h1' | 'h2' | 'h3'; text: string }
  | { kind: 'p' | 'quote'; parts: MdInline[] }
  | { kind: 'list'; items: MdInline[][] };

export function parseInline(s: string): MdInline[] {
  const out: MdInline[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last) });
  return out.map((p) => ({ ...p, text: p.text.replace(/`/g, '') }));
}

export function parseLegalMarkdown(md: string): MdBlock[] {
  const blocks: MdBlock[] = [];
  let para: string[] = [];
  let list: string[] | null = null;
  const flush = () => {
    if (para.length) blocks.push({ kind: 'p', parts: parseInline(para.join(' ')) });
    para = [];
    if (list) blocks.push({ kind: 'list', items: list.map(parseInline) });
    list = null;
  };
  for (const raw of md.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      flush();
      blocks.push({ kind: (['h1', 'h2', 'h3'] as const)[h[1].length - 1], text: h[2] });
    } else if (/^>\s?/.test(line)) {
      flush();
      blocks.push({ kind: 'quote', parts: parseInline(line.replace(/^>\s?/, '')) });
    } else if (/^\s*[-*]\s+/.test(line)) {
      if (para.length) {
        blocks.push({ kind: 'p', parts: parseInline(para.join(' ')) });
        para = [];
      }
      (list ??= []).push(line.replace(/^\s*[-*]\s+/, ''));
    } else if (!line.trim()) {
      flush();
    } else if (list && /^\s+/.test(raw)) {
      list[list.length - 1] += ' ' + line.trim();
    } else {
      if (list) flush();
      para.push(line.trim());
    }
  }
  flush();
  return blocks;
}
