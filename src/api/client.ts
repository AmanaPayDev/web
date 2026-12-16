import type {
  ApiErrorBody,
  AuthorizePaymentResponse,
  ChallengeOtpResponse,
  KycLevel1Body,
  Me,
  OtpRequestResponse,
  OtpVerifyBody,
  OtpVerifyResponse,
  PaymentResult,
  RecipientLookup,
  TransactionPage,
  TransferBody,
  Wilaya,
} from './types';

/**
 * The single HTTP client for the AmanaPay API. Components never call fetch directly: they use the
 * TanStack Query hooks in ./hooks, which call `api` below.
 *
 * Web auth uses httpOnly cookies set by the server, so every request sends
 * `credentials: "include"` and the `X-AmanaPay-Client: web` header (also the CSRF guard).
 */

export const CLIENT_HEADER = 'X-AmanaPay-Client';
export const CLIENT_NAME = 'web';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** True when the error means "no valid session": the user must sign in again. */
export function isUnauthenticated(error: unknown): boolean {
  return isApiError(error) && error.status === 401;
}

function apiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
  return configured || window.location.origin;
}

type QueryValue = string | number | null | undefined;

interface RequestOptions {
  body?: unknown;
  headers?: Record<string, string>;
  query?: Record<string, QueryValue>;
  /** Don't try a cookie refresh on 401 (auth endpoints themselves). */
  skipRefresh?: boolean;
}

let sessionExpiredHandler: (() => void) | null = null;

/** Called once the session is gone for good (refresh failed). The app redirects to sign-in. */
export function onSessionExpired(handler: (() => void) | null): void {
  sessionExpiredHandler = handler;
}

let refreshInFlight: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshInFlight ??= send('POST', '/v1/auth/refresh', { skipRefresh: true })
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

async function send<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const url = new URL(apiBaseUrl() + path);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== null && value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    [CLIENT_HEADER]: CLIENT_NAME,
    ...options.headers,
  };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers,
      credentials: 'include',
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Network request failed');
  }

  if (response.status === 401 && !options.skipRefresh) {
    if (await refreshSession()) {
      return send<T>(method, path, { ...options, skipRefresh: true });
    }
    sessionExpiredHandler?.();
  }

  if (!response.ok) {
    throw await toApiError(response);
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as Partial<ApiErrorBody>;
    if (body.error && typeof body.error.code === 'string') {
      const details: Record<string, unknown> = { ...(body.error.details ?? {}) };
      const retryAfter = response.headers.get('Retry-After');
      if (retryAfter) details.retry_after = Number(retryAfter);
      return new ApiError(response.status, body.error.code, body.error.message ?? '', details);
    }
  } catch {
    // Not JSON: fall through to a generic error.
  }
  return new ApiError(response.status, `http_${response.status}`, response.statusText);
}

export interface TransferRequest extends TransferBody {
  /** One UUID per user action, reused when the same action is retried. */
  idempotencyKey: string;
  paymentAuthToken: string;
}

export const api = {
  requestOtp: (phone: string) =>
    send<OtpRequestResponse>('POST', '/v1/auth/otp/request', { body: { phone }, skipRefresh: true }),

  verifyOtp: (body: OtpVerifyBody) =>
    send<OtpVerifyResponse>('POST', '/v1/auth/otp/verify', { body, skipRefresh: true }),

  logout: () => send<void>('POST', '/v1/auth/logout', { skipRefresh: true }),

  getMe: () => send<Me>('GET', '/v1/me'),

  setPin: (pin: string) => send<void>('PUT', '/v1/me/pin', { body: { pin } }),

  submitKyc: (body: KycLevel1Body) => send<Me>('POST', '/v1/me/kyc/level1', { body }),

  listTransactions: (params: { cursor?: string | null; limit?: number } = {}) =>
    send<TransactionPage>('GET', '/v1/me/transactions', {
      query: { cursor: params.cursor, limit: params.limit ?? 20 },
    }),

  authorizePayment: (pin: string) =>
    send<AuthorizePaymentResponse>('POST', '/v1/payments/authorize', { body: { pin } }),

  lookupRecipient: (phone: string) =>
    send<RecipientLookup>('GET', '/v1/recipients/lookup', { query: { phone } }),

  createTransfer: ({ idempotencyKey, paymentAuthToken, ...body }: TransferRequest) =>
    send<PaymentResult>('POST', '/v1/transfers', {
      body,
      headers: { 'Idempotency-Key': idempotencyKey, 'X-Payment-Auth': paymentAuthToken },
    }),

  sendChallengeOtp: (transactionId: string) =>
    send<ChallengeOtpResponse>(
      'POST',
      `/v1/transactions/${encodeURIComponent(transactionId)}/challenge/otp`,
    ),

  verifyChallenge: (transactionId: string, code: string) =>
    send<PaymentResult>(
      'POST',
      `/v1/transactions/${encodeURIComponent(transactionId)}/challenge/verify`,
      { body: { code } },
    ),

  listWilayas: () => send<Wilaya[]>('GET', '/v1/reference/wilayas'),
};

/** A fresh idempotency key for a new user action. */
export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}
