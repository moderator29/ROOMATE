/**
 * The halt: a side platform on the land side of the line.
 *
 * From the track in: the drainage grating at the edge, a white line, the
 * yellow tactile strip, then the blue-grey deck. A timber railing along the
 * back, a covered section on timber posts with a pent roof whose rafters and
 * purlins show underneath and strip lamps hung from the beams, pillar signs
 * with the halt's name, a hanging sign, the line map board, benches, bins,
 * a ticket machine, two card validators at the ramp, stop markers for both
 * directions, and the ramp down to the crossing's pavement.
 */

import { useEffect, useMemo } from 'react';
import { DoubleSide, type Texture } from 'three';
import { COAST_LAYOUT, REST } from '@roomate/content';
import { coastStopX } from '@roomate/sim';
import { Many, type Piece } from '../rail/parts.tsx';
import { Segments, Tiled, tiledBoxGeometry, type Segment } from './coastParts.tsx';
import {
  hangingSignTexture,
  lineMapTexture,
  noCrossingTexture,
  pillarSignTexture,
  ticketScreenTexture,
} from './coastSigns.ts';
import type { CoastMaterials } from './coastMaterials.ts';

const P = COAST_LAYOUT.platform;
const R = COAST_LAYOUT.canopy;
const DECK = P.height;
const LENGTH = P.toX - P.fromX;
const MID = (P.fromX + P.toX) / 2;
const GRATE = [P.edgeZ, P.edgeZ + 0.3] as const;
const LINE = [GRATE[1] + 0.02, GRATE[1] + 0.12] as const;
const TACTILE = [LINE[1] + 0.08, LINE[1] + 0.48] as const;
const POST_Z = P.backZ - 0.55;
const EAVE_FRONT = DECK + R.height;
const EAVE_BACK = DECK + R.height + 0.5;
const ROOF_FRONT_Z = P.edgeZ + 0.15;
const ROOF_BACK_Z = P.backZ + 0.25;

/** Canopy post x positions, evenly from end to end. */
export const POST_XS: readonly number[] = Array.from(
  { length: 6 },
  (_, i) => R.fromX + ((R.toX - R.fromX) * i) / 5,
);

/** Front slat to back slat, metres. */
export const BENCH_DEPTH_M = 0.44;
/** Benches between the canopy posts, against the back railing. */
export const BENCH_XS: readonly number[] = POST_XS.slice(0, -1).map(
  (x, i) => (x + (POST_XS[i + 1] ?? x)) / 2,
);

function roofY(z: number): number {
  const t = (z - ROOF_FRONT_Z) / (ROOF_BACK_Z - ROOF_FRONT_Z);
  return EAVE_FRONT + (EAVE_BACK - EAVE_FRONT) * t;
}

interface Kit {
  readonly posts: Piece[];
  readonly beams: Segment[];
  readonly rafters: Segment[];
  readonly railing: Piece[];
  readonly benchFrames: Piece[];
  readonly benchSlats: Piece[];
  readonly lampHousings: Piece[];
  readonly lampDiffusers: Piece[];
  readonly steel: Piece[];
}

