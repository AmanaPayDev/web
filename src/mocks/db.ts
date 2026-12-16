import type { Me, Transaction } from '@/api/types';
import { MOCK_PHONES, MOCK_PIN } from './data';

export type TransferBehaviour =
  | 'completed'
  | 'on_hold'
  | 'challenge'
  | 'declined'
  | 'recipient_limit'
  | 'daily_limit';

export interface MockUser {
  id: string;
  phone: string;
  display_name: string | null;
  kyc_level: number;
  verified: boolean;
  pin: string | null;
  pinAttemptsLeft: number;
  pinLocked: boolean;
  balance: number;
  limits: Me['limits'];
  /** How a transfer *to* this user behaves in the mocks. */
  behaviour: TransferBehaviour;
}

export interface MockDb {
  users: Record<string, MockUser>;
  sessionPhone: string | null;
  otpRequests: Record<string, { phone: string; attemptsLeft: number }>;
  paymentTokens: Record<string, { phone: string; used: boolean }>;
  idempotency: Record<string, { hash: string; status: number; body: unknown }>;
  /** Per-owner history, newest first. */
  transactions: Record<string, Transaction[]>;
  challenges: Record<string, { payerPhone: string; recipientPhone: string; attemptsLeft: number; note?: string }>;
}

const LIMITS = { balance_ceiling: 10_000_000, daily_outflow_limit: 5_000_000, daily_outflow_used: 1_250_000 };

export function mockId(): string {
  return crypto.randomUUID();
}

export function maskPhone(phone: string): string {
  return `${phone.slice(0, 5)}****${phone.slice(-2)}`;
}

function user(phone: string, partial: Partial<MockUser>): MockUser {
  return {
    id: mockId(),
    phone,
    display_name: null,
    kyc_level: 1,
    verified: true,
    pin: MOCK_PIN,
    pinAttemptsLeft: 5,
    pinLocked: false,
    balance: 2_000_000,
    limits: { ...LIMITS, daily_outflow_used: 0 },
    behaviour: 'completed',
    ...partial,
  };
}

function seedHistory(others: MockUser[]): Transaction[] {
  const statuses: Transaction['status'][] = ['COMPLETED', 'COMPLETED', 'COMPLETED', 'ON_HOLD', 'COMPLETED', 'FAILED'];
  const start = Date.parse('2026-12-14T10:15:00Z');
  return Array.from({ length: 28 }, (_, i) => {
    const other = others[i % others.length] as MockUser;
    const incoming = i % 3 === 1;
    const status = incoming ? 'COMPLETED' : (statuses[i % statuses.length] as string);
    return {
      id: mockId(),
      type: 'P2P_TRANSFER',
      direction: incoming ? 'IN' : 'OUT',
      amount: 150_000 + ((i * 7_350_00) % 4_000_000) + (i % 4) * 25,
      currency: 'DZD',
      status,
      failure_code: status === 'FAILED' ? 'insufficient_funds' : null,
      counterparty: { display_name: other.display_name, phone_masked: maskPhone(other.phone) },
      created_at: new Date(start - i * 7 * 3_600_000).toISOString().replace('.000Z', 'Z'),
    } satisfies Transaction;
  });
}

export function createSeedDb(): MockDb {
  const recipients = [
    user(MOCK_PHONES.completed, { display_name: 'Karim M.' }),
    user(MOCK_PHONES.onHold, { display_name: 'Sofiane R.', behaviour: 'on_hold' }),
    user(MOCK_PHONES.challenge, { display_name: 'Nadia K.', verified: false, behaviour: 'challenge' }),
    user(MOCK_PHONES.declined, { display_name: 'Yacine T.', behaviour: 'declined' }),
    user(MOCK_PHONES.recipientLimit, { display_name: 'Lina H.', behaviour: 'recipient_limit' }),
    user(MOCK_PHONES.cannotReceive, { display_name: null, kyc_level: 0, verified: false }),
    user(MOCK_PHONES.dailyLimit, { display_name: 'Rania D.', behaviour: 'daily_limit' }),
  ];
  const demo = user(MOCK_PHONES.demo, {
    display_name: 'Amina B.',
    balance: 4_512_050,
    limits: { ...LIMITS },
  });
  const needsKyc = user(MOCK_PHONES.needsKyc, { kyc_level: 0, verified: false, balance: 0 });

  const users: Record<string, MockUser> = {};
  for (const u of [demo, needsKyc, ...recipients]) users[u.phone] = u;

  return {
    users,
    sessionPhone: null,
    otpRequests: {},
    paymentTokens: {},
    idempotency: {},
    transactions: { [demo.phone]: seedHistory(recipients.filter((r) => r.display_name)) },
    challenges: {},
  };
}

// --- State holder (optionally persisted in sessionStorage in the browser) ------------------------

const STORAGE_KEY = 'amanapay.mock-db';
let persist = false;
let db: MockDb = createSeedDb();

export function enableMockPersistence(): void {
  persist = true;
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) db = JSON.parse(saved) as MockDb;
  } catch {
    // ignore corrupt state
  }
}

export function getDb(): MockDb {
  return db;
}

export function saveDb(): void {
  if (!persist) return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // storage full or unavailable: keep in memory
  }
}

/** Resets the mock state (tests call this between cases). */
export function resetMockDb(mutate?: (db: MockDb) => void): MockDb {
  db = createSeedDb();
  mutate?.(db);
  saveDb();
  return db;
}

export function toMe(u: MockUser): Me {
  return {
    id: u.id,
    phone: u.phone,
    kind: 'INDIVIDUAL',
    display_name: u.display_name,
    kyc_level: u.kyc_level,
    has_pin: u.pin !== null,
    wallet: { balance: u.balance, currency: 'DZD' },
    limits: { ...u.limits },
    merchant: null,
  };
}
