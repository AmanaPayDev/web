import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import i18n from '@/i18n';
import { resetMockDb } from '@/mocks/db';
import { server } from '@/mocks/node';

// Full-app flows render several screens; give findBy* some slack on slow CI machines.
configure({ asyncUtilTimeout: 4000 });

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));

beforeEach(async () => {
  resetMockDb();
  localStorage.clear();
  await i18n.changeLanguage('fr');
});

afterEach(() => server.resetHandlers());

afterAll(() => server.close());
