/**
 * Fern Close in the game: the Leafy Modern lane the homes harness draws,
 * stood where the walked plan says it is.
 *
 * Nothing is built again for the game. The lane, its homes, trees, lamps,
 * parked cars and neighbours are `LeafyLaneView`, the same component
 * `homes.html` shows; this only places it on the plan a body walks
 * (`content/homes/fern-close-ground.ts`), lights it with the residential
 * look, and puts the game's own sky behind it. The player, the camera and
 * what stops a body are the game's, from the plan.
 *
 * Budget (`docs/perf/RULES.md`): the lane alone is inside a place's
 * allowance; the harness's seven walkers were what broke it, so the game's
 * close has three.
 */

import { useMemo } from 'react';
import {
  FERN_CLOSE,
  FERN_CLOSE_ARRIVAL,
  FERN_CLOSE_GATE,
  FERN_CLOSE_GROUND,
  FERN_CLOSE_ORIGIN,
  FERN_CLOSE_PORCHES,
  LAMPS,
  PORCH_LIGHT,
  getWeather,
} from '@roomate/content';
import { lampGlow } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { RenderFoundation } from '../../render/foundation/RenderFoundation.tsx';
import { SlidingDoors } from '../../scene/SlidingDoors.tsx';
import { LiveParts } from '../../scene/props/LiveParts.tsx';
import { slidingDoor } from '../../scene/props/kinds/slidingDoors.ts';
import { lightHour } from '../winter/light.ts';
import { GameSky } from './GameSky.tsx';
import { LeafyLaneView } from './LeafyLaneView.tsx';

/** The close as the game peoples it: three neighbours on the pavements. */
const CLOSE = { ...FERN_CLOSE, walkers: 3 } as const;
/** Inside the indoor camera's 100 m far plane, which the close is drawn through. */
const SKY_RADIUS = 92;
/** The light follows the season's own hour a quarter of an hour at a time, not every tick. */
const STEPS_AN_HOUR = 4;
/** Two fewer street lamps throw light than on the lane alone: the doors' own two take their place. */
const STREET_LAMPS = 6;

export function FernClosePlace({
  focusRef,
}: {
  /** Where the player is, in the plan's metres: the sun's shadow box rides it. */
  readonly focusRef: { readonly current: readonly [number, number, number] };
}): React.JSX.Element {
  const hour = useGameStore(
    ({ clock }) => Math.round(lightHour(clock.minuteOfDay / 60) * STEPS_AN_HOUR) / STEPS_AN_HOUR,
  );
  const night = lampGlow(hour, getWeather('bright'), LAMPS.onHour, LAMPS.offHour);
  /* The lamps that throw real light are the ones nearest the homes' doors, in the lane's metres. */
  const lit = useMemo(
    () => ({
      x: FERN_CLOSE_ARRIVAL.x + FERN_CLOSE_ORIGIN.x,
      z: FERN_CLOSE_ARRIVAL.z + FERN_CLOSE_ORIGIN.z,
    }),
    [],
  );
  return (
    <>
      <RenderFoundation
        district="residential"
        hour={hour}
        focusRef={focusRef}
        parts={{ backdrop: false }}
      />
      <GameSky hour={hour} radius={SKY_RADIUS} />
      <group position={[-FERN_CLOSE_ORIGIN.x, 0, -FERN_CLOSE_ORIGIN.z]}>
        <LeafyLaneView def={CLOSE} night={night} hour={hour} focus={lit} lamps={STREET_LAMPS} />
      </group>
      <CloseGate focusRef={focusRef} />
      {/* Over each front door, by the season's own dark: every visit begins on one of these steps. */}
      {night > 0.2
        ? FERN_CLOSE_PORCHES.map(({ id, x, z }) => (
            <pointLight
              key={id}
              position={[x, PORCH_LIGHT.up, z]}
              color={PORCH_LIGHT.colour}
              intensity={PORCH_LIGHT.candela * night}
              distance={PORCH_LIGHT.reach}
              decay={2}
            />
          ))
        : null}
    </>
  );
}

/** The gate at the end of the road. The close draws none of the plan's own props, so its posts are drawn here. */
const GATE = FERN_CLOSE_GROUND.objects.filter(({ id }) => id === FERN_CLOSE_GATE.id);

function CloseGate({
  focusRef,
}: {
  readonly focusRef: { readonly current: readonly [number, number, number] };
}): React.JSX.Element {
  const frames = useMemo(() => GATE.map((gate) => ({ gate, parts: slidingDoor(gate) })), []);
  return (
    <>
      {frames.map(({ gate, parts }) => (
        <group
          key={gate.id}
          position={[gate.x, 0, gate.z]}
          rotation={[0, (gate.rotation * Math.PI) / 180, 0]}
        >
          <LiveParts parts={parts} />
        </group>
      ))}
      <SlidingDoors objects={GATE} focusRef={focusRef} />
    </>
  );
}
