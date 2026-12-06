/** Entry point for the traffic harness at `/transit.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TrafficHarness } from './TrafficHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <TrafficHarness />
    </StrictMode>,
  );
}
