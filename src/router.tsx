import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { AdminPlaceholder } from '@/features/admin/AdminPlaceholder';
import { RequireAuth } from '@/features/auth/guards';
import { KycPage } from '@/features/auth/KycPage';
import { SetPinPage } from '@/features/auth/SetPinPage';
import { SignInPage } from '@/features/auth/SignInPage';
import { HistoryPage } from '@/features/history/HistoryPage';
import { HomePage } from '@/features/home/HomePage';
import { LandingPage } from '@/features/landing/LandingPage';
import { NotFoundPage } from '@/features/NotFoundPage';
import { SendPage } from '@/features/send/SendPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { APP_HOME } from '@/paths';

/** Pages that work without a session (no redirect to sign-in when it expires there). */
export const PUBLIC_PATHS = ['/', '/sign-in'];

export const routes: RouteObject[] = [
  // Public landing page. It makes no API calls, so anonymous visitors are never bounced to sign-in.
  { path: '/', element: <LandingPage /> },
  { path: '/sign-in', element: <SignInPage /> },
  { path: '/onboarding/pin', element: <SetPinPage /> },
  { path: '/onboarding/kyc', element: <KycPage /> },
  // Staff area: out of scope for this increment (will be a protected, staff-only route).
  { path: '/admin/*', element: <AdminPlaceholder /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: APP_HOME, element: <HomePage /> },
          { path: 'send', element: <SendPage /> },
          { path: 'history', element: <HistoryPage /> },
          { path: 'settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
