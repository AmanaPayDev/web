import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { ApiError } from './client';
import { errorKey, errorMessage, failureKey } from './errors';

const t = i18n.t.bind(i18n);

describe('error code mapping', () => {
  it('maps known codes to their own key', () => {
    expect(errorKey('otp_invalid')).toBe('errors.otp_invalid');
    expect(errorKey('daily_limit_reached')).toBe('errors.daily_limit_reached');
    expect(errorKey('network_error')).toBe('errors.network_error');
  });

  it('falls back to a calm generic key for unknown or missing codes', () => {
    expect(errorKey('fraud_score_too_high')).toBe('errors.generic');
    expect(errorKey('')).toBe('errors.generic');
    expect(errorKey(null)).toBe('errors.generic');
    expect(errorKey(undefined)).toBe('errors.generic');
  });

  it('maps payment failure codes, with a generic fallback', () => {
    expect(failureKey('declined')).toBe('payment.failure.declined');
    expect(failureKey('insufficient_funds')).toBe('payment.failure.insufficient_funds');
    expect(failureKey('something_new')).toBe('payment.failure.generic');
    expect(failureKey(null)).toBe('payment.failure.generic');
  });

  it('translates ApiErrors, appending attempts left when given', () => {
    const err = new ApiError(400, 'otp_invalid', 'server text', { attempts_left: 2 });
    expect(errorMessage(err, t)).toBe("Ce code n'est pas le bon. Tentatives restantes : 2.");
  });

  it('never shows the server message, even for unknown codes', () => {
    const err = new ApiError(403, 'model_reason_velocity', 'Fraud score 0.97: velocity');
    const message = errorMessage(err, t);
    expect(message).toBe(t('errors.generic'));
    expect(message).not.toContain('0.97');
  });

  it('uses the generic message for non-API errors', () => {
    expect(errorMessage(new Error('boom'), t)).toBe(t('errors.generic'));
    expect(errorMessage('weird', t)).toBe(t('errors.generic'));
  });

  it('keeps the declined message calm and non-accusatory in every language', async () => {
    for (const lng of ['fr', 'en', 'ar']) {
      await i18n.changeLanguage(lng);
      const text = i18n.t('payment.failure.declined');
      expect(text).not.toMatch(/fraud|fraude|احتيال|suspicious|suspect/i);
    }
  });
});
