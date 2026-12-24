import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, SkinnedMesh, Vector3 } from 'three';
import { posedPoints } from '../scene/posedPoints.ts';
import { characterIdSchema, type CharacterId } from '@roomate/shared';
import {
  ANIM_HINTS,
  AUTHORED_CLIPS,
  CAMERA,
  FLAT_3B,
  HOME_FLAG,
  LOFT_3B,
  BUILD_RANGE,
  CHARACTER_SIZE,
  DEFAULT_BUILD,
  DEFAULT_CHARACTER_ID,
  MESS_STATES,
  INTERIORS,
  MOVEMENT,
  messObjects,
  type CatClip,
  type CharacterBuild,
  type CharacterClip,
  type InteriorObjectDef,
  type MessId,
} from '@roomate/content';
import { HouseScene } from '../scene/HouseScene.tsx';
import { useGameStore } from '../game/store.ts';
import { CharacterRig, useStaticMotion, type MotionRef } from '../scene/CharacterRig.tsx';
import { CatRig } from '../scene/CatRig.tsx';
import { atTable, restFrameFor } from '@roomate/sim';
import { exposeStatsForDebug, perfStats } from '../perf/stats.ts';

export interface RoomPreviewProps {
  readonly query: URLSearchParams;
}

/** Dev only: one raccoon of a given build, standing still for a screenshot. */
function Standing({
  characterId,
  x,
  z,
  facing = 340,
  build,
}: {
  readonly characterId: string;
  readonly x: number;
  readonly z: number;
  /** Degrees, 0 towards +z. */
  readonly facing?: number;
  readonly build?: CharacterBuild;
}): React.JSX.Element {
  const motion = useStaticMotion(x, z, facing);
  const picked = characterIdSchema.safeParse(characterId);
  return (
    <CharacterRig
      characterId={picked.success ? picked.data : DEFAULT_CHARACTER_ID}
      motion={motion}
      build={build}
    />
  );
}

/**
 * Dev only: `guest=x,z` (and the way he faces, in degrees) stands a second raccoon there, a flatmate in the
 * household's list, so whatever reacts to flatmates (a door opening as one
 * walks up) can be filmed beside the player's own spot.
 */
function Guest({
  x,
  z,
  facing,
}: {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}): React.JSX.Element {
  useEffect(() => {
    const before = useGameStore.getState().agents;
    useGameStore.setState({
      agents: [
        {
          id: 'billpayer',
          x,
          z,
          facing: (facing * Math.PI) / 180,
          speed: 0,
          anim: null,
          clip: null,
          held: null,
          sweeping: null,
          rest: null,
          gesture: null,
          objectId: null,
          verb: null,
          goal: null,
          expression: null,
        },
      ],
    });
    return () => useGameStore.setState({ agents: before });
  }, [x, z, facing]);
  return <Standing characterId="billpayer" x={x} z={z} facing={facing} />;
}

/**
 * Dev only: `ghost` stands one raccoon on the camera's line to the player,
 * where the near fade has to make him a clean see-through ghost, and one
 * just beside that line, who must stay solid. For proving the fade at every
 * size without walking a crowd into place.
 */
function Ghosts({
  characterId,
  at,
}: {
  readonly characterId: string;
  readonly at: readonly [number, number, number];
}): React.JSX.Element {
  const yaw = (CAMERA.yaw * Math.PI) / 180;
  const toCamera = { x: Math.sin(yaw), z: Math.cos(yaw) };
  const side = { x: toCamera.z, z: -toCamera.x };
  return (
    <>
      <Standing
        characterId={characterId}
        x={at[0] + toCamera.x * 2.6}
        z={at[2] + toCamera.z * 2.6}
      />
      <Standing
        characterId={characterId}
        x={at[0] + toCamera.x * 2.2 + side.x * 1.6}
        z={at[2] + toCamera.z * 2.2 + side.z * 1.6}
      />
    </>
  );
}

