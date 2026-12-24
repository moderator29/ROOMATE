/**
 * A two-wheeler from his own eyes: the bars (`riderBars.ts`) with his paws on
 * the grips, turning with the front wheel. Drawn only while the lens is in,
 * when the bike outside is not (`HeroVehicles`).
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import {
  DRIVER_PAWS,
  HERO_CAR,
  RIDER_SEAT,
  type CharacterId,
  type VehicleKindId,
} from '@roomate/content';
import { insideHisEyes } from '../../../scene/camera/eyeLens.ts';
import { atWheel, eyeOf, insideTheCar } from '../../../scene/camera/driveLens.ts';
import { useProfile } from '../../../state/profile.ts';
import type { DrawnVehicle } from '../../vehicle/drawn.ts';
import { worldOf } from '../seat.ts';
import { glowFrom, glowOut } from './cabinGlow.ts';
import { buildRiderBars } from './riderBars.ts';
import { pawOnBar, poseOnBars } from './pawPose.ts';
import { useDrawnPaws } from './DriverPaws.tsx';

/** His paws, on the grips as soon as he is up. */
function RiderPaws({
  characterId,
}: {
  readonly characterId: CharacterId;
}): React.JSX.Element | null {
  const drawn = useDrawnPaws(characterId, pawOnBar);
  const up = useRef(0);
  useFrame((_, delta) => {
    if (drawn === null) return;
    const step = (delta * 1000) / DRIVER_PAWS.riseMs;
    up.current = Math.min(1, Math.max(0, up.current + (atWheel.stage === 'out' ? -step : step)));
    drawn.mesh.visible = up.current > 0 && insideHisEyes();
    if (!drawn.mesh.visible) return;
    const eased = up.current * up.current * (3 - 2 * up.current);
    poseOnBars(drawn.paws, drawn.rest, eased, drawn.joints);
    drawn.mesh.updateMatrixWorld(true);
  });
  return drawn === null ? null : <primitive object={drawn.mesh} />;
}

export interface RiderSeatProps {
  readonly kindId: VehicleKindId;
  readonly colour: string;
  readonly drivenRef: { readonly current: DrawnVehicle | null };
}

export function RiderSeat({ kindId, colour, drivenRef }: RiderSeatProps): React.JSX.Element {
  const place = useRef<Group>(null);
  const turning = useRef<Group>(null);
  const who = useProfile((s) => s.characterId);
  const bars = useMemo(() => buildRiderBars(kindId, colour), [kindId, colour]);
  useEffect(
    () => () => {
      bars.dispose();
    },
    [bars],
  );
  useEffect(() => {
    atWheel.cabin = true;
    return () => {
      atWheel.cabin = false;
      glowOut();
    };
  }, []);
  useFrame((_, delta) => {
    const pose = drivenRef.current;
    const group = place.current;
    if (group === null) return;
    group.visible = pose !== null && insideTheCar();
    if (pose === null) return;
    const [x, y, z] = eyeOf(kindId);
    const at = worldOf({ x, y, z }, pose);
    group.position.set(at.x, at.y, at.z);
    group.rotation.y = pose.facing;
    if (turning.current !== null) {
      turning.current.rotation.y = (pose.steer ?? 0) * RIDER_SEAT.bars.turnShare;
    }
    bars.show(pose.speedMps ?? 0, delta);
    /* The dial's light on his paws; his lamp is lit by the hour. */
    glowFrom(bars.root, group.visible ? (pose.lamps?.head ?? 0) : 0);
  });
  return (
    <group ref={place} visible={false}>
      <group scale={HERO_CAR.fit}>
        <group ref={turning} position={RIDER_SEAT.bars.at}>
          <primitive object={bars.root} />
          <Suspense fallback={null}>
            <RiderPaws characterId={who} />
          </Suspense>
        </group>
      </group>
    </group>
  );
}
