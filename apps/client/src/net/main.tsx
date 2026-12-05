import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/global.css';
import { NetApp } from './NetApp.tsx';
import { primeServerUrl } from './config.ts';

const container = document.getElementById('root');
if (!container) throw new Error('No #root element in the page');

/*
 * Resolve where the server is before anything can try to reach it. The
 * harness connects from inside the tree, so priming after render would race
 * the first connection attempt. `primeServerUrl` never rejects.
 */
await primeServerUrl();

createRoot(container).render(
  <StrictMode>
    <NetApp />
  </StrictMode>,
);
