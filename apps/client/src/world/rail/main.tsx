/** Entry point for the Riverside Central harness at `/rail.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles/global.css';
import { RailHarness } from './RailHarness.tsx';
import { RideHarness } from './ride/RideHarness.tsx';
import { KitSheet } from '../wayfinding/KitSheet.tsx';

const view = new URLSearchParams(window.location.search).get('view');

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      {view === 'ride' ? <RideHarness /> : view === 'kit' ? <KitSheet /> : <RailHarness />}
    </StrictMode>,
  );
}
