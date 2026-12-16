/** One of the game's own raccoons standing on the stage, for scale and for life. */

import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import type { CharacterId } from '@roomate/shared';
import { CharacterRig, useStaticMotion } from '../../scene/CharacterRig.tsx';

interface StageRaccoonProps {
  readonly characterId: CharacterId;
  readonly x: number;
  /** Height of the floor he stands on. */
  readonly y: number;
  readonly z: number;
  /** Degrees, 0 towards +Z. */
  readonly facing: number;
}

export function StageRaccoon({
  characterId,
  x,
  y,
  z,
  facing,
}: StageRaccoonProps): React.JSX.Element {
  const motion = useStaticMotion(x, z, facing);
  return (
    <ModelBoundary name={characterId}>
      <group position={[0, y, 0]}>
        <CharacterRig characterId={characterId} motion={motion} />
      </group>
    </ModelBoundary>
  );
}
