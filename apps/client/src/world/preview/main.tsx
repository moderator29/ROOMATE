/** Entry point for the district harness at `/world.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DistrictPreview } from './DistrictPreview.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <DistrictPreview />
    </StrictMode>,
  );
}
