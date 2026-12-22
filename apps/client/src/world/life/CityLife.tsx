/**
 * The city, living.
 *
 * One component owns the whole of it: the district's ground, its people, the
 * clock they keep and the lamps that come on when they are losing the light.
 * It steps the simulation once a frame with the time the renderer measured —
 * the same contract the flat's own loop has — and writes the result into a
 * plain array the instanced crowd reads. Nothing here decides anything about
 * a person: that is `packages/sim`, which has no renderer in it.
 *
 * The clock runs forward from the hour it was given, so a street left alone
 * goes from the morning rush to an empty pavement at two without anybody
 * touching it.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CLOCK,
  CROWD,
  LAMPS,
  RESIDENT_ROOM,
  SLEET,
  isWetWeather,
  type WeatherId,
} from '@roomate/content';
import {
  clockHour,
  createClock,
  createCrowd,
  createReactions,
  lampGlow,
  stepCrowd,
  tickClock,
  type CrowdPerson,
  type Bounds,
  type CrowdSnapshot,
  type CrowdState,
  type CrowdVehicle,
  type SimClock,
  pilesOf,
  signalSeconds,
} from '@roomate/sim';
import { streetHeight, type DistrictLayout, type MarketDef } from '@roomate/world';
import { CrowdEar } from '../../audio/CrowdEar.tsx';
import { Crowd } from './Crowd.tsx';
import type { RideLink } from './rideLink.ts';
import { Breath } from '../winter/Breath.tsx';
import { Lamps } from './Lamps.tsx';
import { createPassers } from './passers.ts';
import { districtRoads } from '../road/districtRoads.ts';
import { pedCrossings } from '../road/pedCrossings.ts';
import { createSnowCrew } from './snowCrew.ts';
import { createTerrace } from './terrace.ts';
import { createNudges } from './nudge.ts';
import {
  reportCharacters,
  spotsOfKind,
  useCharacterSource,
  type CharacterSpot,
} from '../presence/characterSpots.ts';
import { vehicleFootprints } from '../presence/vehicleFootprints.ts';
import { streetGround } from './streetGround.ts';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowFrontage } from '../marketRowSolid.ts';
import { useCrowdLite } from './useCrowdLite.ts';
import { createFootsteps } from './playerOnFoot.ts';
import { useProfile } from '../../state/profile.ts';
import { useDriving } from '../../state/driving.ts';
import { useResidentMemory } from '../../state/residentMemory.ts';

export interface CityLifeSample extends CrowdSnapshot {
  /** Milliseconds the last simulation tick took. Measured, never guessed. */
  readonly simMs: number;
  readonly hour: number;
  /** How far up the street lamps are, 0 to 1. */
  readonly lamps: number;
}

interface CityLifeProps {
  readonly layout: DistrictLayout;
  readonly market?: MarketDef;
  /** Where the player is standing, read every frame. */
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
  /** The hour the street starts at. */
  readonly hours: number;
  readonly day?: number;
  /** Holds the clock still, for a screenshot that has to be the same twice. */
  readonly frozen?: boolean;
  /** The day's sky. The scene owns it, so the light and the crowd agree. */
  readonly weather: WeatherId;
  /**
   * The hour, and how far up the night is, whenever either has moved.
   *
   * The clock lives in here, so nothing else in the scene knows what hour it
   * is. The sun and the lit windows do have to know, and they are drawn
   * outside the crowd — hence a callback rather than a prop. It fires when
   * the lamps have actually faded or the sun has moved a quarter of an
   * hour, so a whole day is a couple of hundred state writes rather than one
   * a frame; and because the scene never feeds this hour back in as
   * `hours`, the crowd is never restarted by its own clock.
   */
  /** Breath clouds in the cold, for everybody near the lens (`WINTER.breath`). */
  readonly breathe?: boolean;
  /** Snow on the ground: the crew is out clearing the steps and gritting (`SNOW_CREW`). */
  readonly snowCrew?: boolean;
  /**
   * Written every frame with the street clock in signal seconds
   * (`signalSeconds`), for the traffic lights: the hour handed to `onSky`
   * moves in quarter hours, which held a light for twenty real seconds.
   */
  readonly signalClockRef?: { current: number };
  /** Raccoons on bikes, drawn by the crowd (`rideLink.ts`). */
  readonly ride?: RideLink;
  readonly onSky?: (sky: { readonly hour: number; readonly night: number }) => void;
  readonly onSample?: (sample: CityLifeSample) => void;
}

/**
 * The scene's vehicles as the crowd steps round them. The footprints are
 * already the square that holds each body at its heading, so they go in
 * square to the axes; written into `out`, so a frame allocates nothing new
 * once the street is full.
 */
