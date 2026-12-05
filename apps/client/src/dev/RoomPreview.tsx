import { characterIdSchema } from '@roomate/shared';
import {
  BUILD_RANGE,
  DEFAULT_BUILD,
  DEFAULT_CHARACTER_ID,
  MOVEMENT,
  type CharacterBuild,
} from '@roomate/content';
import { HouseScene } from '../scene/HouseScene.tsx';
import { CharacterRig, useStaticMotion } from '../scene/CharacterRig.tsx';

export interface RoomPreviewProps {
  readonly query: URLSearchParams;
}

/** Dev only: one raccoon of a given build, standing still for a screenshot. */
function Standing({
  characterId,
  x,
  z,
  build,
}: {
  readonly characterId: string;
  readonly x: number;
  readonly z: number;
  readonly build?: CharacterBuild;
}): React.JSX.Element {
  const motion = useStaticMotion(x, z, 160);
  const picked = characterIdSchema.safeParse(characterId);
  return (
    <CharacterRig
      characterId={picked.success ? picked.data : DEFAULT_CHARACTER_ID}
      motion={motion}
      build={build}
    />
  );
}

/**
 * The builds the founder asked to see, side by side at one camera. They
 * stand on the diagonal the camera looks along, so all four are the same
 * distance away and perspective cannot flatter one of them.
 */
const LINE_UP: readonly {
  readonly x: number;
  readonly z: number;
  readonly build: CharacterBuild;
}[] = [
  { x: 4.1, z: 3.5, build: { height: BUILD_RANGE.height.min, girth: 0.95 } },
  { x: 4.75, z: 2.85, build: DEFAULT_BUILD },
  { x: 5.4, z: 2.2, build: { height: BUILD_RANGE.height.max, girth: 1.02 } },
  { x: 6.05, z: 1.55, build: { height: 0.94, girth: BUILD_RANGE.girth.max } },
];

/** Dev only: the room with one raccoon in it, for screenshots and eyeballing. */
export function RoomPreview({ query }: RoomPreviewProps): React.JSX.Element {
  const picked = characterIdSchema.safeParse(query.get('character'));
  const characterId = picked.success ? picked.data : DEFAULT_CHARACTER_ID;
  const gait = query.get('gait');
  const motion = useStaticMotion(5.2, 2.6, 160);
  motion.current.speed =
    gait === 'run' ? MOVEMENT.runSpeed : gait === 'walk' ? MOVEMENT.walkSpeed : 0;

  return (
    <div style={{ height: '100%' }} data-testid="house-scene">
      <HouseScene plan={query.has('plan')} focus={[5.2, 0, 2.6]}>
        {query.has('builds') ? (
          LINE_UP.map((entry) => (
            <Standing
              key={entry.x}
              characterId={characterId}
              x={entry.x}
              z={entry.z}
              build={entry.build}
            />
          ))
        ) : (
          <CharacterRig characterId={characterId} motion={motion} />
        )}
      </HouseScene>
    </div>
  );
}

export default RoomPreview;
