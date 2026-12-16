import { delay, http, HttpResponse, type JsonBodyType } from 'msw';
import type { KycLevel1Body, PaymentResult, Transaction } from '@/api/types';
import { PHONE_E164 } from '@/lib/phone';
import { BANKS, MOCK_EXPIRED_OTP_CODE, MOCK_OTP_CODE, MOCK_PHONES, WILAYAS } from './data';
import { getDb, maskPhone, mockId, saveDb, toMe, type MockUser } from './db';

/**
 * MSW handlers for every endpoint of API_CONTRACT_V1. Paths start with `*` so they match both the
 * same-origin dev proxy and an absolute VITE_API_BASE_URL. Scenarios are keyed on phone numbers and
 * codes (see ./data.ts and the README).
 */

let latencyMs = 0;
export function setMockLatency(ms: number): void {
  latencyMs = ms;
}

const WEAK_PINS = new Set(['000000', '111111', '123456', '654321', '121212', '112233', '999999']);
const OTP_ATTEMPTS = 3;

function error(status: number, code: string, message: string, details?: Record<string, unknown>, headers?: HeadersInit) {
  return HttpResponse.json(
    { error: { code, message, ...(details ? { details } : {}) } },
    { status, ...(headers ? { headers } : {}) },
  );
}

const unauthenticated = () => error(401, 'unauthenticated', 'Please log in.');

async function respond() {
  if (latencyMs > 0) await delay(latencyMs);
}

function currentUser(): MockUser | null {
  const db = getDb();
  return db.sessionPhone ? (db.users[db.sessionPhone] ?? null) : null;
}

function nextStep(u: MockUser) {
  if (!u.pin) return 'set_pin' as const;
  if (u.kyc_level < 1) return 'complete_kyc' as const;
  return 'ready' as const;
}

function record(ownerPhone: string, tx: Transaction) {
  const db = getDb();
  (db.transactions[ownerPhone] ??= []).unshift(tx);
}

function txFor(other: MockUser, direction: 'IN' | 'OUT', amount: number, status: string, id: string, failure: string | null = null): Transaction {
  return {
    id,
    type: 'P2P_TRANSFER',
    direction,
    amount,
    currency: 'DZD',
    status,
    failure_code: failure,
    counterparty: { display_name: other.display_name, phone_masked: maskPhone(other.phone) },
    created_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  };
}

function setStatus(ownerPhone: string, id: string, status: string) {
  const tx = getDb().transactions[ownerPhone]?.find((t) => t.id === id);
  if (tx) tx.status = status;
}

/** Moves the money for a completed transfer (debit payer, credit recipient). */
function settle(payer: MockUser, recipient: MockUser, amount: number) {
  payer.balance -= amount;
  payer.limits.daily_outflow_used += amount;
  recipient.balance += amount;
}

