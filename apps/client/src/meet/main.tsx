/** Entry point for the film Meet the Roommates at `/meet.html`. Developer tool, never in a build players get. */

import { createRoot } from 'react-dom/client';
import { MeetPage } from './MeetPage.tsx';
import '../styles/fonts.css';
import '../styles/tokens.css';

const host = document.getElementById('root');
if (host !== null) createRoot(host).render(<MeetPage />);
