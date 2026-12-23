/**
 * Palm Corner, the dusk corner street, as a district module (times-square
 * ref 07): just after sunset, the sky still blue, the cafés and windows lit
 * warm, the lamps on, people at the café fronts. Loaded only when the
 * district is visited.
 */

import { useMemo, useRef } from 'react';
import { DUSK_CORNER } from '@roomate/content';
import { Crowd } from '../life/Crowd.tsx';
import { SeaEnvironment } from '../sea/SeaEnvironment.tsx';
import { SkyDome } from '../sea/SkyDome.tsx';
import { DistrictLight } from '../districts/DistrictLight.tsx';
import { hash2 } from '../districts/noise.ts';
import { placePeople, type PersonSpot } from '../districts/people.ts';
import type { DistrictModule, DistrictSceneProps } from '../districts/types.ts';
import { StageRaccoon } from '../recs/StageRaccoon.tsx';
import { CornerStreet } from './CornerStreet.tsx';
import { lightHour } from '../winter/light.ts';

const C = DUSK_CORNER;
const KERB = C.medianHalf + C.carriageway;

function spots(): PersonSpot[] {
  const out: PersonSpot[] = [];
  for (const s of [-1, 1] as const) {
    for (let x = -90; x < 90; x += 7) {
      if (Math.abs(x) < C.crossHalf + 2) continue;
      const r = hash2(x, s * 5);
      if (r < 0.35) continue;
      const atFront = r > 0.7;
      out.push({
        x: x + r * 3,
        z: s * (atFront ? KERB + C.pavement - 1.2 : KERB + 2.4),
        facing: atFront ? (s === 1 ? 0 : Math.PI) : r > 0.55 ? Math.PI / 2 : -Math.PI / 2,
        activity: atFront && r > 0.85 ? 'queuing' : 'standing',
      });
    }
  }
  return out;
}

function Scene({ minuteOfDay, viewer, raccoon }: DistrictSceneProps): React.JSX.Element {
  const hours = lightHour(minuteOfDay / 60);
  const night = hours < 6 || hours > 19.2;
  const peopleRef = useRef(useMemo(() => placePeople('palm-corner', spots()), []));
  const viewerRef = useRef(viewer);
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());
  return (
    <>
      <SkyDome hours={hours} tier="mid" />
      <SeaEnvironment hours={hours} />
      <DistrictLight hours={hours} fogNear={C.fog.near} fogFar={C.fog.far} />
      <CornerStreet night={night} />
      <Crowd peopleRef={peopleRef} capacity={40} viewerRef={viewerRef} rolesRef={rolesRef} />
      {raccoon === null ? null : (
        <StageRaccoon
          characterId="boss"
          x={raccoon.x}
          y={raccoon.y}
          z={raccoon.z}
          facing={(raccoon.facing * 180) / Math.PI}
        />
      )}
    </>
  );
}

export const duskCorner: DistrictModule = {
  id: 'corner',
  title: 'Palm Corner',
  /* Just after sunset: blue sky, warm windows (times-square ref 07). */
  bestMinute: 20 * 60 + 20,
  raccoon: { x: -34, y: 0.14, z: -(KERB + 2), facing: Math.PI * 0.35 },
  shots: {
    street: { eye: [-40, 1.6, -3.2], at: [6, 4.5, 15], fov: 62 },
    corner: { eye: [-14, 1.7, -KERB - 2], at: [12, 5, KERB + 6], fov: 60 },
    above: { eye: [-60, 45, -70], at: [0, 0, 10], fov: 50 },
  },
  Scene,
};
