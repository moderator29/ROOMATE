/** Entry point for the Riverside Central harness at `/rail.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles/global.css';
import { RailHarness } from './RailHarness.tsx';
import { RideHarness } from './ride/RideHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      {new URLSearchParams(window.location.search).get('view') === 'ride' ? (
        <RideHarness />
      ) : (
        <RailHarness />
      )}
    </StrictMode>,
  );
}