function kit(): Kit {
  const out: Kit = {
    posts: [],
    beams: [],
    rafters: [],
    railing: [],
    benchFrames: [],
    benchSlats: [],
    lampHousings: [],
    lampDiffusers: [],
    steel: [],
  };
  for (const x of POST_XS) {
    const top = roofY(POST_Z);
    out.posts.push({ at: [x, (DECK + top) / 2, POST_Z], size: [0.26, top - DECK, 0.26] });
    out.posts.push({ at: [x, DECK + 0.1, POST_Z], size: [0.4, 0.2, 0.4] });
    /* The cross beam from the post out to the eave, and a knee brace under it. */
    out.beams.push({
      from: [x, roofY(ROOF_FRONT_Z) - 0.14, ROOF_FRONT_Z],
      to: [x, roofY(ROOF_BACK_Z) - 0.14, ROOF_BACK_Z],
      thickness: 0.2,
    });
    out.beams.push({
      from: [x, top - 1.1, POST_Z - 0.05],
      to: [x, roofY(POST_Z - 1.4) - 0.2, POST_Z - 1.4],
      thickness: 0.12,
    });
    /* Strip lamps hung from the beam, two per bay. */
    for (const z of [P.edgeZ + 1.3, P.edgeZ + 2.9]) {
      out.steel.push({ at: [x, roofY(z) - 0.42, z], size: [0.015, 0.5, 0.015] });
    }
  }
  /* Purlins along the roof, and rafters across it at 0.9 m. */
  for (const z of [
    ROOF_FRONT_Z,
    ROOF_FRONT_Z + 1.25,
    ROOF_FRONT_Z + 2.5,
    ROOF_FRONT_Z + 3.75,
    ROOF_BACK_Z,
  ]) {
    out.beams.push({
      from: [R.fromX - 0.5, roofY(z) - 0.06, z],
      to: [R.toX + 0.5, roofY(z) - 0.06, z],
      thickness: 0.12,
    });
  }
  for (let x = R.fromX - 0.4; x <= R.toX + 0.4; x += 0.9) {
    out.rafters.push({
      from: [x, roofY(ROOF_FRONT_Z) - 0.02, ROOF_FRONT_Z],
      to: [x, roofY(ROOF_BACK_Z) - 0.02, ROOF_BACK_Z],
      thickness: 0.06,
    });
  }
  for (let i = 0; i < POST_XS.length - 1; i += 1) {
    const a = POST_XS[i] ?? 0;
    const b = POST_XS[i + 1] ?? 0;
    for (const z of [P.edgeZ + 1.3, P.edgeZ + 2.9]) {
      for (const t of [0.25, 0.75]) {
        const x = a + (b - a) * t;
        const y = roofY(z) - 0.7;
        out.lampHousings.push({ at: [x, y + 0.04, z], size: [1.25, 0.07, 0.16] });
        out.lampDiffusers.push({ at: [x, y - 0.005, z], size: [1.18, 0.03, 0.11] });
        out.steel.push({ at: [x, (y + roofY(z)) / 2, z], size: [0.012, roofY(z) - y, 0.012] });
      }
    }
  }
  /* The back railing: posts every 1.2 m, a cap rail, a mid rail and a kick board. */
  const rz = P.backZ - 0.08;
  for (let x = P.fromX; x <= P.toX + 0.01; x += 1.2) {
    out.railing.push({ at: [x, DECK + 0.6, rz], size: [0.11, 1.2, 0.11] });
  }
  for (const [y, h] of [
    [1.18, 0.1],
    [0.72, 0.08],
    [0.18, 0.26],
  ] as const) {
    out.railing.push({ at: [MID, DECK + y, rz], size: [LENGTH, h, 0.06] });
  }
  /* Benches: two steel frames, three seat slats and two back slats. */
  const { cushionM: seat } = REST.seat.cut;
  for (const x of BENCH_XS) {
    const z = P.backZ - 0.75;
    for (const dx of [-0.8, 0.8]) {
      out.benchFrames.push({
        at: [x + dx, DECK + (seat - 0.04) / 2, z],
        size: [0.06, seat - 0.04, 0.48],
      });
      out.benchFrames.push({
        at: [x + dx, DECK + seat + 0.18, z + 0.24],
        size: [0.06, 0.45, 0.05],
        tilt: -0.15,
      });
    }
    for (const dz of [-0.16, 0, 0.16]) {
      out.benchSlats.push({ at: [x, DECK + seat - 0.02, z + dz], size: [1.9, 0.04, 0.12] });
    }
    for (const dy of [seat + 0.15, seat + 0.33]) {
      out.benchSlats.push({ at: [x, DECK + dy, z + 0.26], size: [1.9, 0.12, 0.035], tilt: -0.15 });
    }
  }
  return out;
}

