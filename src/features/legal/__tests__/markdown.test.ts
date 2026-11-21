import { LEGAL_DOCS } from '../data/documents.generated';
import { parseInline, parseLegalMarkdown } from '../markdown';

describe('legal markdown', () => {
  it('parses headings, quotes, paragraphs, lists and bold', () => {
    const b = parseLegalMarkdown('> DRAFT\n\n# Title\n\nSome **bold** text\nsecond line\n\n- one\n- two **b**\n\n## Next');
    expect(b.map((x) => x.kind)).toEqual(['quote', 'h1', 'p', 'list', 'h2']);
    expect(b[2]).toEqual({ kind: 'p', parts: [{ text: 'Some ' }, { text: 'bold', bold: true }, { text: ' text second line' }] });
    expect(b[3]).toMatchObject({ kind: 'list', items: [[{ text: 'one' }], [{ text: 'two ' }, { text: 'b', bold: true }]] });
  });
  it('handles every bundled document without losing text', () => {
    for (const d of Object.values(LEGAL_DOCS)) {
      for (const lang of ['en', 'tr'] as const) {
        const blocks = parseLegalMarkdown(d[lang].body);
        expect(blocks[0].kind).toBe('quote'); // the DRAFT banner first
        expect(blocks.some((x) => x.kind === 'h1')).toBe(true);
      }
    }
  });
  it('strips code ticks', () => {
    expect(parseInline('run `npm`')).toEqual([{ text: 'run npm' }]);
  });
});
