/**
 * The live world behind the hero (docs/LANDING-BRIEF.md §5.1): Late Lane in
 * Lampside's nightlife quarter at eleven at night, the game's own street
 * with its lit windows, signs, parked cars and people, and three of the
 * approved raccoons in it: one in front with his phone and his moves, one
 * eating a takeaway, one leaning on the night, one crossing the road and
 * back, and a car pulling away down the lane.
 *
 * The camera breathes slowly and leans toward the pointer, so the street
 * has depth behind the headline. Loaded only after the hero's first paint
 * (`Hero.tsx`), only where WebGL 2 is and nobody asked for stillness.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { NeutralToneMapping, PerspectiveCamera, Vector3 } from 'three';
import type { CharacterId } from '@roomate/content';
import { seedFromString } from '@roomate/sim';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import type { Motion } from '../../scene/motion.ts';
import { VehicleFleetMesh, useFleetHandle } from '../../world/vehicle/VehicleFleet.tsx';
import type { DrawnVehicle, VehicleLamps } from '../../world/vehicle/drawn.ts';
import { QuarterScene } from '../../world/nightlife/QuarterScene.tsx';
import { HeroRaccoon } from './HeroRaccoon.tsx';

const SEED = seedFromString('lampside');
/** Saturday night, eleven o'clock: the headline night, every venue busy. */
const DAY = 2;
const MINUTE = 23 * 60;

/** Straight down Late Lane from its left kerb, so the club canopy is seen edge on. */
const EYE = new Vector3(6.8, 1.25, -10.4);
const AIM = new Vector3(7.4, 1.4, -50);
/** Held upright the frame is narrow: step back, widen, and look at the raccoons. */
const EYE_TALL = new Vector3(9.4, 1.2, -11.0);
const AIM_TALL = new Vector3(10.2, -2.6, -28);
/* A phone held sideways: two metres nearer, so the star reads at 390 px tall. */
const EYE_SHORT = new Vector3(7.1, 1.2, -12.3);
const AIM_SHORT = new Vector3(9.4, 1.35, -50);

/** Metres the camera sways, and the seconds one sway takes. */
const SWAY = 0.35;
const SWAY_SECONDS = 26;
/** Metres the camera leans toward the pointer at the screen's edge. */
const LEAN = 0.45;

interface Placed {
  readonly id: CharacterId;
  readonly x: number;
  readonly z: number;
  /** Degrees, 0 toward +Z (the camera). */
  readonly facing: number;
  readonly action: Motion['action'];
}

/** The one in front, with his phone and his moves (`HeroRaccoon.tsx`). */
const STAR = { id: 'freeloader' as CharacterId, x: 8.78, z: -15.4, turn: -0.43 };

/** Behind him: a neighbour leaning by the door, the Boss eating a takeaway. */
const STANDING: readonly Placed[] = [
  { id: 'nightowl', x: 11.3, z: -25, facing: -100, action: 'lean' },
  { id: 'boss', x: 2.4, z: -21, facing: 40, action: 'eat' },
];

/** One car down the lane, away from us, tail lights on. */
const CAR = { x: 4.6, fromZ: -11, toZ: -90, speed: 7.5, rest: 7 };
const CAR_LAMPS: VehicleLamps = { head: 1, tail: 1, indicator: 'none', reverse: false };

function PassingCar(): React.JSX.Element {
  const fleet = useFleetHandle();
  useFrame(({ clock }) => {
    const run = (CAR.fromZ - CAR.toZ) / CAR.speed;
    const t = clock.getElapsedTime() % (run + CAR.rest);
    const z = t < run ? CAR.fromZ - t * CAR.speed : CAR.toZ - 50;
    const car: DrawnVehicle = {
      x: CAR.x,
      z,
      facing: Math.PI,
      kindId: 'sedan',
      colour: '#7d1f22',
      spin: (t * CAR.speed) / 0.31,
      lamps: CAR_LAMPS,
    };
    fleet.current?.write([car], 0, 1, undefined, clock.getElapsedTime());
  });
  return <VehicleFleetMesh capacity={1} handle={fleet} />;
}

