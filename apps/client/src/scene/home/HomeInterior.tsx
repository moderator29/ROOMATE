/**
 * A home on the home kit (`InteriorDef.shell`), drawn room by room.
 *
 * Every room is a group of its own: its faces of its walls in its own
 * treatment, its floor, its ceiling and beams, and what stands in it. Only
 * the rooms the camera can see are drawn (`roomsInView`), and a room is
 * built the first time it is seen, so a big home costs what is in view.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { addAfterEffect, useThree } from '@react-three/fiber';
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
import { CatRig } from '../CatRig.tsx';
import { AutoDoors } from '../AutoDoors.tsx';
import { InteriorFloors } from '../InteriorFloors.tsx';
import { KitLife } from '../KitLife.tsx';
import { Scenery } from '../props/Prop.tsx';
import type { PlacedPart } from '../props/shapes.tsx';
import { interiorSwap } from '../props/swap.ts';
import { WallArt } from '../WallArt.tsx';
import { NO_ROOM, wallFadeUniforms } from '../camera/wallFade.ts';
import { BodyShades } from './BodyShades.tsx';
import { CatAndWool } from './CatAndWool.tsx';
import { HearthFire } from './HearthFire.tsx';
import { lightHour } from '../../world/winter/light.ts';
import { HobLife } from './HobLife.tsx';
import { HomeStage } from './HomeStage.tsx';
import { stageOf } from './homeStage.ts';
import { HomeGlows } from './HomeGlows.tsx';
import { HomeLamps } from './HomeLamps.tsx';
import { ObjectShades } from './ObjectShades.tsx';
import { LoftPrints } from './LoftPrints.tsx';
import { MillClockHands } from './MillClockHands.tsx';
import { StreetOutlook } from './StreetOutlook.tsx';
import { SunShafts } from './SunShafts.tsx';
import { TailClock } from './TailClock.tsx';
import { ceilingParts, faceParts, heightsOf } from './roomParts.ts';
import { YourWords } from './YourWords.tsx';
import { roomsInView } from './roomsInView.ts';

const NOTHING: readonly PlacedPart[] = [];
const NO_CUT: ReadonlySet<string> = new Set();
/** The view is worked out again every this many frames: a room is due before it is seen. */
const EVERY = 4;
/**
 * Over how many metres a near wall goes. The dots of a wide fade show as a
 * ragged seam where a faded wall meets a beam or a ceiling that stays, so in
 * a home this tall the wall ends in a clean line instead.
 */
const WALL_ENDS_OVER = 0.01;

export interface HomeInteriorProps {
  readonly home: InteriorDef;
  readonly shell: HomeShell;
  readonly extras?: readonly InteriorObjectDef[] | undefined;
  readonly focusRef: { readonly current: readonly [number, number, number] };
  readonly hour: number;
}

