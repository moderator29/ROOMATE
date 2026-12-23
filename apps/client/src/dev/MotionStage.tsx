/**
 * Dev only: one raccoon doing one thing on one piece of furniture, on the
 * page's clock, for judging motion a frame at a time.
 *
 * `?motion=<character>&place=<interior>&on=<object id>&do=<sit|lie|...>`
 * stands him where the game would (`interactSpot`). Then the page is driven:
 *
 * - `window.roomateStep(seconds)` advances the clock (`Stepper`);
 * - `window.motionSet({ rest: true })` gets him on, `{ rest: false }` off;
 *   `clip`, `action`, `speed` and `facing` (degrees) are set the same way;
 * - `window.motionRead()` gives where his feet, hips and head really are.
 *
 * `&view=side|front|top|quarter|foot` picks the camera, `&walk=<m/s>` puts him
 * on a striped floor at that speed with the camera riding along,
 * `&otherside` starts him on the far side of the thing, `&face` keeps the
 * camera on his head (with `&far=0.3` a close frame of his face), and
 * `&room` draws the whole room round him instead of the one object.
 * `place=dinner&on=chair` is a chair at a table, both cut for a raccoon.
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, Mesh, RepeatWrapping, Vector3, type Group, type Object3D } from 'three';
import {
  ANIM_HINTS,
  AUTHORED_CLIPS,
  FACE_RIGS,
  INTERIORS,
  REST,
  type AnimHint,
  type CharacterClip,
  type CharacterId,
  type InteriorObjectDef,
} from '@roomate/content';
import { atTable, interactSpot, poseOf, restFrameFor, type RestFrame } from '@roomate/sim';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { readBody } from '../scene/duvet.ts';
import { Scenery } from '../scene/props/Prop.tsx';
import { StudioLights } from '../scene/studio/StudioLights.tsx';
import { Stepper } from './Stepper.tsx';

const DEG = Math.PI / 180;
const FOV = 24;

/** What the page can be told between steps. */
interface MotionOrder {
  readonly rest?: boolean;
  readonly clip?: string | null;
  readonly action?: string | null;
  readonly speed?: number;
  readonly facing?: number;
}

/** Where the drawn bones ended up, metres in the world. */
interface MotionReading {
  readonly origin: readonly [number, number, number];
  readonly bones: Readonly<Record<string, readonly [number, number, number]>>;
  /** The lowest of his drawn body, bar a stray hair: metres over the floor. */
  readonly low: number;
  /** Each mesh under him: whether it is drawn, how solid, and whether anything cuts it. */
  readonly meshes: readonly string[];
}

declare global {
  interface Window {
    motionSet?: (order: MotionOrder) => void;
    motionRead?: () => MotionReading;
  }
}

const READ_BONES = [
  'Hips',
  'Spine2',
  'Head',
  'HeadTop_End',
  'LeftHand',
  'RightHand',
  'LeftFoot',
  'RightFoot',
  'LeftToeBase',
  'RightToeBase',
  'LeftLeg',
  'RightLeg',
] as const;

const VIEWS: Readonly<Record<string, readonly [turn: number, lift: number, far: number]>> = {
  side: [90, 0.16, 1],
  front: [0, 0.16, 1],
  quarter: [38, 0.5, 1.05],
  top: [0.01, 6, 1],
  foot: [180, 0.55, 1],
  play: [25, 1.05, 1.5],
};

const dinnerPiece = (
  id: string,
  kind: InteriorObjectDef['kind'],
  z: number,
  [width, depth, height]: readonly [number, number, number],
): InteriorObjectDef => ({
  id,
  kind,
  room: 'kitchen',
  x: 0,
  z,
  width,
  depth,
  height,
  rotation: 0,
  solid: true,
});

/** The dining cut (`REST.seat.cut`, `REST.cutFor`), until a home has one. */
const DINNER: readonly InteriorObjectDef[] = [
  {
    ...dinnerPiece('chair', 'chair', 0, [0.46, 0.42, 0.72]),
    interactAt: { x: 0.95, z: -0.35, facing: 200 },
    restAt: [{ x: 0, z: 0, surfaceY: REST.seat.cut.cushionM, facing: 0, pose: 'sit' }],
  },
  dinnerPiece('table', 'table', 0.75, [1.4, 0.9, REST.cutFor.tableM]),
  { ...dinnerPiece('bowl', 'bowl', 0.62, [0.26, 0.26, 0.12]), elevation: REST.cutFor.tableM },
];

