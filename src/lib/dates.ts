import { INTL_LOCALE, type Language } from './locale';

export const DISPLAY_TIME_ZONE = 'Africa/Algiers';

/** Formats an ISO 8601 UTC timestamp in Algiers time, e.g. "14 déc. 2026, 11:15". */
export function formatDateTime(iso: string, language: Language): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[language], {
    timeZone: DISPLAY_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

/** Today's date in Algiers as YYYY-MM-DD (for date input bounds). */
export function todayInAlgiers(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: DISPLAY_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
