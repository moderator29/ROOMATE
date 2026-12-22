/**
 * The soft dark under a pair of feet and under a chair, for a shot indoors:
 * a room lit from everywhere throws no shadow, and without one a raccoon
 * floats. The same shade the game lays under its player in the cafe
 * (`contactShade`). The photographer's stage only.
 */

import { useMemo } from 'react';
import { contactShade } from '../world/theGreen/greenMaterials.ts';
import type { StageChair, StillActor } from '../stills/stillStage.ts';

/** Over the floor by this much, metres, and how wide the dark is. */
const OVER_FLOOR = 0.014;
const UNDER_FEET = 0.78;
const UNDER_CHAIR = 0.66;

export function ContactShade({
  cast,
  chair,
}: {
  readonly cast: readonly StillActor[];
  readonly chair: StageChair | undefined;
}): React.JSX.Element {
  const material = useMemo(contactShade, []);
  const spots = [
    ...cast
      .filter((one) => one.seat === undefined && one.on === undefined)
      .map((one) => ({ at: [one.x, one.y ?? 0, one.z] as const, wide: UNDER_FEET })),
    ...(chair === undefined || chair.on !== undefined ? [] : [{ at: chair.at, wide: UNDER_CHAIR }]),
  ];
  return (
    <>
      {spots.map(({ at, wide }, i) => (
        <mesh
          key={i}
          material={material}
          position={[at[0], at[1] + OVER_FLOOR, at[2]]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[wide, wide]} />
        </mesh>
      ))}
    </>
  );
}
