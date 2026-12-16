/**
 * A slot take on Market Row: the game's street (`WinterRow`, the same
 * pieces the street is built from, its crowd and its weather), the take's
 * cast staged from the same blocking data the flat takes use (`stateAt`),
 * the director's camera keys flown on the film's clock, and the car parked
 * at the kerb where the ride's pick-up begins.
 */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { CharacterId, DirectedScene, MeetSlotTake } from '@roomate/content';
import { CharacterRig } from '../scene/CharacterRig.tsx';
import type { Motion } from '../scene/motion.ts';
import { FilmStage } from '../film3/FilmStage.tsx';
import { WinterRow } from '../film3/sets/WinterRow.tsx';
import { HeroCar } from '../world/vehicles/hero/HeroCar.tsx';
import { glide, shotRun, stateAt, type Locate } from '../comedy/directed/stager.ts';
import { filmSeconds } from '../film1/clock.ts';
import { useFilmLips } from '../film1/lips.ts';
import { actTake } from './takeLips.ts';

const DEG = Math.PI / 180;
/** Where the ride's car waits, nose down the Row (`RideSet`). */
const KERB = { x: -21.5, z: 21.9 } as const;

/** The director's keys, flown on the film's clock: the same lens the flat takes use. */
function TakeLens({ scene }: { readonly scene: DirectedScene }): null {
  const pool = useMemo(
    () => scene.camera.map(() => ({ t: 0, values: [0, 0, 0, 0, 0, 0] })),
    [scene.camera],
  );
  useFrame(({ camera }) => {
    const t = filmSeconds();
    const live = shotRun(scene.camera, t).map((key, i) => {
      const slot = pool[i] ?? { t: 0, values: [0, 0, 0, 0, 0, 0] };
      slot.t = key.t;
      slot.values = [...key.target, key.azimuth, key.pitch, key.distance];
      return slot;
    });
    const [tx = 0, ty = 0, tz = 0, azimuth = 0, pitch = 10, distance = 5] = glide(live, t);
    const flat = Math.cos(pitch * DEG) * distance;
    camera.position.set(
      tx + Math.sin(azimuth * DEG) * flat,
      ty + Math.sin(pitch * DEG) * distance,
      tz + Math.cos(azimuth * DEG) * flat,
    );
    camera.lookAt(tx, ty, tz);
  });
  return null;
}

function newMotion(): Motion {
  return { x: 0, z: 0, facing: 0, speed: 0, action: null };
}

function Cast({ take }: { readonly take: MeetSlotTake }): React.JSX.Element {
  const lips = useFilmLips();
  const acting = useMemo(() => actTake(lips, take.voices), [lips, take.voices]);
  const motions = useMemo(
    () =>
      take.scene.cast.map((member) => ({
        id: member.id,
        blocking: member.blocking,
        ref: { current: newMotion() },
      })),
    [take.scene.cast],
  );
  useFrame(() => {
    const t = filmSeconds();
    const locate: Locate = (id: CharacterId) => {
      const m = motions.find((one) => one.id === id)?.ref.current;
      return m === undefined ? undefined : [m.x, m.z];
    };
    for (const { id, blocking, ref } of motions) {
      const state = stateAt(blocking, t, locate);
      const m = ref.current;
      m.x = state.x;
      m.z = state.z;
      m.facing = state.facing;
      m.speed = state.speed;
      m.action = state.action;
      m.clip = state.clip;
      m.clipFallback = state.fallback;
      m.held = state.held;
      m.expression = state.expression;
      m.sauce = state.sauce;
      m.rest = null;
      acting(id, m);
    }
  }, -2);
  return (
    <>
      {motions.map(({ id, ref }) => (
        <CharacterRig key={id} characterId={id} motion={ref} />
      ))}
    </>
  );
}

export function StreetTake({ take }: { readonly take: MeetSlotTake }): React.JSX.Element {
  return (
    <FilmStage shots={[]} tone="agx" exposure={1.0} seconds={filmSeconds}>
      <WinterRow hour={take.scene.hour} viewer={{ x: KERB.x - 4, z: KERB.z - 3 }}>
        <TakeLens scene={take.scene} />
        <group position={[KERB.x, 0, KERB.z]} rotation-y={Math.PI / 2}>
          <HeroCar livery="private" paint="#2f6b5a" />
        </group>
        <Cast take={take} />
      </WinterRow>
    </FilmStage>
  );
}
