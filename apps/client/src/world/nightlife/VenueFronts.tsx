/**
 * The quarter's five venue fronts and the street's own signs.
 *
 * Every front is the kit's (`kit/VenueSignage.tsx`), drawn from the venue's
 * sign form and colours in content. What is here on top is each door's
 * own treatment, the part no kit can guess:
 *
 * - Small Hours: the awning carried round the cut corner, the vertical
 *   blade on the corner (the corner reference's neon blade), the lit menu
 *   board with the real prices.
 * - Thin Air: the lobby canopy and, nine floors up, a glass rail, a timber
 *   pergola strung with bulbs, the name on the roof edge.
 * - The Deep End: the arched baths door outlined in its tube colour, a
 *   shutter by day, the poster wall of the week.
 * - The gable tower's event screen, the "Late Lane" sign in the arch, the
 *   searchlights on a headline night.
 *
 * Every word on a board comes from the programme (`playbill.ts`).
 */

import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, MeshBasicMaterial, MeshLambertMaterial, TorusGeometry } from 'three';
import {
  DEEP_END,
  SMALL_HOURS,
  THIN_AIR,
  VENUE_FRONTS,
  formatCoins,
  nightVenueById,
  quarterHeight,
  type NightVenue,
} from '@roomate/content';
import { BulbOutline } from './kit/BulbOutline.tsx';
import { atFront, frontFrame } from './kit/frontFrame.ts';
import { Searchlights } from './kit/Searchlights.tsx';
import { SignPlane } from './kit/SignPlane.tsx';
import { bladeSign, boardSign, doorwayGlow, nameSign, posterSheet } from './kit/signs.ts';
import { VenueSignage } from './kit/VenueSignage.tsx';
import type { Placement } from './Instances.tsx';
import { ARCH } from './layout.ts';
import { marqueeLines, screenLines, weekPosters } from './playbill.ts';

const EAST = Math.PI / 2;
const PARADE_HOUSE_TOP = quarterHeight(9);
const SEARCHLIGHTS: readonly (readonly [number, number, number])[] = [
  [30, 14.4, -60],
  [-18, 11.4, -70],
];

function venue(id: string): NightVenue {
  const found = nightVenueById(id);
  if (found === undefined) throw new Error(`No venue ${id}`);
  return found;
}

interface FrontsProps {
  /** 0 by day, 1 at night. */
  readonly night: number;
  /** Venues open at this minute: lit, doors open. The rest are dark and shuttered. */
  readonly open: ReadonlySet<string>;
  readonly day: number;
  readonly seed: number;
  /** A headline night is on: the searchlights sweep. */
  readonly headline: boolean;
}

