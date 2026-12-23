/**
 * A food-court counter in its brand's own colours.
 *
 * Drawn in the slot's own frame, front towards +Z: side fins in the brand's
 * finish, the open kitchen behind (back wall tiled in the secondary, the
 * steel line, the hood), the counter front in the primary with a worktop,
 * the till, the fascia with its sign from the atlas, two menu boards on the
 * back wall and a pair of pendants. After dark the menu boards and the
 * counter's toe-light glow, so a hall of eight reads as eight places.
 *
 * Four draws: what the room lights, what lights itself, the boards, the sign.
 */

import { useMemo } from 'react';
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  PlaneGeometry,
  SphereGeometry,
} from 'three';
import { MATERIAL_LIBRARY, TILL_ALONG, type Brand, type UnitSlot } from '@roomate/content';
import { fuseGeometry } from '../../scene/mergeParts.ts';
import { type Finish, fuseSolids, solidMaterial } from '../../render/solids.ts';
import { useReleased } from '../landscape/useReleased.ts';
import { menuBoardTexture } from './brandTextures.ts';
import { finishOf, yaw } from './finish.ts';
import { SignFace } from './SignFace.tsx';

export interface FoodCounterProps {
  readonly slot: UnitSlot;
  readonly brand: Brand;
  readonly brands: readonly Brand[];
  readonly night: boolean;
}

const STEEL = MATERIAL_LIBRARY['brushed-steel'];

export function FoodCounter({ slot, brand, brands, night }: FoodCounterProps): React.JSX.Element {
  const { width: W, depth: D, height: H } = slot;
  const board = useMemo(() => menuBoardTexture(brand), [brand]);
  const front = D / 2;
  const back = -D / 2;
  const fasciaY = slot.sign.bottom + slot.sign.height / 2;
  const signWidth = Math.min(W * 0.78, slot.sign.height * 4 * 0.95);
  const boardW = W / 2 - 1.0;
  const boardH = boardW / 2;
  const boardY = H - 0.15 - boardH / 2;

  const solid = useMemo(
    () => solidParts(slot, brand, night, boardY - boardH / 2),
    [slot, brand, night, boardY, boardH],
  );
  const lights = useMemo(() => lightParts(slot, brand, night), [slot, brand, night]);
  const boards = useMemo(
    () =>
      fuseGeometry(
        [-1, 1].map((side) =>
          new PlaneGeometry(boardW, boardH)
            .rotateX(-0.12)
            .translate(side * (W / 4), boardY, back + 0.32),
        ),
      ),
    [boardW, boardH, boardY, W, back],
  );
  useReleased(solid, (gone) => void gone.dispose());
  useReleased(lights, (gone) => void gone.dispose());
  useReleased(boards, (gone) => void gone.dispose());

  return (
    <group position={[slot.x, 0, slot.z]} rotation={[0, yaw(slot.facing), 0]}>
      <mesh geometry={solid} material={solidMaterial()} />
      <mesh geometry={lights}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      {/* Menu boards on the back wall, tilted down to the queue. */}
      <mesh geometry={boards}>
        {night ? (
          <meshBasicMaterial map={board} toneMapped={false} />
        ) : (
          <meshStandardMaterial map={board} roughness={0.5} />
        )}
      </mesh>
      <SignFace
        brand={brand}
        brands={brands}
        night={night}
        width={signWidth}
        position={[0, fasciaY, front - 0.015]}
      />
    </group>
  );
}

/** A box by its size and its middle. */
function box(
  size: readonly [number, number, number],
  x: number,
  y: number,
  z: number,
): BoxGeometry {
  return new BoxGeometry(...size).translate(x, y, z);
}

