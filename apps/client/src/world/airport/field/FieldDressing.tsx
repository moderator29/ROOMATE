/**
 * What breaks up the airfield's grass so it reads as a kept airport, not a
 * field: mown stripes across the infields, a perimeter service road with
 * its fence, a maintenance base of hangars on their own apron, the fuel
 * farm, and belts of trees along the boundary.
 */

import { useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, DoubleSide } from 'three';
import { AIRFIELD } from '@roomate/content';
import { palm } from '../buildings/Landside.tsx';
import { Structure } from '../buildings/structure.ts';
import { StructureMeshes } from '../buildings/StructureMeshes.tsx';

const R = AIRFIELD.runway;
const A = AIRFIELD.apron;

/** The airport's boundary: inside it everything is kept; the fence runs on it. */
export const BOUNDARY = { x0: -1750, x1: 1750, z0: -520, z1: 260 } as const;

/** A broadleaf tree: a trunk and a crown of three stacked, offset masses. */
function tree(s: Structure, x: number, z: number, h: number, seed: number): void {
  s.cylinder('bark', [x, -0.4, z], 0.18, 0.26, h * 0.45, 7);
  for (let i = 0; i < 3; i += 1) {
    const a = seed * 1.7 + i * 2.1;
    const r = h * (0.32 - i * 0.05);
    s.cylinder(
      'foliage',
      [x + Math.cos(a) * r * 0.3, h * (0.38 + i * 0.17), z + Math.sin(a) * r * 0.3],
      r * 0.7,
      r,
      h * 0.3,
      9,
    );
  }
}

/** Stripes of lighter mown grass across a patch, along x. */
function stripes(s: Structure, x0: number, x1: number, z0: number, z1: number): void {
  for (let z = z0; z < z1 - 8; z += 24)
    s.box('mown', [(x0 + x1) / 2, -0.38, z + 6], [x1 - x0, 0.03, 12]);
}

/** The landside's verges either side of the road and the rail. */
function buildVerges(): Structure {
  const s = new Structure();
  stripes(s, 560, BOUNDARY.x1 - 40, 90, BOUNDARY.z1);
  stripes(s, BOUNDARY.x0 + 40, -440, 30, BOUNDARY.z1);
  return s;
}

function buildDressing(): Structure {
  const s = new Structure();
  /* The infields: between the runway and the outer taxiway, and beyond the runway. */
  stripes(s, R.fromX, R.toX, R.z + R.width / 2 + 20, AIRFIELD.outerZ - 20);
  stripes(s, R.fromX, R.toX, BOUNDARY.z0 + 30, R.z - R.width / 2 - 20);
  stripes(s, A.toX + 60, BOUNDARY.x1 - 40, AIRFIELD.outerZ + 30, BOUNDARY.z1 - 40);

  /* The perimeter service road just inside the fence, and the fence. */
  const { x0, x1, z0, z1 } = BOUNDARY;
  const road = (ax: number, az: number, bx: number, bz: number): void => {
    s.beam('road', [ax, az], [bx, bz], 7, -0.38, 0.32);
    s.beam('dark', [ax, az], [bx, bz], 0.25, -0.05, 2.4);
  };
  road(x0, z0, x1, z0);
  road(x0, z0, x0, z1);
  road(x1, z0, x1, z1);
  for (const [ax, az, bx, bz] of [
    [x0, z0 - 6, x1, z0 - 6],
    [x0 - 6, z0, x0 - 6, z1],
    [x1 + 6, z0, x1 + 6, z1],
  ] as const) {
    const len = Math.hypot(bx - ax, bz - az);
    for (let d = 0; d <= len; d += 6) {
      const t = d / len;
      s.cylinder('steel', [ax + (bx - ax) * t, -0.4, az + (bz - az) * t], 0.05, 0.05, 2.9, 5);
    }
  }

  /* The maintenance base west of the piers: hangars on their own apron, doors to the taxiway. */
  s.box('concrete', [-640, -0.1, -70], [380, 0.3, 160]);
  for (const [cx, w] of [
    [-760, 95],
    [-640, 110],
    [-525, 80],
  ] as const) {
    const d = 70;
    s.box('cladding', [cx, 8, -30], [w, 16, d]);
    s.vault('roof', cx - w / 2 - 1, cx + w / 2 + 1, -30 - d / 2 - 1, -30 + d / 2 + 1, 16, 7, 14);
    s.box('dark', [cx, 8.5, -30 - d / 2 - 0.1], [w - 8, 15, 0.3]);
    for (let x = cx - w / 2 + 6; x < cx + w / 2 - 4; x += 8) {
      s.box('steel', [x, 8.5, -30 - d / 2 - 0.3], [0.25, 15, 0.3]);
    }
    s.box('lit', [cx, 16.4, -30 - d / 2 - 0.3], [w * 0.4, 0.6, 0.1]);
  }

  /* The fuel farm: round tanks in a bund, south-east of the remote stands. */
  s.box('concrete', [980, -0.2, 40], [150, 1.2, 90]);
  for (let i = 0; i < 6; i += 1) {
    const x = 930 + (i % 3) * 48;
    const z = 20 + Math.floor(i / 3) * 42;
    s.cylinder('white', [x, 0.4, z], 15, 15, 12, 28);
    s.cylinder('steel', [x, 12.4, z], 13, 15.2, 1.4, 28);
  }

  return s;
}

