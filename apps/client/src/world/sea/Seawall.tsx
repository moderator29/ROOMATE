/**
 * The seawall: where the place's land ends and the beach begins.
 *
 * A cast-concrete face in 4 m panels with their joints, a darker band at the
 * foot where the spray keeps it wet, and a rounded coping along the top.
 * Seaward of the land's edge, so it never pokes into the place above it.
 */

import { useEffect, useMemo } from 'react';
import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { SEA_SEAFRONT } from '@roomate/content';

const PANEL = 4;

/** One 4 m panel of the face, painted once; the texture repeats along the wall. */
function panelTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = SEA_SEAFRONT.wallConcrete;
    ctx.fillRect(0, 0, 256, 128);
    // The pour's soft mottling, never grime (the material-pass rule).
    for (let i = 0; i < 900; i += 1) {
      const x = (i * 97.13) % 256;
      const y = (i * 53.71) % 128;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(60,50,40,0.05)';
      ctx.fillRect(x, y, 3 + (i % 5), 2 + (i % 3));
    }
    // Wet foot.
    const foot = ctx.createLinearGradient(0, 128, 0, 70);
    foot.addColorStop(0, SEA_SEAFRONT.wallFoot);
    foot.addColorStop(1, 'rgba(124,116,102,0)');
    ctx.fillStyle = foot;
    ctx.fillRect(0, 70, 256, 58);
    // The panel joint and a lift line.
    ctx.fillStyle = 'rgba(70,64,56,0.55)';
    ctx.fillRect(0, 0, 3, 128);
    ctx.fillStyle = 'rgba(70,64,56,0.18)';
    ctx.fillRect(0, 44, 256, 2);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export interface SeawallProps {
  readonly z: number;
  readonly fromX: number;
  readonly toX: number;
  readonly seaFacing: -1 | 1;
  /** World height of the sand at the wall's foot; the face runs from just under it to 0. */
  readonly footHeight: number;
}

export function Seawall({ z, fromX, toX, seaFacing, footHeight }: SeawallProps): React.JSX.Element {
  const length = Math.abs(toX - fromX);
  const middle = (fromX + toX) / 2;
  const height = -footHeight + 0.6;
  const texture = useMemo(() => panelTexture(), []);
  const face = useMemo(() => new MeshStandardMaterial({ map: texture, roughness: 0.9 }), [texture]);
  const coping = useMemo(
    () => new MeshStandardMaterial({ color: '#cbc4b4', roughness: 0.85 }),
    [],
  );

  useEffect(() => {
    texture.repeat.set(length / PANEL, 1);
    texture.needsUpdate = true;
  }, [texture, length]);

  useEffect(
    () => () => {
      texture.dispose();
      face.dispose();
      coping.dispose();
    },
    [texture, face, coping],
  );

  const t = SEA_SEAFRONT.wallThickness;
  return (
    <group>
      <mesh
        material={face}
        position={[middle, -height / 2 + 0.02, z + seaFacing * (t / 2)]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[length, height, t]} />
      </mesh>
      <mesh
        material={coping}
        position={[middle, 0.06, z + seaFacing * (t / 2 + 0.06)]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[length, 0.16, t + 0.18]} />
      </mesh>
    </group>
  );
}
