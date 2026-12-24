/**
 * When still casters that have just come join the kept shadow map.
 *
 * Furniture lands a piece at a time in his first steps, and each piece used
 * to draw every other caster in the room into a new map: some 140 draws, 29
 * times over. Now a new one casts for itself, like anything that moves, so
 * its shadow is there from its first frame, until that has cost as many draws
 * as a new map would. Then all that came are joined at once.
 */

export class Arrivals {
  private spent = 0;

  /** Asked each frame that some have come: how many, and how many a new map would draw. */
  canWait(newcomers: number, all: number): boolean {
    this.spent += newcomers;
    return this.spent < all;
  }

  joined(): void {
    this.spent = 0;
  }
}
