/**
 * The one thing alive on a bay (`GOODS_BAY_LIFE`), and only on a few bays.
 *
 * One small mesh in a material the shelf already uses. It moves only while
 * he is near, and keeps still for a player who has asked for less motion.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { type Group, Vector3 } from 'three';
import {
  GOODS_BAY,
  GOODS_BAY_LIFE,
  GOODS_BAYS,
  GOODS_PROPS,
  GOODS_TONE as T,
  type GoodsBayName,
  type GoodsId,
} from '@roomate/content';
import { useReducedMotion } from '../../../ui/useReducedMotion.ts';
import { bodiesHere, type BodyHere } from '../../bodiesHere.ts';
import { cameraView } from '../../cameraView.ts';
import { paintedMaterialFor } from '../materials.ts';
import { ball, box, composeMatrix, paintParts, type Part, placeParts } from '../shapes.tsx';
import { flat } from './form.ts';
import { ticketed } from './labels.ts';
import { flyAt, type Swinging, swingOn } from './shelfLife.ts';
import { layShelves } from './shelf.ts';

/** Metres from him within which anything moves, and within which a passer stirs the card. */
const AWAKE = 4.5;
const DRAUGHT = 1.1;

const CARD = { width: 0.15, height: 0.075, thread: 0.03 } as const;

const spot = new Vector3();

function cardParts(id: GoodsId): Part[] {
  const { width, height, thread } = CARD;
  return [
    box(T.brass, [0, -thread / 2, 0], [0.003, thread, 0.003]),
    box(T.paper, [0, -thread - height / 2, -0.002], [width, height, 0.002]),
    {
      shape: { form: 'made', geometry: ticketed(id, flat(width, height, [0, 0, 0])) },
      colour: T.white,
      surface: 'goods-print',
      at: [0, -thread - height / 2, 0],
    },
  ];
}

const flyParts = (): Part[] => [
  ball(T.black, [0, 0.005, 0], 0.0055, { scale: [0.8, 0.8, 1.3] }),
  box(T.stone, [-0.004, 0.009, -0.004], [0.004, 0.0008, 0.011], { turn: [0, 0.5, 0] }),
  box(T.stone, [0.004, 0.009, -0.004], [0.004, 0.0008, 0.011], { turn: [0, -0.5, 0] }),
];

interface ShelfLifeProps {
  readonly name: GoodsBayName;
  readonly at: readonly [number, number, number];
  readonly turn: number;
}

export function ShelfLife({ name, at, turn }: ShelfLifeProps): React.JSX.Element | null {
  const life = GOODS_BAY_LIFE[name];
  const still = useReducedMotion();
  const thing = useRef<Group>(null);
  const card = useRef<Swinging>({ angle: 0, speed: 0 });
  const seen = useRef(new WeakMap<BodyHere, readonly [number, number]>());

  const drawn = useMemo(() => {
    if (life === undefined) return null;
    const parts = life.kind === 'card' ? cardParts(life.id) : flyParts();
    const meshes = paintParts(placeParts(parts, composeMatrix([0, 0, 0], [0, 0, 0])));
    if (life.kind === 'card') {
      const { height, depth, width } = GOODS_BAY;
      return { meshes, rest: [width * 0.27, height, depth / 2 + 0.02] as const, rim: 0 };
    }
    const { width, height } = GOODS_PROPS[life.id];
    const bowl = layShelves(GOODS_BAYS[name]).find(
      ({ item, row }) => item.id === life.id && row === 0,
    );
    if (bowl === undefined) throw new Error(`no ${life.id} on the ${name} bay`);
    return {
      meshes,
      rest: [bowl.at[0], bowl.at[1] + height * 0.86, bowl.at[2]] as const,
      rim: width * 0.36,
    };
  }, [life, name]);
  useEffect(
    () => () => {
      for (const { geometry } of drawn?.meshes ?? []) geometry.dispose();
    },
    [drawn],
  );

  useFrame(({ clock }, delta) => {
    const group = thing.current;
    if (group === null || drawn === null || life === undefined) return;
    group.getWorldPosition(spot);
    const away = Math.hypot(cameraView.x - spot.x, cameraView.z - spot.z);
    group.visible = away < AWAKE * 1.5;
    if (still || away > AWAKE) return;
    if (life.kind === 'fly') {
      const { at: from, sits } = flyAt(clock.elapsedTime);
      group.position.set(
        drawn.rest[0] + from[0] * drawn.rim,
        drawn.rest[1] + from[1] * drawn.rim,
        drawn.rest[2] + from[2] * drawn.rim,
      );
      if (!sits) group.rotation.y = -clock.elapsedTime * 4;
      return;
    }
    let draught = 0;
    for (const body of bodiesHere()) {
      const before = seen.current.get(body);
      seen.current.set(body, [body.x, body.z]);
      if (before === undefined || delta === 0) continue;
      if (Math.hypot(body.x - spot.x, body.z - spot.z) > DRAUGHT) continue;
      draught = Math.max(draught, Math.hypot(body.x - before[0], body.z - before[1]) / delta);
    }
    swingOn(card.current, Math.min(draught, 2), delta);
    group.rotation.x = -card.current.angle;
    group.rotation.z = card.current.angle * 0.25;
  });

  if (drawn === null) return null;
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <group ref={thing} name={`life of the ${name} bay`} position={drawn.rest}>
        {drawn.meshes.map(({ key, geometry, surface, opacity }) => (
          <mesh key={key} geometry={geometry} material={paintedMaterialFor(surface, opacity)} />
        ))}
      </group>
    </group>
  );
}
