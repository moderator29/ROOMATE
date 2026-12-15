/** Entry point for pitch film 2's cards at `/film2-card.html`. Developer tool, never in a build. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { FilmCard } from './FilmCard.tsx';
import '../styles/fonts.css';
import '../styles/tokens.css';

async function start(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('600 64px "Baloo 2"'),
      document.fonts.load('700 32px "Nunito"'),
    ]);
  } catch {
    /* A missing font falls back to the system face; the card still plays. */
  }
  const host = document.getElementById('root');
  if (host === null) return;
  createRoot(host).render(
    <StrictMode>
      <FilmCard />
    </StrictMode>,
  );
}

void start();
