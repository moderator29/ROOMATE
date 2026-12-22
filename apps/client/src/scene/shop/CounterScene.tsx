/**
 * The corner shop's counter, as a place: the keeper behind it, his own stock
 * on the shelves at his back, a lamp over it, and the one thing the player
 * is thinking of buying standing in the light.
 *
 * It draws; it decides nothing. What is on the counter, what he has just
 * been asked for and whether it has been sold are all handed in.
 *
 * Three things move on their own (him, the lamp, the thing turning) and with
 * less motion asked for all three hold still.
 */

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  CanvasTexture,
  type Group,
  type DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SHOP_COUNTER, getCharacter, placeableFor } from '@roomate/content';
import { LetGoOfCanvas } from '../../perf/LetGoOfCanvas.tsx';
import { PauseWhenHidden } from '../../perf/PauseWhenHidden.tsx';
import { propShapeFor } from '../../thumbs/shapes.ts';
import { buildProp, release } from '../../thumbs/render.ts';
import { cutaway } from '../props/materials.ts';
import { StageRaccoon, type StageClip, type StageTurn } from '../studio/RaccoonStage.tsx';
import { stoodUp } from './standing.ts';
import { SHOP_FILL, SHOP_KEY, SHOP_PAINT, oakBoards, painted } from './shopSet.ts';

/** The counter's top, cut for a raccoon (`docs/DECISIONS.md`, "The world is cut for raccoons"). */
const TOP = 0.6;
const SET = {
  counter: { width: 4.4, depth: 0.58, thick: 0.045 },
  keeper: [-0.46, 0.12, -0.47] as const,
  thingX: 0.1,
  wall: -0.98,
  shelf: { depth: 0.2, thick: 0.026, at: 0.76 },
  lamp: [0.02, 1.66, -0.1] as const,
} as const;
/** The counter's edge on the player's side, and how far in from it a paw should reach. */
const EDGE = SET.counter.depth / 2;
const REACH = 0.05;
/**
 * Where the eye stands: over the player's own side of the counter, back far
 * enough that his ears clear the header and both paws are on the wood.
 */
const EYE = { from: [-0.02, 1.04, 1.53] as const, at: [-0.02, 0.87, 0] as const, fov: 48 };
/** Narrower than this the eye steps back, so he and the thing still fit across. */
const NARROW = 1.24;
/** How far it looks up for each step back, so the counter stays the foot of the picture. */
const LIFT = 0.17;

/**
 * Where the neon hangs, across and up, clear of what he says: the other side
 * of him in a wide picture, over his words in a tall one, and on a phone
 * where his words cover it whole and leave it when they go.
 */
function neonAt(aspect: number): readonly [number, number] {
  if (aspect > 1.6) return [-1.22, 1.24];
  return aspect < 1 ? [0.5, 1.6] : [0.42, 1.24];
}

/** What he keeps at his back, left to right. All of it is on sale below. */
const STOCK: readonly (readonly [id: string, x: number])[] = [
  ['bread-loaf', -1.32],
  ['good-coffee', -1.06],
  ['dried-pasta', -0.92],
  ['tea-bags', -0.75],
  ['breakfast-cereal', -0.53],
  ['tinned-beans', -0.35],
  ['tinned-tomatoes', -0.22],
  ['long-rice', 0.2],
  ['jam-jar', 0.36],
  ['honey-jar', 0.49],
  ['fresh-milk', 0.63],
  ['biscuit-tin', 0.82],
  ['peanut-butter', 1.0],
  ['fresh-juice', 1.14],
  ['apple-bag', 1.36],
];

interface Thing {
  /** What was built, to let go of. */
  readonly group: Group;
  /** The same, standing on zero. */
  readonly stand: Group;
  readonly scale: number;
  /** Metres it reaches from front to back, as shown. */
  readonly deep: number;
}

