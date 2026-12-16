/**
 * The Salty Gull, the beach bar at the foot of the middle steps: a timber
 * kiosk on a deck, its back to the seawall and its counter to the sea. A
 * slatted roof with a striped awning, a painted name board, a chalk menu,
 * shelves of bottles, a drinks fridge and an ice-lolly freezer, stools at
 * the counter, two tables under small umbrellas and a string of lamps.
 * The staff and the customers are the place's people (`BeachLife.tsx`).
 */

import { useEffect, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import {
  CanvasTexture,
  LinearFilter,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { COAST_BEACH } from '@roomate/content';
import { sandY } from './beachLayout.ts';
import { libraryParameters } from '../../../scene/materials/sharedMaterial.ts';

const BAR = COAST_BEACH.bar;
const COPY = COAST_BEACH.copy;
const TYPE = '"Baloo 2", "Nunito", system-ui, sans-serif';

/** The deck's height above the sand at the bar's middle. */
export const BAR_DECK_Y = sandY(BAR.x, BAR.z) + 0.22;
/** Where the person serving stands, behind the counter, and the stools in front. */
export const BAR_SERVER = { x: BAR.x - 1.2, z: BAR.z + 0.55 } as const;
export const BAR_SECOND = { x: BAR.x + 1.6, z: BAR.z + 0.7 } as const;
export const BAR_STOOLS: readonly (readonly [number, number])[] = [-2.4, -1.2, 0, 1.2, 2.4].map(
  (dx) => [BAR.x + dx, BAR.z - BAR.depth / 2 - 0.55] as const,
);
export const BAR_TABLES: readonly (readonly [number, number])[] = [
  [BAR.x - 5.6, BAR.z - 2.6],
  [BAR.x + 5.6, BAR.z - 2.6],
];

function canvasTexture(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D) => void,
): Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g === null) return null;
  draw(g);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.anisotropy = 8;
  return t;
}

/**
 * The name board: sign-written on planks. Three boards butted together with
 * their grain and joints showing, the name in cream with a teal shadow, and
 * the paint worn back at the edges, so it reads as painted timber.
 */
