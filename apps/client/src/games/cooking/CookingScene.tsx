/**
 * The cooking game's scene: it marks when each thing happened, lights the
 * kitchen and moves the camera from the board to the pan to the plate. The
 * kit runs the rules; none is decided here.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, PerspectiveCamera, PointLight, Vector3 } from 'three';
import { COOK_BODIES, type CharacterId } from '@roomate/content';
import { cookStance, gasUp, type CookEvent } from '@roomate/sim';
import { fadeSoundGain, loopSound } from '../../audio/index.ts';
import { Cast } from './Cast.tsx';
import { Food } from './Food.tsx';
import { PanBase, Shopping } from './Shopping.tsx';
import { KitchenReflections, KitchenSet } from './KitchenSet.tsx';
import { KITCHEN, LOOK, panPlace } from './look.ts';
import { ease, type GameSpot } from '../kit/index.ts';
import { newCookFrame, type CookFrame, type CookHandle, type FrameRef } from './frame.ts';

/** The longest step the drawing takes, seconds: as the kit's loop. */
const MOST_BEHIND = 0.1;
const LENS = 32;

export interface CookingSceneProps {
  readonly handle: CookHandle;
  readonly characterId: CharacterId;
  /** How high the worktop is in this home, metres. */
  readonly worktopM: number;
  /** What went in out of its tin or packet, by shop id. */
  readonly opened: readonly string[];
  /** Less motion asked for: the camera changes shot without swinging. */
  readonly calm: boolean;
}

/** What each part of the game has to have in the frame: its middle (up from the worktop), half its width and height, and how steep. */
const SHOTS = {
  juggle: { x: -0.02, y: 0.14, z: 0.36, wide: 0.76, tall: 0.62, pitch: 35 },
  pan: { x: 0.2, y: 0.16, z: 0.36, wide: 0.5, tall: 0.5, pitch: 39 },
  plate: { x: 0.0, y: 0.33, z: 0.3, wide: 0.57, tall: 0.82, pitch: 24 },
  /** Upright, from further off: his ears are in it, and the card is under the plate. */
  plateTall: { x: 0.0, y: 0.36, z: 0.3, wide: 0.68, tall: 1.06, pitch: 24 },
} as const;
type Shot = keyof typeof SHOTS;

function shotFor(now: CookFrame, tall: boolean): Shot {
  if (now.state.phase === 'plate') {
    return now.sincePlated <= 0.25 ? 'pan' : tall ? 'plateTall' : 'plate';
  }
  return now.state.heated && now.state.load >= now.state.board.length ? 'pan' : 'juggle';
}

/** Marks when each kind of thing last happened, for the faces and the props. */
function mark(now: CookFrame, event: CookEvent): void {
  switch (event.kind) {
    case 'cut':
      now.sinceCut = 0;
      if (event.run > 0) now.sinceEven = 0;
      return;
    case 'board':
      now.sinceCut = 0;
      return;
    case 'paw':
      now.sinceCut = 0;
      now.sincePaw = 0;
      return;
    case 'over':
      now.sinceOver = 0;
      now.over.set(event.piece, 0);
      return;
    case 'burnt':
      now.sinceBurnt = 0;
      return;
    case 'gas':
      if (event.up) now.sinceGas = 0;
      return;
    case 'plated':
      now.sincePlated = 0;
      return;
    case 'tip-in':
      return;
  }
}

/** Where words about it belong, metres. */
function spotFor(now: CookFrame, event: CookEvent): GameSpot | null {
  const { knife, pan } = KITCHEN;
  const { top } = now;
  switch (event.kind) {
    case 'over':
    case 'burnt': {
      const piece = now.state.pieces[event.piece];
      const at = panPlace(piece?.x ?? 0, piece?.y ?? 0);
      return { x: at.x, y: top + 0.16, z: at.z };
    }
    case 'gas':
    case 'plated':
      return { x: pan.x, y: top + 0.2, z: pan.z };
    case 'tip-in':
      return null;
    default:
      return { x: knife.x, y: top + 0.22, z: now.knifeZ };
  }
}

const target = new Vector3();