/**
 * The two door lights over Late Lane. The quarter drops its door lights on
 * its low tier, which left the club canopy a black slab on phones; the hero
 * always wants these two, so on the low tier it hangs them itself.
 */
function LaneLights(): React.JSX.Element {
  return (
    <>
      <pointLight
        position={[2.2, 3.2, -46]}
        color="#38e8ff"
        intensity={26}
        distance={16}
        decay={1.6}
      />
      <pointLight
        position={[11.2, 3.4, -42]}
        color="#ffd9a0"
        intensity={26}
        distance={16}
        decay={1.6}
      />
      <pointLight
        position={[8.4, 3.0, -30]}
        color="#ffd9a0"
        intensity={20}
        distance={10}
        decay={1.6}
      />
    </>
  );
}

/**
 * A lit portrait in a night street: a cyan rim and a pink kicker behind him
 * cut his outline from the dark, and a warm key from the camera side, high
 * and to the left, models his face and shirt.
 */
function StarLight(): React.JSX.Element {
  return (
    <>
      <pointLight
        position={[STAR.x - 1.2, 2.6, STAR.z - 1.4]}
        color="#4fd8ff"
        intensity={18}
        distance={4.5}
        decay={1.6}
      />
      <pointLight
        position={[STAR.x + 1.4, 2.2, STAR.z - 1.0]}
        color="#ff5fa8"
        intensity={10}
        distance={4}
        decay={1.6}
      />
      <pointLight
        position={[STAR.x - 1.8, 2.8, STAR.z + 2.4]}
        color="#ffd6a0"
        intensity={11}
        distance={6}
        decay={1.6}
      />
      <pointLight
        position={[STAR.x + 0.8, 0.9, STAR.z + 1.6]}
        color="#ffb877"
        intensity={2.5}
        distance={3}
        decay={1.6}
      />
    </>
  );
}

/**
 * The low tier drops the quarter's glow pass and most of its door lights, so
 * it gets a night sky fill and a touch more exposure in their place: the same
 * street, as bright as on a desktop.
 */
function PhoneFill(): React.JSX.Element {
  return <hemisphereLight args={['#8a7cff', '#ffb070', 0.55]} />;
}

/** The one crossing the lane: from kerb to kerb and back, in no hurry. */
const CROSSER = { id: 'gymbro' as CharacterId, fromX: 1.2, toX: 9.4, z: -27, speed: 1.1 };

function Still({ who }: { readonly who: Placed }): React.JSX.Element {
  const motion = useRef<Motion>({
    x: who.x,
    z: who.z,
    facing: (who.facing * Math.PI) / 180,
    speed: 0,
    action: who.action,
  });
  return (
    <ModelBoundary name={who.id}>
      <CharacterRig characterId={who.id} motion={motion} framed />
    </ModelBoundary>
  );
}

function Crosser(): React.JSX.Element {
  const motion = useRef<Motion>({
    x: CROSSER.fromX,
    z: CROSSER.z,
    facing: Math.PI / 2,
    speed: CROSSER.speed,
    action: null,
  });
  useFrame((state) => {
    const span = CROSSER.toX - CROSSER.fromX;
    const leg = span / CROSSER.speed;
    /* Walk over, stand a beat, walk back, stand a beat. */
    const cycle = leg * 2 + 6;
    const t = state.clock.elapsedTime % cycle;
    const m = motion.current;
    if (t < leg) {
      m.x = CROSSER.fromX + t * CROSSER.speed;
      m.facing = Math.PI / 2;
      m.speed = CROSSER.speed;
    } else if (t < leg + 3) {
      m.x = CROSSER.toX;
      m.speed = 0;
    } else if (t < leg * 2 + 3) {
      m.x = CROSSER.toX - (t - leg - 3) * CROSSER.speed;
      m.facing = -Math.PI / 2;
      m.speed = CROSSER.speed;
    } else {
      m.x = CROSSER.fromX;
      m.speed = 0;
    }
  });
  return (
    <ModelBoundary name={CROSSER.id}>
      <CharacterRig characterId={CROSSER.id} motion={motion} framed />
    </ModelBoundary>
  );
}

