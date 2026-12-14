/**
 * A unit's front on the plaza, after `ref-mall-gallery-boutiques.jpg`.
 *
 * Built in the slot's own frame, front towards +Z: a portal of the brand's
 * finish round full-height glass, a soffit, the fascia with the sign from
 * the atlas, and behind the glass a lit room with the brand's display (two
 * plinths with product in its colours, a counter for a food unit). By night
 * the room behind glows warm, so the podium reads as glass lit from inside,
 * the way `PLAZA-COMPLEX.md` §3 asks. `elevation` lifts a gallery front a
 * storey up.
 */

import type { Brand, UnitSlot } from '@roomate/content';
import { finishOf, yaw } from './finish.ts';
import { SignFace } from './SignFace.tsx';

export interface ShopFrontProps {
  readonly slot: UnitSlot;
  readonly brand: Brand;
  readonly brands: readonly Brand[];
  readonly night: boolean;
  /** Metres the front's floor stands above the place's. */
  readonly elevation?: number;
}

const GLASS = '#a9c6d1';

export function ShopFront({
  slot,
  brand,
  brands,
  night,
  elevation = 0,
}: ShopFrontProps): React.JSX.Element {
  const { width: W, depth: D } = slot;
  const H = slot.height - elevation;
  const { primary, secondary, accent, paper } = brand.palette;
  const frame = finishOf(brand);
  const front = D / 2;
  const glassTop = slot.sign.bottom - elevation - 0.25;
  const fasciaY = slot.sign.bottom - elevation + slot.sign.height / 2;
  const signWidth = Math.min(W * 0.82, slot.sign.height * 4);
  const food = brand.sector === 'food';
  const glow = night ? '#ffd9a0' : paper;

  return (
    <group position={[slot.x, elevation, slot.z]} rotation={[0, yaw(slot.facing), 0]}>
      {/* The room behind the glass: back wall, floor, and its light. */}
      <mesh position={[0, H / 2, -front + 0.22]}>
        <boxGeometry args={[W, H, 0.1]} />
        {night ? (
          <meshBasicMaterial color={glow} toneMapped={false} />
        ) : (
          <meshStandardMaterial color={secondary} roughness={0.7} />
        )}
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color={paper} roughness={0.4} />
      </mesh>
      {/* The display: plinths with product, or a counter facing out. */}
      {food ? (
        <mesh position={[0, 0.5, -0.4]}>
          <boxGeometry args={[W * 0.55, 1.0, 0.7]} />
          <meshStandardMaterial color={primary} roughness={0.5} />
        </mesh>
      ) : (
        [-1, 1].map((side) => (
          <group key={side} position={[side * W * 0.22, 0, front - 1.1]}>
            <mesh position={[0, 0.35, 0]}>
              <boxGeometry args={[0.8, 0.7, 0.8]} />
              <meshStandardMaterial color={paper} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.95, 0]}>
              <boxGeometry args={[0.42, 0.5, 0.3]} />
              <meshStandardMaterial color={side < 0 ? primary : accent} roughness={0.45} />
            </mesh>
          </group>
        ))
      )}
      {/* Shelving down the back in the brand's colours. */}
      {[0.9, 1.6, 2.3].map((y) => (
        <mesh key={y} position={[0, y, -front + 0.47]}>
          <boxGeometry args={[W * 0.8, 0.05, 0.4]} />
          <meshStandardMaterial color={primary} roughness={0.6} />
        </mesh>
      ))}
      {/* Glass, full height to the soffit. */}
      <mesh position={[0, glassTop / 2, front - 0.08]}>
        <boxGeometry args={[W - 0.5, glassTop, 0.03]} />
        <meshStandardMaterial
          color={GLASS}
          transparent
          opacity={night ? 0.18 : 0.32}
          roughness={0.05}
          metalness={0.2}
          depthWrite={false}
        />
      </mesh>
      {/* The door: a darker leaf with a bar in the accent. */}
      <mesh position={[W / 2 - 1.2, 1.15, front - 0.06]}>
        <boxGeometry args={[0.04, 0.9, 0.05]} />
        <meshStandardMaterial color={accent} metalness={0.5} roughness={0.3} />
      </mesh>
      {/* The portal round the glass: two piers and a soffit, in the finish. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * (W - 0.25)) / 2, H / 2, front - 0.1]}>
          <boxGeometry args={[0.25, H, 0.3]} />
          <meshStandardMaterial
            color={frame.colour}
            roughness={frame.roughness}
            metalness={frame.metalness}
          />
        </mesh>
      ))}
      <mesh position={[0, glassTop + 0.12, front - 0.1]}>
        <boxGeometry args={[W, 0.24, 0.32]} />
        <meshStandardMaterial
          color={frame.colour}
          roughness={frame.roughness}
          metalness={frame.metalness}
        />
      </mesh>
      {/* The fascia band and its sign. */}
      <mesh position={[0, fasciaY, front - 0.12]}>
        <boxGeometry args={[W, slot.sign.height + 0.16, 0.26]} />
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
        position={[0, fasciaY, front + 0.015]}
      />
      {/* A downlight pool at the door by night. */}
      {night ? (
        <mesh position={[0, 0.015, front + 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.1, 24]} />
          <meshBasicMaterial
            color="#ffe6b8"
            transparent
            opacity={0.22}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      ) : null}
    </group>
  );
}