function useThing(itemId: string): Thing | null {
  const made = useMemo(() => {
    const shape = propShapeFor(itemId);
    const group = shape === undefined ? null : buildProp(itemId);
    if (shape === undefined || group === null) return null;
    group.traverse((node) => {
      if (node instanceof Mesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    const stand = stoodUp(group, shape);
    const largest = Math.max(shape.width, shape.depth, shape.height);
    /* A sofa will not go on a counter: it is shown as a model of itself. */
    const scale =
      placeableFor(itemId) === undefined ? 1 : Math.min(1, SHOP_COUNTER.largestOnCounter / largest);
    return { group, stand, scale, deep: shape.depth * scale };
  }, [itemId]);
  useEffect(
    () => () => {
      if (made !== null) release(made.group);
    },
    [made],
  );
  return made;
}

/** One of his own tins, standing still on the shelf behind him. */
function Stocked({
  itemId,
  x,
}: {
  readonly itemId: string;
  readonly x: number;
}): React.JSX.Element | null {
  const thing = useThing(itemId);
  if (thing === null) return null;
  return (
    <primitive
      object={thing.stand}
      position={[x, SET.shelf.at, SET.wall + SET.shelf.depth / 2]}
      rotation={[0, x * 0.3, 0]}
    />
  );
}

/**
 * The thing on the counter: put down with a small lift and a landing, turned
 * once all the way round, then rocking slowly with its label to the player.
 */
function OnTheCounter({
  itemId,
  still,
}: {
  readonly itemId: string;
  readonly still: boolean;
}): React.JSX.Element | null {
  const thing = useThing(itemId);
  const holder = useRef<Group>(null);
  const born = useRef<number | null>(null);
  useFrame(({ clock }) => {
    const at = holder.current;
    if (at === null) return;
    born.current ??= clock.elapsedTime;
    const age = clock.elapsedTime - born.current;
    if (still) {
      at.position.y = TOP;
      at.rotation.y = -0.25;
      return;
    }
    /* Down in a fifth of a second, a small give as it lands, and still. */
    const fall = Math.min(1, age / 0.22);
    const give = age < 0.22 ? 0 : Math.exp(-(age - 0.22) * 14) * Math.sin((age - 0.22) * 34);
    at.position.y = TOP + SHOP_COUNTER.liftMetres * (1 - fall * fall);
    at.scale.set(1 + give * 0.05, 1 - give * 0.09, 1 + give * 0.05);
    const round = Math.min(1, age / SHOP_COUNTER.turnSeconds);
    const eased = 1 - (1 - round) ** 3;
    const after = Math.max(0, age - SHOP_COUNTER.turnSeconds);
    at.rotation.y = -0.25 - Math.PI * 2 * (1 - eased) + Math.sin(after * 0.7) * 0.32;
  });
  if (thing === null) return null;
  return (
    <group ref={holder} position={[SET.thingX, TOP, EDGE - REACH - thing.deep / 2]}>
      <primitive object={thing.stand} scale={thing.scale} />
    </group>
  );
}

/** The counter and the shelves at his back, cut from one oak. */
function Woodwork(): React.JSX.Element {
  const [oak, setOak] = useState<Texture | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    let live = true;
    void oakBoards().then((map) => {
      if (live) setOak(map);
      invalidate();
    });
    return () => {
      live = false;
    };
  }, [invalidate]);
  const built = useMemo(() => {
    const cut = (across: number, along: number, tint: string) => {
      const wood = painted(oak === null ? '#b98a5c' : tint, 0.62);
      if (oak !== null) {
        const map = oak.clone();
        map.repeat.set(across, along);
        wood.map = map;
      }
      return wood;
    };
    const top = cut(2.4, 0.4, '#ffffff');
    const front = cut(2.4, 0.5, '#8d7a6a');
    const board = cut(2.4, 0.12, '#d9c8b4');
    const { counter, shelf } = SET;
    return {
      materials: [top, front, board],
      slab: new Mesh(
        new RoundedBoxGeometry(counter.width, counter.thick, counter.depth, 3, 0.016),
        top,
      ),
      body: new Mesh(
        new RoundedBoxGeometry(counter.width, TOP, counter.depth - 0.06, 1, 0.01),
        front,
      ),
      shelf: new Mesh(
        new RoundedBoxGeometry(counter.width, shelf.thick, shelf.depth, 2, 0.008),
        board,
      ),
    };
  }, [oak]);
  useEffect(
    () => () => {
      for (const mesh of [built.slab, built.body, built.shelf]) mesh.geometry.dispose();
      for (const material of built.materials) {
        material.map?.dispose();
        material.dispose();
      }
    },
    [built],
  );
  return (
    <>
      <primitive
        object={built.slab}
        position={[0, TOP - SET.counter.thick / 2, 0]}
        receiveShadow
        castShadow
      />
      <primitive object={built.body} position={[0, TOP / 2 - SET.counter.thick, 0]} receiveShadow />
      <primitive
        object={built.shelf}
        position={[0, SET.shelf.at - SET.shelf.thick / 2, SET.wall + SET.shelf.depth / 2]}
        receiveShadow
        castShadow
      />
    </>
  );
}

/** The lamp on its flex, swinging the width of a finger. */
function Lamp({ still }: { readonly still: boolean }): React.JSX.Element {
  const swing = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (swing.current === null) return;
    const t = still ? 0 : clock.elapsedTime;
    swing.current.rotation.z = Math.sin(t * 0.9) * 0.05;
    swing.current.rotation.x = Math.sin(t * 0.63 + 1) * 0.03;
  });
  return (
    <group ref={swing} position={SET.lamp}>
      <mesh position={[0, 0.54, 0]}>
        <cylinderGeometry args={[0.003, 0.003, 1.6, 6]} />
        <meshStandardMaterial color={SHOP_PAINT.ink} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.28, 0]}>
        <cylinderGeometry args={[0.022, 0.105, 0.075, 40, 1, true]} />
        <meshStandardMaterial color={SHOP_PAINT.ink} roughness={0.32} side={2} />
      </mesh>
      <mesh position={[0, -0.302, 0]}>
        <sphereGeometry args={[0.034, 24, 16]} />
        <meshBasicMaterial color={SHOP_PAINT.bulb} toneMapped={false} />
      </mesh>
      <pointLight
        position={[0, -0.36, 0]}
        color={SHOP_PAINT.bulb}
        intensity={0.45}
        distance={1.7}
        decay={2}
      />
    </group>
  );
}

