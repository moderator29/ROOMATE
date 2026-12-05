/** Temporary preview entry for HUD screenshots. Deleted before hand-off. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/global.css';
import { FlatGame } from './FlatGame.tsx';

const container = document.getElementById('root');
if (!container) throw new Error('No #root element in the page');

createRoot(container).render(
  <StrictMode>
    <FlatGame characterId="boss" seed="FLAT3B" />
  </StrictMode>,
);
