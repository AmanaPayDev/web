import { toWesternDigits } from './digits';
import type { Language } from './locale';

/**
 * Money helpers. Amounts are integer centimes (DZD minor units) end to end: they are never turned
 * into floats. Formatting and parsing use BigInt / string arithmetic only.
 */

const NARROW_NBSP = '\u202F';
const NBSP = '\u00A0';
const MINUS = '\u2212';
const FSI = '\u2068'; // first strong isolate
const PDI = '\u2069'; // pop directional isolate

interface AmountFormat {
  group: string;
  decimal: string;
  currency: string;
}

const FORMATS: Record<Language, AmountFormat> = {
  fr: { group: NARROW_NBSP, decimal: ',', currency: 'DA' },
  en: { group: ',', decimal: '.', currency: 'DA' },
  // Arabic keeps Western digits (product decision) with the Algerian dinar symbol.
  ar: { group: NARROW_NBSP, decimal: ',', currency: 'د.ج' },
};

export type Centimes = number | bigint;

/** The currency symbol for a language ("DA" or "د.ج"). */
export function currencySymbol(language: Language): string {
  return FORMATS[language].currency;
}

export interface FormatAmountOptions {
  /**
   * `auto` (default): "−" for negatives only. `always`: also "+" for positives (used to show the
   * direction of a transaction). `never`: absolute value.
   */
  sign?: 'auto' | 'always' | 'never';
}

function toBigInt(centimes: Centimes): bigint {
  if (typeof centimes === 'bigint') return centimes;
  if (!Number.isSafeInteger(centimes)) {
    throw new RangeError(`Amounts must be integer centimes, got ${String(centimes)}`);
  }
  return BigInt(centimes);
}

function groupDigits(digits: string, separator: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** Formats integer centimes for display, e.g. 125000 → "1 250,00 DA" (fr). */
export function formatAmount(
  centimes: Centimes,
  language: Language,
  options: FormatAmountOptions = {},
): string {
  const { sign = 'auto' } = options;
  const format = FORMATS[language];
  const value = toBigInt(centimes);
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const units = groupDigits((abs / 100n).toString(), format.group);
  const cents = (abs % 100n).toString().padStart(2, '0');

  let prefix = '';
  if (sign !== 'never' && negative) prefix = MINUS;
  else if (sign === 'always' && abs > 0n) prefix = '+';

  return `${prefix}${units}${format.decimal}${cents}${NBSP}${format.currency}`;
}

export type Direction = 'IN' | 'OUT';

/** Signed amount for a transaction: "−" for money sent, "+" for money received. */
export function formatSignedAmount(
  centimes: Centimes,
  direction: Direction,
  language: Language,
): string {
  const abs = toBigInt(centimes) < 0n ? -toBigInt(centimes) : toBigInt(centimes);
  return formatAmount(direction === 'OUT' ? -abs : abs, language, { sign: 'always' });
}

/**
 * Wraps a formatted amount in Unicode isolate marks so it renders as one unit inside text of the
 * other direction (an amount inside an Arabic sentence, for instance). Use it when an amount is
 * interpolated into a plain-text string; in JSX use the <Amount> component, which uses <bdi>.
 */
export function isolate(text: string): string {
  return `${FSI}${text}${PDI}`;
}

export type ParseAmountError = 'empty' | 'invalid' | 'too_many_decimals' | 'too_large';
export type ParseAmountResult =
  | { ok: true; centimes: number }
  | { ok: false; error: ParseAmountError };

const MAX_CENTIMES = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * Parses a user-typed amount in dinars into integer centimes without floats.
 * Accepts "1250", "1 250,5", "1250.50", Arabic-Indic digits; at most two decimals and a single
 * decimal separator ("," or "."). Spaces are treated as group separators and ignored.
 */
export function parseAmount(input: string): ParseAmountResult {
  const cleaned = toWesternDigits(input).replace(/[\s\u00A0\u202F]/g, '');
  if (cleaned === '') return { ok: false, error: 'empty' };

  const match = /^(\d*)(?:[.,](\d*))?$/.exec(cleaned);
  if (!match) return { ok: false, error: 'invalid' };
  const units = match[1] ?? '';
  const fraction = match[2] ?? '';
  if (units === '' && fraction === '') return { ok: false, error: 'invalid' };
  if (fraction.length > 2) return { ok: false, error: 'too_many_decimals' };

  const centimes = BigInt(units === '' ? '0' : units) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (centimes > MAX_CENTIMES) return { ok: false, error: 'too_large' };
  return { ok: true, centimes: Number(centimes) };
}

/** Formats centimes back into an editable input value, e.g. 125050 → "1250,50" (fr). */
export function centimesToInput(centimes: number, language: Language): string {
  const value = toBigInt(centimes);
  const abs = value < 0n ? -value : value;
  const cents = (abs % 100n).toString().padStart(2, '0');
  return `${(abs / 100n).toString()}${FORMATS[language].decimal}${cents}`;
}
