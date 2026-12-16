/** Entry point for film 1 slot takes at `/film1takes.html`. Developer tool, never in a build. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TakesPage } from './TakesPage.tsx';
import '../styles/fonts.css';
import '../styles/tokens.css';

async function start(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('600 64px "Baloo 2"'),
      document.fonts.load('700 32px "Nunito"'),
      document.fonts.load('800 32px "Nunito"'),
    ]);
  } catch {
    /* A missing font falls back to the system face; the film still plays. */
  }
  const host = document.getElementById('root');
  if (host === null) return;
  createRoot(host).render(
    <StrictMode>
      <TakesPage />
    </StrictMode>,
  );
}

void start();
