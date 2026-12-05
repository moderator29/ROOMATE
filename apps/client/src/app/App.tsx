import { ModelViewer } from '../dev/ModelViewer.tsx';
import { Router } from './Router.tsx';
import { ErrorScreen, type ErrorKind } from '../screens/index.ts';
import { HouseScene } from '../scene/HouseScene.tsx';
import { PlayScreen } from './PlayScreen.tsx';
import { CharacterRig, useStaticMotion } from '../scene/CharacterRig.tsx';
import { characterIdSchema } from '@roomate/shared';
import { DEFAULT_CHARACTER_ID, MOVEMENT } from '@roomate/content';

/**
 * The app is the shell router. The query flags below stay for development:
 * they jump straight to a scene without walking the shell, and they only
 * exist in a dev build.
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
  if (isDev && query.has('error')) {
    const kinds: readonly ErrorKind[] = ['roomNotFound', 'roomFull', 'offline'];
    const asked = query.get('error');
    const kind = kinds.find((k) => k === asked) ?? 'offline';
    return (
      <ErrorScreen
        kind={kind}
        onRetry={() => {
          window.location.reload();
        }}
      />
    );
  }
  if (isDev && query.has('play')) {
    const picked = characterIdSchema.safeParse(query.get('character'));
    return <PlayScreen characterId={picked.success ? picked.data : DEFAULT_CHARACTER_ID} />;
  }

  return <Router />;
}
