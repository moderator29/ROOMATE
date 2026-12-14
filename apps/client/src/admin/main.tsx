/**
 * The staff page, `/admin.html`: its own entry, outside the game.
 *
 * `docs/design/BACKEND-FRONTEND-PARITY.md` §7 asks for the admin panel
 * outside the player build. A separate page does that: the game's bundle
 * never imports this file or the screens behind it, so a player downloads
 * none of it, and a staff member does not have to boot the game to answer
 * a ticket. Every staff call is still refused by the database for a role
 * that may not make it, whatever this page draws.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/global.css';
import { ToastHost } from '../ui/index.ts';
import { AdminScreen } from '../screens/admin/AdminScreen.tsx';

const container = document.getElementById('root');
if (!container) throw new Error('No #root element in the page');

createRoot(container).render(
  <StrictMode>
    <AdminScreen />
    <ToastHost />
  </StrictMode>,
);
