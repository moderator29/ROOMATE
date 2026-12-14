/** Entry point for the Asset Gallery at `/assets.html`. Developer tool; not in any build. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles/global.css';
import { AssetGallery } from './AssetGallery.tsx';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <StrictMode>
      <AssetGallery />
    </StrictMode>,
  );
}
