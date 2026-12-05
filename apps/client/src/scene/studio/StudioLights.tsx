/**
 * The light rig for a raccoon on a stage.
 *
 * Soft and even from the front, the way the apartment references are lit —
 * never a hard three-point advertisement — with one warm rim behind him so
 * brown fur stops dissolving into a dark backdrop at the shoulders and the
 * tail, and a weak cool kicker on the other side for the tail's far edge.
 *
 * Lights are not draw calls. Four of them cost one longer lighting loop in
 * the one material on screen, which is the cheapest separation money can
 * buy on a stage this small.
 */

import { STAGE_LIGHTS } from '@roomate/content';

const { ambient, key, rim, kicker } = STAGE_LIGHTS;

export function StudioLights(): React.JSX.Element {
  return (
    <>
      <hemisphereLight args={[ambient.sky, ambient.ground, ambient.intensity]} />
      <directionalLight position={key.position} color={key.colour} intensity={key.intensity} />
      <directionalLight position={rim.position} color={rim.colour} intensity={rim.intensity} />
      <directionalLight
        position={kicker.position}
        color={kicker.colour}
        intensity={kicker.intensity}
      />
    </>
  );
}
