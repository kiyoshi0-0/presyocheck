import { describe, expect, it } from 'vitest';
import { parseCsv } from '../src/lib/csv';

describe('parseCsv', () => {
  it('reads simple rows and columns', () => {
    expect(parseCsv('a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('handles Windows line endings and a trailing newline', () => {
    expect(parseCsv('a,b\r\n1,2\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('keeps commas that are inside quotes', () => {
    expect(parseCsv('name,size\n"Milk, whole",1 L')[1]).toEqual(['Milk, whole', '1 L']);
  });

  it('turns doubled quotes into a single quote', () => {
    expect(parseCsv('a\n"He said ""hi"""')[1]).toEqual(['He said "hi"']);
  });

  it('keeps line breaks that are inside quotes', () => {
    expect(parseCsv('a,b\n"line1\nline2",x')[1]).toEqual(['line1\nline2', 'x']);
  });

  it('detects semicolon and tab separators', () => {
    expect(parseCsv('a;b\n1;2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
    expect(parseCsv('a\tb\n1\t2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('ignores the invisible marker Excel puts at the start of a file', () => {
    expect(parseCsv('\uFEFFname,size\nMilk,1 L')[0]).toEqual(['name', 'size']);
  });

  it('skips empty lines', () => {
    expect(parseCsv('a,b\n\n1,2\n\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('keeps empty cells', () => {
    expect(parseCsv('a,b,c\n1,,3')[1]).toEqual(['1', '', '3']);
  });

  it('returns nothing for empty input', () => {
    expect(parseCsv('')).toEqual([]);
    expect(parseCsv('\n\n')).toEqual([]);
  });

  it('reads a single line without a newline', () => {
    expect(parseCsv('a,b')).toEqual([['a', 'b']]);
  });
});