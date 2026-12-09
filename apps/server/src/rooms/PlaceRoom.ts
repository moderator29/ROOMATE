/**
 * A shared place: the street, the square, a shop, a landing.
 *
 * Everything a flat has that is about people — the presence, the poses, the
 * phrasebook, chat and voice, mutes and reports, sending Coin to whoever is
 * in front of you — is the flat's own code, inherited. What differs is who
 * gets in and what is in the room:
 *
 * - **Anybody in the place gets in.** No code and no invite: the room is
 *   keyed by the place id and joined with `joinOrCreate`, so two players on
 *   the same street are in the same room. When it fills, the matchmaker
 *   opens a second copy of the same place beside it.
 * - **Only places that exist.** The id must be one content lists as public
 *   (`isPublicPlace`). A flat is never one: a flat is private to its code.
 * - **No fridge and no pocket money.** Those are the flat's. Strangers move
 *   real Coin, through Supabase, or nothing.
 */

import { MULTIPLAYER, isPublicPlace } from '@roomate/content';
import { areaIdSchema } from '@roomate/shared';
import { HouseRoom } from './HouseRoom.js';
import type { Bounds } from './pose.js';

export class PlaceRoom extends HouseRoom {
  override maxClients = MULTIPLAYER.placeMaxPlayers;
  #area = '';

  protected override admit(options: unknown): Promise<string> {
    const parsed = areaIdSchema.safeParse(
      typeof options === 'object' && options !== null && 'area' in options ? options.area : null,
    );
    if (!parsed.success || !isPublicPlace(parsed.data)) {
      return Promise.reject(new Error('That is not a place anybody can stand in.'));
    }
    this.#area = parsed.data;
    this.state.area = parsed.data;
    return Promise.resolve('');
  }

  protected override get isFlat(): boolean {
    return false;
  }

  protected override get locationId(): string {
    return this.#area;
  }

  /**
   * A shared place is as big as the district, which the server does not
   * draw. It holds the line at the outermost edge anything could be.
   */
  protected override poseBounds(): Bounds {
    const edge = MULTIPLAYER.placeHalfExtentMetres;
    return { minX: -edge, maxX: edge, minZ: -edge, maxZ: edge };
  }
}
