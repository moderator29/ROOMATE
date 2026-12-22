/**
 * A home on the home kit (`InteriorDef.shell`), drawn room by room.
 *
 * Every room is a group of its own: its faces of its walls in its own
 * treatment, its floor, its ceiling and beams, and what stands in it. Only
 * the rooms the camera can see are drawn (`roomsInView`), and a room is
 * built the first time it is seen, so a big home costs what is in view.
 */

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Vector3 } from 'three';
import {
  INTERIOR_STYLES,
  roomWays,
  wallFaces,
  type HomeShell,
  type InteriorDef,
  type InteriorObjectDef,
  type InteriorRoomDef,
  type InteriorStyle,
  type WallFace,
} from '@roomate/content';
import { AutoDoors } from '../AutoDoors.tsx';
import { InteriorFloors } from '../InteriorFloors.tsx';
import { KitLife } from '../KitLife.tsx';
import { Scenery } from '../props/Prop.tsx';
import type { PlacedPart } from '../props/shapes.tsx';
import { interiorSwap } from '../props/swap.ts';
import { WallArt } from '../WallArt.tsx';
import { BodyShades } from './BodyShades.tsx';
import { HomeGlows } from './HomeGlows.tsx';
import { HomeLamps } from './HomeLamps.tsx';
import { ObjectShades } from './ObjectShades.tsx';
import { LoftPrints } from './LoftPrints.tsx';
import { SunShafts } from './SunShafts.tsx';
import { ceilingParts, faceParts, heightsOf } from './roomParts.ts';
import { roomsInView } from './roomsInView.ts';

const NOTHING: readonly PlacedPart[] = [];
const NO_CUT: ReadonlySet<string> = new Set();
/** The view is worked out again every this many frames: a room is due before it is seen. */
const EVERY = 4;

export interface HomeInteriorProps {
  readonly home: InteriorDef;
  readonly shell: HomeShell;
  readonly extras?: readonly InteriorObjectDef[] | undefined;
  readonly focusRef: { readonly current: readonly [number, number, number] };
  readonly hour: number;
}

const looking = new Vector3();

/** The rooms in view and the room he is in, set only when either changes. */
function useRooms(
  home: InteriorDef,
  focusRef: HomeInteriorProps['focusRef'],
): { readonly inView: ReadonlySet<string>; readonly here: string } {
  const ways = useMemo(() => roomWays(home), [home]);
  const first = home.rooms[0]?.id ?? '';
  const [rooms, setRooms] = useState<{ inView: ReadonlySet<string>; here: string }>({
    inView: new Set([first]),
    here: first,
  });
  const key = useRef('');
  const tick = useRef(0);
  useFrame(({ camera }) => {
    tick.current += 1;
    if (tick.current % EVERY !== 1 || !(camera instanceof PerspectiveCamera)) return;
    const [x, , z] = focusRef.current;
    camera.getWorldDirection(looking);
    const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    const inView = roomsInView(
      home.rooms,
      ways,
      {
        eye: [camera.position.x, camera.position.z],
        towards: [looking.x, looking.z],
        /* Looking down, the frame's lower corners reach wider than its middle does. */
        half: Math.min(1.5, half / Math.max(0.35, Math.hypot(looking.x, looking.z))),
      },
      [x, z],
    );
    const inside = home.rooms.find((r) => x >= r.x[0] && x < r.x[1] && z >= r.z[0] && z < r.z[1]);
    const now = `${inside?.id ?? ''}|${[...inView].sort().join(',')}`;
    if (now === key.current) return;
    key.current = now;
    setRooms((before) => ({ inView, here: inside?.id ?? before.here }));
  });
  return rooms;
}

export function HomeInterior({
  home,
  shell,
  extras,
  focusRef,
  hour,
}: HomeInteriorProps): React.JSX.Element {
  const style = INTERIOR_STYLES[home.style ?? 'modern-home'];
  const faces = useMemo(() => wallFaces(home), [home]);
  const objects = useMemo(
    () =>
      extras === undefined || extras.length === 0 ? home.objects : [...home.objects, ...extras],
    [home.objects, extras],
  );
  const { inView, here } = useRooms(home, focusRef);
  const built = useRef(new Set<string>());
  for (const id of inView) built.current.add(id);
  const room = home.rooms.find((r) => r.id === here) ?? home.rooms[0];
  return (
    <>
      {room === undefined ? null : <HomeLamps shell={shell} room={room} hour={hour} />}
      <BodyShades />
      <Outside faces={faces} objects={objects} shell={shell} />
      {home.rooms
        .filter((r) => built.current.has(r.id))
        .map((r) => (
          <Room
            key={r.id}
            room={r}
            home={home}
            shell={shell}
            style={style}
            faces={faces}
            objects={objects}
            hour={hour}
            visible={inView.has(r.id)}
          />
        ))}
      <AutoDoors
        walls={home.walls}
        cut={NO_CUT}
        objects={home.objects}
        doorHead={heightsOf(shell).doorHead}
        focusRef={focusRef}
      />
    </>
  );
}

/** The street's side of the outer walls: what keeps the daylight out except through the glass. */
function Outside({
  faces,
  objects,
  shell,
}: {
  readonly faces: readonly WallFace[];
  readonly objects: readonly InteriorObjectDef[];
  readonly shell: HomeShell;
}): React.JSX.Element {
  const parts = useMemo(
    () =>
      faces
        .filter((face) => face.room === null)
        .flatMap((face) =>
          faceParts({ ...face, treatment: 'old-brick' }, objects, heightsOf(shell)),
        ),
    [faces, objects, shell],
  );
  return <Scenery objects={[]} structure={NOTHING} walls={parts} closed />;
}

function Room({
  room,
  home,
  shell,
  style,
  faces,
  objects,
  hour,
  visible,
}: {
  readonly room: InteriorRoomDef;
  readonly home: InteriorDef;
  readonly shell: HomeShell;
  readonly style: InteriorStyle;
  readonly faces: readonly WallFace[];
  readonly objects: readonly InteriorObjectDef[];
  readonly hour: number;
  readonly visible: boolean;
}): React.JSX.Element {
  const rooms = useMemo(() => [room], [room]);
  const own = useMemo(() => objects.filter((o) => o.room === room.id), [objects, room.id]);
  const walls = useMemo(
    () =>
      faces
        .filter((face) => face.room === room.id)
        .flatMap((face) => faceParts(face, objects, heightsOf(shell))),
    [faces, objects, room.id, shell],
  );
  const outdoors = useMemo(
    () =>
      home.walls.some(
        (w) => w.kind === 'low' && w.from[0] >= room.x[0] - 0.01 && w.to[0] <= room.x[1] + 0.01,
      ),
    [home.walls, room],
  );
  const structure = useMemo(
    () => (outdoors ? NOTHING : ceilingParts(room, shell)),
    [outdoors, room, shell],
  );
  const swap = useMemo(() => interiorSwap(home.id, home.style), [home.id, home.style]);
  const glows = useMemo(
    () => shell.light.glows.filter((glow) => glow.room === room.id),
    [shell, room.id],
  );
  return (
    <group visible={visible} name={room.id}>
      <Scenery objects={own} structure={structure} walls={walls} swap={swap} closed />
      <InteriorFloors rooms={rooms} style={style} />
      <LoftPrints objects={own} />
      <ObjectShades objects={own} />
      <WallArt objects={own} />
      <KitLife objects={own} />
      <HomeGlows patches={glows} hour={hour} />
      <SunShafts objects={own} shell={shell} hour={hour} />
    </group>
  );
}
