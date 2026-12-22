/**
 * The porter game's scene: it steps the rules at their own sixty a second,
 * turns what they say happened into things that fall, roll and bounce, and
 * keeps the camera on the tower. No rule is decided here.
 */

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, PerspectiveCamera, SpotLight, Vector3 } from 'three';
import { PORTER, type CharacterId } from '@roomate/content';
import {
  porterInput,
  porterPlace,
  porterReads,
  porterTop,
  stepPorter,
  type PorterEvent,
  type PorterState,
} from '@roomate/sim';
import { BayReflections, BaySet } from './BaySet.tsx';
import { Cast } from './Cast.tsx';
import { Loads, towerTop } from './Loads.tsx';
import { LAMP } from './bayShapes.ts';
import { LOOK } from './look.ts';
import type { Loose, PorterFrame } from './frame.ts';

const TICK = 1 / PORTER.ticksPerSecond;
/** The most a slow frame may owe: past this the bay runs slower, it never skips. */
const MOST_BEHIND = 0.1;
const GRAVITY = 9.8;
/** How far ahead of him an arrow key puts the thumb, as a share of the bay. */
const KEY_AHEAD = 0.5;
const LENS = 34;

/**
 * How fast the rules run against the wall clock: one in play. The screenshot
 * pass (`?gamepace=4`, as the jump has) runs them faster, because software
 * rendering draws a few frames a second.
 */
const PACE = ((): number => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 1;
  const pace = Number(new URLSearchParams(window.location.search).get('gamepace'));
  return pace > 0 && pace <= 10 ? pace : 1;
})();
/** What has to be in the frame, metres: half the bay across, and the tallest throw. */
const HALF_WIDE = 1.8;
const HALF_TALL = 2.75;

export interface PorterSceneProps {
  readonly frame: { readonly current: PorterFrame };
  readonly characterId: CharacterId;
  /** Less motion asked for: the camera holds still. */
  readonly calm: boolean;
  /** Something happened, and where on the screen (pixels) it did. */
  readonly onEvent: (event: PorterEvent, x: number, y: number) => void;
  /** The last van's tower is down. Once a run. */
  readonly onEnd: (state: PorterState) => void;
}

/** The goods jump out of a crate that has hit the floor. */
function burst(now: PorterFrame, one: Loose): void {
  if (one.load === 'duck') return;
  const load = one.load;
  for (let i = 0; i < 7; i += 1) {
    const round = (i / 7) * Math.PI * 2 + one.x;
    const pace = 0.5 + ((i * 29) % 10) / 9;
    now.crumbs.push({
      load,
      x: one.x + Math.cos(round) * 0.12,
      y: 0.16,
      z: one.z + Math.sin(round) * 0.1,
      vx: Math.cos(round) * pace + one.vx * 0.3,
      vy: 1.2 + ((i * 13) % 7) / 5,
      vz: Math.abs(Math.sin(round)) * pace,
      turn: i,
      age: 0,
    });
  }
}

