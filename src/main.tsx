import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from '@/app/app';

async function start() {
  if (import.meta.env.VITE_USE_MOCKS === 'true') {
    const { enableMocks } = await import('@/mocks');
    await enableMocks();
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

start();
