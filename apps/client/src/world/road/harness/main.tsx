/** Entry point for the road kit harness at `/roads.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RoadHarness } from './RoadHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <RoadHarness />
    </StrictMode>,
  );
}
