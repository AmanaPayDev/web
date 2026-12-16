import { QueryClient } from '@tanstack/react-query';
import { shouldRetry } from '@/api/hooks';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, refetchOnWindowFocus: true, staleTime: 15_000 },
      mutations: { retry: false },
    },
  });
}