/**
 * The builds the founder asked to see, side by side at one camera. They
 * stand on the diagonal the camera looks along, so all four are the same
 * distance away and perspective cannot flatter one of them.
 */
const LINE_UP: readonly {
  readonly x: number;
  readonly z: number;
  readonly build: CharacterBuild;
}[] = [
  { x: 6.7, z: 0.9, build: { height: CHARACTER_SIZE.young.height, girth: 0.94, young: true } },
  { x: 4.1, z: 3.5, build: { height: BUILD_RANGE.height.min, girth: 0.95 } },
  { x: 4.75, z: 2.85, build: DEFAULT_BUILD },
  { x: 5.4, z: 2.2, build: { height: BUILD_RANGE.height.max, girth: 1.02 } },
  { x: 6.05, z: 1.55, build: { height: 0.94, girth: BUILD_RANGE.girth.max } },
];

/**
 * Dev only: what the preview costs, for a spec to read.
 *
 * `AdaptiveQuality` reports the same two numbers in the game, but it also
 * moves the pixel ratio when the frame rate sags — and this container
 * renders in software, so in here it would quietly halve the resolution of
 * every screenshot taken through the preview. This reads the counters and
 * changes nothing.
 */
function CostMeter(): null {
  const gl = useThree((state) => state.gl);
  useEffect(exposeStatsForDebug, []);
  useFrame(() => {
    perfStats.drawCalls = gl.info.render.calls;
    perfStats.triangles = gl.info.render.triangles;
  });
  return null;
}

/**
 * Dev only: how dirty to draw the flat, from `?mess=`.
 *
 * `?mess=100` is a spotless flat and `?mess=0` one that has been let go
 * completely; `?faults` adds the five breakages on top, which nothing in
 * the sim reports yet. It is the pair of shots that proves this lane: the
 * same room, the same camera, clean and filthy.
 */
function messFrom(query: URLSearchParams): readonly InteriorObjectDef[] {
  const raw = query.get('mess');
  if (raw === null) return [];
  const cleanliness = Number(raw);
  if (!Number.isFinite(cleanliness)) return [];
  const faults: readonly MessId[] = query.has('faults')
    ? MESS_STATES.filter((state) => state.cause.kind === 'fault').map((state) => state.id)
    : [];
  return messObjects({ cleanliness, faults });
}

/**
 * Dev only: `rest=bed-a&anim=lie` stands the raccoon where a player would
 * stop for that object and settles him onto it, as the game would; `rise`
 * gets him up again after that many seconds, and a filming script can
 * cue both through `window.__roomateRest` ('wait', 'down', 'up'). For filming a whole get-in
 * and get-out without walking across the flat first. With `place=` it finds
 * the object in that interior (a ward bed at the Mend), and `settled` puts
 * him on it from the first frame, the way a placed patient is born.
 */
