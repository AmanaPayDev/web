import { describe, expect, it } from 'vitest';
import { centimesToInput, formatAmount, formatSignedAmount, isolate, parseAmount } from './money';

const NNBSP = '\u202F';
const NBSP = '\u00A0';
const MINUS = '\u2212';

describe('formatAmount', () => {
  it('formats French with a narrow no-break space group separator', () => {
    expect(formatAmount(125000, 'fr')).toBe(`1${NNBSP}250,00${NBSP}DA`);
    expect(formatAmount(1250050, 'fr')).toBe(`12${NNBSP}500,50${NBSP}DA`);
  });

  it('formats English with commas and a dot', () => {
    expect(formatAmount(125000, 'en')).toBe(`1,250.00${NBSP}DA`);
    expect(formatAmount(123456789, 'en')).toBe(`1,234,567.89${NBSP}DA`);
  });

  it('formats Arabic with Western digits and the dinar symbol', () => {
    expect(formatAmount(125000, 'ar')).toBe(`1${NNBSP}250,00${NBSP}د.ج`);
    expect(formatAmount(125000, 'ar')).toMatch(/^[0-9\u202F,]+\u00A0د\.ج$/);
  });

  it.each([
    ['fr', `0,00${NBSP}DA`],
    ['en', `0.00${NBSP}DA`],
    ['ar', `0,00${NBSP}د.ج`],
  ] as const)('formats zero (%s)', (lang, expected) => {
    expect(formatAmount(0, lang)).toBe(expected);
  });

  it.each([
    ['fr', `0,01${NBSP}DA`],
    ['en', `0.01${NBSP}DA`],
    ['ar', `0,01${NBSP}د.ج`],
  ] as const)('formats one centime (%s)', (lang, expected) => {
    expect(formatAmount(1, lang)).toBe(expected);
  });

  it.each([
    ['fr', `${MINUS}1${NNBSP}250,50${NBSP}DA`],
    ['en', `${MINUS}1,250.50${NBSP}DA`],
    ['ar', `${MINUS}1${NNBSP}250,50${NBSP}د.ج`],
  ] as const)('formats negatives with a minus sign (%s)', (lang, expected) => {
    expect(formatAmount(-125050, lang)).toBe(expected);
    expect(formatAmount(-1, lang)).toBe(lang === 'en' ? `${MINUS}0.01${NBSP}DA` : `${MINUS}0,01${NBSP}${lang === 'ar' ? 'د.ج' : 'DA'}`);
  });

  it('formats large values exactly (no float rounding)', () => {
    expect(formatAmount(Number.MAX_SAFE_INTEGER, 'en')).toBe(`90,071,992,547,409.91${NBSP}DA`);
    expect(formatAmount(Number.MAX_SAFE_INTEGER, 'fr')).toBe(
      `90${NNBSP}071${NNBSP}992${NNBSP}547${NNBSP}409,91${NBSP}DA`,
    );
    expect(formatAmount(123456789012345678901n, 'en')).toBe(`1,234,567,890,123,456,789.01${NBSP}DA`);
    expect(formatAmount(10000000, 'fr')).toBe(`100${NNBSP}000,00${NBSP}DA`);
  });

  it('refuses non-integer or unsafe numbers', () => {
    expect(() => formatAmount(12.5, 'fr')).toThrow(RangeError);
    expect(() => formatAmount(Number.MAX_SAFE_INTEGER + 2, 'fr')).toThrow(RangeError);
    expect(() => formatAmount(Number.NaN, 'fr')).toThrow(RangeError);
  });

  it('shows the direction: \u2212 for sent, + for received', () => {
    expect(formatSignedAmount(40000, 'OUT', 'fr')).toBe(`${MINUS}400,00${NBSP}DA`);
    expect(formatSignedAmount(40000, 'IN', 'fr')).toBe(`+400,00${NBSP}DA`);
    expect(formatSignedAmount(40000, 'IN', 'en')).toBe(`+400.00${NBSP}DA`);
    expect(formatAmount(500, 'en', { sign: 'always' })).toBe(`+5.00${NBSP}DA`);
    expect(formatAmount(-500, 'en', { sign: 'never' })).toBe(`5.00${NBSP}DA`);
    expect(formatAmount(0, 'en', { sign: 'always' })).toBe(`0.00${NBSP}DA`);
  });

  it('wraps text in a bidi isolate', () => {
    expect(isolate('1 DA')).toBe('\u20681 DA\u2069');
  });
});

describe('parseAmount', () => {
  it.each([
    ['1250', 125000],
    ['1250,5', 125050],
    ['1250.50', 125050],
    ['1 250,50', 125050],
    [`1${NNBSP}250,50`, 125050],
    ['  42  ', 4200],
    ['0,01', 1],
    ['0.01', 1],
    [',5', 50],
    ['12.', 1200],
    ['0', 0],
    ['007', 700],
    ['١٢٥٠٫٥', 125050], // Arabic-Indic digits and decimal separator
    ['90071992547409,91', Number.MAX_SAFE_INTEGER],
  ])('parses %j as %d centimes', (input, expected) => {
    expect(parseAmount(input)).toEqual({ ok: true, centimes: expected });
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['abc', 'invalid'],
    ['12a', 'invalid'],
    ['-5', 'invalid'],
    ['1,250.50', 'invalid'],
    ['1.2.3', 'invalid'],
    ['.', 'invalid'],
    ['1e3', 'invalid'],
    ['1,234', 'too_many_decimals'],
    ['0.001', 'too_many_decimals'],
    ['90071992547409,92', 'too_large'],
    ['99999999999999999999', 'too_large'],
  ])('rejects %j (%s)', (input, error) => {
    expect(parseAmount(input)).toEqual({ ok: false, error });
  });

  it('round-trips with centimesToInput in every language', () => {
    for (const lang of ['fr', 'en', 'ar'] as const) {
      for (const value of [0, 1, 99, 100, 125050, 987654321]) {
        expect(parseAmount(centimesToInput(value, lang))).toEqual({ ok: true, centimes: value });
      }
    }
  });
});