function Run({
  handle,
  frame,
  calm,
}: {
  readonly handle: CookHandle;
  readonly frame: { current: CookFrame };
  readonly calm: boolean;
}): null {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const lens = useRef<{ x: number; y: number; z: number; away: number; pitch: number } | null>(
    null,
  );

  useEffect(() => {
    handle.hear = (event) => {
      mark(frame.current, event);
      return spotFor(frame.current, event);
    };
    return () => {
      handle.hear = null;
    };
  }, [handle, frame]);

  useFrame((_, raw) => {
    if (frame.current.run !== handle.run) {
      frame.current = newCookFrame(handle, frame.current.top, frame.current.knifeZ);
    }
    const now = frame.current;
    const delta = Math.min(raw, MOST_BEHIND);
    if (now.running) now.sinceStart += delta;
    now.sinceCut += delta;
    now.sinceEven += delta;
    now.sincePaw += delta;
    now.sinceOver += delta;
    now.sinceBurnt += delta;
    now.sinceGas += delta;
    if (now.state.phase === 'plate') now.sincePlated += delta;
    for (const [piece, since] of now.over) now.over.set(piece, since + delta);

    if (!(camera instanceof PerspectiveCamera)) return;
    const aspect = size.width / Math.max(1, size.height);
    const shot = SHOTS[shotFor(now, aspect < 0.8)];
    const half = Math.tan(MathUtils.degToRad(LENS / 2));
    /* On a wide screen heads need the height, and the card is to one side, so the plate goes to the other. */
    const wide = aspect > 1.05;
    const tall = wide && shot === SHOTS.juggle ? 0.78 : shot.tall;
    const aside = wide && shot === SHOTS.plate ? 0.32 : 0;
    const away = Math.max(shot.wide / (half * aspect), tall / half);
    /* On a tall screen the work sits above the thumb, not under it. */
    const low = shot === SHOTS.plateTall ? 0.36 : 0.12;
    const drop = aspect < 0.8 ? away * half * low : 0;
    const want = {
      x: shot.x + aside,
      y: now.top + shot.y - drop + (tall - shot.tall),
      z: shot.z,
      away,
      pitch: shot.pitch,
    };
    lens.current ??= want;
    const rate = calm ? 1000 : 2.6;
    const l = lens.current;
    l.x = ease(l.x, want.x, rate, delta);
    l.y = ease(l.y, want.y, rate, delta);
    l.z = ease(l.z, want.z, rate, delta);
    l.away = ease(l.away, want.away, rate, delta);
    l.pitch = ease(l.pitch, want.pitch, rate, delta);
    const pitch = MathUtils.degToRad(l.pitch);
    camera.position.set(l.x, l.y + Math.sin(pitch) * l.away, l.z + Math.cos(pitch) * l.away);
    camera.lookAt(target.set(l.x, l.y, l.z));
    if (camera.fov !== LENS) {
      camera.fov = LENS;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

const SIZZLE = 'griddleSizzle';

/** The pan is heard while it is on, and louder the more there is in it. */
function useSizzle(frame: FrameRef): void {
  useEffect(() => {
    const timer = window.setInterval(() => {
      const { state, running } = frame.current;
      const on = running && state.heated && state.phase === 'cook';
      if (on) loopSound(SIZZLE);
      const inPan = state.pieces.filter((one) => !one.over).length;
      fadeSoundGain(SIZZLE, on ? 0.1 + 0.9 * Math.min(1, inPan / 12) : 0, 300);
    }, 250);
    return () => {
      window.clearInterval(timer);
      fadeSoundGain(SIZZLE, 0, 400);
    };
  }, [frame]);
}

/** The gas on his chin when it is turned up. Turned low it is only the ring: any more shines off the hob's glass. */
function GasLight({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const { top } = frame.current;
  const light = useMemo(() => {
    const point = new PointLight(LOOK.flameUp, 0, 2.2, 1.8);
    /* Over the pan and in front of him: on his chin, and not burning out the food. */
    point.position.set(KITCHEN.pan.x, top + 0.3, KITCHEN.pan.z - 0.08);
    return point;
  }, [top]);
  useFrame(({ clock }, delta) => {
    const { state } = frame.current;
    const up = state.heated && state.phase === 'cook' && gasUp(state);
    const flick = 1 + Math.sin(clock.elapsedTime * 27) * 0.12;
    light.intensity = ease(light.intensity, up ? 1.9 * flick : 0, 8, delta);
  });
  return <primitive object={light} />;
}

export function CookingScene({
  handle,
  characterId,
  worktopM,
  opened,
  calm,
}: CookingSceneProps): React.JSX.Element {
  const first = useMemo(() => {
    const { knifeZ } = cookStance(COOK_BODIES[characterId], worktopM, KITCHEN.near);
    return newCookFrame(handle, worktopM, knifeZ);
  }, [characterId, handle, worktopM]);
  const frame = useRef(first);
  useSizzle(frame);
  return (
    <>
      <color attach="background" args={['#3a2a22']} />
      {/* Evening: the pendant over the island does the work, the window is cool behind him. */}
      <hemisphereLight args={['#fff3e4', '#56606e', 0.8]} />
      <spotLight
        position={[-0.7, 2.7, 1.5]}
        angle={0.72}
        penumbra={0.7}
        intensity={19}
        distance={7}
        decay={1.7}
        color="#ffeccd"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.015}
      />
      <pointLight
        position={[-0.6, 1.8, -0.7]}
        intensity={2.4}
        distance={3.6}
        decay={1.6}
        color="#8fa8ff"
      />
      <pointLight
        position={[1.4, 1.7, -0.3]}
        intensity={2.2}
        distance={4}
        decay={1.6}
        color="#ffb070"
      />
      <GasLight frame={frame} />
      <KitchenReflections />
      <KitchenSet frame={frame} />
      <Shopping frame={frame} opened={opened} />
      <PanBase frame={frame} opened={opened} />
      <Food frame={frame} />
      <Cast frame={frame} characterId={characterId} />
      <Run handle={handle} frame={frame} calm={calm} />
    </>
  );
}
