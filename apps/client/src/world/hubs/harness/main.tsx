/** Entry point for the hubs harness at `/hubs.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../styles/global.css';
import { HubHarness } from './HubHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <HubHarness />
    </StrictMode>,
  );
}
