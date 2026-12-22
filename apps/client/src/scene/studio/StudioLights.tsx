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

type Lamps = {
  readonly [Light in 'key' | 'rim' | 'kicker']: {
    readonly colour: string;
    readonly intensity: number;
    readonly position: readonly [number, number, number];
  };
};

/** The studio's rig, or a built place's own version of the same four lights. */
export interface LightRig extends Lamps {
  readonly ambient: { readonly sky: string; readonly ground: string; readonly intensity: number };
}

export function StudioLights({
  rig = STAGE_LIGHTS,
  exposure = 1,
  front = 1,
}: {
  readonly rig?: LightRig | undefined;
  /**
   * How far down his bake is exposed. The two edge lights are turned up by as
   * much, so a dark raccoon is cut out of a room as clearly as a pale one.
   */
  readonly exposure?: number;
  /** The light on the front of him, for a raccoon it is too much or too little for. */
  readonly front?: number;
}): React.JSX.Element {
  const { ambient, key, rim, kicker } = rig;
  return (
    <>
      <hemisphereLight args={[ambient.sky, ambient.ground, ambient.intensity * front]} />
      <directionalLight
        position={key.position}
        color={key.colour}
        intensity={key.intensity * front}
      />
      <directionalLight
        position={rim.position}
        color={rim.colour}
        intensity={rim.intensity / exposure}
      />
      <directionalLight
        position={kicker.position}
        color={kicker.colour}
        intensity={kicker.intensity / exposure}
      />
    </>
  );
}
