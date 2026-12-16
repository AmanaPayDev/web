import { isApiError } from '@/api/client';
import { errorCode } from '@/api/errors';
import { useCreateTransfer } from '@/api/hooks';
import type { SendAction, SendState } from './sendState';

/** Sends the transfer with the action's idempotency key; maps the outcome. Shared with retries. */
export function useSubmitTransfer(state: SendState, dispatch: (action: SendAction) => void) {
  const createTransfer = useCreateTransfer();
  const submit = (paymentAuthToken: string) => {
    if (!state.recipient || state.amount === null || !state.idempotencyKey) return;
    createTransfer.mutate(
      {
        recipient_user_id: state.recipient.user_id,
        amount: state.amount,
        ...(state.note ? { note: state.note } : {}),
        idempotencyKey: state.idempotencyKey,
        paymentAuthToken,
      },
      {
        onSuccess: (result) => dispatch({ type: 'outcome', outcome: { kind: 'result', result } }),
        onError: (error) => {
          const code = errorCode(error);
          if (code === 'payment_auth_invalid' || code === 'payment_auth_required') {
            dispatch({ type: 'authExpired' });
          } else if (!isApiError(error) || error.status === 0 || error.status >= 500) {
            dispatch({ type: 'outcome', outcome: { kind: 'interrupted' } });
          } else {
            dispatch({ type: 'outcome', outcome: { kind: 'requestError', code } });
          }
        },
      },
    );
  };
  return { submit, isPending: createTransfer.isPending };
}
