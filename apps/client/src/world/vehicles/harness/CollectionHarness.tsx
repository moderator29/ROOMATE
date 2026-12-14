/**
 * One collection model in a studio, for looking at it properly.
 *
 * A developer tool, not the player's showroom (that is Lane 25's, built on
 * the same `buildVehicle`). The founder's directive asks that every vehicle
 * be inspected from the front, the rear, both sides, the top and inside,
 * and close up; those are the views here, and
 * `tests/e2e/lane30-collection-shots.spec.ts` photographs them.
 *
 * `/collection.html?model=halcyra-solace&view=quarter&paint=%231d2a3a&tier=hero`
 * `/collection.html?at=showroom` is the whole collection on one floor.
 */

import { useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import {
  COLLECTION_MODELS,
  LIGHTING,
  collectionModel,
  type CollectionModel,
} from '@roomate/content';
import { createGradientEnvironment } from '../../../scene/lighting/gradientEnvironment.ts';
import { measureVehicle, setVehicleEnvironment, type VehicleTier } from '../build/tree.ts';
import { buildVehicle, poseVehicle } from '../vehicle.ts';

const VIEWS = [
  'quarter',
  'front',
  'rear',
  'left',
  'right',
  'rear-quarter',
  'top',
  'interior',
  'wheel',
  'lamp',
  'tail',
  'glass',
] as const;
type View = (typeof VIEWS)[number];

function isView(value: string | null): value is View {
  return VIEWS.some((view) => view === value);
}

interface Shot {
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
  readonly fov: number;
}

/** Where to stand, from the model's own size, so every model is framed alike. */
function shotOf(model: CollectionModel, view: View): Shot {
  const { length, width, height } = model.size;
  const span = Math.max(length, height * 2.2);
  const mid: readonly [number, number, number] = [0, height * 0.45, 0];
  const front = model.wheelbase / 2;
  const r = model.wheelRadius.front;
  const side = model.form === 'car' ? model.track / 2 : 0;
  const seat = model.anchors.seatDriver;
  switch (view) {
    case 'front':
      return { from: [span * 0.12, height * 0.55, span * 1.25], to: mid, fov: 32 };
    case 'rear':
      return { from: [-span * 0.12, height * 0.6, -span * 1.25], to: mid, fov: 32 };
    case 'left':
      return { from: [span * 1.75, height * 0.5, 0], to: mid, fov: 30 };
    case 'right':
      return { from: [-span * 1.75, height * 0.5, 0], to: mid, fov: 30 };
    case 'rear-quarter':
      return { from: [span * 0.95, height * 0.85, -span * 1.15], to: mid, fov: 32 };
    case 'top':
      return { from: [0.01, span * 1.6, 0.02], to: [0, 0, 0], fov: 32 };
    case 'interior':
      return model.form === 'car'
        ? {
            from: [seat.x + width * 0.95, seat.y + 0.62, seat.z + 0.55],
            to: [0, seat.y + 0.2, seat.z + 0.25],
            fov: 40,
          }
        : {
            from: [0.5, seat.y + 0.55, seat.z - 0.75],
            to: [0, seat.y + 0.05, front * 0.5],
            fov: 42,
          };
    case 'wheel':
      return { from: [side + r * 3.4, r * 1.25, front + r * 1.9], to: [side, r, front], fov: 30 };
    case 'lamp':
      return {
        from: [width * 0.75, height * 0.6, length / 2 + span * 0.32],
        to: [0.1, height * 0.5, length / 2 - 0.1],
        fov: 34,
      };
    case 'tail':
      return {
        from: [width * 0.8, height * 0.7, -length / 2 - span * 0.32],
        to: [0, height * 0.55, -length / 2 + 0.1],
        fov: 34,
      };
    case 'glass':
      return {
        from: [width * 1.15, height * 1.05, front * 0.9],
        to: [0, height * 0.78, -0.1],
        fov: 34,
      };
    case 'quarter':
      return { from: [span * 0.95, height * 0.85, span * 1.15], to: mid, fov: 32 };
  }
}

function Studio(): null {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    /* A dark room with one long soft light overhead, as a car studio has:
       the paint shows a horizon line and the glass shows the lamp. */
    const room = createGradientEnvironment(gl, {
      key: 'vehicles-studio',
      width: 128,
      height: 64,
      top: '#e9eef4',
      horizon: '#565c66',
      bottom: '#15171b',
      lobe: { colour: '#ffffff', direction: [0.25, 0.9, 0.3], tightness: 10, gain: 2.4 },
    });
    setVehicleEnvironment(room, 1.15);
  }, [gl]);
  return null;
}

