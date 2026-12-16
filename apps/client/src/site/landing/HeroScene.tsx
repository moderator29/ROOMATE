/**
 * The live street behind the hero: the game's own title scene (the
 * seafront at golden hour, the tram crossing, the city across the bay and
 * three of the approved raccoons on the promenade), so the landing opens on
 * the world the player is about to enter rather than a picture of one.
 * The camera turns toward the cast so they stand in the right half, clear
 * of the headline. Loaded only after the hero's first paint (`Hero.tsx`).
 */

import { Vector3 } from 'three';
import { DEFAULT_CHARACTER_ID } from '@roomate/content';
import { TitleScene } from '../../welcome/TitleScene.tsx';

const FRAMING = {
  eye: new Vector3(0.2, 1.55, 12.6),
  aim: new Vector3(2.6, 1.25, 0.5),
} as const;

export interface HeroSceneProps {
  readonly onReady: () => void;
}

export function HeroScene({ onReady }: HeroSceneProps): React.JSX.Element {
  return (
    <TitleScene
      player={DEFAULT_CHARACTER_ID}
      fallback={null}
      onReady={onReady}
      framing={FRAMING}
    />
  );
}
