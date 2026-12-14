/** Entry point for the sea and sky review page at `/sea.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SeaHarness } from './SeaHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <SeaHarness />
    </StrictMode>,
  );
}