/** The card he keeps by the till, with one raccoon's face on it. */
function Notice(): React.JSX.Element | null {
  const [paper, setPaper] = useState<CanvasTexture | null>(null);
  useEffect(() => {
    let live = true;
    let made: CanvasTexture | null = null;
    void Promise.all([
      new TextureLoader().loadAsync('/assets/portraits/freeloader-head.png'),
      document.fonts.load('800 40px "Mona Sans"'),
    ])
      .then(([face]) => {
        const sheet = document.createElement('canvas');
        sheet.width = 256;
        sheet.height = 320;
        const pen = sheet.getContext('2d');
        if (pen === null || !live) return;
        pen.fillStyle = SHOP_PAINT.paper;
        pen.fillRect(0, 0, 256, 320);
        pen.drawImage(face.image, 38, 26, 180, 180);
        pen.fillStyle = SHOP_PAINT.ink;
        pen.textAlign = 'center';
        pen.font = '800 44px "Mona Sans"';
        pen.fillText('No tab.', 128, 246);
        pen.font = '650 27px "Mona Sans"';
        pen.fillText('Ask him why.', 128, 286);
        made = new CanvasTexture(sheet);
        made.colorSpace = SRGBColorSpace;
        made.anisotropy = 4;
        face.dispose();
        setPaper(made);
      })
      .catch(() => undefined);
    return () => {
      live = false;
      made?.dispose();
    };
  }, []);
  if (paper === null) return null;
  return (
    <mesh position={[0.5, TOP + 0.074, 0.16]} rotation={[-0.14, -0.36, 0]} castShadow>
      <planeGeometry args={[0.12, 0.15]} />
      <meshStandardMaterial map={paper} roughness={0.9} side={2} />
    </mesh>
  );
}

/** The one rule of the house, stencilled across the front of the counter. */
function HouseRule(): React.JSX.Element | null {
  const [paint, setPaint] = useState<CanvasTexture | null>(null);
  useEffect(() => {
    let live = true;
    let made: CanvasTexture | null = null;
    void document.fonts
      .load('800 80px "Mona Sans"')
      .then(() => {
        const sheet = document.createElement('canvas');
        sheet.width = 1024;
        sheet.height = 128;
        const pen = sheet.getContext('2d');
        if (pen === null || !live) return;
        pen.fillStyle = SHOP_PAINT.paper;
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.font = '800 84px "Mona Sans"';
        pen.fillText('You sniff it, you buy it.', 512, 68, 1000);
        made = new CanvasTexture(sheet);
        made.colorSpace = SRGBColorSpace;
        made.anisotropy = 4;
        setPaint(made);
      })
      .catch(() => undefined);
    return () => {
      live = false;
      made?.dispose();
    };
  }, []);
  if (paint === null) return null;
  return (
    <mesh position={[-0.02, 0.42, EDGE - 0.028]}>
      <planeGeometry args={[1.04, 0.13]} />
      <meshStandardMaterial
        map={paint}
        roughness={0.8}
        transparent
        opacity={0.86}
        depthWrite={false}
      />
    </mesh>
  );
}

