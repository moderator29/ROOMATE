/**
 * Riverside International's identity in the world: the airport's name in
 * lit letters standing on the kerb canopy over the doors, "Terminal 1
 * Departures" on the west wing's roof edge read from the road in, a backlit header
 * over every check-in desk (its number first, then its airline), the
 * airside cafe's and shop's lit signs, the road gantry, and every kit sign
 * on the kerb and at the gates (`content/wayfinding/airport.ts`).
 *
 * Letters and lightboxes are canvases painted once (repainted when the
 * brand face arrives, and between day and night for the halo); every kit
 * sign is one SignKit batch. Signs inside the hall hide while they stand
 * between the camera and the player, as the boards do.
 */

import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace, type Group } from 'three';
import {
  AIRLINES,
  AIRPORT_GANTRY,
  AIRPORT_IDENTITY,
  AIRPORT_OUTLETS,
  AIRPORT_SIGN_COPY,
  CHECKIN_DESKS,
  RIVERSIDE_INTL,
  airportSigns,
  brandById,
  AIRPORT_PLACES,
  type InteriorObjectDef,
  type LandsidePlace,
} from '@roomate/content';
import { SignKit } from '../../wayfinding/SignKit.tsx';
import { signCell, signSheet } from '../../commerce/brandTextures.ts';
import { useCutaway } from '../useCutaway.ts';
import { LANDSIDE } from '../buildings/landsidePlan.ts';
import { HALL, heightAt } from '../buildings/hallCeilingShape.ts';
import { whenBrandFaceLoads } from './roomateMark.ts';
import {
  paintDeskHeader,
  paintFascia,
  paintPlaceLetters,
  paintTerminalLetters,
} from './airportSigns.ts';

/** Canvas pixels per metre of a lightbox; lit letters are drawn coarser, they are big. */
const PX = 420;
const LETTER_PX = 64;

/** The lit letters' sizes and places, in the landside's own metres. */
const ROOF_EDGE = LANDSIDE.wingZ[1] + 6;
const LETTERS = {
  west: { x: -30, width: 26, height: 3 },
  canopy: { x: 22, width: 30, height: 2.1 },
  /* Arrivals on the east wing's edge, the twin of departures on the west. */
  east: { x: 87, width: 24, height: 3 },
  /* The rail link on the station's roof edge, read from the forecourt (it faces the terminal). */
  rail: { x: 32, width: 22, height: 2.2 },
  /* The car park's name over its entry, read from the through road and the kerb. */
  parking: { x: 130, width: 18, height: 2.6 },
} as const;

/** One painter per place, made once: the canvas repaints when night falls. */
function usePlacePaint(place: LandsidePlace, night: boolean): (canvas: HTMLCanvasElement) => void {
  return useMemo(
    () => (canvas: HTMLCanvasElement) => paintPlaceLetters(canvas, place, night),
    [place, night],
  );
}

/** The canopy sign's band: how far it stands up off the canopy, its depth and margin round the letters. */
const SIGN_FRAME = { legs: 0.55, depth: 0.35, margin: 0.6 } as const;

/** The desk header lightbox: wide, short, on two stems from the back of the desk. */
const HEADER = { width: 1.8, height: 0.44, y: 2.05, back: 0.3, depth: 0.08 } as const;

function useCanvas(
  width: number,
  height: number,
  paint: (canvas: HTMLCanvasElement) => void,
): CanvasTexture {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.round(width));
    canvas.height = Math.max(2, Math.round(height));
    paint(canvas);
    const made = new CanvasTexture(canvas);
    made.colorSpace = SRGBColorSpace;
    made.anisotropy = 8;
    return made;
  }, [width, height, paint]);
  useEffect(() => {
    whenBrandFaceLoads(() => {
      if (texture.image instanceof HTMLCanvasElement) paint(texture.image);
      texture.needsUpdate = true;
    });
    return () => texture.dispose();
  }, [texture, paint]);
  return texture;
}

/**
 * A run of lit letters standing on an edge, facing the road (+z, or turned
 * by `turn`). With `frame`, they are mounted on a charcoal sign band that
 * stands clear of the edge on three legs, so every letter is whole against
 * a dark ground, with a thin lit line under it.
 */