export function VenueFronts({ night, open, day, seed, headline }: FrontsProps): React.JSX.Element {
  const isNight = night > 0.5;
  const lit = (id: string): number => (isNight && open.has(id) ? 1 : 0);
  const small = venue(SMALL_HOURS);
  const thin = venue(THIN_AIR);
  const deep = venue(DEEP_END);

  const signs = useMemo(() => {
    const screen = screenLines(day, seed);
    return {
      smallBlade: bladeSign(small),
      smallName: nameSign(small, false),
      thinRoof: nameSign(thin),
      screen: boardSign(
        [
          { text: screen[0], colour: '#ffffff', size: 90 },
          { text: screen[1], colour: deep.palette.secondary, size: 200 },
          { text: screen[2], colour: deep.palette.accent, size: 80 },
        ],
        1280,
        760,
        '#07060f',
      ),
      laneSign: boardSign(
        [{ text: 'LATE LANE', colour: '#ff5fb2', size: 150 }],
        900,
        220,
        'rgba(0,0,0,0)',
      ),
      menuBoard: boardSign(
        small.menu.slice(0, 5).map((line) => ({
          text: `${line.name.toUpperCase()}  ${formatCoins(line.priceMinor)}`,
          colour: '#ffe6c2',
          size: 44,
          font: 'rounded-heavy' as const,
        })),
        640,
        420,
        '#1d0d0b',
        small.palette.secondary,
      ),
      posters: posterSheet(weekPosters(day, seed)),
      doorway: doorwayGlow(deep.palette.accent, deep.palette.secondary),
    };
  }, [day, seed, small, thin, deep]);
  useEffect(
    () => () => {
      for (const sign of Object.values(signs)) sign.texture.dispose();
    },
    [signs],
  );

  const boards = useMemo(
    () =>
      new Map(VENUE_FRONTS.map((front) => [front.venueId, marqueeLines(front.venueId, day, seed)])),
    [day, seed],
  );

  const mats = useMemo(
    () => ({
      awning: new MeshLambertMaterial({
        color: small.palette.primary,
        emissive: new Color(small.palette.primary),
        emissiveIntensity: lit(SMALL_HOURS) > 0 ? 0.3 : 0,
        side: DoubleSide,
      }),
      opening: new MeshBasicMaterial({
        map: signs.doorway.texture,
        color: new Color(1, 1, 1).multiplyScalar(lit(DEEP_END) > 0 ? 1.25 : 0.25),
        toneMapped: lit(DEEP_END) <= 0,
      }),
      bracket: new MeshLambertMaterial({ color: '#2b2e34' }),
      frameEdge: new MeshBasicMaterial({
        color: new Color('#c9cfdb').multiplyScalar(isNight ? 1.6 : 0.8),
        toneMapped: !isNight,
      }),
      metal: new MeshLambertMaterial({ color: '#25282e' }),
      shutter: new MeshLambertMaterial({ color: '#8a8d92' }),
      glassRail: new MeshLambertMaterial({
        color: '#a8c8d4',
        transparent: true,
        opacity: 0.28,
        side: DoubleSide,
      }),
      timber: new MeshLambertMaterial({ color: '#6b4a30' }),
      soffit: new MeshBasicMaterial({
        color: lit(THIN_AIR) > 0 ? new Color('#fff2d8').multiplyScalar(1.7) : new Color('#cfc8b8'),
        toneMapped: lit(THIN_AIR) <= 0,
      }),
      tube: new MeshBasicMaterial({
        color: new Color(deep.palette.secondary).multiplyScalar(lit(DEEP_END) > 0 ? 3 : 0.35),
        toneMapped: lit(DEEP_END) <= 0,
      }),
      screen: new MeshLambertMaterial({ color: '#0b0b0d' }),
    }),
    [isNight, open, small, deep, signs],
  );
  useEffect(
    () => () => {
      for (const material of Object.values(mats)) material.dispose();
    },
    [mats],
  );

  const archOutline = useMemo(() => new TorusGeometry(1.8, 0.06, 8, 32, Math.PI), []);
  const pergolaBulbs = useMemo(() => {
    const out: Placement[] = [];
    for (let x = -49; x <= -27; x += 0.45) {
      for (const z of [-13.5, -17, -20.5]) {
        const u = (x + 49) / 22;
        out.push({ x, y: PARADE_HOUSE_TOP + 2.9 - Math.sin(u * Math.PI * 4) ** 2 * 0.25, z });
      }
    }
    return out;
  }, []);

  const deepFront = VENUE_FRONTS.find((front) => front.venueId === DEEP_END);
  const deepFrame = deepFront === undefined ? undefined : frontFrame(deepFront);

  return (
    <group>
      {VENUE_FRONTS.map((front) => {
        const frame = frontFrame(front);
        const place = nightVenueById(front.venueId);
        if (frame === undefined || place === undefined) return null;
        return (
          <VenueSignage
            key={front.venueId}
            venue={place}
            frame={frame}
            lit={lit(front.venueId)}
            board={boards.get(front.venueId)}
          />
        );
      })}

      {/* Small Hours: the awning carried round the cut corner, the corner blade, the menu. */}
      <group>
        <mesh
          material={mats.awning}
          position={[-1.35, 3.55, -12.35]}
          rotation={[0, Math.PI / 4, 0]}
        >
          <boxGeometry args={[5.66, 0.05, 1.9]} />
        </mesh>
        <mesh material={mats.awning} position={[0.8, 3.55, -19]} rotation={[0, 0, -0.42]}>
          <boxGeometry args={[1.9, 0.05, 8]} />
        </mesh>
        <SignPlane
          sign={signs.smallName}
          width={4.2}
          position={[1.76, 2.86, -19]}
          rotationY={EAST}
          lit={lit(SMALL_HOURS)}
          glow={1.2}
        />
        <mesh material={mats.metal} position={[-1.55, 8.6, -12.55]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[1.3, 1.3 / signs.smallBlade.aspect, 0.12]} />
        </mesh>
        <SignPlane
          sign={signs.smallBlade}
          width={1.2}
          position={[-1.5, 8.6, -12.5]}
          rotationY={Math.PI / 4}
          lit={lit(SMALL_HOURS)}
          halo
          haloColour={small.palette.secondary}
          offset={0.07}
        />
        <SignPlane
          sign={signs.menuBoard}
          width={1.3}
          position={[-13.6, 1.6, -10.94]}
          lit={lit(SMALL_HOURS)}
          glow={1.4}
        />
      </group>

      {/* Thin Air: lobby canopy, and the roof nine floors up. */}
      <group>
        <mesh material={mats.metal} position={[-38, 3.3, -10.0]}>
          <boxGeometry args={[6.4, 0.22, 2.0]} />
        </mesh>
        <mesh material={mats.soffit} position={[-38, 3.18, -10.0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.0, 1.8]} />
        </mesh>
        <mesh material={mats.glassRail} position={[-38, PARADE_HOUSE_TOP + 0.55, -11.3]}>
          <planeGeometry args={[26, 1.1]} />
        </mesh>
        {[-49, -42, -35, -28].flatMap((x) =>
          [-13.5, -20.5].map((z) => (
            <mesh
              key={`${String(x)}:${String(z)}`}
              material={mats.timber}
              position={[x, PARADE_HOUSE_TOP + 1.45, z]}
            >
              <boxGeometry args={[0.16, 2.9, 0.16]} />
            </mesh>
          )),
        )}
        {[-13.5, -20.5].map((z) => (
          <mesh key={z} material={mats.timber} position={[-38.5, PARADE_HOUSE_TOP + 2.95, z]}>
            <boxGeometry args={[22.4, 0.18, 0.2]} />
          </mesh>
        ))}
        <BulbOutline bulbs={pergolaBulbs} lit={lit(THIN_AIR) > 0} colour="#ffc477" size={0.06} />
        <SignPlane
          sign={signs.thinRoof}
          width={11}
          position={[-38, PARADE_HOUSE_TOP + 2.0, -11.1]}
          lit={lit(THIN_AIR)}
          glow={1.9}
          halo
          haloColour={thin.palette.secondary}
        />
      </group>

      {/* The Deep End: the arched baths door, a shutter by day, the posters. */}
      {deepFrame !== undefined && (
        <group>
          <mesh
            material={mats.opening}
            position={atFront(deepFrame, 0, 1.8, 0.03)}
            rotation={[0, deepFrame.rotationY, 0]}
          >
            <planeGeometry args={[3.6, 3.6]} />
          </mesh>
          <mesh
            material={mats.opening}
            position={atFront(deepFrame, 0, 3.6, 0.03)}
            rotation={[0, deepFrame.rotationY, 0]}
          >
            <circleGeometry args={[1.8, 24, 0, Math.PI]} />
          </mesh>
          <mesh
            geometry={archOutline}
            material={mats.tube}
            position={atFront(deepFrame, 0, 3.6, 0.08)}
            rotation={[0, deepFrame.rotationY, 0]}
          />
          {[-1.8, 1.8].map((along) => (
            <mesh key={along} material={mats.tube} position={atFront(deepFrame, along, 1.8, 0.08)}>
              <boxGeometry args={[0.08, 3.6, 0.12]} />
            </mesh>
          ))}
          {lit(DEEP_END) === 0 && (
            <mesh
              material={mats.shutter}
              position={atFront(deepFrame, 0, 1.8, 0.12)}
              rotation={[0, deepFrame.rotationY, 0]}
            >
              <planeGeometry args={[3.5, 3.5]} />
            </mesh>
          )}
          <SignPlane
            sign={signs.posters}
            width={5}
            position={[0.06, 1.7, -33.5]}
            rotationY={EAST}
            lit={isNight ? 1 : 0}
            glow={1.15}
          />
        </group>
      )}

      {/* The gable tower's event screen, and the sign in the lane's arch. */}
      {/* The screen hangs on a steel frame bolted to the gable: rails, brackets, a ledge. */}
      <mesh material={mats.screen} position={[7, 24, -63.55]}>
        <boxGeometry args={[21, 12.6, 0.3]} />
      </mesh>
      {[17.5, 30.5].map((y) => (
        <mesh key={y} material={mats.bracket} position={[7, y, -63.6]}>
          <boxGeometry args={[22.2, 0.4, 0.8]} />
        </mesh>
      ))}
      {[-4, 1.5, 7, 12.5, 18].map((x) => (
        <mesh key={x} material={mats.bracket} position={[x, 16.6, -63.4]} rotation={[0.7, 0, 0]}>
          <boxGeometry args={[0.22, 2.2, 0.22]} />
        </mesh>
      ))}
      {/* A lit edge round the frame, so the screen reads against the night sky. */}
      {[
        [7, 17.75, 22.2, 0.08],
        [7, 30.25, 22.2, 0.08],
      ].map(([x, y, w, h]) => (
        <mesh
          key={`edge-${String(y)}`}
          material={mats.frameEdge}
          position={[x ?? 0, y ?? 0, -63.18]}
        >
          <boxGeometry args={[w ?? 0, h ?? 0, 0.06]} />
        </mesh>
      ))}
      {[-3.85, 17.85].map((x) => (
        <mesh key={`edge-${String(x)}`} material={mats.frameEdge} position={[x, 24, -63.18]}>
          <boxGeometry args={[0.08, 12.6, 0.06]} />
        </mesh>
      ))}
      {[-3.6, 17.6].map((x) => (
        <mesh key={x} material={mats.bracket} position={[x, 24, -63.6]}>
          <boxGeometry args={[0.35, 13.4, 0.8]} />
        </mesh>
      ))}
      <SignPlane
        sign={signs.screen}
        width={20}
        position={[7, 24, -63.38]}
        lit={isNight ? 1 : 0.4}
        glow={1.5}
      />
      <SignPlane
        sign={signs.laneSign}
        width={5}
        position={[ARCH.centreX, ARCH.springY + ARCH.rise - 0.9, ARCH.z + 0.05]}
        lit={isNight ? 1 : 0}
        doubleSided
        halo
        haloColour="#ff5fb2"
      />

      {isNight && headline && <Searchlights at={SEARCHLIGHTS} />}
    </group>
  );
}