/** The neon over the shelves. It is trying. One word of it gives up now and then. */
function Neon({ still }: { readonly still: boolean }): React.JSX.Element | null {
  const [sign, setSign] = useState<CanvasTexture | null>(null);
  const glass = useRef<MeshBasicMaterial>(null);
  const place = useThree((state) => neonAt(state.size.width / state.size.height));
  useEffect(() => {
    let live = true;
    let made: CanvasTexture | null = null;
    void document.fonts
      .load('800 80px "Mona Sans"')
      .then(() => {
        const sheet = document.createElement('canvas');
        sheet.width = 640;
        sheet.height = 176;
        const pen = sheet.getContext('2d');
        if (pen === null || !live) return;
        pen.textAlign = 'center';
        pen.lineJoin = 'round';
        const words = (text: string, size: number, y: number): void => {
          pen.font = `800 ${String(size)}px "Mona Sans"`;
          pen.shadowColor = SHOP_PAINT.noon;
          pen.strokeStyle = SHOP_PAINT.paper;
          pen.lineWidth = 3;
          for (const blur of [34, 18, 6]) {
            pen.shadowBlur = blur;
            pen.strokeText(text, 320, y);
          }
          pen.shadowBlur = 0;
          pen.fillStyle = SHOP_PAINT.paper;
          pen.fillText(text, 320, y);
        };
        words('Open', 84, 84);
        words('Allegedly', 40, 140);
        made = new CanvasTexture(sheet);
        made.colorSpace = SRGBColorSpace;
        made.anisotropy = 4;
        setSign(made);
      })
      .catch(() => undefined);
    return () => {
      live = false;
      made?.dispose();
    };
  }, []);
  useFrame(({ clock }) => {
    if (glass.current === null) return;
    /* Every seven seconds or so it dips twice, eased, and comes back. */
    const beat = clock.elapsedTime % 7.3;
    const dip = beat < 0.5 ? Math.sin((beat / 0.5) * Math.PI * 2) ** 2 : 0;
    glass.current.opacity = still ? 1 : 1 - dip * 0.45;
  });
  if (sign === null) return null;
  return (
    <mesh position={[place[0], place[1], SET.wall + 0.03]}>
      <planeGeometry args={[0.58, 0.16]} />
      <meshBasicMaterial ref={glass} map={sign} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** The key lamp, with the one shadow map this small room needs. */
function Light(): React.JSX.Element {
  const key = useRef<DirectionalLight>(null);
  useLayoutEffect(() => {
    const lamp = key.current;
    if (lamp === null) return;
    lamp.target.position.set(0, TOP, -0.3);
    lamp.target.updateMatrixWorld();
  }, []);
  return (
    <>
      <hemisphereLight args={[SHOP_FILL.sky, SHOP_FILL.ground, 1.35]} />
      <directionalLight
        ref={key}
        position={SHOP_KEY.from}
        color={SHOP_KEY.colour}
        intensity={SHOP_KEY.intensity}
        castShadow
        shadow-mapSize={[2048, 1024]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.012}
        shadow-radius={5}
        shadow-camera-left={-2.4}
        shadow-camera-right={2.4}
        shadow-camera-top={1.1}
        shadow-camera-bottom={-0.8}
        shadow-camera-near={0.5}
        shadow-camera-far={6}
      />
    </>
  );
}

/** Keeps him, the thing and the lamp in a hero of any shape. */
function Eye(): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const aspect = size.height > 0 ? size.width / size.height : 1;
    /* Narrower than a phone upright, step back until both still fit across. */
    const back = Math.max(1, NARROW / aspect);
    const [x, y, z] = EYE.from;
    const [aimX, aimY, aimZ] = EYE.at;
    const lift = (back - 1) * LIFT;
    camera.position.set(x, aimY + (y - aimY) * back + lift, z * back);
    camera.lookAt(aimX, aimY + lift, aimZ);
    invalidate();
  }, [camera, size.width, size.height, invalidate]);
  return null;
}

