import { QueryClient } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { App } from '@/App';
import { resetMockDb, type MockDb } from '@/mocks/db';
import { MOCK_PHONES } from '@/mocks/data';
import { routes } from '@/router';

/** Renders the whole app (real router, real API client) against the MSW mocks. */
export function renderApp(path: string, options: { signedInAs?: string | null } = {}) {
  const { signedInAs = MOCK_PHONES.demo } = options;
  const db: MockDb = resetMockDb((d) => {
    d.sessionPhone = signedInAs;
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  const utils = render(<App queryClient={queryClient} router={router} />);
  return { ...utils, user, router, queryClient, db };
}
