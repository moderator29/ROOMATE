import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import { Entrance } from './site/Entrance.tsx';
import { registerServiceWorker } from './platform/registerServiceWorker.ts';

const container = document.getElementById('root');
if (!container) throw new Error('No #root element in the page');

/*
 * The service worker is what makes Chrome offer to install the game, and
 * what lets an installed copy open offline. It does nothing in dev.
 */
registerServiceWorker();

/*
 * The entrance decides between the public site and the game from the
 * address (`site/siteRoute.ts`). The game's own start-up — the server
 * lookup, the first-tap audio unlock — runs as its bundle loads, so the
 * landing never waits on either.
 */
createRoot(container).render(
  <StrictMode>
    <Entrance />
  </StrictMode>,
);
