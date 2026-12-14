/** Entry point for the collection harness at `/collection.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CollectionHarness } from './CollectionHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <CollectionHarness />
    </StrictMode>,
  );
}