/** Everything nobody is holding: down, a bounce, a roll, and gone. */
function fall(now: PorterFrame, delta: number): void {
  for (const one of now.loose) {
    one.age += delta;
    if (one.burst && one.y <= 0.02) {
      one.vx *= Math.exp(-5 * delta);
      one.x += one.vx * delta;
      /* Settle on the nearest side. */
      const side = Math.round(one.turn / (Math.PI / 2)) * (Math.PI / 2);
      one.turn += (side - one.turn) * (1 - Math.exp(-10 * delta));
      one.y = Math.abs(Math.sin(one.turn)) * 0.2;
      if (one.y < 0.02) one.y = 0.015;
      continue;
    }
    one.vy -= GRAVITY * delta;
    one.x += one.vx * delta;
    one.y += one.vy * delta;
    one.z += one.vz * delta;
    one.turn += one.spin * delta;
    if (one.y <= 0.02) {
      one.y = 0.02;
      if (!one.burst) burst(now, one);
      if (one.burst || one.vy > -1.5) {
        one.vy = 0;
        one.vz = 0;
      } else {
        one.vy *= -0.28;
        one.spin *= 0.5;
        one.y = 0.03;
      }
      one.burst = true;
    }
  }
  for (const one of now.crumbs) {
    one.age += delta;
    const floor = one.load === 'eggs' ? 0.03 : 0.05;
    one.vy -= GRAVITY * delta;
    one.y += one.vy * delta;
    if (one.y <= floor) {
      one.y = floor;
      one.vy = one.load === 'eggs' || one.vy > -0.8 ? 0 : -one.vy * 0.3;
      const grip =
        one.load === 'eggs' ? 30 : one.load === 'apples' || one.load === 'lemons' ? 0.9 : 5;
      one.vx *= Math.exp(-grip * delta);
      one.vz *= Math.exp(-grip * delta);
    }
    one.x += one.vx * delta;
    one.z += one.vz * delta;
    one.turn += Math.hypot(one.vx, one.vz) * delta * 12;
  }
  now.loose = now.loose.filter((one) => one.age < 5.6);
  now.crumbs = now.crumbs.filter((one) => one.age < 5.6).slice(-72);
}

const target = new Vector3();
const spot = new Vector3();

