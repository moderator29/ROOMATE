import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import { App } from './app/App.tsx';
import { primeServerUrl } from './net/config.ts';
import { registerServiceWorker } from './platform/registerServiceWorker.ts';
import { unlockAudioOnFirstTap } from './platform/unlockAudioOnFirstTap.ts';
import { startSimClockSave } from './state/simClock.ts';

const container = document.getElementById('root');
if (!container) throw new Error('No #root element in the page');

/*
 * Resolve where the server is before the first render, so a player who goes
 * straight into a flat is not racing the lookup. `primeServerUrl` never
 * rejects: with no `/server.json` it leaves the build-time value in charge.
 */
await primeServerUrl();

/*
 * The service worker is what makes Chrome offer to install the game, and
 * what lets an installed copy open offline. It does nothing in dev.
 */
registerServiceWorker();

/*
 * An iPhone drops every sound until an audio context is started inside a
 * real gesture. This arms the first one, whichever button it lands on.
 */
unlockAudioOnFirstTap();

/*
 * The sim clock is put back before anything is built, so the first place
 * opens on the minute the player left (W-09).
 */
startSimClockSave();

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
