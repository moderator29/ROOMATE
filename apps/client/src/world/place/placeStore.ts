/**
 * Where the player is, and the crossing they are part way through.
 *
 * One store for the whole journey: the flat, the landings, the street. The
 * scene reads `place` and draws whatever interior stands there; the overlay
 * reads `crossing` and shows the honest wait. Nothing here decides anything
 * about the world — the portal data does that, and `arrive.ts` works out the
 * landing point.
 *
 * A crossing is deliberately two beats rather than a fade over a swap: the
 * portal is taken, the overlay comes up and the new place is mounted behind
 * it, and when the portal's own time is up the overlay goes. Nothing cuts and
 * nothing is hidden behind a black screen with a word on it.
 */

import { create } from 'zustand';
import {
  FLAT_START,
  interiorAt,
  HOME_UNIT,
  MARKET_ROW,
  portalById,
  type PortalDef,
  type ThresholdRide,
} from '@roomate/content';
import { buildObstacles } from '@roomate/sim';
import { generateDistrict, type Landing } from '@roomate/world';
import { beginWorld } from '../../perf/worldLoad.ts';
import { placeId } from '@roomate/world';
import { sentBackTo } from '../../platform/comeBack.ts';
import { WORLD, landingFor } from './arrive.ts';
import { onFreeFloor, standingSince } from './standing.ts';
import { standingAt } from '../venue/stands.ts';

export interface Crossing {
  readonly portalId: string;
  readonly kind: PortalDef['kind'];
  /** Where the player is coming out. Shown on the overlay. */
  readonly toName: string;
  /** The floor, or the street: one short line under the name. */
  readonly note: string | null;
  readonly seconds: number;
  /** Page milliseconds it began, for the overlay's own progress. */
  readonly startedAt: number;
}

/** A scene drawn instead of the place (`rides.ts`). */
export interface Aboard {
  readonly kind: ThresholdRide;
  /** Where it is taking him, if it is taking him anywhere. */
  readonly name: string | null;
}

export interface PlaceState {
  /** The place the scene is drawing. */
  readonly place: string;
  /** Where the raccoon stands in it, in that place's own metres. */
  readonly landing: Landing;
  /**
   * Bumped on every arrival. The player's mover watches it and re-places
   * itself: without a key, a raccoon mounted once can never arrive anywhere,
   * which is the bug that kept the front door opening onto nothing.
   */
  readonly arrivals: number;
  readonly crossing: Crossing | null;
  /** Put down somewhere new without a door (a cab, a bus), and it is not ready to be seen yet. */
  readonly placing: boolean;
  /** Where the player was before this place, for a door that turns out to be stuck. */
  readonly from: { readonly place: string; readonly landing: Landing } | null;
  /** What he picked, while he is on his way to it: a shop he is put down in front of. */
  readonly sought: string | null;
  readonly aboard: Aboard | null;
  /** Bumped to build the same place again from nothing. */
  readonly tries: number;
  /** The line a shut door answers with, until it is dismissed. */
  readonly refused: { readonly id: number; readonly line: string } | null;
  readonly take: (portal: PortalDef, now: number, landing?: Landing) => void;
  /** On to a train or a plane, or off it: another scene comes, and has a door of its own. */
  readonly board: (aboard: Aboard | null) => void;
  readonly settle: () => void;
  /** The place would not come: build it again. */
  readonly retry: () => void;
  /** Or give up on it, and stand where the player stood before. */
  readonly goBack: () => void;
  readonly refuse: (line: string) => void;
  readonly clearRefusal: () => void;
  /** Put the player somewhere outright. The shell uses it to start at home. */
  readonly placeAt: (place: string, landing: Landing, sought?: string) => void;
  /**
   * The game is being left for another screen: it opens again where he stands
   * now. No arrival, so nobody is moved by it. Between two places he stands
   * nowhere, and the landing he is on his way to holds.
   */
  readonly holdSpot: () => void;
  /** Another raccoon's first day: at home, on the spot everybody starts on. */
  readonly startOver: () => void;
}

/** Where a session starts: at home, on the spot content names (`FLAT_START`). */
const START: Landing = FLAT_START;

