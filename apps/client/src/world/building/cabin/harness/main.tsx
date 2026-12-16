/** Entry point for the lift studio at `/lift.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../../styles/global.css';
import { LiftHarness } from './LiftHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <LiftHarness />
    </StrictMode>,
  );
}
