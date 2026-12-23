/**
 * Lane 11's places, drawn: Glasswharf Plaza, Forkyard and the two showrooms.
 *
 * `HouseScene` draws each place's floor, walls and furniture from its
 * `InteriorDef`; this adds what belongs to the brands (the fronts, the
 * counters, the signs, the bays) and the people, by place id. One switch, so
 * `FlatGame` mounts one component for all four.
 */

import { useMemo } from 'react';
import { Pane } from './Pane.tsx';
import {
  CROWD_LOD_BANDS,
  FORKYARD_COUNTERS,
  FORKYARD_CROWD,
  FORKYARD_DIRECTORY,
  FORKYARD_PLACE,
  FORKYARD_TENANTS,
  FORKYARD_TOTEM,
  GATE_TIER,
  GLASSWHARF,
  GLASSWHARF_CROWD,
  GLASSWHARF_GALLERY,
  GLASSWHARF_PLAZA,
  GLASSWHARF_UNITS,
  KEYTURN_PLACE,
  KEYTURN_SHOWROOM,
  SHORT_LEASE_SHOWROOM,
  SHORT_LEASE_SHOWROOM_PLACE,
  brandById,
  type Brand,
} from '@roomate/content';
import { lightHour } from '../winter/light.ts';
import { PlacePeople } from '../people/PlacePeople.tsx';
import { FoodCounter } from './FoodCounter.tsx';
import { isNight } from './finish.ts';
import { MallDoors } from './MallDoors.tsx';
import { ForkyardTotem, Podium, WaterGrid } from './PlazaParts.tsx';
import { DryPlaces } from './DryPlaces.tsx';
import { PlazaCheer } from './PlazaCheer.tsx';
import { PlazaFloor } from './PlazaFloor.tsx';
import { PlazaKiosk } from './PlazaKiosk.tsx';
import { PlazaNeighbours } from './PlazaNeighbours.tsx';
import { PlazaWalls } from './PlazaWalls.tsx';
import { ShopFronts } from './ShopFronts.tsx';
import type { Front } from './shopFronts.ts';
import { ShowroomParts } from './ShowroomParts.tsx';
import { StreetLook } from './StreetLook.tsx';
import { Together } from './Together.tsx';

/** The gallery's floor over the plaza's, metres. */
const GALLERY_FLOOR = 4.75;

/** Every front on the plaza: the podium's shops, Aisle Nine, and the boutiques on the gallery. */
const PLAZA_FRONTS: readonly Front[] = [
  ...GLASSWHARF_UNITS.map((slot) => ({ slot, floor: 0 })),
  ...GLASSWHARF_GALLERY.map((slot) => ({ slot, floor: GALLERY_FLOOR })),
].flatMap(({ slot, floor }) => {
  const brand = brandById(slot.brandId);
  return brand === undefined ? [] : [{ slot, brand, floor }];
});
const PLAZA_BRANDS = PLAZA_FRONTS.map(({ brand }) => brand);

function Plaza({
  night,
  hour,
  clock,
}: {
  readonly night: boolean;
  /** The hour the light is at, and the hour it is. */
  readonly hour: number;
  readonly clock: number;
}): React.JSX.Element {
  return (
    <>
      <StreetLook clock={clock} />
      <Together when={night}>
        <Podium width={GLASSWHARF_PLAZA.width} night={night} />
        <ShopFronts fronts={PLAZA_FRONTS} brands={PLAZA_BRANDS} night={night} />
        <MallDoors night={night} />
        <PlazaWalls brands={PLAZA_BRANDS} night={night} />
        <ForkyardTotem {...FORKYARD_TOTEM} night={night} />
        <PlazaKiosk night={night} />
      </Together>
      <PlazaCheer night={night} />
      <DryPlaces />
      <PlazaFloor night={night} />
      <WaterGrid night={night} />
      <PlazaNeighbours night={night} hour={hour} />
      <PlacePeople crowd={GLASSWHARF_CROWD} bands={CROWD_LOD_BANDS[GATE_TIER]} />
    </>
  );
}

/** The escalator head, down to the plaza: glass sides, so whoever steps off it is seen, and a lit comb plate. */
function EscalatorHead({ night }: { readonly night: boolean }): React.JSX.Element {
  return (
    <group position={[20, 0, 27.5]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.75, 0, 0]}>
          <mesh position={[0, 0.97, 0]}>
            <boxGeometry args={[0.05, 0.03, 1.4]} />
            <meshStandardMaterial color="#8d979c" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.02, 0.9, 1.34]} />
            <Pane />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[0.12, 0.06, 1.4]} />
            <meshStandardMaterial color="#c3c8cd" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.3, 1.4]} />
        <meshStandardMaterial color="#5c6166" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.02, -0.7]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.3, 0.08]} />
        {night ? (
          <meshBasicMaterial color="#ffd27a" toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#e0b44a" />
        )}
      </mesh>
    </group>
  );
}

function Forkyard({ night }: { readonly night: boolean }): React.JSX.Element {
  const brands = useMemo(
    () => FORKYARD_TENANTS.map((id) => brandById(id)).filter((b): b is Brand => b !== undefined),
    [],
  );
  return (
    <>
      {FORKYARD_COUNTERS.map((slot) => {
        const brand = brandById(slot.brandId);
        return brand === undefined ? null : (
          <FoodCounter key={slot.id} slot={slot} brand={brand} brands={brands} night={night} />
        );
      })}
      <EscalatorHead night={night} />
      <ForkyardTotem {...FORKYARD_DIRECTORY} night={night} />
      <PlacePeople crowd={FORKYARD_CROWD} />
    </>
  );
}

export interface CommercePlaceProps {
  readonly place: string;
  /** The hour, 0 to 24: signs light by it. */
  readonly hour: number;
}

export function CommercePlace({ place, hour }: CommercePlaceProps): React.JSX.Element | null {
  /* Out of doors the lamps go by the season's light, as on the Row. */
  if (place === GLASSWHARF) {
    const light = lightHour(hour);
    return <Plaza night={isNight(light)} clock={hour} hour={light} />;
  }
  const night = isNight(hour);
  if (place === FORKYARD_PLACE) return <Forkyard night={night} />;
  const showroom =
    place === KEYTURN_PLACE
      ? KEYTURN_SHOWROOM
      : place === SHORT_LEASE_SHOWROOM_PLACE
        ? SHORT_LEASE_SHOWROOM
        : null;
  if (showroom === null) return null;
  const brand = brandById(showroom.brandId);
  if (brand === undefined) return null;
  return (
    <>
      <ShowroomParts showroom={showroom} brand={brand} night={night} />
      <PlacePeople crowd={showroom.crowd} />
    </>
  );
}
