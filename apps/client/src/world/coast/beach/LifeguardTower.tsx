/**
 * The lifeguard's tower on the open sand: four splayed timber legs, a
 * platform with a rail, a small hut with a pitched roof, a ladder, a
 * rescue float on a hook, a flag on a pole, and the word on the hut. The
 * lifeguard sits on the platform's chair (`BeachLife.tsx`).
 */

import { useEffect, useMemo } from 'react';
import { CanvasTexture, LinearFilter, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { COAST_BEACH } from '@roomate/content';
import { sandY } from './beachLayout.ts';

const T = COAST_BEACH.lifeguard;
const TYPE = '"Baloo 2", "Nunito", system-ui, sans-serif';

/** The ground under the tower, and the seat the lifeguard sits on. */
export const TOWER_GROUND_Y = sandY(T.x, T.z);
export const TOWER_SEAT = {
  x: T.x,
  y: TOWER_GROUND_Y + T.platformY + 0.45,
  z: T.z - 0.55,
} as const;

function signTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = '#e0533f';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#f6f3ec';
  g.font = `700 84px ${TYPE}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(COAST_BEACH.copy.tower, 256, 70);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  return t;
}

export function LifeguardTower(): React.JSX.Element {
  const m = useMemo(() => {
    const sign = signTexture();
    return {
      wood: new MeshStandardMaterial({ color: '#c9a678', roughness: 0.75 }),
      white: new MeshStandardMaterial({ color: '#f2efe8', roughness: 0.6 }),
      red: new MeshStandardMaterial({ color: '#d94a38', roughness: 0.55 }),
      sign: new MeshStandardMaterial({ map: sign, roughness: 0.6 }),
      flag: new MeshStandardMaterial({ color: '#f5b427', roughness: 0.8, side: 2 }),
      texture: sign,
    };
  }, []);
  useEffect(
    () => () => {
      m.texture?.dispose();
      for (const v of Object.values(m)) if (v instanceof MeshStandardMaterial) v.dispose();
    },
    [m],
  );
  const p = T.platformY;
  return (
    <group name="coast-lifeguard-tower" position={[T.x, TOWER_GROUND_Y, T.z]}>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`leg-${String(sx)}${String(sz)}`}
            material={m.wood}
            position={[sx * 0.95, p / 2, sz * 0.95]}
            rotation={[sz * 0.08, 0, -sx * 0.08]}
            castShadow
          >
            <boxGeometry args={[0.14, p + 0.2, 0.14]} />
          </mesh>
        )),
      )}
      {/* Cross bracing. */}
      {[-1, 1].map((s) => (
        <mesh
          key={`brace-${String(s)}`}
          material={m.wood}
          position={[s * 0.95, p * 0.45, 0]}
          rotation-x={0.95}
        >
          <boxGeometry args={[0.07, 0.07, 2.4]} />
        </mesh>
      ))}
      <mesh material={m.white} position={[0, p, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 0.14, 2.3]} />
      </mesh>
      {/* The hut at the back half of the platform, its roof pitched. */}
      <mesh material={m.white} position={[0, p + 0.85, 0.55]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 1.6, 1.1]} />
      </mesh>
      <mesh material={m.sign} position={[0, p + 1.25, -0.01]}>
        <planeGeometry args={[1.6, 0.4]} />
      </mesh>
      <mesh material={m.red} position={[0, p + 1.86, 0.2]} rotation-x={0.12} castShadow>
        <boxGeometry args={[2.6, 0.1, 2.3]} />
      </mesh>
      {/* The rail round the front of the platform. */}
      {[-1.1, 1.1].map((x) => (
        <mesh key={`rail-${String(x)}`} material={m.wood} position={[x, p + 0.5, -0.4]}>
          <boxGeometry args={[0.06, 0.06, 1.4]} />
        </mesh>
      ))}
      <mesh material={m.wood} position={[0, p + 0.5, -1.1]}>
        <boxGeometry args={[2.26, 0.06, 0.06]} />
      </mesh>
      {/* The lifeguard's chair. */}
      <mesh material={m.wood} position={[0, p + 0.38, -0.55]} castShadow>
        <boxGeometry args={[0.6, 0.06, 0.5]} />
      </mesh>
      <mesh material={m.wood} position={[0, p + 0.7, -0.33]} castShadow>
        <boxGeometry args={[0.6, 0.6, 0.06]} />
      </mesh>
      {/* The ladder down the seaward side. */}
      {[-0.32, 0.32].map((x) => (
        <mesh
          key={`stile-${String(x)}`}
          material={m.wood}
          position={[x + 0.6, p / 2, -1.55]}
          rotation-x={-0.36}
        >
          <boxGeometry args={[0.06, p + 0.3, 0.06]} />
        </mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh
          key={`rung-${String(i)}`}
          material={m.wood}
          position={[0.6, 0.3 + i * 0.32, -1.66 + i * 0.12]}
        >
          <boxGeometry args={[0.66, 0.04, 0.06]} />
        </mesh>
      ))}
      {/* The float on its hook. */}
      <mesh material={m.red} position={[-1.18, p - 0.3, -0.2]} rotation-z={Math.PI / 2}>
        <torusGeometry args={[0.28, 0.08, 10, 20]} />
      </mesh>
      {/* The flag. */}
      <mesh material={m.wood} position={[-1.05, p + 2.4, 0.9]}>
        <cylinderGeometry args={[0.025, 0.03, 2.2, 6]} />
      </mesh>
      <mesh material={m.flag} position={[-0.7, p + 3.2, 0.9]}>
        <planeGeometry args={[0.7, 0.45]} />
      </mesh>
    </group>
  );
}