function RestDriver({
  query,
  motion,
}: {
  readonly query: URLSearchParams;
  readonly motion: MotionRef;
}): null {
  const objects = INTERIORS[query.get('place') ?? '']?.objects ?? FLAT_3B.objects;
  const object = objects.find((one) => one.id === query.get('rest'));
  const anim = ANIM_HINTS.find((one) => one === query.get('anim')) ?? 'lie';
  const rise = Number(query.get('rise') ?? 'NaN');
  const placed = useRef(false);
  const since = useRef(query.has('settled') ? 1 : 0);
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    /* What every skinned mesh is drawn with, for a script that wants to know why a body looks wrong. */
    const read = (): string[] => {
      const out: string[] = [];
      scene.traverse((child) => {
        const mesh = child as SkinnedMesh;
        if (!mesh.isSkinnedMesh) return;
        const first = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (first === undefined) return;
        out.push(
          [
            mesh.name,
            mesh.visible ? 'shown' : 'hidden',
            `opacity ${first.opacity.toFixed(2)}`,
            first.transparent ? 'blended' : 'solid',
            `planes ${first.clippingPlanes?.length ?? 0}`,
            first.userData['ownedByRig'] === true ? 'own' : 'shared',
            first.userData['bedCopy'] === true ? 'bed copy' : '',
          ].join(' '),
        );
      });
      return out;
    };
    (globalThis as Record<string, unknown>)['__roomateSkins'] = read;
    return () => {
      delete (globalThis as Record<string, unknown>)['__roomateSkins'];
    };
  }, [scene]);
  useFrame((_, delta) => {
    if (object === undefined) return;
    const stand = object.interactAt;
    if (!placed.current && stand !== undefined) {
      placed.current = true;
      motion.current.x = stand.x;
      motion.current.z = stand.z;
      motion.current.facing = (stand.facing * Math.PI) / 180;
    }
    since.current += delta;
    /* A filming script holds him on his feet, then lets him lie and rise. */
    const cue = (globalThis as Record<string, unknown>)['__roomateRest'];
    const up = cue === 'up' || (Number.isFinite(rise) && since.current > rise);
    if (cue === 'wait') since.current = 0;
    motion.current.action = up ? null : anim;
    motion.current.rest = up || since.current < 1 ? null : (restFrameFor(object, anim, 0) ?? null);
  });
  return null;
}

/**
 * Dev only: `?cats` lines Tuesday up across the living-room rug in the
 * clips the cat's day uses, beside the raccoon for scale, so the model and
 * every animation can be seen and shot in one frame.
 */
const CAT_LINE_UP: readonly { readonly clip: CatClip; readonly x: number; readonly z: number }[] = [
  { clip: 'walk', x: 3.2, z: 2.4 },
  { clip: 'sit', x: 3.9, z: 2.9 },
  { clip: 'loaf', x: 4.6, z: 3.4 },
  { clip: 'sleep', x: 5.3, z: 2.4 },
  { clip: 'stretch', x: 4.4, z: 2.0 },
  { clip: 'idle-wash', x: 5.8, z: 3.2 },
];

function CatLineUp(): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      {CAT_LINE_UP.map((cat) => (
        <CatRig key={cat.clip} clip={cat.clip} position={[cat.x, 0, cat.z]} facing={0.8} />
      ))}
    </Suspense>
  );
}

/** A raccoon's drawn body on the glass, in CSS pixels. */
interface Outline {
  readonly name: string;
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}

/**
 * Dev only: `window.__roomateOutlines()` gives every raccoon's box on
 * screen, off every vertex in the pose it is drawn in, so his share of the
 * screen is measured and never read off a picture. Beside it, the count of
 * shaders compiled and the lens, for the same script.
 */
function OutlineReader(): null {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const read = (): Outline[] => {
      const { scene, camera, size } = get();
      const found: Outline[] = [];
      const p = new Vector3();
      scene.traverse((node) => {
        if (!(node instanceof SkinnedMesh) || !node.visible) return;
        const mesh = node as SkinnedMesh;
        const points = posedPoints(mesh);
        const box = { top: Infinity, bottom: -Infinity, left: Infinity, right: -Infinity };
        for (let i = 0; i < points.length; i += 3) {
          p.fromArray(points, i).applyMatrix4(mesh.matrixWorld).project(camera);
          const x = (p.x * 0.5 + 0.5) * size.width;
          const y = (0.5 - p.y * 0.5) * size.height;
          box.top = Math.min(box.top, y);
          box.bottom = Math.max(box.bottom, y);
          box.left = Math.min(box.left, x);
          box.right = Math.max(box.right, x);
        }
        found.push({ name: mesh.name, ...box });
      });
      return found;
    };
    const host = window as unknown as {
      __roomateOutlines?: () => Outline[];
      __roomatePrograms?: () => number;
      __roomateLens?: () => readonly number[];
    };
    host.__roomateOutlines = read;
    /* How many shaders the room has compiled, and where the lens is with where it looks. */
    host.__roomatePrograms = () => get().gl.info.programs?.length ?? 0;
    host.__roomateLens = () => {
      const { camera } = get();
      const ahead = camera.getWorldDirection(new Vector3());
      return [...camera.position.toArray(), ...ahead.toArray()].map(
        (n) => Math.round(n * 100) / 100,
      );
    };
  }, [get]);
  return null;
}

