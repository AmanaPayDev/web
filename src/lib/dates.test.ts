import { describe, expect, it } from 'vitest';
import { formatDateTime, todayInAlgiers } from './dates';

describe('dates', () => {
  it('displays UTC timestamps in Africa/Algiers time (UTC+1)', () => {
    expect(formatDateTime('2026-12-14T10:15:00Z', 'fr')).toContain('11:15');
    expect(formatDateTime('2026-12-14T23:30:00Z', 'en')).toMatch(/15 Dec 2026.*00:30/);
  });

  it('uses Western digits in Arabic', () => {
    expect(formatDateTime('2026-12-14T10:15:00Z', 'ar')).toMatch(/11:15/);
    expect(formatDateTime('2026-12-14T10:15:00Z', 'ar')).not.toMatch(/[٠-٩]/);
  });

  it('computes today in Algiers', () => {
    expect(todayInAlgiers(new Date('2026-12-14T23:30:00Z'))).toBe('2026-12-15');
  });
});
