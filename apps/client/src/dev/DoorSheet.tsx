/**
 * Dev only: a raccoon walked straight at one door by the game's own mover,
 * in the place's own room, for judging the leaf and the body together.
 *
 * `?doorwalk=<place>&door=<door object, or wall@metres>[&side=-1][&run]
 * [&knock][&who=<character>][&az=<degrees>][&far=<metres>]`. The clock is the
 * page's (`window.roomateStep`), so a picture is the same frame every time.
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { INTERIORS, MOVEMENT, type CharacterId, type InteriorDef } from '@roomate/content';
import { buildObstacles, isWalkable, type MoverState } from '@roomate/sim';
import type { InputSource } from '../input/useInput.ts';
import { knockSpot, knockWalk, startKnock } from '../game/playerKnock.ts';
import { Apartment } from '../scene/Apartment.tsx';
import { LocalPlayer } from '../scene/LocalPlayer.tsx';
import { doorways } from '../scene/autoDoors.ts';
import { StudioLights } from '../scene/studio/StudioLights.tsx';
import { Stepper } from './Stepper.tsx';

const RUN_UP_M = 2.2;

interface Way {
  readonly x: number;
  readonly z: number;
  /** The way he walks, radians. */
  readonly heading: number;
}

/** The door named, and which way the raccoon goes at it. */
function wayTo(interior: InteriorDef, id: string, side: number): Way | null {
  const object = interior.objects.find((o) => o.id === id);
  if (object?.interactAt !== undefined) {
    return {
      x: object.x,
      z: object.z,
      heading: (object.interactAt.facing * Math.PI) / 180,
    };
  }
  const door = doorways(interior.walls, interior.objects).find((d) => d.id === id);
  if (door === undefined) return null;
  return { x: door.x, z: door.z, heading: door.angle + (side < 0 ? Math.PI : 0) };
}

function Framing({ way, az, far }: { way: Way; az: number; far: number }): null {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    const at = way.heading + Math.PI + az;
    camera.position.set(way.x + Math.sin(at) * far, 1.25, way.z + Math.cos(at) * far);
    camera.lookAt(way.x - Math.sin(way.heading) * 0.35, 0.85, way.z - Math.cos(way.heading) * 0.35);
  }, [camera, way, az, far]);
  return null;
}

export function DoorSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const place = query.get('doorwalk') ?? 'flat-3b';
  const interior = Object.entries(INTERIORS).find(([key]) => key.endsWith(place))?.[1];
  const id = query.get('door') ?? '';
  const way = useMemo(
    () => (interior === undefined ? null : wayTo(interior, id, Number(query.get('side') ?? '1'))),
    [interior, id, query],
  );
  const who = (query.get('who') ?? 'boss') as CharacterId;
  const run = query.has('run');
  const knock = query.has('knock');
  const obstacles = useMemo(
    () => (interior === undefined ? null : buildObstacles(interior)),
    [interior],
  );
  const start = useMemo<MoverState>(() => {
    const heading = way?.heading ?? 0;
    let back = knock ? 1.2 : RUN_UP_M;
    /* As far back as the floor is clear: started inside a pouf, he never moves. */
    const clear = (by: number): boolean =>
      way === null ||
      obstacles === null ||
      isWalkable(
        way.x - Math.sin(heading) * by,
        way.z - Math.cos(heading) * by,
        MOVEMENT.radius,
        obstacles,
      );
    while (back > 0.8 && !clear(back)) back -= 0.1;
    return {
      x: (way?.x ?? 0) - Math.sin(heading) * back,
      z: (way?.z ?? 0) - Math.cos(heading) * back,
      facing: heading + (knock ? 1.2 : 0),
      speed: 0,
    };
  }, [way, knock, obstacles]);
  const focus = useRef<[number, number, number]>([start.x, 0, start.z]);
  const input = useMemo<InputSource>(
    () => ({
      read: () =>
        way === null || knock
          ? (knockWalk({ x: focus.current[0], z: focus.current[2] }) ?? { x: 0, z: 0, run: false })
          : { x: Math.sin(way.heading), z: Math.cos(way.heading), run },
      setStick: () => undefined,
    }),
    [way, run, knock],
  );
  useEffect(() => {
    const door = interior?.objects.find((o) => o.id === id);
    const spot = knock && door !== undefined ? knockSpot(door, who) : null;
    if (spot !== null) {
      startKnock(
        spot,
        () => undefined,
        () => undefined,
      );
    }
  }, [interior, id, who, knock]);
  if (interior === undefined || way === null || obstacles === null) return <p>No such door</p>;
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#cfc7ba' }}>
      <Canvas camera={{ fov: 42, near: 0.1, far: 60 }} shadows="percentage" frameloop="never">
        <color attach="background" args={['#cfc7ba']} />
        <StudioLights />
        <Framing
          way={way}
          az={(Number(query.get('az') ?? '55') * Math.PI) / 180}
          far={Number(query.get('far') ?? '2.6')}
        />
        <Stepper />
        <Suspense fallback={null}>
          <Apartment apartment={interior} focusRef={focus} />
          <LocalPlayer
            characterId={who}
            start={start}
            obstacles={obstacles}
            input={input}
            onMove={(at) => {
              focus.current = [at.x, 0, at.z];
            }}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
