import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/i18n';
import '@/styles/index.css';
import { App } from './App';
import { createQueryClient } from './queryClient';
import { createAppRouter } from './router';

async function enableMocks() {
  // Dev-only: tree-shaken from production builds.
  if (import.meta.env.DEV && import.meta.env.VITE_API_MOCKS === 'true') {
    const { startMockWorker } = await import('./mocks/browser');
    await startMockWorker();
  }
}

void enableMocks().then(() => {
  const root = document.getElementById('root');
  if (!root) throw new Error('Missing #root');
  createRoot(root).render(
    <StrictMode>
      <App queryClient={createQueryClient()} router={createAppRouter()} />
    </StrictMode>,
  );
});
