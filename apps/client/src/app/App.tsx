import { ModelViewer } from '../dev/ModelViewer.tsx';
import { HouseScene } from '../scene/HouseScene.tsx';

/**
 * Routing is a single query flag for now. The start screen, lobby and house
 * view land here in prompt 02; the dev viewer is the only screen the character
 * work needs.
 */
export function App(): React.JSX.Element {
  const isDev = import.meta.env.DEV;
  const query = new URLSearchParams(window.location.search);

  if (isDev && query.has('viewer')) return <ModelViewer />;
  if (isDev && query.has('room'))
    return (
      <div style={{ height: '100%' }} data-testid="house-scene">
        <HouseScene plan={query.has('plan')} />
      </div>
    );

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
