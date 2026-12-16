/** A PIN is exactly 6 digits. */
export const PIN_PATTERN = /^\d{6}$/;

/**
 * Client-side hint for obviously weak PINs (all the same digit, straight sequences). The server is
 * the authority and answers `pin_too_weak` with its own list.
 */
export function isTrivialPin(pin: string): boolean {
  if (!PIN_PATTERN.test(pin)) return false;
  if (/^(\d)\1{5}$/.test(pin)) return true;
  const digits = [...pin].map(Number);
  const ascending = digits.every((d, i) => i === 0 || d === ((digits[i - 1] ?? 0) + 1) % 10);
  const descending = digits.every((d, i) => i === 0 || d === ((digits[i - 1] ?? 0) + 9) % 10);
  return ascending || descending;
}
