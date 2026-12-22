/**
 * The cooking game's scene: it steps the rules at their own sixty a second,
 * tells the page what happened, lights the kitchen and moves the camera from
 * the board to the pan to the plate. No rule is decided here.
 */

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, PerspectiveCamera, PointLight, Vector3 } from 'three';
import { COOKING, type CharacterId } from '@roomate/content';
import { gasUp, stepCooking, type CookEvent, type CookState } from '@roomate/sim';
import { Cast } from './Cast.tsx';
import { Food } from './Food.tsx';
import { KitchenReflections, KitchenSet } from './KitchenSet.tsx';
import { KITCHEN, LOOK, panPlace } from './look.ts';
import { ease, type CookFrame, type FrameRef } from './frame.ts';

const TICK = 1 / COOKING.ticksPerSecond;
/** The most a slow frame may owe: past this the kitchen runs slower, it never skips. */
const MOST_BEHIND = 0.1;
const LENS = 32;

/** How fast the rules run against the wall clock: one in play; `?gamepace=` for the screenshot pass. */
const PACE = ((): number => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 1;
  const pace = Number(new URLSearchParams(window.location.search).get('gamepace'));
  return pace > 0 && pace <= 10 ? pace : 1;
})();

export interface CookingSceneProps {
  readonly frame: FrameRef;
  readonly characterId: CharacterId;
  /** Less motion asked for: the camera changes shot without swinging. */
  readonly calm: boolean;
  /** Something happened, and where on the screen (pixels) it did. */
  readonly onEvent: (event: CookEvent, x: number, y: number) => void;
  /** It is on the plate. Once a run. */
  readonly onEnd: (state: CookState) => void;
}

/** What each part of the game has to have in the frame: its middle (up from the worktop), half its width and height, and how steep. */
const SHOTS = {
  juggle: { x: -0.02, y: 0.14, z: 0.36, wide: 0.76, tall: 0.62, pitch: 35 },
  pan: { x: 0.2, y: 0.16, z: 0.36, wide: 0.5, tall: 0.5, pitch: 39 },
  plate: { x: 0.0, y: 0.33, z: 0.3, wide: 0.57, tall: 0.82, pitch: 24 },
} as const;
type Shot = keyof typeof SHOTS;

function shotFor(now: CookFrame): Shot {
  if (now.state.phase === 'plate') return now.sincePlated > 0.25 ? 'plate' : 'pan';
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

const target = new Vector3();
const spot = new Vector3();

function Run({ frame, calm, onEvent, onEnd }: Omit<CookingSceneProps, 'characterId'>): null {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const owed = useRef(0);
  const lens = useRef<{ x: number; y: number; z: number; away: number; pitch: number } | null>(
    null,
  );

  const told = (now: CookFrame, event: CookEvent): void => {
    mark(now, event);
    const { knife, pan } = KITCHEN;
    const { top } = now;
    spot.set(knife.x, top + 0.22, knife.z);
    if (event.kind === 'over' || event.kind === 'burnt') {
      const piece = now.state.pieces[event.piece];
      const at = panPlace(piece?.x ?? 0, piece?.y ?? 0);
      spot.set(at.x, top + 0.16, at.z);
    } else if (event.kind === 'gas') spot.set(pan.x, top + 0.2, pan.z);
    spot.project(camera);
    onEvent(event, ((spot.x + 1) / 2) * size.width, ((1 - spot.y) / 2) * size.height);
  };

  useFrame((_, raw) => {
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
    if (now.running) {
      owed.current += delta * PACE;
      while (owed.current >= TICK && now.state.phase === 'cook') {
        owed.current -= TICK;
        const steps = COOKING.inputSteps;
        now.state = stepCooking(now.state, {
          tap: now.tap,
          plate: now.plate,
          x: Math.round(now.thumb.x * steps),
          y: Math.round(now.thumb.y * steps),
        });
        now.tap = false;
        now.plate = false;
        for (const event of now.state.events) told(now, event);
        if (now.state.phase === 'plate') {
          now.running = false;
          onEnd(now.state);
        }
      }
    }

    if (!(camera instanceof PerspectiveCamera)) return;
    const shot = SHOTS[shotFor(now)];
    const half = Math.tan(MathUtils.degToRad(LENS / 2));
    const aspect = size.width / Math.max(1, size.height);
    /* On a wide screen heads need the height, and the card is to one side, so the plate goes to the other. */
    const wide = aspect > 1.05;
    const tall = wide && shot === SHOTS.juggle ? 0.78 : shot.tall;
    const aside = wide && shot === SHOTS.plate ? 0.32 : 0;
    const away = Math.max(shot.wide / (half * aspect), tall / half);
    /* On a tall screen the work sits above the thumb, not under it. */
    const low = shot === SHOTS.plate ? 0.39 : 0.12;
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

/** The gas on his chin: low and blue, then a great orange flare when it is turned up. */
function GasLight({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const { top } = frame.current;
  const light = useMemo(() => {
    const point = new PointLight(LOOK.flame, 0.3, 2.2, 1.8);
    point.position.set(KITCHEN.pan.x, top + 0.12, KITCHEN.pan.z);
    return point;
  }, [top]);
  useFrame(({ clock }, delta) => {
    const { state } = frame.current;
    const up = state.heated && state.phase === 'cook' && gasUp(state);
    const flick = 1 + Math.sin(clock.elapsedTime * 27) * 0.12;
    light.intensity = ease(light.intensity, up ? 3.2 * flick : 0.3, 8, delta);
    light.color.set(up ? LOOK.flameUp : LOOK.flame);
  });
  return <primitive object={light} />;
}

export function CookingScene({
  frame,
  characterId,
  calm,
  onEvent,
  onEnd,
}: CookingSceneProps): React.JSX.Element {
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
      <Food frame={frame} />
      <Cast frame={frame} characterId={characterId} />
      <Run frame={frame} calm={calm} onEvent={onEvent} onEnd={onEnd} />
    </>
  );
}
