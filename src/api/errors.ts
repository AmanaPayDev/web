import type { TFunction } from 'i18next';
import { isApiError } from './client';

/**
 * Maps stable API error `code`s to i18n keys. Anything unknown falls back to a calm generic
 * message. The server's `message` is never shown as-is, and fraud reasons are never exposed.
 */
export const KNOWN_ERROR_CODES = [
  'network_error',
  'unauthenticated',
  'session_expired',
  'rate_limited',
  'validation_error',
  'phone_invalid',
  'otp_invalid',
  'otp_expired',
  'otp_too_many_attempts',
  'pin_already_set',
  'pin_too_weak',
  'pin_invalid',
  'pin_locked',
  'pin_not_set',
  'kyc_already_done',
  'kyc_required',
  'nin_already_registered',
  'recipient_not_found',
  'recipient_cannot_receive',
  'payment_auth_required',
  'payment_auth_invalid',
  'daily_limit_reached',
  'amount_invalid',
  'same_account',
  'idempotency_key_reused',
] as const;

export type KnownErrorCode = (typeof KNOWN_ERROR_CODES)[number];

/** Failure codes carried by a FAILED PaymentResult (not HTTP errors). */
export const KNOWN_FAILURE_CODES = ['insufficient_funds', 'declined', 'recipient_limit_reached'] as const;

export function isKnownErrorCode(code: string): code is KnownErrorCode {
  return (KNOWN_ERROR_CODES as readonly string[]).includes(code);
}

/** i18n key for an API error code; `errors.generic` when the code is unknown. */
export function errorKey(code: string | null | undefined): string {
  return code && isKnownErrorCode(code) ? `errors.${code}` : 'errors.generic';
}

/** i18n key for a payment failure code; `payment.failure.generic` when unknown. */
export function failureKey(code: string | null | undefined): string {
  return code && (KNOWN_FAILURE_CODES as readonly string[]).includes(code)
    ? `payment.failure.${code}`
    : 'payment.failure.generic';
}

/** The error code of anything thrown, or null. */
export function errorCode(error: unknown): string | null {
  return isApiError(error) ? error.code : null;
}

/** A calm, translated message for anything thrown by the API layer. */
export function errorMessage(error: unknown, t: TFunction): string {
  if (!isApiError(error)) return t('errors.generic');
  const attempts = error.details.attempts_left;
  const message = t(errorKey(error.code));
  if (typeof attempts === 'number' && (error.code === 'otp_invalid' || error.code === 'pin_invalid')) {
    return `${message} ${t('errors.attempts_left', { attempts })}`;
  }
  return message;
}
