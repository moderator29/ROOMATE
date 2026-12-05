import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import { App } from './app/App.tsx';
import { primeServerUrl } from './net/config.ts';

const container = document.getElementById('root');
if (!container) throw new Error('No #root element in the page');

/*
 * Resolve where the server is before the first render, so a player who goes
 * straight into a flat is not racing the lookup. `primeServerUrl` never
 * rejects: with no `/server.json` it leaves the build-time value in charge.
 */
await primeServerUrl();

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