/** A flat board carrying a texture, with a back and an edge. */
function Board({
  at,
  size,
  turn,
  map,
  materials: m,
}: {
  readonly at: readonly [number, number, number];
  readonly size: readonly [number, number];
  readonly turn: number;
  readonly map: Texture | null;
  readonly materials: CoastMaterials;
}): React.JSX.Element {
  return (
    <group position={[at[0], at[1], at[2]]} rotation={[0, turn, 0]}>
      <mesh position={[0, 0, -0.03]} material={m.steelDark} castShadow>
        <boxGeometry args={[size[0] + 0.06, size[1] + 0.06, 0.05]} />
      </mesh>
      <mesh>
        <planeGeometry args={[size[0], size[1]]} />
        <meshStandardMaterial
          map={map}
          roughness={0.55}
          color={map === null ? '#5b3a6e' : '#ffffff'}
        />
      </mesh>
    </group>
  );
}

export function Platform({
  materials: m,
  night,
}: {
  readonly materials: CoastMaterials;
  readonly night: boolean;
}): React.JSX.Element {
  const parts = useMemo(kit, []);
  const signs = useMemo(
    () => ({
      pillar: pillarSignTexture(),
      map: lineMapTexture(),
      hanging: hangingSignTexture(),
      ticket: ticketScreenTexture(),
      noCross: noCrossingTexture(),
    }),
    [],
  );
  useEffect(
    () => () => {
      for (const t of Object.values(signs)) t?.dispose();
    },
    [signs],
  );
  const roof = useMemo(() => {
    const depth = Math.hypot(ROOF_BACK_Z - ROOF_FRONT_Z, EAVE_BACK - EAVE_FRONT);
    return { depth, tilt: Math.atan2(EAVE_BACK - EAVE_FRONT, ROOF_BACK_Z - ROOF_FRONT_Z) };
  }, []);
  const roofSheet = useMemo(
    () => tiledBoxGeometry(R.toX - R.fromX + 1.4, 0.05, roof.depth + 0.3, 2),
    [roof.depth],
  );
  useEffect(() => () => roofSheet.dispose(), [roofSheet]);
  const rampLength = 5.5;
  const deckDepth = P.backZ - TACTILE[1];
  return (
    <group>
      {/* The platform body, its coping lip over the track and the deck. */}
      <Tiled
        at={[MID, (DECK - 0.06) / 2, (P.edgeZ + P.backZ) / 2 + 0.1]}
        size={[LENGTH, DECK - 0.06, P.backZ - P.edgeZ - 0.2]}
        tile={2}
        material={m.concrete}
        castShadow
      />
      <Tiled
        at={[MID, DECK - 0.1, P.edgeZ + 0.12]}
        size={[LENGTH, 0.2, 0.3]}
        tile={2}
        material={m.kerb}
      />
      <Tiled
        at={[MID, DECK - 0.03, TACTILE[1] + deckDepth / 2]}
        size={[LENGTH, 0.06, deckDepth]}
        tile={2}
        material={m.platform}
      />
      <Tiled
        at={[MID, DECK - 0.02, (GRATE[0] + GRATE[1]) / 2]}
        size={[LENGTH, 0.04, GRATE[1] - GRATE[0]]}
        tile={0.5}
        tileV={0.3}
        material={m.grating}
      />
      <Tiled
        at={[MID, DECK - 0.03, (GRATE[1] + TACTILE[0]) / 2]}
        size={[LENGTH, 0.06, TACTILE[0] - GRATE[1]]}
        tile={2}
        material={m.platform}
      />
      <Tiled
        at={[MID, DECK - 0.025, (LINE[0] + LINE[1]) / 2]}
        size={[LENGTH, 0.06, LINE[1] - LINE[0]]}
        tile={2}
        material={m.whiteLine}
      />
      <Tiled
        at={[MID, DECK - 0.02, (TACTILE[0] + TACTILE[1]) / 2]}
        size={[LENGTH, 0.06, TACTILE[1] - TACTILE[0]]}
        tile={0.4}
        material={m.tactile}
      />
      {/* The ramp down from the platform's crossing end. */}
      <mesh
        position={[P.toX + rampLength / 2, DECK / 2 - 0.08, (TACTILE[1] + P.backZ) / 2]}
        rotation={[0, 0, -Math.atan2(DECK, rampLength)]}
        material={m.platform}
        receiveShadow
      >
        <boxGeometry args={[Math.hypot(rampLength, DECK), 0.16, P.backZ - TACTILE[1]]} />
      </mesh>
      {/* The canopy. */}
      <Many pieces={parts.posts} material={m.timberDark} />
      <Segments segments={parts.beams} material={m.timber} castShadow />
      <Segments segments={parts.rafters} material={m.roofUnder} />
      <mesh
        geometry={roofSheet}
        position={[
          (R.fromX + R.toX) / 2,
          (EAVE_FRONT + EAVE_BACK) / 2 + 0.05,
          (ROOF_FRONT_Z + ROOF_BACK_Z) / 2,
        ]}
        rotation={[-roof.tilt, 0, 0]}
        material={m.roofTop}
        castShadow
        receiveShadow
      />
      {/* Boarded soffit, just above the rafters, so the underside reads as timber. */}
      <mesh
        position={[
          (R.fromX + R.toX) / 2,
          (EAVE_FRONT + EAVE_BACK) / 2 + 0.015,
          (ROOF_FRONT_Z + ROOF_BACK_Z) / 2,
        ]}
        rotation={[-Math.PI / 2 - roof.tilt, 0, 0]}
        material={m.roofUnder}
      >
        <planeGeometry args={[R.toX - R.fromX + 1.2, roof.depth]} />
      </mesh>
      {/* Fascia board along the front eave. */}
      <mesh
        position={[(R.fromX + R.toX) / 2, EAVE_FRONT - 0.05, ROOF_FRONT_Z - 0.08]}
        material={m.timberDark}
        castShadow
      >
        <boxGeometry args={[R.toX - R.fromX + 1.4, 0.3, 0.05]} />
      </mesh>
      <Many pieces={parts.lampHousings} material={m.steelDark} castShadow={false} />
      <Many pieces={parts.lampDiffusers} material={m.stripLamp} castShadow={false} />
      <Many pieces={parts.steel} material={m.steelDark} castShadow={false} />
      <Many pieces={parts.railing} material={m.timber} />
      <Many pieces={parts.benchFrames} material={m.steelDark} />
      <Many pieces={parts.benchSlats} material={m.benchSlat} />
      {/* The halt's name on the posts, read along the platform both ways. */}
      {[POST_XS[1], POST_XS[4]].map((x = 0) =>
        [-1, 1].map((side) => (
          <Board
            key={`${x}:${side}`}
            at={[x + side * 0.14, DECK + 1.55, POST_Z]}
            size={[0.24, 1.6]}
            turn={(side * Math.PI) / 2}
            map={signs.pillar}
            materials={m}
          />
        )),
      )}
      {/* The hanging sign under the canopy, both faces. */}
      <group position={[POST_XS[2] ?? 0, EAVE_FRONT - 0.75, P.edgeZ + 2.1]}>
        {[0, Math.PI].map((turn) => (
          <mesh key={turn} rotation={[0, turn + Math.PI / 2, 0]}>
            <planeGeometry args={[1.8, 0.45]} />
            <meshStandardMaterial map={signs.hanging} roughness={0.5} side={DoubleSide} />
          </mesh>
        ))}
        {[-0.7, 0.7].map((dz) => (
          <mesh key={dz} position={[0, 0.5, dz]} material={m.steelDark}>
            <boxGeometry args={[0.015, 0.55, 0.015]} />
          </mesh>
        ))}
      </group>
      {/* The line map board on two posts against the railing. */}
      <group>
        {[-1.3, 1.3].map((dx) => (
          <mesh
            key={dx}
            position={[-12.2 + dx, DECK + 1.0, P.backZ - 0.3]}
            material={m.timberDark}
            castShadow
          >
            <boxGeometry args={[0.1, 2.0, 0.1]} />
          </mesh>
        ))}
        <Board
          at={[-12.2, DECK + 1.45, P.backZ - 0.36]}
          size={[2.4, 1.2]}
          turn={Math.PI}
          map={signs.map}
          materials={m}
        />
      </group>
      {/* The ticket machine. */}
      <group position={[-36.2, DECK, P.backZ - 0.45]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.85, 0]} material={m.tramLower} castShadow>
          <boxGeometry args={[0.7, 1.7, 0.45]} />
        </mesh>
        <mesh position={[0, 1.78, 0.06]} material={m.tramLower}>
          <boxGeometry args={[0.76, 0.16, 0.6]} />
        </mesh>
        <mesh position={[0, 1.25, 0.231]}>
          <planeGeometry args={[0.46, 0.56]} />
          <meshStandardMaterial
            map={signs.ticket}
            emissiveMap={signs.ticket}
            emissive="#ffffff"
            emissiveIntensity={night ? 0.9 : 0.35}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, 0.72, 0.235]} material={m.steelDark}>
          <boxGeometry args={[0.36, 0.08, 0.04]} />
        </mesh>
      </group>
      {/* Card validators at the ramp: posts with a lit reader. */}
      {[P.toX - 1.6, P.toX - 2.8].map((x) => (
        <group key={x} position={[x, DECK, P.backZ - 1.6]}>
          <mesh position={[0, 0.55, 0]} material={m.galvanised} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 1.1, 10]} />
          </mesh>
          <mesh position={[0, 1.18, 0]} material={m.tramLower} castShadow>
            <boxGeometry args={[0.24, 0.3, 0.16]} />
          </mesh>
          <mesh position={[-0.13, 1.2, 0]} rotation={[0, -Math.PI / 2, 0]} material={m.lampGreen}>
            <planeGeometry args={[0.12, 0.12]} />
          </mesh>
        </group>
      ))}
      {/* Bins. */}
      {[POST_XS[0] ?? 0, POST_XS[3] ?? 0].map((x) => (
        <group key={x} position={[x + 1.2, DECK, P.backZ - 0.45]}>
          <mesh position={[0, 0.45, 0]} material={m.bin} castShadow>
            <cylinderGeometry args={[0.26, 0.23, 0.9, 16]} />
          </mesh>
          <mesh position={[0, 0.92, 0]} material={m.steelDark}>
            <cylinderGeometry args={[0.28, 0.28, 0.06, 16]} />
          </mesh>
        </group>
      ))}
      {/* Stop markers for each direction: a pole with a plum plate. */}
      {([1, -1] as const).map((heading) => (
        <group
          key={heading}
          position={[coastStopX(heading) + heading * 0.6, DECK, TACTILE[1] + 0.35]}
        >
          <mesh position={[0, 0.7, 0]} material={m.galvanised}>
            <cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />
          </mesh>
          <mesh position={[0, 1.4, 0]} material={m.tramLower}>
            <boxGeometry args={[0.04, 0.3, 0.3]} />
          </mesh>
          <mesh position={[0, 1.4, 0]} material={m.tramTrim}>
            <boxGeometry args={[0.045, 0.1, 0.1]} />
          </mesh>
        </group>
      ))}
      {/* "Do not cross the track" at the platform's far end. */}
      <group position={[P.fromX + 0.3, DECK, P.edgeZ + 0.9]}>
        <mesh position={[0, 0.7, 0]} material={m.galvanised}>
          <cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />
        </mesh>
        <Board
          at={[0, 1.45, 0.03]}
          size={[0.4, 0.6]}
          turn={Math.PI / 2}
          map={signs.noCross}
          materials={m}
        />
      </group>
    </group>
  );
}
