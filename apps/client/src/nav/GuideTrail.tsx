/**
 * The way, on the ground itself: his own paw prints down the pavement ahead
 * of him, or chevrons down the lane at the wheel, and a pin over the end.
 *
 * Mounted inside the street's canvas as `<GuideTrail />`. It asks for nothing:
 * the way comes from the guide's store. Two draw calls while a way is being
 * followed and none when there is none.
 *
 * Each print belongs to a spot on the route and stays there. Walking towards
 * them does not push them along: he comes up to a print and it has gone.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CanvasTexture,
  Color,
  DoubleSide,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  type Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { GUIDE_TRAIL, GUIDE_WALK, KERB } from '@roomate/content';
import { squareAt, type GuidePoint, type GuideRoute } from '@roomate/sim';
import { MAP_DAY } from '../map/draw/colours.ts';
import { drawPin, drawPrint } from './marks.ts';
import { guidePlan } from './areas.ts';
import { guideNow, useGuide } from './guideStore.ts';

interface Print {
  readonly along: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
}

/** The ground under a point: the road, or the pavement a kerb above it. */
export function groundUnder(area: string, at: GuidePoint): number {
  const ground = guidePlan(area)?.walk.ground;
  if (ground === undefined) return 0;
  const cost = ground.cost[squareAt(ground, at)] ?? 0;
  const onRoad =
    cost >= GUIDE_WALK.cost.carriageway ||
    Math.abs(cost - GUIDE_WALK.cost.crossing) < 1e-3 ||
    Math.abs(cost - GUIDE_WALK.cost.crossing - GUIDE_WALK.elbowCost) < 1e-3;
  return onRoad ? 0 : KERB.height;
}

/** Every print of a route, start to end, at an even stride. */
export function printsOf(route: GuideRoute): readonly Print[] {
  const feel = GUIDE_TRAIL[route.kind];
  const prints: Print[] = [];
  let walked = 0;
  let due = feel.startM;
  for (let k = 1; k < route.points.length; k += 1) {
    const a = route.points[k - 1];
    const b = route.points[k];
    if (a === undefined || b === undefined) continue;
    const span = Math.hypot(b.x - a.x, b.z - a.z);
    if (span === 0) continue;
    const dir = { x: (b.x - a.x) / span, z: (b.z - a.z) / span };
    for (; due <= walked + span; due += feel.everyM) {
      const side = prints.length % 2 === 0 ? feel.sideM : -feel.sideM;
      const at = {
        x: a.x + dir.x * (due - walked) - dir.z * side,
        z: a.z + dir.z * (due - walked) + dir.x * side,
      };
      const y = route.kind === 'drive' ? 0 : groundUnder(route.area, at);
      prints.push({
        along: due,
        ...at,
        y: y + GUIDE_TRAIL.liftM,
        facing: Math.atan2(dir.x, dir.z) + Math.PI,
      });
    }
    walked += span;
  }
  return prints;
}

const smooth = (t: number): number => {
  const held = Math.min(1, Math.max(0, t));
  return held * held * (3 - 2 * held);
};

/** How much of the marker is drawn at this distance from the lens: none right in front of it. */
export function pinShown(metres: number): number {
  const { goneM, wholeM } = GUIDE_TRAIL.pin;
  return smooth((metres - goneM) / (wholeM - goneM));
}

function painted(size: number, draw: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function GuideTrail(): React.JSX.Element | null {
  const route = useGuide((s) => s.route);
  const status = useGuide((s) => s.status);
  if (route === null || status !== 'guiding') return null;
  return <Trail route={route} />;
}

function Trail({ route }: { readonly route: GuideRoute }): React.JSX.Element {
  const mesh = useRef<InstancedMesh>(null);
  const pin = useRef<Sprite>(null);
  const prints = useMemo(() => printsOf(route), [route]);
  const kind = route.kind;

  const made = useMemo(() => {
    const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const print = new MeshBasicMaterial({
      map: painted(256, (ctx) => {
        drawPrint(ctx, 256, kind, MAP_DAY.route);
      }),
      color: new Color('#ffffff'),
      transparent: true,
      opacity: GUIDE_TRAIL.opacity,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
    });
    const marker = new SpriteMaterial({
      map: painted(128, (ctx) => {
        drawPin(ctx, 64, 118, 100, MAP_DAY.pin);
      }),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    return { plane, print, marker };
  }, [kind]);

  useEffect(
    () => () => {
      made.plane.dispose();
      made.print.map?.dispose();
      made.print.dispose();
      made.marker.map?.dispose();
      made.marker.dispose();
    },
    [made],
  );

  const work = useMemo(
    () => ({
      matrix: new Matrix4(),
      turn: new Quaternion(),
      up: new Vector3(0, 1, 0),
      at: new Vector3(),
      size: new Vector3(),
      drawn: -1,
    }),
    [],
  );
  useEffect(() => {
    work.drawn = -1;
  }, [prints, work]);

  useFrame(({ clock, camera }) => {
    const sprite = pin.current;
    const end = route.points[route.points.length - 1];
    const { heightM, bobM, bobSeconds } = GUIDE_TRAIL.pin;
    if (sprite !== null && end !== undefined) {
      const bob = Math.sin((clock.elapsedTime / bobSeconds) * Math.PI * 2) * bobM;
      sprite.position.set(end.x, heightM + bob, end.z);
      made.marker.opacity = pinShown(camera.position.distanceTo(sprite.position));
      sprite.visible = made.marker.opacity > 0;
    }
    const ring = mesh.current;
    const along = guideNow.following?.along ?? 0;
    if (ring === null || Math.abs(along - work.drawn) < 0.04) return;
    work.drawn = along;
    const feel = GUIDE_TRAIL[kind];
    const ease = GUIDE_TRAIL.easeM[kind];
    let count = 0;
    for (const print of prints) {
      const ahead = print.along - along;
      if (ahead < feel.startM * 0.5) continue;
      if (ahead > feel.aheadM || count >= GUIDE_TRAIL.most) break;
      const grown =
        smooth((ahead - feel.startM * 0.5) / (ease * 0.2)) * smooth((feel.aheadM - ahead) / ease);
      if (grown <= 0.02) continue;
      work.turn.setFromAxisAngle(work.up, print.facing);
      work.at.set(print.x, print.y, print.z);
      work.size.setScalar(feel.sizeM * grown);
      ring.setMatrixAt(count, work.matrix.compose(work.at, work.turn, work.size));
      count += 1;
    }
    ring.count = count;
    ring.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="guide-trail">
      <instancedMesh
        ref={mesh}
        args={[made.plane, made.print, GUIDE_TRAIL.most]}
        frustumCulled={false}
        renderOrder={2}
      />
      <sprite
        ref={pin}
        material={made.marker}
        scale={[GUIDE_TRAIL.pin.sizeM, GUIDE_TRAIL.pin.sizeM, 1]}
        renderOrder={3}
      />
    </group>
  );
}