const eye = new Vector3();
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
  const get = useThree((state) => state.get);
  /* After the frame, when whoever moves the lens last has moved it: the rig, a film or a still. */
  useEffect(() => {
    return addAfterEffect(() => {
      const { camera } = get();
      tick.current += 1;
      if (tick.current % EVERY !== 1 || !(camera instanceof PerspectiveCamera)) return;
      const [x, , z] = focusRef.current;
      eye.setFromMatrixPosition(camera.matrixWorld);
      looking.setFromMatrixColumn(camera.matrixWorld, 2).negate();
      const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
      const inView = roomsInView(
        home.rooms,
        ways,
        {
          eye: [eye.x, eye.z],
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
  }, [get, home, ways, focusRef]);
  return rooms;
}

export function HomeInterior({
  home,
  shell,
  extras,
  focusRef,
  hour: clock,
}: HomeInteriorProps): React.JSX.Element {
  /*
   * The light's own hour, which runs ahead of the clock on a winter afternoon
   * (`lightHour`), so the lamps in here come up as the street's do. All of it
   * is worked out again every six minutes; the clocks on the walls tell the time.
   */
  const hour = Math.round(lightHour(clock) * 10) / 10;
  const style = INTERIOR_STYLES[home.style ?? 'modern-home'];
  const faces = useMemo(() => wallFaces(home), [home]);
  const objects = useMemo(
    () =>
      extras === undefined || extras.length === 0 ? home.objects : [...home.objects, ...extras],
    [home.objects, extras],
  );
  useEffect(() => {
    const soft: { value: number } = wallFadeUniforms.uFadeSoft;
    const before = soft.value;
    soft.value = WALL_ENDS_OVER;
    return () => {
      soft.value = before;
    };
  }, []);
  const { inView, here } = useRooms(home, focusRef);
  /* One cat: wherever he goes to lie down, she is there already. */
  const nap = shell.cat?.naps?.[here];
  const built = useRef(new Set<string>());
  for (const id of inView) built.current.add(id);
  const room = home.rooms.find((r) => r.id === here) ?? home.rooms[0];
  const stage = useMemo(
    () =>
      room === undefined || !shell.stage.rooms.includes(room.id)
        ? null
        : stageOf(home, shell, room),
    [home, shell, room],
  );
  /* A wall of his own room that the lens stands inside of is never in the way. */
  useEffect(() => {
    if (room === undefined) return undefined;
    wallFadeUniforms.uFadeRoom.value.set(room.x[0], room.x[1], room.z[0], room.z[1]);
    return () => {
      wallFadeUniforms.uFadeRoom.value.set(...NO_ROOM);
    };
  }, [room]);
  return (
    <>
      {room === undefined ? null : <HomeLamps shell={shell} room={room} hour={hour} />}
      <StreetOutlook hour={hour} west={here === 'loft-yours'} />
      {stage === null ? null : (
        <HomeStage room={stage.room} seesOut={stage.seesOut} colour={shell.stage.colour} />
      )}
      <BodyShades />
      {shell.cat === undefined ? null : (
        <Suspense fallback={null}>
          {nap === undefined ? (
            <CatAndWool at={shell.cat.at} facing={shell.cat.facing} />
          ) : (
            <CatRig clip="sleep" position={nap.at} facing={nap.facing} />
          )}
        </Suspense>
      )}
      <Outside faces={faces} objects={objects} rooms={home.rooms} shell={shell} />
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
            clock={clock}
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

/**
 * The street's side of the outer walls: what keeps the daylight out except
 * through the glass. Nobody is ever out there to see it; what shows is the
 * thickness of a wall that ends, so it is the stage's own dark.
 */
function Outside({
  faces,
  objects,
  rooms,
  shell,
}: {
  readonly faces: readonly WallFace[];
  readonly objects: readonly InteriorObjectDef[];
  readonly rooms: readonly InteriorRoomDef[];
  readonly shell: HomeShell;
}): React.JSX.Element {
  /* As high as the highest room behind them: a window taller than the wall is never cut in it. */
  const parts = useMemo(() => {
    const full = Math.max(shell.ceiling, ...rooms.map((r) => r.ceiling ?? 0));
    const heights = { ...heightsOf(shell), full };
    return faces
      .filter((face) => face.room === null)
      .flatMap((face) => faceParts({ ...face, treatment: 'cut-edge' }, objects, heights));
  }, [faces, objects, rooms, shell]);
  return <Scenery objects={[]} structure={NOTHING} walls={parts} closed still />;
}

function Room({
  room,
  home,
  shell,
  style,
  faces,
  objects,
  hour,
  clock,
  visible,
}: {
  readonly room: InteriorRoomDef;
  readonly home: InteriorDef;
  readonly shell: HomeShell;
  readonly style: InteriorStyle;
  readonly faces: readonly WallFace[];
  readonly objects: readonly InteriorObjectDef[];
  readonly hour: number;
  /** The hour as it really is, for the clock on the wall. */
  readonly clock: number;
  readonly visible: boolean;
}): React.JSX.Element {
  const rooms = useMemo(() => [room], [room]);
  const own = useMemo(() => objects.filter((o) => o.room === room.id), [objects, room.id]);
  const walls = useMemo(
    () =>
      faces
        .filter((face) => face.room === room.id)
        .flatMap((face) => faceParts(face, objects, heightsOf(shell, room))),
    [faces, objects, room, shell],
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
  /* The key only ever comes in by a window, so a room without one blocks nothing a wall has not. */
  const lit = own.some((o) => o.kind === 'glazing') || outdoors;
  const swap = useMemo(() => interiorSwap(home.id, home.style), [home.id, home.style]);
  const glows = useMemo(
    () => shell.light.glows.filter((glow) => glow.room === room.id),
    [shell, room.id],
  );
  return (
    <group visible={visible} name={room.id}>
      <Scenery
        objects={own}
        structure={structure}
        walls={walls}
        swap={swap}
        closed
        still
        lightless={!lit}
      />
      <InteriorFloors rooms={rooms} style={style} />
      <LoftPrints objects={own} />
      <YourWords objects={own} />
      <ObjectShades objects={own} />
      <WallArt objects={own} />
      <KitLife objects={own} />
      <HomeGlows patches={glows} hour={hour} />
      {own
        .filter((o) => o.kind === 'fireplace' && o.look === 'loft')
        .map((o) => (
          <HearthFire key={o.id} hearth={o} />
        ))}
      {own
        .filter((o) => o.kind === 'cooker' && o.look === 'loft')
        .map((o) => (
          <HobLife key={o.id} range={o} />
        ))}
      {own
        .filter((o) => o.kind === 'clock' && o.look === 'loft')
        .map((o) => (
          <MillClockHands key={o.id} clock={o} hour={clock} />
        ))}
      {own
        .filter((o) => o.kit === 'loft/tail-clock')
        .map((o) => (
          <TailClock key={o.id} clock={o} />
        ))}
      <SunShafts room={room.id} objects={own} shell={shell} hour={hour} />
    </group>
  );
}
