import { characterIdSchema } from '@roomate/shared';
import { DEFAULT_CHARACTER_ID, MOVEMENT } from '@roomate/content';
import { HouseScene } from '../scene/HouseScene.tsx';
import { CharacterRig, useStaticMotion } from '../scene/CharacterRig.tsx';

export interface RoomPreviewProps {
  readonly query: URLSearchParams;
}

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
        <CharacterRig characterId={characterId} motion={motion} />
      </HouseScene>
    </div>
  );
}

export default RoomPreview;