function nameBoard(): Texture | null {
  return canvasTexture(1024, 192, (g) => {
    const planks = ['#8a5f3c', '#94683f', '#835a39'];
    planks.forEach((colour, i) => {
      g.fillStyle = colour;
      g.fillRect(0, i * 64, 1024, 64);
      /* Grain: long faint strokes along the plank. */
      g.strokeStyle = 'rgba(60, 36, 20, 0.28)';
      g.lineWidth = 2;
      for (let k = 0; k < 7; k += 1) {
        const y = i * 64 + 6 + k * 8 + ((k * 37) % 5);
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(300, y + 3, 700, y - 3, 1024, y + 1);
        g.stroke();
      }
      /* The joint between planks. */
      g.fillStyle = 'rgba(40, 24, 14, 0.55)';
      g.fillRect(0, i * 64 + 62, 1024, 2);
    });
    /* A painted cream ground, worn back to the wood at its edges. */
    g.fillStyle = 'rgba(240, 228, 200, 0.18)';
    g.fillRect(24, 16, 976, 160);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 112px ${TYPE}`;
    g.fillStyle = '#1d4f5c';
    g.fillText(COPY.bar, 516, 110);
    g.fillStyle = '#f4ecd8';
    g.fillText(COPY.bar, 512, 104);
    /* Nail heads at the ends of each plank. */
    g.fillStyle = '#3a2a1e';
    for (let i = 0; i < 3; i += 1) {
      for (const x of [22, 1002]) {
        g.beginPath();
        g.arc(x, i * 64 + 32, 5, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

function menuBoard(): Texture | null {
  return canvasTexture(384, 512, (g) => {
    g.fillStyle = '#26302c';
    g.fillRect(0, 0, 384, 512);
    g.strokeStyle = '#a77d58';
    g.lineWidth = 22;
    g.strokeRect(11, 11, 362, 490);
    g.fillStyle = '#f4ecd8';
    g.textAlign = 'center';
    g.font = `700 54px ${TYPE}`;
    g.fillText('Menu', 192, 92);
    g.font = `600 38px ${TYPE}`;
    COPY.menu.forEach((line, i) => g.fillText(line, 192, 180 + i * 78));
    g.fillStyle = '#e9b23a';
    g.beginPath();
    g.arc(70, 470, 10, 0, 7);
    g.arc(314, 470, 10, 0, 7);
    g.fill();
  });
}

/** The awning's stripes, drawn once. */
function stripes(): Texture | null {
  const t = canvasTexture(256, 16, (g) => {
    for (let i = 0; i < 8; i += 1) {
      g.fillStyle = i % 2 === 0 ? '#2f8f9c' : '#f6f3ec';
      g.fillRect(i * 32, 0, 32, 16);
    }
  });
  if (t !== null) {
    t.wrapS = RepeatWrapping;
    t.repeat.set(4, 1);
  }
  return t;
}

const BOTTLES = ['#2f8f9c', '#e0533f', '#f5b427', '#7ba169', '#f2f0eb', '#4f7a9a'];

export function BeachBar(): React.JSX.Element {
  const m = useMemo(() => {
    const board = nameBoard();
    const menu = menuBoard();
    const awning = stripes();
    return {
      deck: new MeshStandardMaterial({ color: '#a77d58', roughness: 0.82 }),
      timber: new MeshStandardMaterial({ color: '#c39a6b', roughness: 0.7 }),
      dark: new MeshStandardMaterial({ color: '#6e4a2e', roughness: 0.75 }),
      roof: new MeshStandardMaterial({ color: '#d7c08e', roughness: 0.95 }),
      top: new MeshStandardMaterial({ color: '#f2efe8', roughness: 0.35 }),
      steel: new MeshStandardMaterial(libraryParameters('brushed-steel')),
      fridge: new MeshStandardMaterial({
        color: '#eaf6fa',
        emissive: '#bfe6f2',
        emissiveIntensity: 0.55,
        roughness: 0.2,
      }),
      /* Painted timber: matte, no sheen to catch the sky as a slab. */
      board: new MeshStandardMaterial({ map: board, roughness: 0.92, envMapIntensity: 0.25 }),
      menu: new MeshStandardMaterial({ map: menu, roughness: 0.8 }),
      awning: new MeshStandardMaterial({ map: awning, roughness: 0.85 }),
      bulb: new MeshStandardMaterial({
        color: '#fff3d0',
        emissive: '#ffd98a',
        emissiveIntensity: 1.4,
      }),
      textures: [board, menu, awning],
    };
  }, []);
  useEffect(
    () => () => {
      for (const t of m.textures) t?.dispose();
      for (const v of Object.values(m)) if (v instanceof MeshStandardMaterial) v.dispose();
    },
    [m],
  );
  const w = BAR.width;
  const d = BAR.depth;
  const h = BAR.height;
  const front = -d / 2;
  return (
    <group name="coast-beach-bar" position={[BAR.x, BAR_DECK_Y, BAR.z]}>
      {/* The deck on its piles, wider than the kiosk. */}
      <mesh material={m.deck} position={[0, -0.08, -0.6]} receiveShadow castShadow>
        <boxGeometry args={[w + 1.6, 0.16, d + 2.4]} />
      </mesh>
      {/* The back wall, slatted, and the two side walls. */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh
          key={`slat-${String(i)}`}
          material={i % 2 === 0 ? m.timber : m.dark}
          position={[0, 0.18 + i * 0.19, d / 2]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[w, 0.17, 0.06]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh
          key={`side-${String(s)}`}
          material={m.timber}
          position={[(s * w) / 2, h / 2, 0.5]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.08, h, d - 1]} />
        </mesh>
      ))}
      {/* Corner posts and the roof, tipped back, with a deep overhang. */}
      {[-1, 1].map((s) => (
        <mesh
          key={`post-${String(s)}`}
          material={m.dark}
          position={[(s * w) / 2, h / 2, front]}
          castShadow
        >
          <boxGeometry args={[0.14, h, 0.14]} />
        </mesh>
      ))}
      <mesh
        material={m.roof}
        position={[0, h + 0.12, -0.2]}
        rotation-x={0.08}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w + 1.2, 0.22, d + 1.6]} />
      </mesh>
      <mesh material={m.dark} position={[0, h + 0.02, front - 0.98]} castShadow>
        <boxGeometry args={[w + 1.24, 0.18, 0.06]} />
      </mesh>
      {/* The striped awning under the roof's lip. */}
      <mesh material={m.awning} position={[0, h - 0.18, front - 0.9]} rotation-x={-0.5}>
        <planeGeometry args={[w + 1, 0.55]} />
      </mesh>
      {/* The name board on the roof's front. */}
      <group position={[0, h + 0.62, front - 0.7]} rotation-x={-0.06}>
        {/* A dark timber batten frame behind the painted planks. */}
        <mesh material={m.dark} castShadow>
          <boxGeometry args={[4.76, 1.0, 0.07]} />
        </mesh>
        {/* Painted both sides: read from the sand and from the promenade. */}
        <mesh material={m.board} position-z={-0.037} rotation-y={Math.PI}>
          <planeGeometry args={[4.6, 0.86]} />
        </mesh>
        <mesh material={m.board} position-z={0.037}>
          <planeGeometry args={[4.6, 0.86]} />
        </mesh>
      </group>
      {/* The counter: timber front, a white top, and the till's place. */}
      <mesh material={m.timber} position={[0, 0.52, front + 0.32]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.4, 1.04, 0.5]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh
          key={`panel-${String(i)}`}
          material={m.dark}
          position={[-w / 2 + 0.5 + i * 0.56, 0.52, front + 0.06]}
        >
          <boxGeometry args={[0.04, 0.9, 0.02]} />
        </mesh>
      ))}
      <mesh material={m.top} position={[0, 1.07, front + 0.28]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.2, 0.06, 0.7]} />
      </mesh>
      {/* Behind the counter: shelves of bottles, the fridge, the freezer, a coffee machine. */}
      {[1.35, 1.75].map((y) => (
        <group key={`shelf-${String(y)}`}>
          <mesh material={m.timber} position={[-1.4, y, d / 2 - 0.2]}>
            <boxGeometry args={[3.2, 0.04, 0.28]} />
          </mesh>
          {Array.from({ length: 11 }, (_, i) => (
            <mesh key={i} position={[-2.85 + i * 0.29, y + 0.13, d / 2 - 0.2]} castShadow>
              <cylinderGeometry args={[0.04, 0.045, 0.22, 10]} />
              <meshStandardMaterial
                color={BOTTLES[(i + Math.round(y * 10)) % BOTTLES.length] ?? '#4f7a9a'}
                roughness={0.15}
                metalness={0.1}
                transparent
                opacity={0.88}
              />
            </mesh>
          ))}
        </group>
      ))}
      <RoundedBox
        args={[0.9, 1.9, 0.7]}
        radius={0.04}
        smoothness={3}
        position={[2.6, 0.95, d / 2 - 0.45]}
        castShadow
      >
        <meshStandardMaterial color="#e9ecee" roughness={0.35} metalness={0.2} />
      </RoundedBox>
      <mesh material={m.fridge} position={[2.6, 1.0, d / 2 - 0.81]}>
        <planeGeometry args={[0.74, 1.6]} />
      </mesh>
      <mesh material={m.steel} position={[0.9, 1.25, d / 2 - 0.35]} castShadow>
        <boxGeometry args={[0.5, 0.42, 0.4]} />
      </mesh>
      <RoundedBox
        args={[1.3, 0.85, 0.7]}
        radius={0.05}
        smoothness={3}
        position={[1.9, 0.43, front - 0.75]}
        castShadow
      >
        <meshStandardMaterial color="#f2f0eb" roughness={0.4} />
      </RoundedBox>
      <mesh position={[1.9, 0.87, front - 0.75]}>
        <boxGeometry args={[1.2, 0.02, 0.6]} />
        <meshStandardMaterial
          color="#cfe9f2"
          roughness={0.05}
          metalness={0.2}
          transparent
          opacity={0.6}
        />
      </mesh>
      {/* The chalk menu on its easel by the corner. */}
      <group position={[-w / 2 - 0.4, 0, front - 1.1]} rotation-y={0.5}>
        <mesh material={m.menu} position={[0, 0.78, 0]} rotation-x={-0.12} castShadow>
          <boxGeometry args={[0.66, 0.88, 0.04]} />
        </mesh>
        <mesh material={m.dark} position={[0, 0.42, 0.18]} rotation-x={0.35}>
          <boxGeometry args={[0.05, 0.9, 0.05]} />
        </mesh>
      </group>
      {/* Stools along the counter. */}
      {BAR_STOOLS.map(([x, z]) => (
        <group key={`stool-${String(x)}`} position={[x - BAR.x, 0, z - BAR.z]}>
          <mesh material={m.steel} position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.03, 0.05, 0.72, 8]} />
          </mesh>
          <mesh material={m.timber} position={[0, 0.74, 0]} castShadow>
            <cylinderGeometry args={[0.19, 0.18, 0.06, 18]} />
          </mesh>
        </group>
      ))}
      {/* Two tables, each with a small umbrella. */}
      {BAR_TABLES.map(([x, z]) => (
        <group key={`table-${String(x)}`} position={[x - BAR.x, -0.02, z - BAR.z]}>
          <mesh material={m.timber} position={[0, 0.72, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.45, 0.45, 0.05, 20]} />
          </mesh>
          <mesh material={m.steel} position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.03, 0.2, 0.72, 10]} />
          </mesh>
          <mesh material={m.steel} position={[0, 1.3, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.2, 6]} />
          </mesh>
          <mesh position={[0, 1.92, 0]} castShadow>
            <coneGeometry args={[1.0, 0.36, 8, 1, true]} />
            <meshStandardMaterial color="#e0533f" roughness={0.85} side={2} />
          </mesh>
        </group>
      ))}
      {/* The string of lamps from post to post and out to the tables. */}
      {Array.from({ length: 15 }, (_, i) => {
        const u = i / 14;
        const x = -w / 2 - 5 + u * (w + 10);
        const sag = Math.sin(u * Math.PI * 3) ** 2 * 0.35;
        return (
          <mesh
            key={`bulb-${String(i)}`}
            material={m.bulb}
            position={[x, h - 0.2 - sag, front - 1.6]}
          >
            <sphereGeometry args={[0.06, 8, 6]} />
          </mesh>
        );
      })}
    </group>
  );
}
