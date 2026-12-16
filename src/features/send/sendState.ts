import type { PaymentResult, RecipientLookup } from '@/api/types';

export type SendStep = 'recipient' | 'amount' | 'review' | 'pin' | 'outcome';

export const FORM_STEPS: SendStep[] = ['recipient', 'amount', 'review', 'pin'];

export interface Recipient extends RecipientLookup {
  phone: string;
}

export type Outcome =
  | { kind: 'result'; result: PaymentResult }
  /** The API refused the request (daily_limit_reached, kyc_required, …). */
  | { kind: 'requestError'; code: string | null }
  /** Network failure while sending: we don't know if it went through. Retry is safe. */
  | { kind: 'interrupted' };

export interface SendState {
  step: SendStep;
  recipient: Recipient | null;
  amount: number | null;
  note: string;
  /** One key per payment action; kept across retries, dropped when the payment details change. */
  idempotencyKey: string | null;
  /** Single-use token from /payments/authorize, kept only to retry an interrupted request. */
  paymentAuthToken: string | null;
  outcome: Outcome | null;
  /** Error code to explain on the PIN step (e.g. the confirmation expired). */
  pinNotice: string | null;
}

export const initialSendState: SendState = {
  step: 'recipient',
  recipient: null,
  amount: null,
  note: '',
  idempotencyKey: null,
  paymentAuthToken: null,
  outcome: null,
  pinNotice: null,
};

export type SendAction =
  | { type: 'recipientChosen'; recipient: Recipient }
  | { type: 'amountChosen'; amount: number; note: string }
  | { type: 'confirmed'; idempotencyKey: string }
  | { type: 'authorized'; paymentAuthToken: string }
  | { type: 'outcome'; outcome: Outcome }
  | { type: 'authExpired' }
  | { type: 'goTo'; step: 'recipient' | 'amount' | 'review' }
  | { type: 'reset' };

export function sendReducer(state: SendState, action: SendAction): SendState {
  switch (action.type) {
    case 'recipientChosen':
      return {
        ...state,
        recipient: action.recipient,
        step: 'amount',
        idempotencyKey: state.recipient?.user_id === action.recipient.user_id ? state.idempotencyKey : null,
      };
    case 'amountChosen': {
      const changed = action.amount !== state.amount || action.note !== state.note;
      return {
        ...state,
        amount: action.amount,
        note: action.note,
        step: 'review',
        idempotencyKey: changed ? null : state.idempotencyKey,
      };
    }
    case 'confirmed':
      return {
        ...state,
        step: 'pin',
        pinNotice: null,
        idempotencyKey: state.idempotencyKey ?? action.idempotencyKey,
      };
    case 'authorized':
      return { ...state, paymentAuthToken: action.paymentAuthToken };
    case 'outcome':
      return { ...state, step: 'outcome', outcome: action.outcome };
    case 'authExpired':
      return { ...state, step: 'pin', paymentAuthToken: null, outcome: null, pinNotice: 'payment_auth_invalid' };
    case 'goTo':
      return { ...state, step: action.step, outcome: null, paymentAuthToken: null, pinNotice: null };
    case 'reset':
      return initialSendState;
  }
}
