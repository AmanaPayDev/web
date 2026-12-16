/**
 * Compile-time drift check between the hand-written types (./types.ts) and the types generated
 * from the backend's OpenAPI schema (`npm run api:types` → ./schema.gen.ts). If the backend
 * changes a shape we rely on, `npm run typecheck` fails here. Nothing in this file runs.
 */
import type { components } from './schema.gen';
import type {
  AuthorizePaymentResponse,
  KycLevel1Body,
  Me,
  OtpRequestResponse,
  OtpVerifyBody,
  OtpVerifyResponse,
  PaymentResult,
  RecipientLookup,
  Transaction,
  TransactionPage,
  TransferBody,
  Wilaya,
} from './types';

type S = components['schemas'];

/** Resolves to `true` only if A is assignable to B. */
type Assignable<A, B> = [A] extends [B] ? true : false;
type Expect<T extends true> = T;

// Responses: what the server sends must fit what the app reads.
export type ResponseChecks = [
  Expect<Assignable<S['Me'], Me>>,
  Expect<Assignable<S['OtpRequestOut'], OtpRequestResponse>>,
  Expect<Assignable<S['VerifyOut'], OtpVerifyResponse>>,
  Expect<Assignable<S['TransactionOut'], Transaction>>,
  Expect<Assignable<S['TransactionPageOut'], TransactionPage>>,
  Expect<Assignable<S['AuthorizeOut'], AuthorizePaymentResponse>>,
  Expect<Assignable<S['RecipientOut'], RecipientLookup>>,
  Expect<Assignable<S['PaymentResultOut'], PaymentResult>>,
  Expect<Assignable<S['WilayaOut'], Wilaya>>,
];

// Requests: what the app sends must fit what the server accepts.
export type RequestChecks = [
  Expect<Assignable<OtpVerifyBody, S['OtpVerifyIn']>>,
  Expect<Assignable<KycLevel1Body, S['KycLevel1In']>>,
  Expect<Assignable<TransferBody, S['TransferIn']>>,
];