/** Belts of trees along the boundary, gaps at the runway ends for the approach: those beyond the runway, or those behind the terminal. */
function buildBelts(beyondTheRunway: boolean): Structure {
  const { x0, x1, z0, z1 } = BOUNDARY;
  const s = new Structure();
  let seed = 5;
  const belt = (ax: number, az: number, bx: number, bz: number, every: number): void => {
    const len = Math.hypot(bx - ax, bz - az);
    for (let d = 0; d <= len; d += every) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const t = d / len;
      const jitter = (seed % 13) - 6;
      tree(
        s,
        ax + (bx - ax) * t + jitter,
        az + (bz - az) * t + ((seed >> 4) % 13) - 6,
        9 + (seed % 7),
        seed,
      );
    }
  };
  if (beyondTheRunway) {
    belt(x0 + 40, z0 - 30, -1600, z0 - 30, 16);
    belt(-1300, z0 - 30, 1300, z0 - 30, 16);
    belt(1600, z0 - 30, x1 - 40, z0 - 30, 16);
    return s;
  }
  belt(x0 - 30, -200, x0 - 30, z1, 18);
  belt(x1 + 30, -200, x1 + 30, z1, 18);
  belt(-420, 240, 600, 240, 14);
  /* Palms by the tower and along the landside's far edge. */
  for (let x = -380; x < 560; x += 46) palm(s, x, 205, 8 + ((x / 46) % 3), Math.abs(x) + 1);
  return s;
}

/** The belts are cut here, metres along the runway. */
const BELT_CUTS = [-1200, -700, -350, -100, 100, 350, 700, 1200] as const;

/** Low hills all round the horizon, hazed toward the sky, so the land ends in land. */
function hillsGeometry(): BufferGeometry {
  const steps = 160;
  const positions: number[] = [];
  const colours: number[] = [];
  const base = [0.6, 0.66, 0.6];
  const top = [0.72, 0.78, 0.82];
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const h =
      70 + 45 * Math.sin(a * 3 + 1.3) + 28 * Math.sin(a * 7 + 0.4) + 14 * Math.sin(a * 17 + 2.2);
    const r = 3600 + 120 * Math.sin(a * 5);
    const x = 300 + Math.cos(a) * r;
    const z = -250 + Math.sin(a) * r;
    positions.push(x, -2, z, x, h, z);
    colours.push(...base, ...top);
  }
  const index: number[] = [];
  for (let i = 0; i < steps; i += 1) {
    const o = i * 2;
    index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new Float32BufferAttribute(colours, 3));
  g.setIndex(index);
  return g;
}

/** The land's edge, seen from either side of the terminal. */
export function Hills(): React.JSX.Element {
  const hills = useMemo(
    () => ({
      geometry: hillsGeometry(),
      material: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: true }),
    }),
    [],
  );
  useEffect(
    () => () => {
      hills.geometry.dispose();
      hills.material.dispose();
    },
    [hills],
  );
  return <mesh geometry={hills.geometry} material={hills.material} name="airport-horizon-hills" />;
}

/** What stands on the field, seen through the glass to the apron. */
export function FieldDressing(): React.JSX.Element {
  const parts = useMemo(() => buildDressing().build(), []);
  const belt = useMemo(() => buildBelts(true).build(), []);
  return (
    <>
      <StructureMeshes
        parts={parts}
        name="airport-field-dressing"
        shadows="none"
        cuts={BELT_CUTS}
      />
      <StructureMeshes parts={belt} name="airport-trees-north" shadows="none" cuts={BELT_CUTS} />
    </>
  );
}

/** The trees and verges behind the road, seen from the doors. */
export function LandsideDressing(): React.JSX.Element {
  const verges = useMemo(() => buildVerges().build(), []);
  const belt = useMemo(() => buildBelts(false).build(), []);
  return (
    <>
      <StructureMeshes parts={verges} name="airport-verges" shadows="none" />
      <StructureMeshes parts={belt} name="airport-trees-south" shadows="none" cuts={BELT_CUTS} />
    </>
  );
}