/** The slow breath of the camera, and its lean toward the pointer. */
function Drift(): null {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const tall = size.height > size.width;
  const short = !tall && size.height <= 480;
  const eye = tall ? EYE_TALL : short ? EYE_SHORT : EYE;
  const aim = tall ? AIM_TALL : short ? AIM_SHORT : AIM;
  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    camera.fov = tall ? 58 : 44;
    camera.updateProjectionMatrix();
  }, [camera, tall]);
  const pointer = useRef({ x: 0, y: 0 });
  const eased = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const move = (event: PointerEvent): void => {
      if (event.pointerType !== 'mouse') return;
      pointer.current = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: (event.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
    };
  }, []);
  useFrame((state, delta) => {
    const follow = 1 - Math.exp(-delta * 2.2);
    eased.current.x += (pointer.current.x - eased.current.x) * follow;
    eased.current.y += (pointer.current.y - eased.current.y) * follow;
    const phase = (state.clock.elapsedTime / SWAY_SECONDS) * Math.PI * 2;
    camera.position.set(
      eye.x + Math.sin(phase) * SWAY + eased.current.x * LEAN,
      eye.y + Math.sin(phase * 2) * 0.05 - eased.current.y * LEAN * 0.4,
      eye.z,
    );
    camera.lookAt(aim);
  });
  return null;
}

/** Draws only while the tab is shown and the hero is on screen (CLAUDE.md §3). */
function useDrawing(host: HTMLElement | null): boolean {
  const [shown, setShown] = useState(() => document.visibilityState !== 'hidden');
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const update = (): void => {
      setShown(document.visibilityState !== 'hidden');
    };
    document.addEventListener('visibilitychange', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  useEffect(() => {
    if (host === null) return;
    const watch = new IntersectionObserver(([entry]) => {
      setInView(entry?.isIntersecting ?? true);
    });
    watch.observe(host);
    return () => {
      watch.disconnect();
    };
  }, [host]);
  return shown && inView;
}

export interface HeroSceneProps {
  readonly onReady: () => void;
}

export function HeroScene({ onReady }: HeroSceneProps): React.JSX.Element {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const drawing = useDrawing(host);
  /* Phones get the street without the glow pass: same picture, lighter. */
  const tier = useMemo(
    () => (window.matchMedia('(max-width: 900px), (max-height: 480px)').matches ? 'low' : 'mid'),
    [],
  );
  const viewer = useMemo(() => ({ x: EYE.x, z: EYE.z }), []);
  return (
    <div ref={setHost} style={{ position: 'absolute', inset: 0 }}>
      <Canvas
        frameloop={drawing ? 'always' : 'never'}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: NeutralToneMapping,
        }}
        camera={{ fov: 44, near: 0.3, far: 1400, position: [EYE.x, EYE.y, EYE.z] }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = tier === 'low' ? 1.3 : 1.1;
          onReady();
        }}
      >
        <Drift />
        <QuarterScene
          time="night"
          tier={tier}
          day={DAY}
          minute={MINUTE}
          seed={SEED}
          viewer={viewer}
        />
        <StarLight />
        {tier === 'low' ? (
          <>
            <LaneLights />
            <PhoneFill />
          </>
        ) : null}
        <PassingCar />
        <Suspense fallback={null}>
          <HeroRaccoon characterId={STAR.id} position={[STAR.x, 0, STAR.z]} turn={STAR.turn} />
          {STANDING.map((who) => (
            <Still key={who.id} who={who} />
          ))}
          <Crosser />
        </Suspense>
      </Canvas>
    </div>
  );
}
