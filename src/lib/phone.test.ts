import { describe, expect, it } from 'vitest';
import { formatPhoneLocal, normalisePhone } from './phone';

describe('normalisePhone', () => {
  it.each([
    ['0551234567', '+213551234567'],
    ['05 51 23 45 67', '+213551234567'],
    ['0551 23 45 67', '+213551234567'],
    ['0661-23-45-67', '+213661234567'],
    ['07.71.23.45.67', '+213771234567'],
    ['+213551234567', '+213551234567'],
    ['+213 551 23 45 67', '+213551234567'],
    ['00213551234567', '+213551234567'],
    ['213551234567', '+213551234567'],
    ['٠٥٥١٢٣٤٥٦٧', '+213551234567'],
  ])('normalises %j to %s', (input, expected) => {
    expect(normalisePhone(input)).toBe(expected);
  });

  it.each([
    '',
    '0451234567', // landline prefix
    '055123456', // too short
    '05512345678', // too long
    '+33612345678', // not Algerian
    '+2135512345678',
    'abcdefghij',
    '0551 23 45 6x',
  ])('rejects %j', (input) => {
    expect(normalisePhone(input)).toBeNull();
  });

  it('always produces numbers matching the API pattern', () => {
    expect(normalisePhone('0551234567')).toMatch(/^\+213[567]\d{8}$/);
  });
});

describe('formatPhoneLocal', () => {
  it('shows the familiar local format', () => {
    expect(formatPhoneLocal('+213551234567')).toBe('0551 23 45 67');
  });
  it('leaves unexpected values untouched', () => {
    expect(formatPhoneLocal('+2135****67')).toBe('+2135****67');
  });
});
