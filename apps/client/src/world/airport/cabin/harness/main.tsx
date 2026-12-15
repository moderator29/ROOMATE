/** Entry point for the airliner cabin studio at `/cabin.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CabinStudio } from './CabinStudio.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <CabinStudio />
    </StrictMode>,
  );
}