function Run({ frame, calm, onEvent, onEnd }: Omit<PorterSceneProps, 'characterId'>): null {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const owed = useRef(0);
  const lens = useRef<{ x: number; lift: number } | null>(null);

  const happened = (now: PorterFrame, event: PorterEvent): void => {
    const top = towerTop(now);
    let from = { x: top.x, y: top.y + 0.35 };
    switch (event.kind) {
      case 'throw':
        now.sinceThrow = 0;
        break;
      case 'catch':
        now.sinceCatch = 0;
        now.bounce = 1;
        break;
      case 'crack':
        break;
      case 'miss':
        now.sinceMiss = 0;
        now.loose.push({
          load: event.load,
          x: event.x,
          y: 0.05,
          /* One that came off the stack goes down in front of him, not through his feet. */
          z: Math.abs(event.x - now.state.x) < 0.55 ? 0.42 : 0,
          vx: 0,
          vy: -5,
          vz: 0.35,
          turn: 0,
          spin: event.x < now.state.x ? 3 : -3,
          age: 0,
          burst: false,
        });
        from = { x: event.x, y: 0.7 };
        break;
      case 'topple': {
        now.sinceTopple = 0;
        const held = [...now.state.held, ...event.lost];
        const lean = event.way * PORTER.sway.limit;
        event.lost.forEach((one, i) => {
          const place = porterPlace({ x: now.state.x, held, lean }, event.from + i);
          now.loose.push({
            load: one.load,
            x: place.x,
            y: place.y,
            z: 0,
            vx: event.way * (0.9 + i * 0.42),
            vy: 0.9 - i * 0.1,
            vz: 0.35 + ((i * 7) % 5) * 0.09,
            turn: -lean,
            spin: -event.way * (1.6 + i * 0.7),
            age: 0,
            burst: false,
          });
        });
        break;
      }
      case 'van':
        break;
    }
    spot.set(MathUtils.clamp(from.x, -1.35, 1.35), from.y, 0).project(camera);
    onEvent(event, ((spot.x + 1) / 2) * size.width, ((1 - spot.y) / 2) * size.height);
  };

  useFrame((_, raw) => {
    const now = frame.current;
    const delta = Math.min(raw, MOST_BEHIND);
    now.sinceCatch += delta;
    now.sinceMiss += delta;
    now.sinceTopple += delta;
    now.sinceThrow += delta;
    now.bounce *= Math.exp(-9 * delta);
    if (now.running) {
      owed.current += delta * PACE;
      while (owed.current >= TICK && now.state.phase !== 'done') {
        owed.current -= TICK;
        if (porterReads(now.state)) {
          if (now.key !== 0) {
            now.thumb = MathUtils.clamp(now.state.x / PORTER.reach + now.key * KEY_AHEAD, -1, 1);
          }
          now.inputs.push(porterInput(now.thumb));
        }
        now.state = stepPorter(now.state, now.inputs[now.inputs.length - 1] ?? 0);
        for (const event of now.state.events) happened(now, event);
        if (now.state.phase === 'done') {
          now.running = false;
          onEnd(now.state);
        }
      }
    }
    if (now.running || now.state.phase === 'done') fall(now, delta);

    /* The camera: back far enough for the bay's width or its height, whichever asks for more. */
    if (!(camera instanceof PerspectiveCamera)) return;
    const half = Math.tan(MathUtils.degToRad(LENS / 2));
    const aspect = size.width / Math.max(1, size.height);
    const away = Math.max(HALF_WIDE / (half * aspect), HALF_TALL / half);
    const tall = away * half;
    /* His feet clear of the thumb on a tall screen, near the foot of a short one. */
    const middle = Math.max(HALF_TALL - 0.3, tall * 0.44);
    const over = Math.max(0, porterTop(now.state.held) - 3) * 0.25;
    /* Before the van opens he stands clear of the button; the start brings him down to work. */
    const wait = now.state.tick === 0 && tall > HALF_TALL * 1.1 ? tall * 0.13 : 0;
    lens.current ??= { x: 0, lift: -wait };
    const rate = 1 - Math.exp(-2.2 * delta);
    lens.current.x += ((calm ? 0 : now.state.x * 0.16) - lens.current.x) * rate;
    lens.current.lift += ((calm ? 0 : over) - wait - lens.current.lift) * rate;
    const shake = calm || now.sinceTopple > 0.5 ? 0 : (0.5 - now.sinceTopple) * 0.12;
    const t = now.sinceTopple * 46;
    camera.position.set(
      lens.current.x + Math.sin(t) * shake,
      middle + 0.75 + lens.current.lift + Math.cos(t * 1.3) * shake,
      away,
    );
    camera.lookAt(target.set(lens.current.x * 0.5, middle + lens.current.lift, -0.4));
    if (camera.fov !== LENS) {
      camera.fov = LENS;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

/** What the yellow lamp throws: on his face and paws, wherever in the bay he is. */
function JobLamp(): React.JSX.Element {
  const light = useMemo(() => {
    const spot = new SpotLight('#fff0d8', 30, 7, 0.78, 0.9, 1.7);
    spot.position.set(LAMP.x + 0.06, LAMP.y + 0.1, LAMP.z + 0.5);
    spot.target.position.set(0.15, 1.35, 0);
    return spot;
  }, []);
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
}

export function PorterScene({
  frame,
  characterId,
  calm,
  onEvent,
  onEnd,
}: PorterSceneProps): React.JSX.Element {
  return (
    <>
      <color attach="background" args={[LOOK.sky.middle]} />
      <fog attach="fog" args={[LOOK.fog, 16, 34]} />
      {/* Cold sky, low warm sun from the right, and the van's own lamp behind him. */}
      <hemisphereLight args={['#a9c0ff', '#4a4458', 1.25]} />
      <directionalLight
        position={[5.2, 5.4, 6.2]}
        intensity={2.1}
        color="#ffe3c4"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-4.6}
        shadow-camera-right={4.6}
        shadow-camera-top={5.4}
        shadow-camera-bottom={-3}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
      />
      <pointLight
        position={[0, 2.55, -3.1]}
        intensity={20}
        distance={7}
        decay={1.8}
        color="#ffc27a"
      />
      <pointLight
        position={[-2.5, 3.2, -4.9]}
        intensity={9}
        distance={7}
        decay={1.8}
        color="#ffb867"
      />
      <pointLight
        position={[2.5, 3.2, -4.9]}
        intensity={9}
        distance={7}
        decay={1.8}
        color="#ffb867"
      />
      <JobLamp />
      <BayReflections />
      <BaySet />
      <Loads frame={frame} />
      <Cast frame={frame} characterId={characterId} />
      <Run frame={frame} calm={calm} onEvent={onEvent} onEnd={onEnd} />
    </>
  );
}
