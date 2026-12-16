import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { RouterProvider } from 'react-router';
import { onSessionExpired } from '@/api/client';
import { PUBLIC_PATHS, type createAppRouter } from '@/router';

interface AppProps {
  queryClient: QueryClient;
  router: ReturnType<typeof createAppRouter>;
}

export function App({ queryClient, router }: AppProps) {
  useEffect(() => {
    // The session is gone (refresh failed): drop cached data and go to sign-in.
    onSessionExpired(() => {
      // Leave the protected screen first, then forget cached data (clearing while a guarded screen
      // is mounted would only trigger another /me fetch).
      const leave = PUBLIC_PATHS.includes(router.state.location.pathname)
        ? Promise.resolve()
        : router.navigate('/sign-in', { replace: true });
      void leave.then(() => queryClient.clear());
    });
    return () => onSessionExpired(null);
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
