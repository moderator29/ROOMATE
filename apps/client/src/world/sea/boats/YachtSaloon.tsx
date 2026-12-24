/**
 * The hero yacht's saloon, open to be looked into and walked through
 * (founder, 16 December: "clean interior and flow"): tinted glass sides,
 * the aft doors slid open, a sofa and its table, a galley counter with
 * stools, the lower helm with its screens, a rug, and a warm ceiling light
 * that carries the room by day and glows at night. In the yacht's own frame.
 */

import { useEffect, useMemo } from 'react';
import { BoxGeometry, Color, MeshStandardMaterial, TorusGeometry } from 'three';
import { REST, YACHT_SALOON } from '@roomate/content';
import type { SaloonBox } from './yachtKit.ts';

/** Heights over the saloon's floor, metres: one rule sizes every seat and table in the game. */
const { cushionM: SEAT_M, armrestM: ARM_M } = REST.seat.cut;
const { tableM: TABLE_M, coffeeTableM: COFFEE_M, barM: BAR_M, stoolM: STOOL_M } = REST.cutFor;

type V3 = readonly [number, number, number];

export function YachtSaloon({
  saloon,
  night,
}: {
  readonly saloon: SaloonBox;
  readonly night: number;
}): React.JSX.Element {
  const shapes = useMemo(
    () => ({ box: new BoxGeometry(1, 1, 1), ring: new TorusGeometry(0.22, 0.03, 6, 18) }),
    [],
  );
  const m = useMemo(() => {
    const std = (color: string, roughness: number, metalness = 0): MeshStandardMaterial =>
      new MeshStandardMaterial({ color, roughness, metalness });
    return {
      glass: new MeshStandardMaterial({
        color: '#4a5c68',
        roughness: 0.05,
        metalness: 0.3,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
      sofa: std(YACHT_SALOON.sofa, 0.9),
      cushion: std('#2f4a66', 0.85),
      table: std(YACHT_SALOON.table, 0.5),
      counter: std(YACHT_SALOON.counter, 0.35),
      top: std(YACHT_SALOON.counterTop, 0.25, 0.2),
      chrome: std('#d9dde0', 0.25, 0.85),
      rug: std('#cdbfa6', 1),
      leaf: std('#4f7a46', 0.8),
      pot: std('#d8cdbb', 0.7),
      tv: std('#14181d', 0.3, 0.2),
      shade: new MeshStandardMaterial({
        color: '#fff1dc',
        emissive: new Color(YACHT_SALOON.light),
        emissiveIntensity: 1.2,
      }),
      oak: std('#a98461', 0.6),
      ceiling: new MeshStandardMaterial({
        color: '#fff4e2',
        emissive: new Color(YACHT_SALOON.light),
        emissiveIntensity: 1,
      }),
      screen: new MeshStandardMaterial({
        color: '#0f1a24',
        emissive: new Color('#7fb4d8'),
        emissiveIntensity: 0.6,
        roughness: 0.2,
      }),
    };
  }, []);
  useMemo(() => {
    m.ceiling.emissiveIntensity = 0.5 + night * 1.6;
    m.shade.emissiveIntensity = 0.8 + night * 1.8;
  }, [m, night]);
  useEffect(
    () => () => {
      shapes.box.dispose();
      shapes.ring.dispose();
      Object.values(m).forEach((material) => material.dispose());
    },
    [shapes, m],
  );

  const { fromX, toX, floorY: y, height, halfWidth: w } = saloon;
  const floor = y + YACHT_SALOON.floorM;
  const len = toX - fromX;
  const cx = (fromX + toX) / 2;
  const part = (
    key: string,
    at: V3,
    size: V3,
    material: MeshStandardMaterial,
  ): React.JSX.Element => (
    <mesh
      key={key}
      position={at}
      scale={size}
      geometry={shapes.box}
      material={material}
      receiveShadow
    />
  );
  const light =
    YACHT_SALOON.dayIntensity + (YACHT_SALOON.nightIntensity - YACHT_SALOON.dayIntensity) * night;

  return (
    <group name="yacht-saloon">
      {/* Oak floor, the rug, the ceiling's light panel. */}
      {part('floor', [cx, y + 0.03, 0], [len - 0.2, 0.06, w * 2 - 0.2], m.oak)}
      {part('rug', [cx - len * 0.12, y + 0.07, 0], [len * 0.32, 0.02, w * 1.1], m.rug)}
      {part('ceiling', [cx, y + height - 0.22, 0], [len * 0.7, 0.04, w * 1.2], m.ceiling)}
      {/* The glass, both sides above the low walls; the aft doors slid open against them. */}
      {[-1, 1].map((side) =>
        part(
          `glass${side}`,
          [cx, y + 0.9 + (height - 1.05) / 2, side * w],
          [len, height - 1.05, 0.04],
          m.glass,
        ),
      )}
      {[-1, 1].map((side) =>
        part(
          `door${side}`,
          [fromX + 0.7, y + (height - 0.15) / 2, side * (w - 0.1)],
          [1.1, height - 0.15, 0.04],
          m.glass,
        ),
      )}
      {/* The sofa along the starboard glass, its cushions, and the table in front. */}
      {part(
        'sofa',
        [cx - len * 0.12, floor + SEAT_M / 2, w - 0.38],
        [len * 0.36, SEAT_M, 0.66],
        m.sofa,
      )}
      {part(
        'sofa-back',
        [cx - len * 0.12, floor + SEAT_M + 0.17, w - 0.15],
        [len * 0.36, 0.46, 0.2],
        m.sofa,
      )}
      {part('sofa-end', [cx - len * 0.3, floor + ARM_M / 2, w - 0.38], [0.2, ARM_M, 0.66], m.sofa)}
      {[-0.22, -0.02].map((k, i) =>
        part(
          `cushion${i}`,
          [cx + len * k, floor + SEAT_M + 0.16, w - 0.3],
          [0.42, 0.36, 0.14],
          m.cushion,
        ),
      )}
      {part(
        'table',
        [cx - len * 0.12, floor + COFFEE_M - 0.025, w - 1.35],
        [len * 0.2, 0.05, 0.7],
        m.table,
      )}
      {part(
        'table-leg',
        [cx - len * 0.12, floor + COFFEE_M / 2, w - 1.35],
        [0.12, COFFEE_M, 0.12],
        m.chrome,
      )}
      {/* The galley along the port side, forward: counter, dark top, two stools. */}
      {part(
        'counter',
        [cx + len * 0.18, floor + BAR_M / 2 - 0.02, -w + 0.4],
        [len * 0.3, BAR_M - 0.04, 0.62],
        m.counter,
      )}
      {part(
        'counter-top',
        [cx + len * 0.18, floor + BAR_M - 0.025, -w + 0.4],
        [len * 0.31, 0.05, 0.66],
        m.top,
      )}
      {[0.1, 0.26].flatMap((k, i) => [
        part(
          `stool${i}`,
          [cx + len * k, floor + STOOL_M / 2, -w + 1.05],
          [0.06, STOOL_M - 0.04, 0.06],
          m.chrome,
        ),
        part(
          `seat${i}`,
          [cx + len * k, floor + STOOL_M - 0.03, -w + 1.05],
          [0.36, 0.06, 0.36],
          m.cushion,
        ),
      ])}
      {/* Mullions between the panes, and the dining table aft with its four chairs. */}
      {[-1, 1].flatMap((side) =>
        [0.2, 0.4, 0.6, 0.8].map((k) =>
          part(
            `mullion${side}${k}`,
            [fromX + len * k, y + 0.9 + (height - 1.05) / 2, side * w],
            [0.06, height - 1.05, 0.08],
            m.chrome,
          ),
        ),
      )}
      {part(
        'dining',
        [fromX + len * 0.2, floor + TABLE_M - 0.025, -w * 0.25],
        [1.5, 0.05, 0.9],
        m.table,
      )}
      {part(
        'dining-leg',
        [fromX + len * 0.2, floor + TABLE_M / 2, -w * 0.25],
        [0.14, TABLE_M - 0.04, 0.14],
        m.chrome,
      )}
      {[-0.55, 0.55].flatMap((dx) =>
        [-1, 1].flatMap((side) => [
          part(
            `chair${dx}${side}`,
            [fromX + len * 0.2 + dx, floor + SEAT_M - 0.04, -w * 0.25 + side * 0.68],
            [0.46, 0.08, 0.44],
            m.cushion,
          ),
          part(
            `chairb${dx}${side}`,
            [fromX + len * 0.2 + dx, floor + SEAT_M + 0.21, -w * 0.25 + side * 0.9],
            [0.46, 0.5, 0.07],
            m.cushion,
          ),
          part(
            `chairl${dx}${side}`,
            [fromX + len * 0.2 + dx, floor + (SEAT_M - 0.06) / 2, -w * 0.25 + side * 0.68],
            [0.05, SEAT_M - 0.06, 0.05],
            m.chrome,
          ),
        ]),
      )}
      {/* A sideboard with its lamp by the sofa, a plant in the corner, the screen on the forward wall. */}
      {part('sideboard', [cx - len * 0.36, y + 0.35, w - 0.45], [0.6, 0.7, 0.8], m.oak)}
      {part('lamp-stem', [cx - len * 0.36, y + 0.9, w - 0.45], [0.04, 0.4, 0.04], m.chrome)}
      {part('lamp-shade', [cx - len * 0.36, y + 1.18, w - 0.45], [0.32, 0.24, 0.32], m.shade)}
      {part('pot', [toX - 1.4, y + 0.25, w - 0.45], [0.45, 0.5, 0.45], m.pot)}
      <mesh position={[toX - 1.4, y + 0.9, w - 0.45]} scale={[0.55, 0.75, 0.55]} material={m.leaf}>
        <icosahedronGeometry args={[1, 0]} />
      </mesh>
      {part('tv', [toX - 0.25, y + 1.35, -w * 0.3], [0.06, 0.8, 1.4], m.tv)}
      {/* The lower helm forward: dash, two screens, the wheel. */}
      {part('dash', [toX - 0.55, y + 0.5, w * 0.35], [0.7, 1.0, 1.4], m.counter)}
      {part('screen-a', [toX - 0.72, y + 1.08, w * 0.35 - 0.35], [0.05, 0.32, 0.55], m.screen)}
      {part('screen-b', [toX - 0.72, y + 1.08, w * 0.35 + 0.35], [0.05, 0.32, 0.55], m.screen)}
      <mesh
        position={[toX - 1.05, y + 1.0, w * 0.35]}
        rotation={[0, Math.PI / 2, -0.4]}
        geometry={shapes.ring}
        material={m.chrome}
      />
      <pointLight
        position={[cx, y + height - 0.5, 0]}
        color={YACHT_SALOON.light}
        intensity={light * 6}
        distance={len * 0.9}
        decay={1.6}
      />
    </group>
  );
}
