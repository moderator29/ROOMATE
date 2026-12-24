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
import { Vector3 } from 'three';
import { CLOCK, CROWD, LAMPS, SLEET, isWetWeather, type WeatherId } from '@roomate/content';
import {
  clockHour,
  createClock,
  createCrowd,
  lampGlow,
  stepCrowd,
  tickClock,
  type CrowdPerson,
  type Bounds,
  type CrowdSnapshot,
  type CrowdState,
  type CrowdCastSpot,
  type CrowdVehicle,
  type SimClock,
  signalSeconds,
} from '@roomate/sim';
import { crowdGroundFor, type DistrictLayout, type MarketDef } from '@roomate/world';
import { CrowdEar } from '../../audio/CrowdEar.tsx';
import { Crowd, WithCrowd } from './Crowd.tsx';
import type { RideLink } from './rideLink.ts';
import { Breath } from '../winter/Breath.tsx';
import { Lamps } from './Lamps.tsx';
import { createPassers } from './passers.ts';
import { createRoundCar } from './roundCar.ts';
import { askingCar } from '../transit/asking.ts';
import { andTownsfolk, givenRoom } from './givenRoom.ts';
import { useWorldLoad } from '../../perf/worldLoad.ts';
import { AfterDoor } from '../../perf/AfterDoor.tsx';
import { districtRoads } from '../road/districtRoads.ts';
import { pedCrossings } from '../road/pedCrossings.ts';
import { createSnowCrew } from './snowCrew.ts';
import { createTerrace } from './terrace.ts';
import { createArrivalRoom } from './arrivalRoom.ts';
import { createElbowRoom } from './elbowRoom.ts';
import { createCounterQueue } from './counterQueue.ts';
import { createClearLane } from './clearLane.ts';
import { streetWallPlaces } from './streetWallPlaces.ts';
import { createRoundLens } from './sidestep.ts';
import { createNudges } from './nudge.ts';
import { reportCharacters, useCharacterSource } from '../presence/characterSpots.ts';
import { vehicleFootprints } from '../presence/vehicleFootprints.ts';
import { useCrowdLite } from './useCrowdLite.ts';

export interface CityLifeSample extends CrowdSnapshot {
  /** Milliseconds the last simulation tick took. Measured, never guessed. */
  readonly simMs: number;
  readonly hour: number;
  /** How far up the street lamps are, 0 to 1. */
  readonly lamps: number;
}

/** Which way the camera looks, written every frame. */
const LOOK = new Vector3();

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
  /** What shops have put out on the pavement, district metres: nobody stands in it. */
  readonly putOut?: readonly Bounds[];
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

