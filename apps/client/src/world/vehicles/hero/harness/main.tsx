/** Entry point for the hero car studio at `/car.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CarStudio } from './CarStudio.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <CarStudio />
    </StrictMode>,
  );
}