function LitLetters({
  paint,
  at,
  turn = 0,
  width,
  height,
  night,
  frame = false,
}: {
  readonly paint: (canvas: HTMLCanvasElement) => void;
  readonly at: readonly [number, number, number];
  readonly turn?: number;
  readonly width: number;
  readonly height: number;
  readonly night: boolean;
  readonly frame?: boolean;
}): React.JSX.Element {
  const texture = useCanvas(width * LETTER_PX, height * LETTER_PX, paint);
  const lift = frame ? SIGN_FRAME.legs : 0;
  const band: readonly [number, number] = [
    width + SIGN_FRAME.margin * 2,
    height + SIGN_FRAME.margin,
  ];
  return (
    <group position={[at[0], at[1], at[2]]} rotation-y={turn}>
      <mesh position={[0, lift + height / 2, frame ? SIGN_FRAME.depth / 2 + 0.02 : 0]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.08}
          toneMapped={false}
          color={night ? '#ffffff' : '#e9e6de'}
        />
      </mesh>
      {frame ? (
        <>
          <mesh position={[0, lift + height / 2, 0]} castShadow>
            <boxGeometry args={[band[0], band[1], SIGN_FRAME.depth]} />
            <meshStandardMaterial color="#202327" metalness={0.5} roughness={0.45} />
          </mesh>
          <mesh position={[0, lift - band[1] / 2 + height / 2 + 0.03, SIGN_FRAME.depth / 2 + 0.01]}>
            <boxGeometry args={[band[0], 0.05, 0.02]} />
            <meshBasicMaterial color={night ? '#ffd99a' : '#c9c3b6'} toneMapped={false} />
          </mesh>
          {[-0.42, 0, 0.42].map((k) => (
            <mesh key={k} position={[k * width, lift / 2, 0]}>
              <boxGeometry args={[0.3, lift, 0.3]} />
              <meshStandardMaterial color="#2a2d31" metalness={0.5} roughness={0.45} />
            </mesh>
          ))}
        </>
      ) : null}
    </group>
  );
}

