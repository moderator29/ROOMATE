import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles/global.css';
import { Gallery } from './Gallery.tsx';

const container = document.getElementById('root');
if (!container) throw new Error('No #root element in the page');

createRoot(container).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
);
