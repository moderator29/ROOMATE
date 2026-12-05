import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/global.css';
import { NetApp } from './NetApp.tsx';

const container = document.getElementById('root');
if (!container) throw new Error('No #root element in the page');

createRoot(container).render(
  <StrictMode>
    <NetApp />
  </StrictMode>,
);