const NOTHING_OUT: readonly Bounds[] = [];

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
  putOut = NOTHING_OUT,
  onSample,
}: CityLifeProps): React.JSX.Element {
  const lite = useCrowdLite();
  /* The road kit's zebras, so people cross where the paint is (`pedCrossings`). */
  const crossings = useMemo(() => pedCrossings(districtRoads(layout)), [layout]);
  /*
   * The townsfolk cross at the mid-block zebras, where the traffic gives way
   * to them at any time; the lights' crossings are the passers-by's, who
   * wait for the walking figure (`passers.ts`).
   */
  const ground = useMemo(
    () => ({
      ...crowdGroundFor(layout, market),
      crossings: crossings.filter((crossing) => crossing.nodeId === null),
    }),
    [layout, market, crossings],
  );
  const start = useMemo<SimClock>(() => createClock(day, hours), [day, hours]);
  /*
   * Planned once a street, not once a render: everybody's whole day is a
   * tenth of a second of work, and handed straight to `useRef` it was done
   * again, and dropped, each time the lamps or the sky moved on.
   */
  const opening = useMemo(
    () => createCrowd(layout.def.seed, ground, start),
    [layout.def.seed, ground, start],
  );
  const crowd = useRef(opening);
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
  /* Whoever is waiting at a shop's pavement counter (`counterQueue.ts`). */
  const queue = useMemo(
    () =>
      createCounterQueue(
        layout.def.seed,
        ground,
        new Map(
          layout.buildings.flatMap((b) => (b.place === null ? [] : [[`door-${b.id}`, b.place]])),
        ),
      ),
    [layout, ground],
  );
  const queueNear = useRef<CrowdPerson[]>([]);
  const lane = useMemo(
    () => createClearLane(streetWallPlaces(layout, ground, crossings, putOut)),
    [layout, ground, crossings, putOut],
  );
  const room = useMemo(() => createArrivalRoom(), []);
  const elbows = useMemo(() => createElbowRoom(ground), [ground]);
  const roundLens = useMemo(() => createRoundLens(), []);
  const roundCar = useMemo(() => createRoundCar(), []);
  const nudges = useMemo(() => createNudges(), []);
  const clock = useRef<SimClock>(start);
  const people = useRef<readonly CrowdPerson[]>([]);
  const vehicles = useRef<CrowdVehicle[]>([]);
  const cast = useRef<CrowdCastSpot[]>([]);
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

  useFrame(({ clock: three, camera }, delta) => {
    const dt = Math.min(delta, CLOCK.maxFrameSeconds);
    const previous = clock.current;
    const now = frozen ? previous : tickClock(previous, dt);
    clock.current = now;
    if (signalClockRef !== undefined) {
      signalClockRef.current = signalSeconds(now.day, now.minuteOfDay);
    }

    const began = performance.now();
    const stepped = stepCrowd(crowd.current, {
      clock: now,
      previousClock: previous,
      viewer: viewerRef.current,
      dtSeconds: dt,
      weather,
      vehicles: asCrowdVehicles(vehicleFootprints(), vehicles.current),
      /* The roommates playing a scene here, and the players: walked round, never through. */
      cast: givenRoom(cast.current),
    });
    const simMs = performance.now() - began;
    cost.current.total += simMs;
    cost.current.ticks += 1;
    crowd.current = stepped.state;
    const hour = clockHour(now) + (now.minuteOfDay % 60) / 60;
    passers.step({
      dt: frozen ? 0 : dt,
      look: camera.getWorldDirection(LOOK),
      shown: useWorldLoad.getState().stage === 'ready',
      hour,
      viewer: viewerRef.current,
      vehicles: vehicles.current,
      cast: andTownsfolk(
        andTownsfolk(cast.current, stepped.snapshot.people, viewerRef.current),
        queueNear.current,
        viewerRef.current,
      ),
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
    queue.near(
      { viewer: viewerRef.current, hour, density: stepped.snapshot.weather.density },
      queueNear.current,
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
    for (const person of queueNear.current) all.push(person);
    /* Whoever has stopped stands by the wall, and two can always walk past. */
    lane.step(all, dt);
    /* Nobody on the spot he lands on. */
    room.step(all, viewerRef.current, LOOK, dt, useWorldLoad.getState().stage === 'ready');
    /* Nor two of them in one place. */
    elbows.step(all, viewerRef.current, givenRoom(cast.current), frozen ? 0 : dt);
    /* Whoever is in the road he is driving down gets out of it. */
    roundCar.step(all, askingCar(), frozen ? 0 : dt);
    /* And nobody walks through the camera. */
    roundLens.step(all, camera.position, LOOK, dt);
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
      {/* The door waits for the street, not for who is in it: the nearest are asked for first. */}
      <AfterDoor turn={0}>
        <Crowd
          peopleRef={people}
          capacity={
            CROWD.population + passers.capacity + crew.capacity + terrace.capacity + queue.capacity
          }
          viewerRef={viewerRef}
          rolesRef={roles}
          lite={lite}
          umbrellas={isWetWeather(weather) ? SLEET.umbrellaShare : 0}
          ride={ride}
        />
        {breathe ? (
          <WithCrowd>
            <Breath
              heads={() =>
                people.current.map((p) => ({ id: p.id, x: p.x, z: p.z, facing: p.facing }))
              }
              viewerRef={viewerRef}
            />
          </WithCrowd>
        ) : null}
      </AfterDoor>
      <Lamps layout={layout} strength={glow} />
    </group>
  );
}
