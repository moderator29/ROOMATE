/**
 * The player's own bicycle, parked or ridden: the street's city bike, at a
 * raccoon's size, with the cranks turning under his feet.
 *
 * The fleet's bicycle is built for a grown-up and has pedals that never
 * move. This is the one the raccoons on the cycle lanes ride
 * (`transit/bicycles.ts`), so the player's is as good as theirs.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { RIDER, vehicleKind } from '@roomate/content';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import {
  BIKE_POINTS,
  buildBikeKit,
  steerPivot,
  steerTurn,
  type BikeKit,
  type BikeShape,
} from '../transit/bicycles.ts';
import { BICYCLE_BACK_M } from '../transit/riderPose.ts';

const AXLE = new Vector3(1, 0, 0);
const ONE = new Vector3(1, 1, 1);
const at = new Vector3();
const size = new Vector3();
const turn = new Quaternion();
const steer = new Matrix4();
const matrix = new Matrix4();
const back = new Matrix4();

interface Parts {
  readonly root: Group;
  readonly tilt: Group;
  readonly frame: InstancedMesh;
  readonly front: InstancedMesh;
  readonly wheels: InstancedMesh;
  readonly cranks: InstancedMesh;
}

function assemble(kit: BikeKit, colour: string): Parts {
  const shape = kit.shapes.city;
  const root = new Group();
  const tilt = new Group();
  const paint = new Color(colour);
  const metal = new Color('#c4c8cc');
  const part = (geometry: BikeShape['frame'], count: number, tint: Color): InstancedMesh => {
    const mesh = new InstancedMesh(geometry, kit.material, count);
    for (let i = 0; i < count; i += 1) {
      mesh.setMatrixAt(i, matrix.identity());
      mesh.setColorAt(i, tint);
    }
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    tilt.add(mesh);
    return mesh;
  };
  const parts: Parts = {
    root,
    tilt,
    frame: part(shape.frame, 1, paint),
    front: part(shape.front, 1, paint),
    wheels: part(kit.wheel, 2, metal),
    cranks: part(kit.cranks, 1, metal),
  };
  tilt.scale.setScalar(RIDER.bicycleLegM);
  tilt.position.z = BICYCLE_BACK_M;
  root.name = 'player-bicycle';
  root.add(tilt);
  return parts;
}

function pose(parts: Parts, shape: BikeShape, vehicle: DrawnVehicle, standing: boolean): void {
  parts.root.position.set(vehicle.x, 0, vehicle.z);
  parts.root.rotation.y = vehicle.facing;
  parts.tilt.rotation.z = -(standing ? RIDER.kickstandRad : (vehicle.roll ?? 0));

  const pivot = steerPivot(at);
  back.makeTranslation(-pivot.x, -pivot.y, -pivot.z);
  steer
    .makeRotationFromQuaternion(steerTurn(vehicle.steer ?? 0, turn))
    .premultiply(matrix.makeTranslation(pivot.x, pivot.y, pivot.z))
    .multiply(back);
  parts.front.setMatrixAt(0, steer);
  parts.front.instanceMatrix.needsUpdate = true;

  const rolledM = (vehicle.spin ?? 0) * vehicleKind(vehicle.kindId).wheelRadius;
  [shape.rear, shape.wheel].forEach((wheel, i) => {
    turn.setFromAxisAngle(AXLE, rolledM / (wheel.radius * RIDER.bicycleLegM));
    matrix.compose(
      at.set(wheel.at[0], wheel.at[1], wheel.at[2]),
      turn,
      size.set(wheel.width, wheel.radius, wheel.radius),
    );
    if (i === 1) matrix.premultiply(steer);
    parts.wheels.setMatrixAt(i, matrix);
  });
  parts.wheels.instanceMatrix.needsUpdate = true;

  const [bx, by, bz] = BIKE_POINTS.bb;
  turn.setFromAxisAngle(AXLE, vehicle.crank ?? RIDER.readyCrankRad);
  parts.cranks.setMatrixAt(0, matrix.compose(at.set(bx, by, bz), turn, ONE));
  parts.cranks.instanceMatrix.needsUpdate = true;
}

export interface PlayerBikeProps {
  /** The player's bicycles standing at the kerb. */
  readonly parked: readonly DrawnVehicle[];
  /** The colour of the one being ridden, or null. */
  readonly riding: string | null;
  readonly drivenRef: { readonly current: DrawnVehicle | null };
}

export function PlayerBikes({ parked, riding, drivenRef }: PlayerBikeProps): React.JSX.Element {
  const kit = useMemo(() => buildBikeKit(), []);
  useEffect(() => () => kit.dispose(), [kit]);
  const standing = useMemo(
    () =>
      parked.map((vehicle) => {
        const parts = assemble(kit, vehicle.colour);
        pose(parts, kit.shapes.city, vehicle, true);
        return parts;
      }),
    [kit, parked],
  );
  const ridden = useMemo(() => (riding === null ? null : assemble(kit, riding)), [kit, riding]);
  const shown = useRef(ridden);
  shown.current = ridden;
  useFrame(() => {
    const parts = shown.current;
    if (parts === null) return;
    const vehicle = drivenRef.current;
    parts.root.visible = vehicle !== null;
    if (vehicle !== null) pose(parts, kit.shapes.city, vehicle, false);
  });
  return (
    <group name="player-bicycles">
      {standing.map((parts) => (
        <primitive key={parts.root.uuid} object={parts.root} />
      ))}
      {ridden === null ? null : <primitive object={ridden.root} />}
    </group>
  );
}
