import { ModelViewer } from '../dev/ModelViewer.tsx';
import { HouseScene } from '../scene/HouseScene.tsx';
import { PlayScreen } from './PlayScreen.tsx';
import { CharacterRig, useStaticMotion } from '../scene/CharacterRig.tsx';
import { characterIdSchema } from '@roomate/shared';
import { DEFAULT_CHARACTER_ID, MOVEMENT } from '@roomate/content';

/**
 * Routing is a single query flag for now. The start screen, lobby and house
 * view land here in prompt 02; the dev viewer is the only screen the character
 * work needs.
 */
/** Dev only: the room with one raccoon in it, for screenshots and eyeballing. */
function RoomPreview({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const picked = characterIdSchema.safeParse(query.get('character'));
  const characterId = picked.success ? picked.data : DEFAULT_CHARACTER_ID;
  const gait = query.get('gait');
  const motion = useStaticMotion(5.2, 2.6, 160);
  motion.current.speed =
    gait === 'run' ? MOVEMENT.runSpeed : gait === 'walk' ? MOVEMENT.walkSpeed : 0;

  return (
    <div style={{ height: '100%' }} data-testid="house-scene">
      <HouseScene plan={query.has('plan')} focus={[5.2, 0, 2.6]}>
        <CharacterRig characterId={characterId} motion={motion} />
      </HouseScene>
    </div>
  );
}

export function App(): React.JSX.Element {
  const isDev = import.meta.env.DEV;
  const query = new URLSearchParams(window.location.search);

  if (isDev && query.has('viewer')) return <ModelViewer />;
  if (isDev && query.has('room')) {
    return <RoomPreview query={query} />;
  }
  if (isDev && query.has('play')) {
    const picked = characterIdSchema.safeParse(query.get('character'));
    return <PlayScreen characterId={picked.success ? picked.data : DEFAULT_CHARACTER_ID} />;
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