function findObject(place: string, id: string): InteriorObjectDef | undefined {
  return roomOf(place).find((object) => object.id === id);
}

function roomOf(place: string): readonly InteriorObjectDef[] {
  if (place === 'dinner') return DINNER;
  return Object.entries(INTERIORS).find(([key]) => key.endsWith(place))?.[1].objects ?? [];
}

/** A floor whose stripes are half a metre apart, so a sliding foot shows. */
function StripedFloor(): React.JSX.Element {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const pen = canvas.getContext('2d');
    if (pen !== null) {
      pen.fillStyle = '#e4d6c4';
      pen.fillRect(0, 0, 64, 64);
      pen.fillStyle = '#b9a892';
      pen.fillRect(0, 0, 4, 64);
      pen.fillRect(0, 0, 64, 4);
    }
    const made = new CanvasTexture(canvas);
    made.wrapS = RepeatWrapping;
    made.wrapT = RepeatWrapping;
    made.repeat.set(160, 160);
    return made;
  }, []);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.001} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial map={texture} roughness={0.9} />
    </mesh>
  );
}

function Actor({
  characterId,
  object,
  room,
  anim,
  laptop,
  clip,
  walk,
  settled,
  far,
  onHead,
  focus,
}: {
  readonly characterId: CharacterId;
  readonly object: InteriorObjectDef | undefined;
  readonly room: readonly InteriorObjectDef[];
  readonly anim: AnimHint | null;
  /** `&laptop=`: the laptop he sits down on `&on=` to work at. */
  readonly laptop: string | null;
  readonly clip: CharacterClip | null;
  readonly walk: number;
  readonly settled: boolean;
  readonly far: boolean;
  readonly onHead: boolean;
  readonly focus: { readonly current: Vector3 };
}): React.JSX.Element {
  const frame: RestFrame | null = useMemo(() => {
    if (object !== undefined && laptop !== null) {
      const use = { targetObjectId: laptop, verb: 'work', seatOn: object.id, seat: 0 } as const;
      return poseOf({ objects: room }, use)?.frame ?? null;
    }
    const found = object === undefined || anim === null ? undefined : restFrameFor(object, anim, 0);
    return found === undefined ? null : atTable(found, room);
  }, [object, anim, room, laptop]);
  const start = useMemo(() => {
    if (object === undefined) return { x: 0, z: 0, facing: 0 };
    const spot = interactSpot(object);
    const facing = (object.interactAt?.facing ?? 0) * DEG;
    /* `&otherside`: from the other side of the thing, as somebody coming round it would. */
    if (far) {
      return { x: 2 * object.x - spot.x, z: 2 * object.z - spot.z, facing: facing + Math.PI };
    }
    return { x: spot.x, z: spot.z, facing };
  }, [object, far]);
  const motion = useRef<Motion>({
    x: start.x,
    z: start.z,
    facing: walk > 0 ? Math.PI / 2 : start.facing,
    speed: walk,
    action: settled ? anim : null,
    clip,
    rest: settled ? frame : null,
  });
  const holder = useRef<Group>(null);
  const body = useRef({ x: 0, y: 0, z: 0 });
  const at = useMemo(() => new Vector3(), []);

  useEffect(() => {
    window.motionSet = (order: MotionOrder): void => {
      const now = motion.current;
      if (order.rest !== undefined) {
        now.rest = order.rest ? frame : null;
        now.action = order.rest ? anim : null;
      }
      if (order.clip !== undefined) {
        now.clip = AUTHORED_CLIPS.find((name) => name === order.clip) ?? null;
      }
      if (order.action !== undefined) {
        now.action = ANIM_HINTS.find((name) => name === order.action) ?? null;
      }
      if (order.speed !== undefined) now.speed = order.speed;
      if (order.facing !== undefined) now.facing = order.facing * DEG;
    };
    window.motionRead = (): MotionReading => {
      const bones: Record<string, readonly [number, number, number]> = {};
      holder.current?.traverse((child: Object3D) => {
        /* Bones only: a socket or a worn thing can carry a bone's name. */
        if (!('isBone' in child) || child.isBone !== true) return;
        const name = READ_BONES.find(
          (bone) => child.name.replace(/[:_]/g, '') === `mixamorig${bone.replace(/_/g, '')}`,
        );
        if (name === undefined || bones[name] !== undefined) return;
        child.getWorldPosition(at);
        bones[name] = [at.x, at.y, at.z];
      });
      const drawn = holder.current === null ? [] : readBody(holder.current, holder.current);
      const heights: number[] = [];
      for (let i = 1; i < drawn.length; i += 3) heights.push(drawn[i] ?? 0);
      heights.sort((a, b) => a - b);
      const low = heights[Math.floor(heights.length * 0.01)] ?? 0;
      const meshes: string[] = [];
      holder.current?.traverse((child: Object3D) => {
        if (!(child instanceof Mesh)) return;
        const mesh = child as Mesh;
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const first = list[0];
        if (first === undefined) return;
        meshes.push(
          [
            mesh.name || mesh.type,
            mesh.visible ? 'shown' : 'hidden',
            `opacity ${first.opacity}`,
            first.transparent ? 'blended' : 'solid',
            `planes ${first.clippingPlanes?.length ?? 0}`,
          ].join(' '),
        );
      });
      return { origin: [body.current.x, body.current.y, body.current.z], bones, low, meshes };
    };
    return () => {
      delete window.motionSet;
      delete window.motionRead;
    };
  }, [anim, at, frame]);

  useFrame((_, delta) => {
    const now = motion.current;
    now.x += Math.sin(now.facing) * now.speed * delta;
    now.z += Math.cos(now.facing) * now.speed * delta;
    if (walk > 0 || object === undefined) focus.current.set(now.x, 0.7, now.z);
    if (onHead) {
      holder.current?.traverse((child: Object3D) => {
        if ('isBone' in child && child.isBone === true && /^mixamorig:?_?Head$/.test(child.name))
          child.getWorldPosition(focus.current);
      });
    }
  });

  return (
    <group ref={holder}>
      <CharacterRig characterId={characterId} motion={motion} body={body.current} framed />
    </group>
  );
}