/** Everything that catches the light should take a shadow, the keeper included. */
function KeeperShadow({ children }: { readonly children: React.ReactNode }): React.JSX.Element {
  const root = useRef<Group>(null);
  const found = useRef(false);
  useFrame(() => {
    if (found.current || root.current === null) return;
    root.current.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      found.current = true;
      node.castShadow = !(node.material instanceof MeshBasicMaterial);
    });
  });
  return <group ref={root}>{children}</group>;
}

/** What he is doing: waiting, fetching what was asked for, ringing it up, or shaking his head. */
export type KeeperMood = 'waiting' | 'fetching' | 'selling' | 'refusing';

const CLIP_OF: Readonly<Record<KeeperMood, StageClip>> = {
  waiting: 'idle',
  fetching: 'stand-use',
  selling: 'stand-use',
  refusing: 'idle',
};
/** Radians he is turned by: to the player, to the thing, to the player again. */
const TURN_OF: Readonly<Record<KeeperMood, number>> = {
  waiting: 0.3,
  fetching: 0.55,
  selling: 0.4,
  refusing: 0.3,
};

/** Turns him to what he is doing. A no is a shake of the head: twice, and done. */
function KeeperTurn({
  mood,
  still,
  turn,
}: {
  readonly mood: KeeperMood;
  readonly still: boolean;
  readonly turn: { readonly current: StageTurn };
}): null {
  const since = useRef(0);
  const last = useRef(mood);
  useFrame(({ clock }) => {
    if (last.current !== mood) {
      last.current = mood;
      since.current = clock.elapsedTime;
    }
    const age = clock.elapsedTime - since.current;
    const shake =
      mood === 'refusing' && !still && age < 1 ? Math.sin(age * Math.PI * 4) * 0.55 * (1 - age) : 0;
    turn.current.yaw = TURN_OF[mood] + shake;
  });
  return null;
}

export interface CounterSceneProps {
  /** What stands on the counter, or null while it is being taken away. */
  readonly itemId: string | null;
  /** Changes each time something is put down, so the same thing lands again. */
  readonly serial: number;
  readonly mood: KeeperMood;
  /** Less motion asked for: nothing sways, turns or drops. */
  readonly still: boolean;
  readonly onReady?: (() => void) | undefined;
}

const KEEPER = getCharacter('shopkeeper');

export function CounterScene({
  itemId,
  serial,
  mood,
  still,
  onReady,
}: CounterSceneProps): React.JSX.Element {
  const turn = useRef<StageTurn>({ yaw: TURN_OF.waiting, dragging: false });
  const settle = useRef(1);
  /* The flat's own view-clearing must not eat a tin that stands near the lens. */
  useLayoutEffect(() => {
    cutaway.uCutRadius.value = 0;
  }, []);
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      camera={{ position: EYE.from, fov: EYE.fov, near: 0.1, far: 8 }}
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: NoToneMapping }}
      frameloop={still ? 'demand' : 'always'}
    >
      <PauseWhenHidden resting={still ? 'demand' : 'always'} />
      <KeeperTurn mood={mood} still={still} turn={turn} />
      <LetGoOfCanvas />
      <color attach="background" args={[SHOP_PAINT.deep]} />
      <Eye />
      <Light />
      <mesh position={[0, 1.2, SET.wall]} receiveShadow>
        <planeGeometry args={[6, 3]} />
        <meshStandardMaterial color={SHOP_PAINT.deep} roughness={0.95} />
      </mesh>
      <Woodwork />
      {STOCK.map(([id, x]) => (
        <Stocked key={id} itemId={id} x={x} />
      ))}
      <Notice />
      <HouseRule />
      <Neon still={still} />
      <Lamp still={still} />
      {itemId === null ? null : (
        <OnTheCounter key={`${itemId}:${String(serial)}`} itemId={itemId} still={still} />
      )}
      {KEEPER.model === null ? null : (
        <Suspense fallback={null}>
          <group position={SET.keeper}>
            <KeeperShadow>
              <StageRaccoon
                characterId={KEEPER.id}
                url={KEEPER.model}
                animated={!still}
                clip={CLIP_OF[mood]}
                turn={turn}
                rock={false}
                build={KEEPER.build}
                settle={settle}
                onSeated={onReady}
              />
            </KeeperShadow>
          </group>
        </Suspense>
      )}
    </Canvas>
  );
}