/** `name=x,y,z` from the query, or null. */
function devPoint3(query: URLSearchParams, name: string): readonly [number, number, number] | null {
  const parts = (query.get(name) ?? '').split(',').map(Number);
  const [x, y, z] = parts;
  if (parts.length !== 3 || x === undefined || y === undefined || z === undefined) return null;
  return parts.every(Number.isFinite) ? [x, y, z] : null;
}

/**
 * Dev only: `eye=x,y,z&look=x,y,z` holds the camera at a fixed point looking
 * at another, in the room's metres. For pictures of a wall, a window or what
 * hangs on it, which the room's own camera looks down past. Mounted after
 * the rig, so it has the last word each frame.
 */
function DevEye({ query }: { readonly query: URLSearchParams }): null {
  const eye = useMemo(() => devPoint3(query, 'eye'), [query]);
  const look = useMemo(() => devPoint3(query, 'look'), [query]);
  const fov = Number(query.get('fov') ?? 'NaN');
  useFrame(({ camera }) => {
    if (eye === null || look === null) return;
    if (Number.isFinite(fov) && camera instanceof PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(eye[0], eye[1], eye[2]);
    camera.lookAt(look[0], look[1], look[2]);
  });
  return null;
}

/**
 * Dev only: who else is in the loft for a picture: `sofa=<character>` sits
 * one on the seat nearest the camera, the way the game seats him.
 */
function LoftHousehold({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const sofa = LOFT_3B.objects.find((one) => one.id === 'loft-sofa');
  const picked = characterIdSchema.safeParse(query.get('sofa'));
  const motion = useStaticMotion(2.4, 3.2, 90);
  if (sofa !== undefined && picked.success) {
    motion.current.action = 'sit';
    motion.current.rest = restFrameFor(sofa, 'sit', 0) ?? null;
  }
  return (
    <Suspense fallback={null}>
      {picked.success ? <CharacterRig characterId={picked.data} motion={motion} /> : null}
    </Suspense>
  );
}

/** Dev only: somebody sat on a seat of the room, the way the game seats them. */
function Sitter({
  who,
  seat,
  room,
  clip,
}: {
  readonly who: CharacterId;
  readonly seat: InteriorObjectDef;
  readonly room: readonly InteriorObjectDef[];
  readonly clip: CharacterClip | null;
}): React.JSX.Element {
  const motion = useStaticMotion(seat.x, seat.z, seat.rotation);
  const frame = restFrameFor(seat, 'sit', 0);
  motion.current.action = 'sit';
  motion.current.clip = clip;
  motion.current.rest = frame === undefined ? null : atTable(frame, room);
  return <CharacterRig characterId={who} motion={motion} />;
}

/** Dev only: `sat=chair-1:boss,chair-2:cook&clip=eat` fills the seats for a picture. */
function Sitters({
  query,
  room,
}: {
  readonly query: URLSearchParams;
  readonly room: readonly InteriorObjectDef[];
}): React.JSX.Element {
  const clip = AUTHORED_CLIPS.find((one) => one === query.get('clip')) ?? null;
  return (
    <Suspense fallback={null}>
      {(query.get('sat') ?? '').split(',').map((pair) => {
        const [id, name] = pair.split(':');
        const seat = room.find((one) => one.id === id);
        const who = characterIdSchema.safeParse(name);
        return seat === undefined || !who.success ? null : (
          <Sitter key={pair} who={who.data} seat={seat} room={room} clip={clip} />
        );
      })}
    </Suspense>
  );
}

/** Dev only: the room with one raccoon in it, for screenshots and eyeballing. */
export function RoomPreview({ query }: RoomPreviewProps): React.JSX.Element {
  const picked = characterIdSchema.safeParse(query.get('character'));
  const characterId = picked.success ? picked.data : DEFAULT_CHARACTER_ID;
  const gait = query.get('gait');
  const motion = useStaticMotion(5.2, 2.6, 160);
  motion.current.speed =
    gait === 'run' ? MOVEMENT.runSpeed : gait === 'walk' ? MOVEMENT.walkSpeed : 0;
  motion.current.onTheSpot = gait === 'run' || gait === 'walk';
  const hint = ANIM_HINTS.find((one) => one === query.get('action'));
  motion.current.action = hint ?? null;
  const mess = useMemo(() => messFrom(query), [query]);
  /* So `?debug=1` reads the body back: the lie-down spec measures it. */
  const body = useRef({ x: 0, y: 0, z: 0 }).current;
  /* `?room&place=<place id>` shows any interior the world has, not only the flat. */
  /* `?room&home=loft-3b` is the rebuilt home, behind its flag until it is whole. */
  const interior =
    query.get(HOME_FLAG.query) === HOME_FLAG.loft ? LOFT_3B : INTERIORS[query.get('place') ?? ''];
  const resting = (interior?.objects ?? FLAT_3B.objects).find(
    (one) => one.id === query.get('rest'),
  );
  /* `at=x,z` stands him on that spot: by a doorway, to film the door opening for him. */
  const at = (query.get('at') ?? '').split(',').map(Number);
  const standing = at.length === 2 && at.every(Number.isFinite) ? at : undefined;
  const guestAt = (query.get('guest') ?? '').split(',').map(Number);
  const guest = guestAt.length >= 2 && guestAt.every(Number.isFinite) ? guestAt : undefined;
  const face = Number(query.get('face') ?? 'NaN');
  if (Number.isFinite(face)) motion.current.facing = (face * Math.PI) / 180;
  if (standing !== undefined) {
    motion.current.x = standing[0] ?? 0;
    motion.current.z = standing[1] ?? 0;
  }
  const aim: readonly [number, number, number] =
    standing !== undefined
      ? [standing[0] ?? 0, 0, standing[1] ?? 0]
      : resting !== undefined
        ? [resting.x, 0, resting.z]
        : interior === undefined
          ? [5.2, 0, 2.6]
          : [interior.width / 2, 0, interior.depth / 2];
  if (query.has('ghost')) {
    motion.current.x = aim[0];
    motion.current.z = aim[2];
  }

  return (
    <div style={{ height: '100%' }} data-testid="house-scene">
      <HouseScene
        plan={query.has('plan')}
        focus={aim}
        {...(query.has('distance') ? { distance: Number(query.get('distance')) } : {})}
        extras={mess}
        {...(interior === undefined ? {} : { interior })}
      >
        <CostMeter />
        <OutlineReader />
        <DevEye query={query} />
        {interior === LOFT_3B ? <LoftHousehold query={query} /> : null}
        <Sitters query={query} room={interior?.objects ?? FLAT_3B.objects} />
        <RestDriver query={query} motion={motion} />
        {guest === undefined ? null : (
          <Guest x={guest[0] ?? 0} z={guest[1] ?? 0} facing={guest[2] ?? 0} />
        )}
        {query.has('ghost') ? <Ghosts characterId={characterId} at={aim} /> : null}
        {query.has('cats') ? <CatLineUp /> : null}
        {query.has('builds') ? (
          LINE_UP.map((entry) => (
            <Standing
              key={entry.x}
              characterId={characterId}
              x={entry.x}
              z={entry.z}
              build={entry.build}
            />
          ))
        ) : (
          <CharacterRig characterId={characterId} motion={motion} body={body} player />
        )}
      </HouseScene>
    </div>
  );
}
