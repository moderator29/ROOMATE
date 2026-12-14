/** Entry point for the airport harness at `/airport.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../styles/global.css';
import { AirportHarness } from './AirportHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <AirportHarness />
    </StrictMode>,
  );
}
