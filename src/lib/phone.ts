import { toWesternDigits } from './digits';

/** Algerian mobile numbers in E.164, as the API expects them. */
export const PHONE_E164 = /^\+213[567]\d{8}$/;

/**
 * Normalises what a user types ("05 51 23 45 67", "0551234567", "+213 551 23 45 67",
 * "00213551234567") into E.164 ("+213551234567"). Returns null when it is not an Algerian mobile.
 */
export function normalisePhone(input: string): string | null {
  let value = toWesternDigits(input).replace(/[\s\u00A0\u202F().\-/]/g, '');
  if (value.startsWith('00213')) value = `+${value.slice(2)}`;
  else if (/^213\d{9}$/.test(value)) value = `+${value}`;
  else if (/^0\d{9}$/.test(value)) value = `+213${value.slice(1)}`;
  return PHONE_E164.test(value) ? value : null;
}

/** "+213551234567" → "0551 23 45 67" (the local format Algerian users recognise). */
export function formatPhoneLocal(e164: string): string {
  if (!PHONE_E164.test(e164)) return e164;
  const local = `0${e164.slice(4)}`;
  return `${local.slice(0, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)} ${local.slice(8, 10)}`;
}
