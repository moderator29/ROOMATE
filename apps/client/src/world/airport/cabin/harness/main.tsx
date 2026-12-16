/** Entry point for the airliner cabin studio at `/cabin.html`, and the flight at `?view=ride`. Developer tool. */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CabinStudio } from './CabinStudio.tsx';
import { FlightHarness } from './FlightHarness.tsx';

const ride = new URLSearchParams(window.location.search).get('view') === 'ride';

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(<StrictMode>{ride ? <FlightHarness /> : <CabinStudio />}</StrictMode>);
}
