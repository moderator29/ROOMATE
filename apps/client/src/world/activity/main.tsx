/** Entry point for the sports centre harness at `/activity.html`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ActivityHarness } from './ActivityHarness.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <ActivityHarness />
    </StrictMode>,
  );
}
