/** Entry point for the districts review page at `/districts.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DistrictsHarness } from './DistrictsHarness.tsx';
import '../../styles/fonts.css';

/* The signs are drawn in the game's own type, so it must be loaded before they are. */
async function start(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('700 64px "Baloo 2"'),
      document.fonts.load('600 64px "Baloo 2"'),
    ]);
  } catch {
    /* A missing font falls back to the system face; the page still works. */
  }
  const host = document.getElementById('root');
  if (host === null) return;
  createRoot(host).render(
    <StrictMode>
      <DistrictsHarness />
    </StrictMode>,
  );
}

void start();
