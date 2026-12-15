/** Entry point for pitch film 3 at `/film3.html`. Developer tool, never in a build. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { FilmPage } from './FilmPage.tsx';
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
      <FilmPage />
    </StrictMode>,
  );
}

void start();
