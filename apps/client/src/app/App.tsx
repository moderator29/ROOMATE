import { ModelViewer } from '../dev/ModelViewer.tsx';
import { HouseScene } from '../scene/HouseScene.tsx';
import { CharacterRig } from '../scene/CharacterRig.tsx';
import { characterIdSchema } from '@roomate/shared';
import { DEFAULT_CHARACTER_ID, MOVEMENT } from '@roomate/content';

/**
 * Routing is a single query flag for now. The start screen, lobby and house
 * view land here in prompt 02; the dev viewer is the only screen the character
 * work needs.
 */
export function App(): React.JSX.Element {
  const isDev = import.meta.env.DEV;
  const query = new URLSearchParams(window.location.search);

  if (isDev && query.has('viewer')) return <ModelViewer />;
  if (isDev && query.has('room')) {
    const picked = characterIdSchema.safeParse(query.get('character'));
    const characterId = picked.success ? picked.data : DEFAULT_CHARACTER_ID;
    const gait = query.get('gait');
    const speed = gait === 'run' ? MOVEMENT.runSpeed : gait === 'walk' ? MOVEMENT.walkSpeed : 0;
    return (
      <div style={{ height: '100%' }} data-testid="house-scene">
        <HouseScene plan={query.has('plan')} focus={[5.2, 0, 2.6]}>
          <CharacterRig characterId={characterId} x={5.2} z={2.6} facing={160} speed={speed} />
        </HouseScene>
      </div>
    );
  }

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