function asCrowdVehicles(boxes: readonly Bounds[], out: CrowdVehicle[]): CrowdVehicle[] {
  out.length = 0;
  for (const box of boxes) {
    out.push({
      x: (box.minX + box.maxX) / 2,
      z: (box.minZ + box.maxZ) / 2,
      facing: 0,
      length: box.maxZ - box.minZ,
      width: box.maxX - box.minX,
    });
  }
  return out;
}

function rolesOf(state: CrowdState): ReadonlyMap<string, string> {
  return new Map(state.citizens.map((citizen) => [citizen.id, citizen.role.id]));
}

export function CityLife({
  layout,
  market,
  viewerRef,
  hours,
  day = 1,
  frozen = false,
  weather,
  onSky,
  signalClockRef,
  ride,
  breathe = false,
  snowCrew = false,
  onSample,
}: CityLifeProps): React.JSX.Element {
  const lite = useCrowdLite();
  /* The road kit's zebras, so people cross where the paint is (`pedCrossings`). */
  const crossings = useMemo(() => pedCrossings(districtRoads(layout)), [layout]);
  const ground = useMemo(
    () =>
      streetGround(
        layout,
        market,
        crossings,
        layout === MARKET_ROW_LAYOUT ? marketRowFrontage() : null,
      ),
    [layout, market, crossings],
  );
  const groundAt = useMemo(() => streetHeight(districtRoads(layout), layout), [layout]);
  const playerIs = useProfile((state) => state.characterId);
  const start = useMemo<SimClock>(() => createClock(day, hours), [day, hours]);
  /*
   * Planned once a street, not once a render: everybody's whole day is a
   * tenth of a second of work, and handed straight to `useRef` it was done
   * again, and dropped, each time the lamps or the sky moved on.
   */
  const opening = useMemo(
    () =>
      createCrowd(
        layout.def.seed,
        ground,
        start,
        CROWD.population,
        useResidentMemory.getState().memory,
        playerIs,
      ),
    [layout.def.seed, ground, start, playerIs],
  );
  const crowd = useRef(opening);
  const footsteps = useMemo(() => createFootsteps(), []);
  /* Where the residents stand, for the passers-by to walk round. */
  const residentSpots = useRef<CharacterSpot[]>([]);
  /* The people simply out, kept round the camera (`passers.ts`). */
  const passers = useMemo(
    () => createPassers(layout.def.seed, ground, crossings),
    [layout.def.seed, ground, crossings],
  );
  const everyone = useRef<CrowdPerson[]>([]);
  /* In the snow, the crew clearing the shop steps (`snowCrew.ts`). */
  const crew = useMemo(() => createSnowCrew(layout.def.seed, ground), [layout.def.seed, ground]);
  const crewNear = useRef<CrowdPerson[]>([]);
  /* On a good day, the terrace's stools filled (`terrace.ts`). */
  const terrace = useMemo(() => createTerrace(layout.def.seed, ground), [layout.def.seed, ground]);
  const sittersNear = useRef<CrowdPerson[]>([]);
  const nudges = useMemo(() => createNudges(), []);
  const clock = useRef<SimClock>(start);
  const people = useRef<readonly CrowdPerson[]>([]);
  const vehicles = useRef<CrowdVehicle[]>([]);
  const cast = useRef<CharacterSpot[]>([]);
  /* Where the crowd stands, for the traffic to stop short of. */
  const presence = useCharacterSource('crowd');
  /* Each citizen's role, so the renderer can cast them as the right raccoon. */
  const roles = useRef<ReadonlyMap<string, string>>(rolesOf(crowd.current));
  const [glow, setGlow] = useState(0);
  /** The hour the sky was last told about. Quarter-hours, not frames. */
  const toldHour = useRef<number | null>(null);
  const lastSample = useRef(0);
  /* Averaged over the window: one tick is noise, not a measurement. */
  const cost = useRef({ total: 0, ticks: 0 });

  // A new district, or a new hour from the harness, starts the street again.
  useEffect(() => {
    clock.current = start;
    crowd.current = opening;
    roles.current = rolesOf(opening);
    people.current = [];
  }, [opening, start]);

  useFrame(({ clock: three }, delta) => {
    const dt = Math.min(delta, CLOCK.maxFrameSeconds);
    const previous = clock.current;
    const now = frozen ? previous : tickClock(previous, dt);
    clock.current = now;
    if (signalClockRef !== undefined) {
      signalClockRef.current = signalSeconds(now.day, now.minuteOfDay);
    }

    /* What they know of you is the store's: kept through a change of hour, gone with a wipe. */
    const { memory, remember } = useResidentMemory.getState();
    if (memory !== crowd.current.reactions.memory) {
      crowd.current = { ...crowd.current, reactions: createReactions(memory) };
    }

    const began = performance.now();
    const stepped = stepCrowd(crowd.current, {
      clock: now,
      previousClock: previous,
      viewer: viewerRef.current,
      dtSeconds: dt,
      weather,
      vehicles: asCrowdVehicles(vehicleFootprints(), vehicles.current),
      /* The roommates playing a scene here: walked round, never through, never hidden. */
      cast: spotsOfKind('staged', cast.current),
      player:
        useDriving.getState().riding === null ? footsteps.step(viewerRef.current, delta) : null,
    });
    const simMs = performance.now() - began;
    cost.current.total += simMs;
    cost.current.ticks += 1;
    if (stepped.state.reactions.memory !== memory) remember(stepped.state.reactions.memory);
    crowd.current = stepped.state;
    const hour = clockHour(now) + (now.minuteOfDay % 60) / 60;
    const residents = stepped.snapshot.people.filter((person) => person.resident !== undefined);
    residentSpots.current = residents.map(({ x, z }) => ({ x, z }));
    passers.step({
      dt: frozen ? 0 : dt,
      hour,
      viewer: viewerRef.current,
      vehicles: vehicles.current,
      cast: [...cast.current, ...residentSpots.current, ...pilesOf(residents)],
      yielded:
        RESIDENT_ROOM.groupsEach *
        residentSpots.current.filter(
          (spot) =>
            Math.hypot(spot.x - viewerRef.current.x, spot.z - viewerRef.current.z) <
            RESIDENT_ROOM.nearM,
        ).length,
      townsfolk: stepped.snapshot.people.filter((person) => person.resident === undefined),
      quiet: residents.filter((person) => person.resident?.doing !== 'walk'),
      weather: stepped.snapshot.weather,
      snow: snowCrew,
      wet: isWetWeather(stepped.snapshot.weather.id),
      signalClock: signalSeconds(now.day, now.minuteOfDay),
    });
    terrace.near(
      {
        viewer: viewerRef.current,
        hour,
        weather: stepped.snapshot.weather.id,
        others: stepped.snapshot.people,
      },
      sittersNear.current,
    );
    if (snowCrew) {
      crew.near(viewerRef.current, crewNear.current);
    } else {
      crewNear.current.length = 0;
    }
    const all = everyone.current;
    all.length = 0;
    for (const person of stepped.snapshot.people) all.push(person);
    for (const person of passers.people) all.push(person);
    for (const person of crewNear.current) all.push(person);
    for (const person of sittersNear.current) all.push(person);
    reportCharacters(presence, all);
    /* Whoever an impatient car has crept up on, hopping back and telling it off. */
    nudges.step(all, vehicles.current, frozen ? 0 : dt);
    people.current = all;

    const strength = lampGlow(hour, stepped.snapshot.weather, LAMPS.onHour, LAMPS.offHour);
    // A state write a frame would re-render the scene sixty times a second;
    // the lamps only have to know when the light has actually moved.
    if (Math.abs(strength - glow) > 0.02) setGlow(strength);
    const told = toldHour.current;
    if (told === null || Math.abs(strength - glow) > 0.02 || Math.abs(hour - told) >= 0.25) {
      toldHour.current = hour;
      onSky?.({ hour, night: strength });
    }

    const elapsed = three.getElapsedTime();
    if (onSample !== undefined && elapsed - lastSample.current > 0.5) {
      lastSample.current = elapsed;
      const mean = cost.current.ticks === 0 ? simMs : cost.current.total / cost.current.ticks;
      cost.current = { total: 0, ticks: 0 };
      onSample({ ...stepped.snapshot, simMs: mean, hour, lamps: strength });
    }
  });

  return (
    <group>
      {/* The ear counts the people near it: a neat street sounds calm (Lane 16). */}
      <CrowdEar peopleRef={people} viewerRef={viewerRef} />
      <Crowd
        peopleRef={people}
        capacity={CROWD.population + passers.capacity + crew.capacity + terrace.capacity}
        viewerRef={viewerRef}
        rolesRef={roles}
        lite={lite}
        umbrellas={isWetWeather(weather) ? SLEET.umbrellaShare : 0}
        ride={ride}
        groundAt={groundAt}
        swept={snowCrew ? 'snow' : 'leaf'}
      />
      <Lamps layout={layout} strength={glow} />
      {breathe ? (
        <Breath
          heads={() => people.current.map((p) => ({ id: p.id, x: p.x, z: p.z, facing: p.facing }))}
          viewerRef={viewerRef}
        />
      ) : null}
    </group>
  );
}
