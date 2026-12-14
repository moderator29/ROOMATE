/** Entry point for the nightlife harness at `/nightlife.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles/global.css';
import { NightlifeHarness } from './NightlifeHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <NightlifeHarness />
    </StrictMode>,
  );
}
