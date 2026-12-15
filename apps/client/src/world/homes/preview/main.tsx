/** Entry point for the homes harness at `/homes.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HomesPreview } from './HomesPreview.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <HomesPreview />
    </StrictMode>,
  );
}
