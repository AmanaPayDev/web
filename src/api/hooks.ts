import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { getDeviceId, getDeviceName } from '@/lib/device';
import { api, isApiError, type TransferRequest } from './client';
import type { KycLevel1Body, Me, PaymentResult } from './types';

export const queryKeys = {
  me: ['me'] as const,
  transactions: ['transactions'] as const,
  recentTransactions: ['transactions', 'recent'] as const,
  transactionPages: ['transactions', 'pages'] as const,
  wilayas: ['reference', 'wilayas'] as const,
};

/** Don't retry client errors (4xx); retry network/server errors once. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
  return failureCount < 1;
}

function refreshWallet(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.me }),
    queryClient.invalidateQueries({ queryKey: queryKeys.transactions }),
  ]);
}

// --- Queries ------------------------------------------------------------------------------------

export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: api.getMe, retry: shouldRetry });
}

export function useRecentTransactions(limit = 5) {
  return useQuery({
    queryKey: [...queryKeys.recentTransactions, limit],
    queryFn: () => api.listTransactions({ limit }),
  });
}

export function useTransactionPages(pageSize = 20) {
  return useInfiniteQuery({
    queryKey: [...queryKeys.transactionPages, pageSize],
    queryFn: ({ pageParam }) => api.listTransactions({ cursor: pageParam, limit: pageSize }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  });
}

export function useWilayas() {
  return useQuery({
    queryKey: queryKeys.wilayas,
    queryFn: api.listWilayas,
    staleTime: Infinity,
  });
}

// --- Auth ---------------------------------------------------------------------------------------

export function useRequestOtp() {
  return useMutation({ mutationFn: (phone: string) => api.requestOtp(phone) });
}

export function useVerifyOtp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { otpRequestId: string; code: string }) =>
      api.verifyOtp({
        otp_request_id: input.otpRequestId,
        code: input.code,
        device_id: getDeviceId(),
        device_name: getDeviceName(),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData<Me>(queryKeys.me, data.user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.logout,
    // Whatever the server says, forget everything we hold about the user.
    onSettled: () => queryClient.clear(),
  });
}

export function useSetPin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (pin: string) => api.setPin(pin),
    onSuccess: () => {
      queryClient.setQueryData<Me>(queryKeys.me, (me) => (me ? { ...me, has_pin: true } : me));
      return queryClient.invalidateQueries({ queryKey: queryKeys.me });
    },
  });
}

export function useSubmitKyc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: KycLevel1Body) => api.submitKyc(body),
    onSuccess: (me) => queryClient.setQueryData<Me>(queryKeys.me, me),
  });
}

// --- Payments -----------------------------------------------------------------------------------

export function useLookupRecipient() {
  return useMutation({ mutationFn: (phone: string) => api.lookupRecipient(phone) });
}

export function useAuthorizePayment() {
  return useMutation({ mutationFn: (pin: string) => api.authorizePayment(pin) });
}

export function useCreateTransfer() {
  const queryClient = useQueryClient();
  return useMutation<PaymentResult, Error, TransferRequest>({
    mutationFn: (request) => api.createTransfer(request),
    onSettled: () => refreshWallet(queryClient),
  });
}

export function useSendChallengeOtp() {
  return useMutation({ mutationFn: (transactionId: string) => api.sendChallengeOtp(transactionId) });
}

export function useVerifyChallenge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { transactionId: string; code: string }) =>
      api.verifyChallenge(input.transactionId, input.code),
    onSettled: () => refreshWallet(queryClient),
  });
}
