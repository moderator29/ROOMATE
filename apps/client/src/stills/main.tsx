/**
 * The photographer's own sets at `/stills.html` (dev server only, never in
 * a build): `?set=flat&hour=<h>[&fridge=1][&home=glasshouse]` is Flat 3B (or
 * the glass house) as the game draws it, and `?set=studio` is a plain lit floor for cut-outs of the cast.
 */

import { createRoot } from 'react-dom/client';
import '../styles/fonts.css';
import '../styles/tokens.css';
import { FlatSet } from './FlatSet.tsx';
import { StudioSet } from './StudioSet.tsx';

const host = document.getElementById('root');
const query = new URLSearchParams(window.location.search);
if (host !== null) {
  createRoot(host).render(
    query.get('set') === 'studio' ? <StudioSet query={query} /> : <FlatSet query={query} />,
  );
}
