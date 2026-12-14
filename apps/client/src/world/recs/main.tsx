/** Entry point for the recommendations yard at `/recs.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RecsPage } from './RecsPage.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <RecsPage />
    </StrictMode>,
  );
}
