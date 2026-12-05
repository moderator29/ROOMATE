import { ModelViewer } from '../dev/ModelViewer.tsx';

/**
 * Routing is a single query flag for now. The start screen, lobby and house
 * view land here in prompt 02; the dev viewer is the only screen the character
 * work needs.
 */
export function App(): React.JSX.Element {
  const isDev = import.meta.env.DEV;
  const wantsViewer = new URLSearchParams(window.location.search).has('viewer');

  if (isDev && wantsViewer) return <ModelViewer />;

  return (
    <main
      style={{
        display: 'grid',
        placeItems: 'center',
        height: '100%',
        background: 'var(--c-wall-green)',
        color: 'var(--c-panel)',
        fontFamily: 'var(--font-display)',
      }}
    >
      <h1>ROOMATE</h1>
    </main>
  );
}
