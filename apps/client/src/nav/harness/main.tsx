/** Entry point for the navigation harness at `/nav.html`. Developer tool, in no build. */

import { createRoot } from 'react-dom/client';
import '../../styles/global.css';
import { NavHarness } from './NavHarness.tsx';

const host = document.getElementById('root');
if (host !== null) createRoot(host).render(<NavHarness />);
