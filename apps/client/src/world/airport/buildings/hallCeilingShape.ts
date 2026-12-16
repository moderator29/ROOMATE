/** The hall's inner ceiling vault: where it starts, its eaves and its rise. */

export const HALL = { x0: 0.3, x1: 49.7, z0: 14.3, z1: 33.7, eaves: 4.45, rise: 5.5 } as const;

/** The ceiling's height at a point across the hall. */
export function heightAt(z: number): number {
  const u = ((z - HALL.z0) / (HALL.z1 - HALL.z0)) * 2 - 1;
  return HALL.eaves + HALL.rise * (1 - u * u);
}
