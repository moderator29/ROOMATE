/** Entry point for the render foundation's review page at `/render.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { FoundationHarness } from './FoundationHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <FoundationHarness />
    </StrictMode>,
  );
}
