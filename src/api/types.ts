/**
 * API v1 types, hand-written from repos/backend/docs/API_CONTRACT_V1.md (draft 2026-12-14).
 * Once the backend publishes openapi.json, run `npm run api:types` (writes schema.gen.ts) and
 * re-export from there instead. Amounts are integer centimes; timestamps are ISO 8601 UTC strings.
 */

export type Uuid = string;
export type IsoDateTime = string;
/** Integer DZD centimes. Never a float. */
export type Centimes = number;
export type Currency = 'DZD';

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

// --- Auth ---------------------------------------------------------------------------------------

export interface OtpRequestBody {
  phone: string;
}

export interface OtpRequestResponse {
  otp_request_id: Uuid;
  expires_in: number;
  resend_after: number;
}

export interface OtpVerifyBody {
  otp_request_id: Uuid;
  code: string;
  device_id: string;
  device_name: string;
}

export type NextStep = 'set_pin' | 'complete_kyc' | 'ready';

/** Web gets no tokens in the body: the server sets httpOnly cookies. */
export interface OtpVerifyResponse {
  expires_in: number;
  user: Me;
  next_step: NextStep;
}

// --- Me -----------------------------------------------------------------------------------------

export type UserKind = 'INDIVIDUAL' | 'MERCHANT';

export interface Wallet {
  balance: Centimes;
  currency: Currency;
}

export interface Limits {
  balance_ceiling: Centimes;
  daily_outflow_limit: Centimes;
  daily_outflow_used: Centimes;
}

export interface MerchantProfile {
  id: Uuid;
  display_name: string;
  category: string;
  wilaya: string;
}

export interface Me {
  id: Uuid;
  phone: string;
  kind: UserKind;
  display_name: string | null;
  kyc_level: number;
  has_pin: boolean;
  wallet: Wallet;
  limits: Limits;
  merchant: MerchantProfile | null;
}

export interface SetPinBody {
  pin: string;
}

/** Identification form, Instruction 06-2025 Annex I. Dates are YYYY-MM-DD. */
export interface KycLevel1Body {
  first_name: string;
  last_name: string;
  birth_date: string;
  birth_place: string;
  nationality: string;
  address: string;
  home_wilaya: string;
  nin: string;
  id_document_number: string;
  id_issue_date: string;
  id_expiry_date: string;
  id_issue_place: string;
}

// --- Transactions -------------------------------------------------------------------------------

export type TransactionType = 'P2P_TRANSFER' | (string & {});
export type TransactionDirection = 'OUT' | 'IN';

/** The contract lists these and "…": unknown statuses must still render. */
export type TransactionStatus =
  | 'PENDING'
  | 'AUTHORIZED'
  | 'COMPLETED'
  | 'ON_HOLD'
  | 'CHALLENGE_REQUIRED'
  | 'FAILED'
  | 'REVERSED'
  | 'DISPUTED'
  | (string & {});

export interface Counterparty {
  display_name: string | null;
  phone_masked: string | null;
}

export interface Transaction {
  id: Uuid;
  type: TransactionType;
  direction: TransactionDirection;
  amount: Centimes;
  currency: Currency;
  status: TransactionStatus;
  failure_code: string | null;
  counterparty: Counterparty | null;
  created_at: IsoDateTime;
}

export interface TransactionPage {
  items: Transaction[];
  next_cursor: string | null;
}

// --- Payments -----------------------------------------------------------------------------------

export interface AuthorizePaymentBody {
  pin: string;
}

export interface AuthorizePaymentResponse {
  payment_auth_token: string;
  expires_in: number;
}

export interface RecipientLookup {
  user_id: Uuid;
  display_name: string;
  verified: boolean;
}

export interface TransferBody {
  recipient_user_id: Uuid;
  amount: Centimes;
  note?: string;
}

export type PaymentStatus = 'COMPLETED' | 'ON_HOLD' | 'CHALLENGE_REQUIRED' | 'FAILED';
export type PaymentFailureCode = 'insufficient_funds' | 'declined' | 'recipient_limit_reached';
export type PaymentNextStep = 'under_review' | 'confirm_identity';

export interface PaymentResult {
  transaction_id: Uuid;
  status: PaymentStatus;
  amount: Centimes;
  currency: Currency;
  failure_code: PaymentFailureCode | (string & {}) | null;
  next_step: PaymentNextStep | null;
}

export interface ChallengeOtpResponse {
  expires_in: number;
}

export interface ChallengeVerifyBody {
  code: string;
}

// --- Reference ----------------------------------------------------------------------------------

export interface Wilaya {
  code: string;
  name: string;
}
