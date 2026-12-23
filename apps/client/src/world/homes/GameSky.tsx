/**
 * The sky behind a lane: the game's own colours for the hour
 * (`scene/lighting/timeOfDay.ts`), deep overhead and pale at the horizon, on
 * a dome. It stands in for a look's photographed panorama as the picture
 * behind the roofs, because that photograph has a real town in it and
 * nothing from a real place may be in a ROOMATE picture. The panorama still
 * lights the scene; it is only not seen.
 */

import { useEffect, useMemo } from 'react';
import { BackSide, BufferAttribute, Color, SphereGeometry } from 'three';
import { skyAt } from '../../scene/lighting/timeOfDay.ts';

export function GameSky({
  hour,
  radius,
}: {
  readonly hour: number;
  /** Metres out to the dome: past everything drawn, inside the camera's far plane. */
  readonly radius: number;
}): React.JSX.Element {
  const dome = useMemo(() => {
    const sky = skyAt(hour, [0, 0]);
    const geometry = new SphereGeometry(radius, 24, 12);
    const position = geometry.getAttribute('position');
    const colours = new Float32Array(position.count * 3);
    const colour = new Color();
    for (let i = 0; i < position.count; i += 1) {
      const up = position.getY(i) / radius;
      if (up >= 0) colour.copy(sky.backdrop).lerp(sky.backdropHigh, Math.pow(up, 0.5));
      else colour.copy(sky.backdrop).lerp(sky.backdropLow, Math.min(1, -up * 3));
      colour.toArray(colours, i * 3);
    }
    geometry.setAttribute('color', new BufferAttribute(colours, 3));
    return geometry;
  }, [hour, radius]);
  useEffect(() => () => dome.dispose(), [dome]);
  return (
    <mesh geometry={dome} renderOrder={-10}>
      <meshBasicMaterial
        vertexColors
        side={BackSide}
        fog={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
