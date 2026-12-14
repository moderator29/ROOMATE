/** Entry point for the planting harness at `/landscape.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LandscapePreview } from './LandscapePreview.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <LandscapePreview />
    </StrictMode>,
  );
}