/**
 * `?at=<venue>` starts the session at that shop's counter.
 *
 * A developer instrument, in the same family as `?larder=cooker` and
 * `?recap`: it exists because the proof pack needs the front of six shops,
 * a counter and an interior at five screen sizes, and every one of those is
 * a long walk that software rendering takes minutes over. It moves nobody
 * anywhere a portal could not have taken them, buys nothing and skips no
 * rule — the shop still has to be open to sell. The loop itself is walked on
 * the keys in `tests/e2e/venues.spec.ts`, which is where it is proved.
 *
 * It is gated on `import.meta.env.DEV` for the same reason the other two
 * are, and `docs/DECISIONS.md` settles it: the dev-only instruments stay
 * out of the build. The proof pack and the e2e run both use a Vite dev
 * server, so the gate costs them nothing. Shipped, this would let anyone
 * with the URL open a session standing at a shop counter.
 */
function asked(): { readonly place: string; readonly landing: Landing } | null {
  if (!import.meta.env.DEV) return null;
  if (typeof window === 'undefined') return null;
  const venue = new URLSearchParams(window.location.search).get('at');
  if (venue === null || venue === '') return null;
  const stood = standingAt(generateDistrict(MARKET_ROW), venue);
  /* `&spot=x,z,degrees` puts him down there instead, facing that way: an arrival like any other. */
  const [x, z, turn] = (new URLSearchParams(window.location.search).get('spot') ?? '')
    .split(',')
    .map(Number);
  if (stood === null || x === undefined || z === undefined || turn === undefined) return stood;
  return { ...stood, landing: { x, z, facing: (turn * Math.PI) / 180 } };
}

/* A place this build does not have is no place to stand: he starts at home. And what was floor may be a counter by now. */
function kept(): { readonly place: string; readonly landing: Landing } | null {
  const spot = sentBackTo();
  if (spot === null) return null;
  if (!WORLD.nodes.has(placeId(...spot.place.split('/')))) return null;
  const interior = interiorAt(spot.place);
  if (interior === null) return spot;
  const landing = onFreeFloor(spot.landing, buildObstacles(interior));
  return landing === null ? null : { ...spot, landing };
}

const OPENED = asked() ?? kept();

export const usePlace = create<PlaceState>((set, get) => ({
  place: OPENED?.place ?? HOME_UNIT,
  landing: OPENED?.landing ?? START,
  arrivals: 0,
  crossing: null,
  placing: false,
  from: null,
  sought: null,
  aboard: null,
  tries: 0,
  refused: null,

  take: (portal, now, landing) => {
    if (get().crossing !== null) return;
    if (portal.to === null) {
      get().refuse(portal.shutLine ?? portal.label);
      return;
    }
    /* The place on the other side starts from nothing, whatever this one had reached. */
    beginWorld('code');
    set({
      from: { place: get().place, landing: get().landing },
      sought: null,
      place: portal.to,
      landing: landing ?? landingFor(portal),
      arrivals: get().arrivals + 1,
      crossing: {
        portalId: portal.id,
        kind: portal.kind,
        toName: portal.label,
        note: portal.note ?? null,
        seconds: portal.seconds,
        startedAt: now,
      },
      refused: null,
    });
  },

  board: (aboard) => {
    if (aboard?.kind === get().aboard?.kind) return;
    beginWorld('code');
    set({ aboard, placing: true, refused: null });
  },

  settle: () => {
    set({ crossing: null, placing: false, sought: null });
  },

  retry: () => {
    beginWorld('code');
    set({ tries: get().tries + 1 });
  },

  goBack: () => {
    const { from } = get();
    if (from === null) return;
    get().placeAt(from.place, from.landing);
  },

  refuse: (line) => {
    set({ refused: { id: Date.now(), line } });
  },

  clearRefusal: () => {
    set({ refused: null });
  },

  placeAt: (place, landing, sought) => {
    const placing = place !== get().place;
    if (placing) beginWorld('code');
    set({
      from: placing ? { place: get().place, landing: get().landing } : get().from,
      sought: sought ?? null,
      place,
      landing,
      arrivals: get().arrivals + 1,
      crossing: null,
      placing,
      refused: null,
    });
  },

  holdSpot: () => {
    const { crossing, placing, arrivals } = get();
    const spot = crossing === null && !placing ? standingSince(arrivals) : null;
    if (spot !== null) set({ landing: spot });
  },

  startOver: () => {
    set({
      place: HOME_UNIT,
      landing: START,
      arrivals: get().arrivals + 1,
      crossing: null,
      placing: false,
      from: null,
      sought: null,
      refused: null,
    });
  },
}));

/** The portal a crossing names, for anything that needs more than the id. */
export function crossingPortal(crossing: Crossing): PortalDef | null {
  return portalById(crossing.portalId);
}
