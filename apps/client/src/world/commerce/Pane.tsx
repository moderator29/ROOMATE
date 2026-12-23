/**
 * Clear glass, for every pane somebody can stand behind: hardly there, with a
 * sheen that says it is glass. Never milky: he looked like a ghost through it.
 */

import { DoubleSide } from 'three';
import { PANE } from './paneLook.ts';

export function Pane(): React.JSX.Element {
  return (
    <meshStandardMaterial
      color={PANE.colour}
      transparent
      opacity={PANE.opacity}
      roughness={PANE.roughness}
      side={DoubleSide}
      depthWrite={false}
    />
  );
}
