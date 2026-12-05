/**
 * The state the server owns and mirrors to every client.
 *
 * The server decides everything here. The client predicts only its own
 * movement and reconciles against what comes back.
 */

import { Schema, MapSchema, type } from '@colyseus/schema';

export class PlayerState extends Schema {
  @type('string') sessionId = '';
  @type('string') name = '';
  @type('string') characterId = 'boss';

  @type('number') x = 0;
  @type('number') z = 0;
  /** Facing in radians, 0 is +Z. */
  @type('number') facing = 0;
  /** Metres per second, used by the client to choose idle, walk or run. */
  @type('number') speed = 0;

  /** The last move intent the server applied, echoed for reconciliation. */
  @type('number') lastSeq = 0;
}

export class FridgeState extends Schema {
  @type('boolean') open = false;
  /** Who opened it, so the client can play the reach on the right raccoon. */
  @type('string') openedBy = '';
  /** Server time in ms when it should close itself. */
  @type('number') closesAt = 0;
}

export class HouseState extends Schema {
  @type('string') code = '';
  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
  @type(FridgeState) fridge = new FridgeState();
}
