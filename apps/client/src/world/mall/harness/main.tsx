/** Entry point for the mall harness at `/mall.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MallHarness } from './MallHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <MallHarness />
    </StrictMode>,
  );
}
