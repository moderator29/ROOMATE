/**
 * Holds the light that comes from everywhere at a share of itself, frame
 * after frame. The page writes its own lamps again when the hour's light
 * steps on; a value that is not the one left here is the page's new full
 * strength, and is turned down again before the frame is drawn.
 */

import { AmbientLight, HemisphereLight, type Scene } from 'three';

interface Held {
  readonly own: number;
  readonly wrote: number;
}

const turned = (now: number, held: Held | undefined, share: number): Held => {
  const own = held === undefined || now !== held.wrote ? now : held.own;
  return { own, wrote: own * share };
};

export interface RoomShare {
  readonly hold: (scene: Scene, share: number) => void;
  /** Everything back at the page's own strength. */
  readonly release: (scene: Scene) => void;
}

export function roomShare(): RoomShare {
  const lamps = new Map<AmbientLight | HemisphereLight, Held>();
  let round: Held | undefined;
  return {
    hold: (scene, share) => {
      round = turned(scene.environmentIntensity, round, share);
      scene.environmentIntensity = round.wrote;
      scene.traverse((node) => {
        if (!(node instanceof AmbientLight || node instanceof HemisphereLight)) return;
        const held = turned(node.intensity, lamps.get(node), share);
        lamps.set(node, held);
        node.intensity = held.wrote;
      });
    },
    release: (scene) => {
      if (round !== undefined && scene.environmentIntensity === round.wrote)
        scene.environmentIntensity = round.own;
      for (const [lamp, { own, wrote }] of lamps)
        if (lamp.intensity === wrote) lamp.intensity = own;
      round = undefined;
      lamps.clear();
    },
  };
}
