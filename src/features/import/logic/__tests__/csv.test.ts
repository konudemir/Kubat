import { csvRecords, parseCsv } from '../csv';

describe('csv', () => {
  it('quotes, escaped quotes, CRLF and blank lines', () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n\r\n1,\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
      ['1', ''],
    ]);
  });
  it('semicolon files and BOM', () => expect(parseCsv('﻿a;b\n1,5;2')).toEqual([['a', 'b'], ['1,5', '2']]));
  it('multi-line quoted cell', () => expect(parseCsv('a\n"line1\nline2"')).toEqual([['a'], ['line1\nline2']]));
  it('records by lower-case header', () => expect(csvRecords('Name, Reps\nSquat,5')).toEqual([{ name: 'Squat', reps: '5' }]));
});
