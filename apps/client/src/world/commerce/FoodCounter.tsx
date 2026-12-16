/**
 * A food-court counter in its brand's own colours.
 *
 * Drawn in the slot's own frame, front towards +Z: side fins in the brand's
 * finish, the open kitchen behind (back wall tiled in the secondary, the
 * steel line, the hood), the counter front in the primary with a worktop,
 * the till, the fascia with its sign from the atlas, two menu boards on the
 * back wall and a pair of pendants. After dark the menu boards and the
 * counter's toe-light glow, so a hall of eight reads as eight places.
 */

import { useMemo } from 'react';
import { MATERIAL_LIBRARY, TILL_ALONG, type Brand, type UnitSlot } from '@roomate/content';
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
  const { primary, secondary, accent, paper } = brand.palette;
  const frame = finishOf(brand);
  const board = useMemo(() => menuBoardTexture(brand), [brand]);
  const front = D / 2;
  const back = -D / 2;
  const counterZ = front - 0.45;
  const fasciaY = slot.sign.bottom + slot.sign.height / 2;
  const signWidth = Math.min(W * 0.78, slot.sign.height * 4 * 0.95);
  const boardW = W / 2 - 1.0;
  const boardH = boardW / 2;
  const boardY = H - 0.15 - boardH / 2;

  return (
    <group position={[slot.x, 0, slot.z]} rotation={[0, yaw(slot.facing), 0]}>
      {/* Back wall, tiled in the secondary, with a darker splashback band. */}
      <mesh position={[0, H / 2, back + 0.2]}>
        <boxGeometry args={[W, H, 0.12]} />
        <meshStandardMaterial color={secondary} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.25, back + 0.27]}>
        <boxGeometry args={[W - 0.4, 0.9, 0.02]} />
        <meshStandardMaterial color={paper} roughness={0.25} />
      </mesh>
      {/* Side fins in the brand's finish, full depth: one unit, framed. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * (W - 0.16)) / 2, H / 2, 0]}>
          <boxGeometry args={[0.16, H, D]} />
          <meshStandardMaterial
            color={frame.colour}
            roughness={frame.roughness}
            metalness={frame.metalness}
          />
        </mesh>
      ))}
      {/* The kitchen line: steel units, a hob, a hood over them. */}
      <mesh position={[0, 0.45, back + 0.65]}>
        <boxGeometry args={[W - 0.8, 0.9, 0.7]} />
        <meshStandardMaterial
          color={STEEL.colour}
          roughness={STEEL.roughness}
          metalness={STEEL.metalness}
        />
      </mesh>
      <mesh position={[0, boardY - boardH / 2 - 0.3, back + 0.75]}>
        <boxGeometry args={[W - 1.2, 0.45, 0.9]} />
        <meshStandardMaterial
          color={STEEL.colour}
          roughness={STEEL.roughness}
          metalness={STEEL.metalness}
        />
      </mesh>
      {/* Menu boards on the back wall, tilted down to the queue. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (W / 4), boardY, back + 0.32]} rotation={[-0.12, 0, 0]}>
          <planeGeometry args={[boardW, boardH]} />
          {night ? (
            <meshBasicMaterial map={board} toneMapped={false} />
          ) : (
            <meshStandardMaterial map={board} roughness={0.5} />
          )}
        </mesh>
      ))}
      {/* The counter: primary front, a pale worktop, a toe-light in the accent. */}
      <mesh position={[0, 0.52, counterZ]}>
        <boxGeometry args={[W - 0.5, 1.04, 0.7]} />
        <meshStandardMaterial color={primary} roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.07, counterZ + 0.03]}>
        <boxGeometry args={[W - 0.4, 0.06, 0.8]} />
        <meshStandardMaterial color={paper} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.06, counterZ + 0.36]}>
        <boxGeometry args={[W - 0.6, 0.04, 0.02]} />
        {night ? (
          <meshBasicMaterial color={accent} toneMapped={false} />
        ) : (
          <meshStandardMaterial color={accent} />
        )}
      </mesh>
      {/*
        Two tills, turned to the customer, screens in the brand's colour:
        the queue's in the middle and the player's to its left
        (`playerOrderSpot`), so the player never stands inside the line.
      */}
      {[TILL_ALONG * W, 0].map((x) => (
        <group key={x} position={[x, 1.1, counterZ + 0.1]}>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[0.36, 0.12, 0.3]} />
            <meshStandardMaterial color="#2a2d31" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.26, 0.02]} rotation={[-0.3, 0, 0]}>
            <boxGeometry args={[0.34, 0.24, 0.03]} />
            <meshStandardMaterial
              color={primary}
              emissive={accent}
              emissiveIntensity={night ? 0.8 : 0.25}
            />
          </mesh>
        </group>
      ))}
      {/* A stack of trays and cups at the pass. */}
      <mesh position={[W / 4, 1.16, counterZ]}>
        <boxGeometry args={[0.46, 0.12, 0.34]} />
        <meshStandardMaterial color={accent} roughness={0.6} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[W / 4 + 0.42 + i * 0.12, 1.2, counterZ - 0.08]}>
          <cylinderGeometry args={[0.04, 0.035, 0.14, 10]} />
          <meshStandardMaterial color={paper} roughness={0.6} />
        </mesh>
      ))}
      {/* The fascia band over the front, and the sign on it. */}
      <mesh position={[0, fasciaY, front - 0.14]}>
        <boxGeometry args={[W, slot.sign.height + 0.1, 0.24]} />
        <meshStandardMaterial
          color={frame.colour}
          roughness={frame.roughness}
          metalness={frame.metalness}
        />
      </mesh>
      <SignFace
        brand={brand}
        brands={brands}
        night={night}
        width={signWidth}
        position={[0, fasciaY, front - 0.015]}
      />
      {/* Two pendants over the counter. */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (W / 4), 2.15, counterZ]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.4, 4]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <mesh>
            <coneGeometry args={[0.17, 0.2, 16, 1, true]} />
            <meshStandardMaterial color={primary} side={2} />
          </mesh>
          <mesh position={[0, -0.06, 0]}>
            <sphereGeometry args={[0.07, 12, 8]} />
            <meshBasicMaterial color={night ? '#ffe2a8' : '#fff4dc'} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
