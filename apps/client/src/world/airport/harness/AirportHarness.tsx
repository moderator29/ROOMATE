/**
 * The airport harness: Riverside International's terminal and airfield from
 * the vantages the game's own camera does not reach yet: drone shots over
 * the apron and the terminal, eye level on the apron and at the gate window.
 * A developer tool, like `mall.html`, served by the dev server only.
 *
 * `?view=` picks a framing (see `VIEWS`); `?hour=13.5` sets the sim time,
 * which then runs at the game's own rate; `?desk=empty|failed` lays the
 * check-in sheet over it in that state; `?people=1` puts the staff and the
 * travellers in, as the game does.
 */

import { useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { NeutralToneMapping, PCFShadowMap } from 'three';
import { AIRPORT_CROWD, RAIL_REAL_SECONDS_PER_SIM_MINUTE, RIVERSIDE_INTL } from '@roomate/content';
import { Apartment } from '../../../scene/Apartment.tsx';
import { skyAt } from '../../../scene/lighting/timeOfDay.ts';
import { AirportShell } from '../AirportShell.tsx';
import { AirportWorld } from '../AirportWorld.tsx';
import { FlightBoards } from '../FlightBoards.tsx';
import { KerbTravellers } from '../landside/KerbLife.tsx';
import { PlacePeople } from '../../people/PlacePeople.tsx';
import { DeskStates, type DeskState } from './DeskStates.tsx';
import { WorldLens } from '../../../film4/WorldLens.tsx';

type Vec = readonly [number, number, number];

const VIEWS: Readonly<Record<string, { position: Vec; target: Vec; fov?: number }>> = {
  /* A drone over the apron, the piers and the runway beyond. */
  aerial: { position: [140, 120, 140], target: [10, 0, -60] },
  /* The terminal from above the landside road. */
  terminal: { position: [-60, 70, 150], target: [20, 4, 10] },
  /* Eye level on the forecourt: the kerb, the canopy, the wing's glass and the monorail. */
  kerb: { position: [-30, 1.7, 70], target: [30, 6, 40], fov: 60 },
  /* At the doors from the kerb: the travellers, their bags, the pools under the canopy. */
  doors: { position: [10, 1.9, 47.2], target: [9, 1.0, 37], fov: 58 },
  /* The terminal's front from the kerb lanes: the lit name, the canopy, the zone signs. */
  front: { position: [17, 2.6, 78], target: [24, 6.5, 40], fov: 64 },
  /* A drone over the whole airport, the landside in front. */
  overview: { position: [-260, 150, 330], target: [60, 0, 40], fov: 50 },
  /* Eye level on the apron beside gate 2's aircraft. */
  apron: { position: [66, 2.2, -14], target: [30, 4, -6], fov: 50 },
  /* Eye level on the service side of gate 2's aircraft. */
  service: { position: [16, 2.2, -42], target: [34, 2.6, -12], fov: 55 },
  /* A low drone over the east pier's turnarounds. */
  drone: { position: [40, 38, -95], target: [150, 0, -10], fov: 50 },
  /* The security line: queue lanes, trays and the scanner arches. */
  security: { position: [10.5, 2.3, 29], target: [18, 1.1, 20], fov: 58 },
  /* The check-in hall from the queue: the four numbered desks and their carriers' signs. */
  checkin: { position: [7.6, 1.7, 25], target: [7.6, 1.7, 15], fov: 58 },
  /* The departures and arrivals boards on the hall's west wall. */
  boards: { position: [7.5, 2.0, 26.5], target: [0.2, 1.85, 26.5], fov: 62 },
  /* Gate 2's seats: the gate screen, the desk and the aircraft on the bridge beyond. */
  gate: { position: [39.5, 1.7, 23.5], target: [40.5, 2.4, 12], fov: 60 },
  /* Standing at gate 2's window, looking out. */
  window: { position: [40, 1.6, 19], target: [33, 3.5, 0], fov: 55 },
  /* Over the shoulder in the departures hall. */
  hall: { position: [26, 2.4, 31], target: [20, 1.8, 20], fov: 55 },
  /* Gate 2's aircraft side-on from the service road: ROOMATE's livery, nose to tail. */
  livery: { position: [-14, 4.5, -11], target: [36, 5, -11], fov: 45 },
  /* The same line, close on the name, the crown and the engine's gold lip. */
  name: { position: [-14, 4.5, -11], target: [12, 4.6, -16], fov: 20 },
  /* The runway: a take-off from the side. */
  runway: { position: [-300, 20, -170], target: [-200, 8, -310], fov: 45 },
};

function viewFromQuery(): string {
  const asked = new URLSearchParams(window.location.search).get('view') ?? 'aerial';
  return asked in VIEWS ? asked : 'aerial';
}

function hourFromQuery(): number {
  const asked = Number(new URLSearchParams(window.location.search).get('hour'));
  return Number.isFinite(asked) && asked > 0 ? asked : 13;
}

function deskFromQuery(): DeskState | null {
  const asked = new URLSearchParams(window.location.search).get('desk');
  return asked === 'empty' || asked === 'failed' ? asked : null;
}

function peopleFromQuery(): boolean {
  return new URLSearchParams(window.location.search).get('people') === '1';
}

export function AirportHarness(): React.JSX.Element {
  const people = peopleFromQuery();
  const view = VIEWS[viewFromQuery()] ?? { position: [140, 120, 140], target: [10, 0, -60] };
  const desk = deskFromQuery();
  const hour = hourFromQuery();
  /* Day two, at the hour asked, running at the game's rate. */
  const started = useMemo(() => performance.now(), []);
  const startMinute = 1440 + hour * 60;
  /* The light follows the hour: the noon sun scaled by the sky's own curve, so a night still is a night. */
  const sky = useMemo(() => {
    const now = skyAt(hour, [0, 0]);
    const noon = skyAt(13, [0, 0]);
    return {
      sun: `#${now.sun.getHexString()}`,
      sunIntensity: (2.6 * now.sunIntensity) / noon.sunIntensity,
      fill: (0.6 * now.hemisphere) / noon.hemisphere,
      skyColour: `#${now.sky.getHexString()}`,
      ground: `#${now.ground.getHexString()}`,
      backdrop: `#${now.backdrop.getHexString()}`,
    };
  }, [hour]);
  const minute = useCallback(
    () => startMinute + (performance.now() - started) / 1000 / RAIL_REAL_SECONDS_PER_SIM_MINUTE,
    [started, startMinute],
  );
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        shadows={{ type: PCFShadowMap }}
        dpr={[1, 2]}
        gl={{ antialias: true, toneMapping: NeutralToneMapping }}
        camera={{ fov: view.fov ?? 35, near: 0.3, far: 6000, position: [...view.position] }}
      >
        <color attach="background" args={[sky.backdrop]} />
        <fog attach="fog" args={[sky.backdrop, 260, 4200]} />
        <hemisphereLight args={[sky.skyColour, sky.ground, sky.fill]} />
        <directionalLight
          position={[120, 160, 90]}
          color={sky.sun}
          intensity={sky.sunIntensity}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-120}
          shadow-camera-right={120}
          shadow-camera-top={120}
          shadow-camera-bottom={-120}
          shadow-camera-far={600}
          shadow-bias={-0.0004}
          shadow-normalBias={0.6}
        />
        <Apartment apartment={RIVERSIDE_INTL} />
        <AirportShell hour={hour} />
        {people ? (
          <>
            <PlacePeople crowd={AIRPORT_CROWD} />
            <KerbTravellers />
          </>
        ) : null}
        <FlightBoards minute={minute} />
        <AirportWorld minute={minute} hour={hour} />
        <OrbitControls target={[...view.target]} makeDefault />
        <WorldLens />
      </Canvas>
      {desk === null ? null : <DeskStates state={desk} />}
    </div>
  );
}
