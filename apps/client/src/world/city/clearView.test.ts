/**
 * What hangs over Market Row, seen from everywhere a player arrives or
 * crosses, through a phone held upright. Two adverts strung over the road
 * covered the top half of the picture from the crossing until 22 December.
 */

import { PerspectiveCamera, Vector3, Vector4 } from 'three';
import { describe, expect, it } from 'vitest';
import { ROW_ARRIVAL } from '@roomate/content';
import { MARKET_ROW_BANNERS, MARKET_ROW_TOWER_SIGNS } from '../marketRow.ts';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { districtRoads } from '../road/districtRoads.ts';
import { pedCrossings } from '../road/pedCrossings.ts';
import type { BannerFace } from './bannerPlan.ts';

/** The most of the picture one sign may take. */
const MOST = 1 / 8;
/** Nothing hangs over the road nearer than this to a stand, metres. */
const CLEAR_M = 25;
/** The two cameras he is seen through out of doors: as it was, and with the horizon in it. */
const LENSES = [
  { fov: 55, pitch: 13, distance: 4.6, aim: 0.75 },
  { fov: 70, pitch: 10.3, distance: 4.73, aim: 1.13 },
] as const;
const PHONE = 390 / 844;

const roads = districtRoads(MARKET_ROW_LAYOUT);
const stands = [
  { id: 'arrival', x: ROW_ARRIVAL.x, z: ROW_ARRIVAL.z },
  ...pedCrossings(roads).flatMap(({ id, a, b }) => [
    { id: `${id}:a`, ...a },
    { id: `${id}:b`, ...b },
    { id: `${id}:middle`, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 },
  ]),
];
const signs = [...MARKET_ROW_BANNERS.faces, ...MARKET_ROW_TOWER_SIGNS.faces];

function cornersOf(face: BannerFace): Vector3[] {
  const [rx, rz] = [Math.cos(face.rotationY), -Math.sin(face.rotationY)];
  return [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ].map(
    ([a = 0, b = 0]) =>
      new Vector3(
        face.x + rx * a * face.width,
        face.y + b * face.height,
        face.z + rz * a * face.width,
      ),
  );
}

/** The share of the picture a flat shape covers, cut off at the picture's edges. */
function shareOf(corners: readonly Vector3[], camera: PerspectiveCamera): number {
  let shape = corners.map((corner) =>
    new Vector4(corner.x, corner.y, corner.z, 1)
      .applyMatrix4(camera.matrixWorldInverse)
      .applyMatrix4(camera.projectionMatrix),
  );
  const inside: readonly ((p: Vector4) => number)[] = [
    (p) => p.w - 0.01,
    (p) => p.w - p.x,
    (p) => p.w + p.x,
    (p) => p.w - p.y,
    (p) => p.w + p.y,
  ];
  for (const room of inside) {
    shape = shape.flatMap((p, i) => {
      const q = shape[(i + 1) % shape.length] ?? p;
      const [a, b] = [room(p), room(q)];
      const cut = a > 0 !== b > 0 ? [p.clone().lerp(q, a / (a - b))] : [];
      return a > 0 ? [p, ...cut] : cut;
    });
  }
  let area = 0;
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length] ?? p;
    area += (p.x / p.w) * (q.y / q.w) - (q.x / q.w) * (p.y / p.w);
  });
  /* The picture is two by two in these units. */
  return Math.abs(area) / 2 / 4;
}

describe('the view down Market Row', () => {
  it('has somewhere to stand on every street, and signs to look at', () => {
    expect(stands.length).toBeGreaterThan(40);
    expect(signs.length).toBeGreaterThan(40);
  });

  it('has nothing hung over the road near anywhere he arrives or crosses', () => {
    const over = signs.filter((face) =>
      roads.segments.some((road) => {
        const [a, b] = [road.centre[0], road.centre.at(-1)];
        if (a === undefined || b === undefined) return false;
        const long = Math.hypot(b.x - a.x, b.z - a.z);
        const [tx, tz] = [(b.x - a.x) / long, (b.z - a.z) / long];
        const s = (face.x - a.x) * tx + (face.z - a.z) * tz;
        const off = Math.abs((face.x - a.x) * tz - (face.z - a.z) * tx);
        /* A lamp's own pair reaches half a metre past the kerb; more than that is over the traffic. */
        return s > 0 && s < long && off < road.halfWidth - 0.6;
      }),
    );
    const near = over.filter((face) =>
      stands.some((stand) => Math.hypot(stand.x - face.x, stand.z - face.z) < CLEAR_M),
    );
    expect(near.map((face) => `${face.art} at ${face.x.toFixed(0)}, ${face.z.toFixed(0)}`)).toEqual(
      [],
    );
  });

  it('gives no single sign more than an eighth of an upright phone, whichever way he looks', () => {
    const camera = new PerspectiveCamera();
    const big = new Map<string, number>();
    const shapes = signs.map((face) => ({ face, corners: cornersOf(face) }));
    for (const lens of LENSES) {
      const pitch = (lens.pitch * Math.PI) / 180;
      camera.fov = lens.fov;
      camera.aspect = PHONE;
      camera.updateProjectionMatrix();
      for (const stand of stands) {
        const close = shapes.filter(
          ({ face }) => Math.hypot(face.x - stand.x, face.z - stand.z) < 60,
        );
        for (let turn = 0; turn < 24; turn += 1) {
          const yaw = (turn / 24) * Math.PI * 2;
          const back = lens.distance * Math.cos(pitch);
          camera.position.set(
            stand.x - Math.sin(yaw) * back,
            lens.aim + lens.distance * Math.sin(pitch),
            stand.z - Math.cos(yaw) * back,
          );
          camera.lookAt(stand.x, lens.aim, stand.z);
          camera.updateMatrixWorld();
          for (const { face, corners } of close) {
            const share = shareOf(corners, camera);
            const id = `${face.format} ${face.art} at ${face.x.toFixed(0)}, ${face.z.toFixed(0)}`;
            if (share > MOST) big.set(id, Math.max(share, big.get(id) ?? 0));
          }
        }
      }
    }
    expect([...big].map(([id, share]) => `${id}: ${(share * 100).toFixed(0)}%`)).toEqual([]);
  });
});