/** A desk's backlit header over its two stems. */
function DeskHeader({
  desk,
  number,
  airline,
}: {
  readonly desk: InteriorObjectDef;
  readonly number: string;
  readonly airline: (typeof AIRLINES)[keyof typeof AIRLINES];
}): React.JSX.Element {
  const paint = useMemo(
    () => (canvas: HTMLCanvasElement) => paintDeskHeader(canvas, airline, number),
    [airline, number],
  );
  const texture = useCanvas(HEADER.width * PX, HEADER.height * PX, paint);
  const z = desk.z - HEADER.back;
  const face = useCutaway<Group>(useMemo(() => [{ x: desk.x, y: HEADER.y, z }], [desk.x, z]));
  const stem = HEADER.y - desk.height;
  return (
    <group position={[desk.x, 0, z]}>
      {[-0.7, 0.7].map((dx) => (
        <mesh key={dx} position={[dx, desk.height + stem / 2, -0.02]}>
          <cylinderGeometry args={[0.018, 0.018, stem, 8]} />
          <meshStandardMaterial color="#7d848c" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <group ref={face} position={[0, HEADER.y, 0]}>
        <mesh position={[0, 0, -HEADER.depth / 2]}>
          <boxGeometry args={[HEADER.width + 0.05, HEADER.height + 0.05, HEADER.depth]} />
          <meshStandardMaterial color="#25282c" metalness={0.45} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.002]}>
          <planeGeometry args={[HEADER.width, HEADER.height]} />
          <meshBasicMaterial map={texture} toneMapped={false} color="#ececec" />
        </mesh>
      </group>
    </group>
  );
}

/** A two-sided lightbox hung from the ceiling over a counter. */
function HangingBox({
  at,
  width,
  height,
  texture,
}: {
  readonly at: readonly [number, number, number];
  readonly width: number;
  readonly height: number;
  readonly texture: CanvasTexture | null;
}): React.JSX.Element | null {
  const face = useCutaway<Group>(useMemo(() => [{ x: at[0], y: at[1], z: at[2] }], [at]));
  const rod = heightAt(at[2]) - at[1] - height / 2;
  if (texture === null) return null;
  return (
    <group position={[at[0], at[1], at[2]]}>
      {[-width * 0.36, width * 0.36].map((dx) => (
        <mesh key={dx} position={[dx, height / 2 + rod / 2, 0]}>
          <cylinderGeometry args={[0.014, 0.014, rod, 6]} />
          <meshStandardMaterial color="#9aa1a8" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <group ref={face}>
        <mesh>
          <boxGeometry args={[width + 0.05, height + 0.05, 0.1]} />
          <meshStandardMaterial color="#25282c" metalness={0.45} roughness={0.4} />
        </mesh>
        {[1, -1].map((side) => (
          <mesh
            key={side}
            position={[0, 0, side * 0.052]}
            rotation={[0, side > 0 ? 0 : Math.PI, 0]}
          >
            <planeGeometry args={[width, height]} />
            <meshBasicMaterial map={texture} toneMapped={false} color="#e6e6e6" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The cafe's own chain sign, from the brand pipeline. */
function useCafeSign(night: boolean): CanvasTexture | null {
  const brand = brandById(AIRPORT_OUTLETS.cafeBrand);
  const sheet = useMemo(
    () => (brand === undefined ? null : signSheet([brand], night ? 'night' : 'day')),
    [brand, night],
  );
  return useMemo(() => {
    if (sheet === null || brand === undefined) return null;
    const cell = signCell(sheet, brand.id);
    return cell instanceof CanvasTexture ? cell : null;
  }, [sheet, brand]);
}

/** The road gantry's two posts and its beam: the sign kit hangs the panels on it. */
function Gantry(): React.JSX.Element {
  const g = AIRPORT_GANTRY;
  const span = g.posts[1] - g.posts[0];
  return (
    <group position={[g.x, 0, 0]}>
      {g.posts.map((z) => (
        <mesh key={z} position={[0, g.top / 2, z]} castShadow>
          <cylinderGeometry args={[0.22, 0.28, g.top, 12]} />
          <meshStandardMaterial color="#8d949b" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0.1, g.top - 0.4, (g.posts[0] + g.posts[1]) / 2]} castShadow>
        <boxGeometry args={[0.5, 0.8, span]} />
        <meshStandardMaterial color="#8d949b" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

const DESKS = CHECKIN_DESKS.flatMap((entry) => {
  const desk = RIVERSIDE_INTL.objects.find((o) => o.id === entry.id);
  return desk === undefined ? [] : [{ ...entry, desk }];
});

const CAFE = RIVERSIDE_INTL.objects.find((o) => o.id === 'air-cafe-counter');
const SHOP = RIVERSIDE_INTL.objects.find((o) => o.id === 'air-shop-till');

/** Inside the hall the rods go up to its ceiling; outside, to the canopy or a metre up. */
function ceilingAt(x: number, z: number): number {
  const inside = x > HALL.x0 && x < HALL.x1 && z > HALL.z0 && z < HALL.z1;
  return inside ? heightAt(z) : LANDSIDE.canopy.y - 0.25;
}

export function AirportBrand({ hour }: { readonly hour: number }): React.JSX.Element {
  const night = hour < 7 || hour >= 17.5;
  const signs = useMemo(() => airportSigns(), []);
  const shopPaint = useMemo(
    () => (canvas: HTMLCanvasElement) => paintFascia(canvas, AIRPORT_OUTLETS.shop),
    [],
  );
  const shopTexture = useCanvas(2.4 * PX, 0.56 * PX, shopPaint);
  const cafeTexture = useCafeSign(night);
  const id = AIRPORT_IDENTITY;
  const departuresPaint = useMemo(
    () => (canvas: HTMLCanvasElement) =>
      paintTerminalLetters(canvas, id.terminal, `  ${AIRPORT_SIGN_COPY.departures}`, night),
    [id.terminal, night],
  );
  const namePaint = useMemo(
    () => (canvas: HTMLCanvasElement) =>
      paintTerminalLetters(canvas, id.short, '  International', night),
    [id.short, night],
  );
  const arrivalsPaint = usePlacePaint(AIRPORT_PLACES.arrivals, night);
  const railPaint = usePlacePaint(AIRPORT_PLACES.rail, night);
  const parkingPaint = usePlacePaint(AIRPORT_PLACES.parking, night);
  const garage = LANDSIDE.garage;
  return (
    <group name="airport-brand">
      <LitLetters
        paint={departuresPaint}
        at={[LETTERS.west.x, LANDSIDE.wingEaves + 0.1, ROOF_EDGE + 0.3]}
        width={LETTERS.west.width}
        height={LETTERS.west.height}
        night={night}
      />
      <LitLetters
        paint={arrivalsPaint}
        at={[LETTERS.east.x, LANDSIDE.wingEaves + 0.1, ROOF_EDGE + 0.3]}
        width={LETTERS.east.width}
        height={LETTERS.east.height}
        night={night}
      />
      <LitLetters
        paint={railPaint}
        frame
        turn={Math.PI}
        at={[LETTERS.rail.x, LANDSIDE.monorailDeck + 4.95, LANDSIDE.monorailZ - 7.8]}
        width={LETTERS.rail.width}
        height={LETTERS.rail.height}
        night={night}
      />
      <LitLetters
        paint={parkingPaint}
        frame
        turn={Math.PI}
        at={[LETTERS.parking.x, (garage.decks - 1) * garage.storey + 1.2, garage.z0 - 0.4]}
        width={LETTERS.parking.width}
        height={LETTERS.parking.height}
        night={night}
      />
      <LitLetters
        paint={namePaint}
        frame
        at={[LETTERS.canopy.x, LANDSIDE.canopy.y + 0.25, LANDSIDE.canopy.z1 - 0.6]}
        width={LETTERS.canopy.width}
        height={LETTERS.canopy.height}
        night={night}
      />
      {DESKS.map(({ id: deskId, number, airline, desk }) => (
        <DeskHeader key={deskId} desk={desk} number={number} airline={AIRLINES[airline]} />
      ))}
      {CAFE === undefined ? null : (
        <HangingBox
          at={[CAFE.x, 2.75, CAFE.z - 0.2]}
          width={2.4}
          height={0.6}
          texture={cafeTexture}
        />
      )}
      {SHOP === undefined ? null : (
        <HangingBox
          at={[SHOP.x - 0.8, 2.75, SHOP.z + 1.4]}
          width={2.4}
          height={0.56}
          texture={shopTexture}
        />
      )}
      <Gantry />
      <SignKit signs={signs} ceilingAt={ceilingAt} glow={night ? 0.85 : 0.55} />
    </group>
  );
}
