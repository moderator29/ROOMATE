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
}

/** Metres behind the raccoon the street camera stands (`StreetLevelView`). */
export const VANTAGE_BEHIND = 5.6;

/** The clearance every vantage keeps from furniture, camera to raccoon. */
export const VANTAGE_CLEAR = 2;

export const CITY_VANTAGES: readonly CityVantage[] = [
  /* West, the whole length of the Row, towers on both sides. */
  { name: 'row-west', at: 'market-stalls', face: 270 },
  /* North up the cross street, the skyline at its end. */
  { name: 'cross-north', at: 'hardware-stall', face: 0 },
];
