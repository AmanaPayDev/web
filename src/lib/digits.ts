/**
 * Converts Arabic-Indic (U+0660–0669) and Extended Arabic-Indic (U+06F0–06F9) digits to Western
 * digits, so users typing on an Arabic keyboard get the same result. Also maps the Arabic decimal
 * separator (U+066B) to a comma and drops the Arabic thousands separator (U+066C).
 */
export function toWesternDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\u066B/g, ',')
    .replace(/\u066C/g, '');
}