/** Everything on the counter that is lit by the room, as one shape. */
function solidParts(
  slot: UnitSlot,
  brand: Brand,
  night: boolean,
  boardFoot: number,
): BufferGeometry {
  const { width: W, depth: D, height: H } = slot;
  const { primary, secondary, accent, paper } = brand.palette;
  const frame = finishOf(brand);
  const front = D / 2;
  const back = -D / 2;
  const counterZ = front - 0.45;
  const fasciaY = slot.sign.bottom + slot.sign.height / 2;
  const cup: Finish = { colour: paper, roughness: 0.6 };
  const till: Finish = { colour: '#2a2d31', roughness: 0.5 };
  const screen: Finish = {
    colour: primary,
    glow: new Color(accent).multiplyScalar(night ? 0.8 : 0.25),
  };
  const parts: (readonly [BufferGeometry, Finish])[] = [
    /* Back wall, tiled in the secondary, with a darker splashback band. */
    [box([W, H, 0.12], 0, H / 2, back + 0.2), { colour: secondary, roughness: 0.5 }],
    [box([W - 0.4, 0.9, 0.02], 0, 1.25, back + 0.27), { colour: paper, roughness: 0.25 }],
    /* The kitchen line: steel units, a hob, a hood over them. */
    [box([W - 0.8, 0.9, 0.7], 0, 0.45, back + 0.65), STEEL],
    [box([W - 1.2, 0.45, 0.9], 0, boardFoot - 0.3, back + 0.75), STEEL],
    /* The counter: primary front, a pale worktop, a stack of trays and cups at the pass. */
    [box([W - 0.5, 1.04, 0.7], 0, 0.52, counterZ), { colour: primary, roughness: 0.55 }],
    [box([W - 0.4, 0.06, 0.8], 0, 1.07, counterZ + 0.03), { colour: paper, roughness: 0.3 }],
    [box([0.46, 0.12, 0.34], W / 4, 1.16, counterZ), { colour: accent, roughness: 0.6 }],
    /* The fascia band over the front, which the sign stands on. */
    [box([W, slot.sign.height + 0.1, 0.24], 0, fasciaY, front - 0.14), frame],
  ];
  if (!night) parts.push([toeLight(W, counterZ), { colour: accent }]);
  for (const i of [0, 1, 2]) {
    const shape = new CylinderGeometry(0.04, 0.035, 0.14, 10);
    parts.push([shape.translate(W / 4 + 0.42 + i * 0.12, 1.2, counterZ - 0.08), cup]);
  }
  /*
   * Two tills, turned to the customer, screens in the brand's colour: the
   * queue's in the middle and the player's to its left (`playerOrderSpot`),
   * so the player never stands inside the line.
   */
  for (const x of [TILL_ALONG * W, 0]) {
    parts.push([box([0.36, 0.12, 0.3], x, 1.16, counterZ + 0.1), till]);
    const face = new BoxGeometry(0.34, 0.24, 0.03).rotateX(-0.3);
    parts.push([face.translate(x, 1.36, counterZ + 0.12), screen]);
  }
  for (const side of [-1, 1]) {
    /* Side fins in the brand's finish, full depth: one unit, framed. */
    parts.push([box([0.16, H, D], (side * (W - 0.16)) / 2, H / 2, 0), frame]);
    /* Two pendants over the counter. */
    const cord = new CylinderGeometry(0.008, 0.008, 0.4, 4);
    parts.push([cord.translate(side * (W / 4), 2.35, counterZ), { colour: '#222' }]);
    const shade = new ConeGeometry(0.17, 0.2, 16, 1, true);
    parts.push([shade.translate(side * (W / 4), 2.15, counterZ), { colour: primary }]);
  }
  return fuseSolids(parts);
}

/** What gives light of its own: the pendants' bulbs, and after dark the toe-light in the accent. */
function lightParts(slot: UnitSlot, brand: Brand, night: boolean): BufferGeometry {
  const { width: W, depth: D } = slot;
  const counterZ = D / 2 - 0.45;
  const bulb: Finish = { colour: night ? '#ffe2a8' : '#fff4dc' };
  const parts = [-1, 1].map(
    (side) =>
      [new SphereGeometry(0.07, 12, 8).translate(side * (W / 4), 2.09, counterZ), bulb] as const,
  );
  return fuseSolids(
    night ? [...parts, [toeLight(W, counterZ), { colour: brand.palette.accent }]] : parts,
  );
}

function toeLight(width: number, counterZ: number): BoxGeometry {
  return box([width - 0.6, 0.04, 0.02], 0, 0.06, counterZ + 0.36);
}