export const handlers = [
  // --- Auth -------------------------------------------------------------------------------------
  http.post('*/v1/auth/otp/request', async ({ request }) => {
    await respond();
    const { phone } = (await request.json()) as { phone?: string };
    if (!phone || !PHONE_E164.test(phone)) return error(422, 'phone_invalid', 'This phone number is not valid.');
    if (phone === MOCK_PHONES.rateLimited) {
      return error(429, 'rate_limited', 'Too many requests.', undefined, { 'Retry-After': '60' });
    }
    const id = mockId();
    getDb().otpRequests[id] = { phone, attemptsLeft: OTP_ATTEMPTS };
    saveDb();
    return HttpResponse.json({ otp_request_id: id, expires_in: 300, resend_after: 60 }, { status: 202 });
  }),

  http.post('*/v1/auth/otp/verify', async ({ request }) => {
    await respond();
    const body = (await request.json()) as { otp_request_id: string; code: string; device_id?: string };
    const db = getDb();
    const otp = db.otpRequests[body.otp_request_id];
    if (!otp || body.code === MOCK_EXPIRED_OTP_CODE) return error(400, 'otp_expired', 'This code has expired.');
    if (body.code !== MOCK_OTP_CODE) {
      otp.attemptsLeft -= 1;
      if (otp.attemptsLeft <= 0) {
        delete db.otpRequests[body.otp_request_id];
        saveDb();
        return error(400, 'otp_too_many_attempts', 'Too many wrong codes.');
      }
      saveDb();
      return error(400, 'otp_invalid', "This code isn't right.", { attempts_left: otp.attemptsLeft });
    }
    delete db.otpRequests[body.otp_request_id];
    let u = db.users[otp.phone];
    if (!u) {
      u = {
        id: mockId(),
        phone: otp.phone,
        display_name: null,
        kyc_level: 0,
        verified: false,
        pin: null,
        pinAttemptsLeft: 5,
        pinLocked: false,
        balance: 2_000_000, // demo money so new users can try a transfer
        limits: { balance_ceiling: 10_000_000, daily_outflow_limit: 5_000_000, daily_outflow_used: 0 },
        behaviour: 'completed',
      };
      db.users[otp.phone] = u;
    }
    db.sessionPhone = u.phone;
    saveDb();
    // Web: no tokens in the body (httpOnly cookies are set by the real server).
    return HttpResponse.json({ expires_in: 600, user: toMe(u), next_step: nextStep(u) });
  }),

  http.post('*/v1/auth/refresh', async () => {
    await respond();
    return currentUser() ? HttpResponse.json({ expires_in: 600 }) : error(401, 'session_expired', 'Your session has ended.');
  }),

  http.post('*/v1/auth/logout', async () => {
    await respond();
    getDb().sessionPhone = null;
    saveDb();
    return new HttpResponse(null, { status: 204 });
  }),

  // --- Me ---------------------------------------------------------------------------------------
  http.get('*/v1/me', async () => {
    await respond();
    const u = currentUser();
    return u ? HttpResponse.json(toMe(u)) : unauthenticated();
  }),

  http.put('*/v1/me/pin', async ({ request }) => {
    await respond();
    const u = currentUser();
    if (!u) return unauthenticated();
    const { pin } = (await request.json()) as { pin?: string };
    if (!pin || !/^\d{6}$/.test(pin)) return error(422, 'validation_error', 'Invalid PIN.', { fields: ['body.pin'] });
    if (u.pin) return error(409, 'pin_already_set', 'PIN already set.');
    if (WEAK_PINS.has(pin)) return error(422, 'pin_too_weak', 'This PIN is too easy to guess.');
    u.pin = pin;
    saveDb();
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('*/v1/me/kyc/level1', async ({ request }) => {
    await respond();
    const u = currentUser();
    if (!u) return unauthenticated();
    if (u.kyc_level >= 1) return error(409, 'kyc_already_done', 'Already done.');
    const body = (await request.json()) as Partial<KycLevel1Body>;
    const required: (keyof KycLevel1Body)[] = [
      'first_name', 'last_name', 'birth_date', 'birth_place', 'nationality', 'address', 'home_wilaya',
      'nin', 'id_document_number', 'id_issue_date', 'id_expiry_date', 'id_issue_place',
    ];
    const missing = required.filter((f) => !body[f]);
    if (body.nin && !/^\d{18}$/.test(body.nin)) missing.push('nin');
    if (body.home_wilaya && !WILAYAS.some((w) => w.name === body.home_wilaya)) missing.push('home_wilaya');
    if (missing.length) {
      return error(422, 'validation_error', 'Some fields are missing or invalid.', { fields: missing.map((f) => `body.${f}`) });
    }
    if (body.nin === '111111111111111111') return error(409, 'nin_already_registered', 'NIN already registered.');
    u.kyc_level = 1;
    u.display_name = `${body.first_name} ${(body.last_name ?? '').charAt(0)}.`;
    saveDb();
    return HttpResponse.json(toMe(u));
  }),

  http.get('*/v1/me/transactions', async ({ request }) => {
    await respond();
    const u = currentUser();
    if (!u) return unauthenticated();
    const url = new URL(request.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 20) || 20, 1), 100);
    const offset = Number(url.searchParams.get('cursor') ?? 0) || 0;
    const all = getDb().transactions[u.phone] ?? [];
    const items = all.slice(offset, offset + limit);
    const next = offset + limit < all.length ? String(offset + limit) : null;
    return HttpResponse.json({ items, next_cursor: next });
  }),

  // --- Payments ---------------------------------------------------------------------------------
  http.post('*/v1/payments/authorize', async ({ request }) => {
    await respond();
    const u = currentUser();
    if (!u) return unauthenticated();
    if (!u.pin) return error(409, 'pin_not_set', 'Set your PIN first.');
    if (u.pinLocked) return error(423, 'pin_locked', 'PIN locked for 30 minutes.');
    const { pin } = (await request.json()) as { pin?: string };
    if (pin !== u.pin) {
      u.pinAttemptsLeft -= 1;
      if (u.pinAttemptsLeft <= 0) {
        u.pinLocked = true;
        saveDb();
        return error(423, 'pin_locked', 'PIN locked for 30 minutes.');
      }
      saveDb();
      return error(403, 'pin_invalid', "This PIN isn't right.", { attempts_left: u.pinAttemptsLeft });
    }
    u.pinAttemptsLeft = 5;
    const token = `pat_${mockId()}`;
    getDb().paymentTokens[token] = { phone: u.phone, used: false };
    saveDb();
    return HttpResponse.json({ payment_auth_token: token, expires_in: 120 });
  }),

  http.get('*/v1/recipients/lookup', async ({ request }) => {
    await respond();
    if (!currentUser()) return unauthenticated();
    const phone = new URL(request.url).searchParams.get('phone') ?? '';
    if (!PHONE_E164.test(phone)) return error(422, 'phone_invalid', 'This phone number is not valid.');
    const r = getDb().users[phone];
    if (!r) return error(404, 'recipient_not_found', 'No AmanaPay account for this number.');
    if (r.kyc_level < 1) return error(409, 'recipient_cannot_receive', 'This person cannot receive money yet.');
    return HttpResponse.json({ user_id: r.id, display_name: r.display_name ?? '', verified: r.verified });
  }),

  http.post('*/v1/transfers', async ({ request }) => {
    await respond();
    const payer = currentUser();
    if (!payer) return unauthenticated();
    const db = getDb();
    const key = request.headers.get('Idempotency-Key');
    const raw = await request.text();
    if (!key) return error(400, 'validation_error', 'Idempotency-Key header is required.', { fields: ['header.Idempotency-Key'] });

    const stored = db.idempotency[key];
    if (stored) {
      if (stored.hash !== raw) return error(409, 'idempotency_key_reused', 'This key was used for another request.');
      return HttpResponse.json(stored.body as JsonBodyType, { status: stored.status });
    }

    const remember = (status: number, body: unknown) => {
      db.idempotency[key] = { hash: raw, status, body };
      saveDb();
      return HttpResponse.json(body as JsonBodyType, { status });
    };
    const fail = (status: number, code: string, message: string) => remember(status, { error: { code, message } });

    const token = request.headers.get('X-Payment-Auth');
    if (!token) return error(403, 'payment_auth_required', 'Confirm this payment with your PIN.');
    const auth = db.paymentTokens[token];
    if (!auth || auth.used || auth.phone !== payer.phone) {
      return error(403, 'payment_auth_invalid', 'Your confirmation has expired.');
    }
    auth.used = true;

    const body = JSON.parse(raw) as { recipient_user_id?: string; amount?: unknown; note?: string };
    if (payer.kyc_level < 1) return fail(403, 'kyc_required', 'Complete your identification first.');
    if (typeof body.amount !== 'number' || !Number.isSafeInteger(body.amount) || body.amount <= 0) {
      return fail(422, 'amount_invalid', 'Invalid amount.');
    }
    const amount = body.amount;
    const recipient = Object.values(db.users).find((u) => u.id === body.recipient_user_id);
    if (!recipient) return fail(404, 'recipient_not_found', 'Recipient not found.');
    if (recipient.phone === payer.phone) return fail(422, 'same_account', 'You cannot pay yourself.');
    if (recipient.kyc_level < 1) return fail(409, 'recipient_cannot_receive', 'Recipient cannot receive yet.');
    const remaining = payer.limits.daily_outflow_limit - payer.limits.daily_outflow_used;
    if (recipient.behaviour === 'daily_limit' || amount > remaining) {
      return fail(422, 'daily_limit_reached', 'Daily limit reached.');
    }

    const id = mockId();
    const result = (status: PaymentResult['status'], extra: Partial<PaymentResult> = {}): PaymentResult => ({
      transaction_id: id,
      status,
      amount,
      currency: 'DZD',
      failure_code: null,
      next_step: null,
      ...extra,
    });

    let out: PaymentResult;
    if (amount > payer.balance) {
      out = result('FAILED', { failure_code: 'insufficient_funds' });
    } else if (recipient.behaviour === 'declined') {
      out = result('FAILED', { failure_code: 'declined' });
    } else if (recipient.behaviour === 'recipient_limit') {
      out = result('FAILED', { failure_code: 'recipient_limit_reached' });
    } else if (recipient.behaviour === 'on_hold') {
      payer.balance -= amount; // held, pending review
      payer.limits.daily_outflow_used += amount;
      out = result('ON_HOLD', { next_step: 'under_review' });
    } else if (recipient.behaviour === 'challenge') {
      db.challenges[id] = { payerPhone: payer.phone, recipientPhone: recipient.phone, attemptsLeft: OTP_ATTEMPTS };
      out = result('CHALLENGE_REQUIRED', { next_step: 'confirm_identity' });
    } else {
      settle(payer, recipient, amount);
      record(recipient.phone, txFor(payer, 'IN', amount, 'COMPLETED', id));
      out = result('COMPLETED');
    }
    record(payer.phone, txFor(recipient, 'OUT', amount, out.status, id, out.failure_code));
    return remember(200, out);
  }),

  http.post('*/v1/transactions/:id/challenge/otp', async ({ params }) => {
    await respond();
    const u = currentUser();
    if (!u) return unauthenticated();
    const challenge = getDb().challenges[String(params.id)];
    if (!challenge || challenge.payerPhone !== u.phone) return error(404, 'transaction_not_found', 'Not found.');
    challenge.attemptsLeft = OTP_ATTEMPTS;
    saveDb();
    return HttpResponse.json({ expires_in: 300 }, { status: 202 });
  }),

  http.post('*/v1/transactions/:id/challenge/verify', async ({ params, request }) => {
    await respond();
    const u = currentUser();
    if (!u) return unauthenticated();
    const db = getDb();
    const id = String(params.id);
    const challenge = db.challenges[id];
    if (!challenge || challenge.payerPhone !== u.phone) return error(404, 'transaction_not_found', 'Not found.');
    const { code } = (await request.json()) as { code?: string };
    if (code !== MOCK_OTP_CODE) {
      challenge.attemptsLeft -= 1;
      saveDb();
      if (challenge.attemptsLeft <= 0) return error(400, 'otp_too_many_attempts', 'Too many wrong codes.');
      return error(400, 'otp_invalid', "This code isn't right.", { attempts_left: challenge.attemptsLeft });
    }
    const tx = db.transactions[u.phone]?.find((t) => t.id === id);
    const recipient = db.users[challenge.recipientPhone] as MockUser;
    const amount = tx?.amount ?? 0;
    delete db.challenges[id];
    let out: PaymentResult;
    if (amount > u.balance) {
      setStatus(u.phone, id, 'FAILED');
      out = { transaction_id: id, status: 'FAILED', amount, currency: 'DZD', failure_code: 'insufficient_funds', next_step: null };
    } else {
      settle(u, recipient, amount);
      setStatus(u.phone, id, 'COMPLETED');
      record(recipient.phone, txFor(u, 'IN', amount, 'COMPLETED', id));
      out = { transaction_id: id, status: 'COMPLETED', amount, currency: 'DZD', failure_code: null, next_step: null };
    }
    saveDb();
    return HttpResponse.json(out);
  }),

  // --- Reference --------------------------------------------------------------------------------
  http.get('*/v1/reference/wilayas', async () => {
    await respond();
    return HttpResponse.json(WILAYAS);
  }),

  http.get('*/v1/banks', async () => {
    await respond();
    return HttpResponse.json(BANKS);
  }),

  http.get('*/v1/banks/:code', async ({ params }) => {
    await respond();
    const bank = BANKS.find((b) => b.code === params.code);
    return bank
      ? HttpResponse.json(bank)
      : error(404, 'rib_unknown_bank', "We don't recognise this bank code.");
  }),

  http.post('*/v1/banks/rib-check', async ({ request }) => {
    await respond();
    const { rib = '' } = (await request.json()) as { rib?: string };
    const digits = rib.replace(/\s/g, '');
    if (!/^\d{20}$/.test(digits)) {
      return HttpResponse.json({ valid: false, error: 'rib_invalid_format', bank_code: null, bank_name: null });
    }
    const bank = BANKS.find((b) => b.code === digits.slice(0, 3));
    if (!bank) return HttpResponse.json({ valid: false, error: 'rib_unknown_bank', bank_code: digits.slice(0, 3), bank_name: null });
    // The real key check lives on the backend; the mock accepts any key.
    return HttpResponse.json({ valid: true, error: null, bank_code: bank.code, bank_name: bank.name });
  }),
];
