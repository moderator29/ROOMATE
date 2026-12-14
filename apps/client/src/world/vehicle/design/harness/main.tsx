/** Entry point for the vehicle showroom at `/vehicles.html`. Developer tool, not in the game build. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Showroom } from './Showroom.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <Showroom />
    </StrictMode>,
  );
}