function Showpiece({
  model,
  tier,
  paint,
  steer,
  parked,
}: {
  readonly model: CollectionModel;
  readonly tier: VehicleTier;
  readonly paint: string | undefined;
  readonly steer: number;
  readonly parked: boolean;
}): React.JSX.Element {
  const vehicle = useMemo(
    () => buildVehicle(model.id, paint === undefined ? { tier } : { tier, paint }),
    [model, tier, paint],
  );
  useEffect(() => {
    poseVehicle(vehicle, { rolledM: 0.31, steer, lean: 0, parked, braking: false });
    const cost = measureVehicle(vehicle);
    document.body.dataset['triangles'] = String(cost.triangles);
    document.body.dataset['drawCalls'] = String(cost.drawCalls);
  }, [vehicle, steer, parked]);
  return <primitive object={vehicle.root} />;
}

/**
 * Every model in the collection on one floor, at the hero tier.
 *
 * `?at=showroom`: the scene Lane 23's budget probe measures against the
 * showroom's ceiling (60 draw calls, 160,000 triangles, 96 MB). It grows
 * with the collection, which is the point of probing it.
 */
function Lineup(): React.JSX.Element {
  const vehicles = useMemo(
    () =>
      COLLECTION_MODELS.map((model, index) => {
        const vehicle = buildVehicle(model.id, { tier: 'hero' });
        vehicle.root.position.set((index - (COLLECTION_MODELS.length - 1) / 2) * 3.1, 0, 0);
        vehicle.root.rotation.y = 0.5;
        poseVehicle(vehicle, { rolledM: 0.2, steer: -0.2, lean: 0, parked: true, braking: false });
        return vehicle;
      }),
    [],
  );
  useEffect(() => {
    let triangles = 0;
    let drawCalls = 0;
    for (const vehicle of vehicles) {
      const cost = measureVehicle(vehicle);
      triangles += cost.triangles;
      drawCalls += cost.drawCalls;
    }
    document.body.dataset['triangles'] = String(triangles);
    document.body.dataset['drawCalls'] = String(drawCalls);
  }, [vehicles]);
  return (
    <>
      {vehicles.map((vehicle) => (
        <primitive key={vehicle.model.id} object={vehicle.root} />
      ))}
    </>
  );
}

export function CollectionHarness(): React.JSX.Element {
  const query = new URLSearchParams(window.location.search);
  const showroom = query.get('at') === 'showroom';
  const model = collectionModel(query.get('model') ?? '') ?? COLLECTION_MODELS[0];
  const asked = query.get('view');
  const view: View = isView(asked) ? asked : 'quarter';
  const tier: VehicleTier = query.get('tier') === 'near' ? 'near' : 'hero';
  const paint = query.get('paint') ?? undefined;
  const steer = Number(
    query.get('steer') ?? (view === 'quarter' || view === 'wheel' ? '-0.28' : '0'),
  );
  const parked = query.get('ridden') !== '1';
  if (model === undefined) return <p>No models.</p>;
  const shot: Shot = showroom
    ? { from: [0.6, 2.3, 9.4], to: [0, 0.6, 0], fov: 34 }
    : shotOf(model, view);
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{
        antialias: true,
        toneMapping: NeutralToneMapping,
        toneMappingExposure: LIGHTING.exposure,
      }}
      camera={{ fov: shot.fov, near: 0.05, far: 80, position: [...shot.from] }}
      onCreated={({ camera }) => {
        camera.lookAt(...shot.to);
      }}
      data-testid="collection-harness"
      data-model={showroom ? 'showroom' : model.id}
    >
      <color attach="background" args={['#14161a']} />
      <Studio />
      <hemisphereLight args={['#dfe7f2', '#1b1d22', 0.9]} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} />
      <directionalLight position={[-6, 4, -4]} intensity={0.7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[14, 48]} />
        <meshStandardMaterial color="#1b1d22" roughness={0.55} metalness={0.1} />
      </mesh>
      {showroom ? (
        <Lineup />
      ) : (
        <Showpiece model={model} tier={tier} paint={paint} steer={steer} parked={parked} />
      )}
    </Canvas>
  );
}