function Framing({
  view,
  span,
  focus,
}: {
  readonly view: readonly [number, number, number];
  readonly span: number;
  readonly focus: { readonly current: Vector3 };
}): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useFrame(() => {
    const aspect = size.width / Math.max(1, size.height);
    const fit = Math.max(span / Math.max(aspect, 0.8), 1.9) * view[2];
    const distance = (fit * 0.5) / Math.tan((FOV * Math.PI) / 360);
    const turn = view[0] * DEG;
    const at = focus.current;
    const flat = distance / Math.hypot(1, view[1]);
    camera.position.set(
      at.x + Math.sin(turn) * flat,
      at.y + flat * view[1],
      at.z + Math.cos(turn) * flat,
    );
    camera.lookAt(at.x, at.y, at.z);
  }, -1);
  return null;
}

export function MotionStage({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const ids = Object.keys(FACE_RIGS) as CharacterId[];
  const characterId = ids.find((id) => id === query.get('motion')) ?? 'boss';
  const place = query.get('place') ?? 'flat-3b';
  const object = findObject(place, query.get('on') ?? '');
  const anim = ANIM_HINTS.find((name) => name === query.get('do')) ?? null;
  const clip = AUTHORED_CLIPS.find((name) => name === query.get('clip')) ?? null;
  const walk = Number(query.get('walk') ?? '0');
  const base = VIEWS[query.get('view') ?? 'quarter'] ?? [38, 0.5, 1];
  const view: readonly [number, number, number] = [
    base[0] + (object?.rotation ?? 0) + Number(query.get('turn') ?? '0'),
    base[1],
    base[2] * Number(query.get('far') ?? '1'),
  ];
  const span = Math.max(object?.width ?? 1, object?.depth ?? 1, 1.6) + 1.2;
  const focus = useRef(new Vector3(object?.x ?? 0, 0.6, object?.z ?? 0));
  const scenery = useMemo(
    () => (object === undefined ? [] : query.has('room') ? roomOf(place) : [object]),
    [object, place, query],
  );
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#efe6da' }}>
      <Canvas camera={{ fov: FOV, near: 0.1, far: 120 }} shadows="percentage" frameloop="never">
        <color attach="background" args={['#efe6da']} />
        <StudioLights />
        <Framing view={view} span={span} focus={focus} />
        <Stepper />
        <StripedFloor />
        <Suspense fallback={null}>
          <Scenery objects={scenery} structure={[]} />
          <Actor
            characterId={characterId}
            object={object}
            room={roomOf(place)}
            anim={anim}
            laptop={query.get('laptop')}
            clip={clip}
            walk={walk}
            settled={query.has('settled')}
            far={query.has('otherside')}
            onHead={query.has('face')}
            focus={focus}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
