/**
 * Daylight outdoors, matched to the flat.
 *
 * The apartment references are soft, even and bright, with shade that is a
 * warm grey-green rather than a hole. The street has to read as the same
 * weather through the same window, so this is the same idea as the flat's
 * rig with one fewer bounce: a hemisphere, a low ambient, and one sun whose
 * angle and colour follow the hour.
 *
 * The flat's light rig belongs to another lane. When the two scenes are one
 * scene, this file should be deleted and that rig used; until then it is the
 * smallest thing that makes the district look like ROOMATE.
 */

import { useMemo } from 'react';
import { Color } from 'three';
import { PALETTE } from '@roomate/content';

interface OutdoorLightProps {
  /** Hour of the day, 0 to 24. */
  readonly hours: number;
}

/** Where the sun stands, and what colour it is, at this hour. */
function sunAt(hours: number): { position: [number, number, number]; colour: Color; sky: Color } {
  const day = Math.min(1, Math.max(0, Math.sin((Math.PI * (hours - 5.5)) / 13)));
  const angle = (Math.PI * (hours - 6)) / 12;
  const warm = new Color('#ffd79a');
  const noon = new Color('#fff6e2');
  const night = new Color('#8fa6c4');
  return {
    position: [Math.cos(angle) * 60, 20 + day * 55, 34],
    colour:
      day > 0.05
        ? night
            .clone()
            .lerp(warm, day)
            .lerp(noon, day * 0.6)
        : night,
    sky: new Color('#b9cfd6').lerp(new Color('#2d3b55'), 1 - day),
  };
}

export function OutdoorLight({ hours }: OutdoorLightProps): React.JSX.Element {
  const sun = useMemo(() => sunAt(hours), [hours]);
  const ground = useMemo(() => new Color(PALETTE.floorPale), []);
  const day = Math.min(1, Math.max(0.12, Math.sin((Math.PI * (hours - 5.5)) / 13)));

  return (
    <group>
      <color attach="background" args={[sun.sky]} />
      <fog attach="fog" args={[sun.sky.getHex(), 120, 420]} />
      <hemisphereLight args={[sun.sky, ground, 1.5 * day + 0.35]} />
      <ambientLight intensity={0.35 * day + 0.12} color={ground} />
      <directionalLight position={sun.position} intensity={1.35 * day} color={sun.colour} />
    </group>
  );
}
