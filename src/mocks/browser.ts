import { setupWorker } from 'msw/browser';
import { enableMockPersistence } from './db';
import { handlers, setMockLatency } from './handlers';

/** Dev only (VITE_API_MOCKS=true): intercepts /v1 calls in the browser. */
export async function startMockWorker(): Promise<void> {
  enableMockPersistence(); // survive reloads within the tab
  setMockLatency(350); // make loading states visible
  const worker = setupWorker(...handlers);
  await worker.start({
    onUnhandledFrame: 'bypass',
    serviceWorker: { url: '/mockServiceWorker.js' },
  });
  console.info('[AmanaPay] API mocks enabled. Demo user: 0555 12 34 56, code 123456, PIN 482613.');
}
