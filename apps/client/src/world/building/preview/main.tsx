/** Entry point for the architecture harness at `/architecture.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ArchitecturePreview } from './ArchitecturePreview.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <ArchitecturePreview />
    </StrictMode>,
  );
}
