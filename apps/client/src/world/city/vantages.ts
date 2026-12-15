/**
 * Where the city is photographed from: a stand on the Row (`?at=`) and a
 * bearing (`&face=`, degrees). The dev-only street camera sits 5.6 m
 * behind the raccoon there, and `vantages.test.ts` holds every one of these
 * two metres clear of street furniture all the way from the camera to him,
 * so no bus-stop board or bench fills a third of the frame. No imports, so
 * the Playwright proof pack reads the same list.
 */

export interface CityVantage {
  /** The name the screenshot is filed under. */
  readonly name: string;
  /** A stand `standingAt` knows. */
  readonly at: string;
  /** Degrees, the street camera's bearing. */
  readonly face: number;
  /** `street`: the low dev camera behind the raccoon. `game`: the player's own camera. */
  readonly view: 'street' | 'game';
}

/** Metres behind the raccoon the street camera stands (`StreetLevelView`). */
export const VANTAGE_BEHIND = 5.6;

/** The clearance every vantage keeps from furniture, camera to raccoon. */
export const VANTAGE_CLEAR = 2;

export const CITY_VANTAGES: readonly CityVantage[] = [
  /* West down the Row from the middle of its carriageway, towers over both pavements. */
  { name: 'row-west', at: 'street:street-e2:0.62:270', face: 270, view: 'street' },
  /* North up the middle avenue, the skyline at its end. */
  { name: 'avenue-north', at: 'street:street-n2:0.62:0', face: 0, view: 'street' },
  /* East along the south street toward the diagrid hero, two blocks ahead on the left. */
  { name: 'hero-east', at: 'street:street-e0:0.15:98', face: 98, view: 'street' },
  /* The Row as the player sees it, from the game's own camera. */
  { name: 'game-row', at: 'street:street-e2:0.62:270', face: 270, view: 'game' },
];

/**
 * The proof block's vantages (docs/REAL-CITY.md): up the avenue, along the
 * Row, the signage corner, and a low chase view along the traffic.
 */
export const PROOF_VANTAGES: readonly CityVantage[] = [
  { name: 'avenue', at: 'street:street-n2:0.62:0', face: 0, view: 'street' },
  { name: 'row', at: 'street:street-e2:0.62:270', face: 270, view: 'street' },
  { name: 'corner', at: 'street:street-e0:0.15:98', face: 98, view: 'street' },
  { name: 'chase', at: 'street:street-e2:0.62:270', face: 270, view: 'game' },
];
