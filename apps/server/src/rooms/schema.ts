/**
 * The state the server owns and mirrors to every client.
 *
 * The server decides everything here. The client predicts only its own
 * movement and reconciles against what comes back.
 */

import { ArraySchema, Schema, MapSchema, type } from '@colyseus/schema';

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

  /**
   * Progress, for the Roommates panel on the in-game board
   * (docs/refs/brand/11). The server owns it; the client only draws it.
   */
  @type('number') level = 1;
  @type('number') xp = 0;

  /**
   * What this player has to give, in minor units.
   *
   * The balance of the player's purse, as the purse service last wrote it. It is here so
   * every client can draw an honest "you have" beside the gift sheet without
   * any client ever being asked how much it thinks it has.
   */
  @type('number') coinsMinor = 0;

  /**
   * What this raccoon has on: item ids, at most one to a slot. Written only
   * from the player's own purse record, so it is always something they own.
   */
  @type(['string']) worn = new ArraySchema<string>();
  /** Who this player will hear from: anyone, friends or nobody. */
  @type('string') openTo = 'anyone';

  /**
   * True while this player's microphone is on for live voice. Set only by
   * their own `liveMic` intent; drawn as the speaking ring over their head.
   */
  @type('boolean') liveMic = false;

  /**
   * True once Supabase has confirmed who this player is: an account, not a
   * guest. Set by the server from Supabase's own answer, never from
   * anything the client claims. Whether Coin can be sent to them is
   * `takesCoin`.
   */
  @type('boolean') signedIn = false;

  /**
   * True when this player spends a purse that lasts, an account's or a
   * guest's, so Coin can be sent to them. False for a visit's pocket money.
   */
  @type('boolean') takesCoin = false;
  /** The host wears the crown in the Roommates panel: the first player in. */
  @type('boolean') isHost = false;

  /**
   * False while a dropped player is inside their reconnection window, so the
   * Roommates panel can dim the dot instead of removing the row.
   */
  @type('boolean') connected = true;
}

/**
 * One shared thing in use: a seat, a bed, a cooker. Keyed in `holds` by its
 * slot (the object id, or `sofa#1` for a seat). Written only by the room,
 * from `holds.ts`; a client asks with `claim` and draws what is here.
 */
export class HoldState extends Schema {
  @type('string') objectId = '';
  @type('uint8') seat = 0;
  /** The session id of whoever has it. */
  @type('string') by = '';
  /** What they are doing with it: `sit`, `sleep`, `cook`. */
  @type('string') verb = '';
  /** `approach` while they walk to it, `settled` once they are there. */
  @type('string') phase = 'approach';
}

export class FridgeState extends Schema {
  @type('boolean') open = false;
  /** Who opened it, so the client can play the reach on the right raccoon. */
  @type('string') openedBy = '';
  /** Server time in ms when it should close itself. */
  @type('number') closesAt = 0;
}

/**
 * The room's sim calendar, read from `calendarAt` once a tick and written
 * only when the whole minute moves, so it costs a patch every sim minute.
 */
export class CalendarState extends Schema {
  /** Day 1 is move-in day. */
  @type('number') day = 0;
  /** Whole minutes since midnight, 0 to 1439. */
  @type('number') minuteOfDay = 0;
}

/** One device in the flat, as everybody in it reads what it is set to. */
export class DeviceStateView extends Schema {
  @type('string') objectId = '';
  @type('string') kind = '';
  /** Index into the device's settings; 0 is off. */
  @type('uint8') setting = 0;
  /** An AC's degrees. Kept while it is off, as a unit does. */
  @type('int8') targetC = 0;
}

/**
 * One flatmate the room runs, as every client reads them: a leg to walk or
 * a thing to be on, never a position per frame (`flatmates.ts`).
 */
export class FlatmateState extends Schema {
  @type('string') id = '';
  /** `idle`, `walking` or `using`. */
  @type('string') activity = 'idle';
  /** Where they were when this leg, or this use, began. */
  @type('float32') atX = 0;
  @type('float32') atZ = 0;
  /** Whether there is somewhere they are walking to, and where. */
  @type('boolean') walking = false;
  @type('float32') toX = 0;
  @type('float32') toZ = 0;
  /** The thing in use, or being walked to. Empty for none. */
  @type('string') objectId = '';
  @type('string') verb = '';
  @type('uint8') seat = 0;
  /** The room's sim minute this leg or this use began. */
  @type('number') since = 0;
  /** A comedy bit is directing them: the stage's directions move the body, not these fields. */
  @type('boolean') staged = false;
}

/** One raccoon who lives in the flat, as everybody in it reads them. */
export class MemberView extends Schema {
  /** What `homeRemove` names them by. Not their purse. */
  @type('string') key = '';
  @type('string') name = '';
  @type('boolean') isOwner = false;
  /** Their session in this room while they are in it, else empty. */
  @type('string') sessionId = '';
}

/**
 * The flat's household as the room keeps it. `live` says whose numbers
 * count: false, and each device still works its own out and these are only
 * the room's notes; true, and these are the flat's.
 */
export class HouseholdView extends Schema {
  @type('boolean') live = false;
  /**
   * True when the household is kept between rooms: it will be here next time,
   * and Coin may be paid into its jar. False: it goes when this room does.
   */
  @type('boolean') saved = false;
  /** The rent jar, in minor units. */
  @type('number') jarMinor = 0;
  /** 0 to 100, whole points. */
  @type('uint8') cleanliness = 0;
  @type('number') rentMinor = 0;
  /** The last rent day settled. 0: none yet. */
  @type('number') rentPaidThroughDay = 0;
  @type('number') lateFeesMinor = 0;
  @type('number') choresDone = 0;
  /** Who lives here and owes a share of the rent, the owner first. Empty when not saved. */
  @type([MemberView]) members = new ArraySchema<MemberView>();
}

export class HouseState extends Schema {
  @type('string') code = '';
  /** The shared place this room is, or empty for a flat. */
  @type('string') area = '';
  /** The home a flat is, by its interior's id: what everybody in it draws. Empty in a shared place. */
  @type('string') home = '';
  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
  @type(FridgeState) fridge = new FridgeState();
  /** Who is using which shared thing, by slot. */
  @type({ map: HoldState }) holds = new MapSchema<HoldState>();
  /** The one calendar this room judges dates by: tickets, ledger lines. */
  @type(CalendarState) calendar = new CalendarState();
  /**
   * True when the server pays the wage of a chore this room watches, so a
   * device must not. False: each device pays its own, and the room only looks.
   */
  @type('boolean') choresLive = false;
  /** True when this room keeps the flat's devices. False: each device keeps its own. */
  @type('boolean') devicesLive = false;
  /** What each device is set to, by object id. Empty when the room keeps none. */
  @type({ map: DeviceStateView }) devices = new MapSchema<DeviceStateView>();
  /** True when this room simulates the flat's flatmates. False: each device runs its own. */
  @type('boolean') flatmatesLive = false;
  /** The flatmates the room runs, by character id. Empty when it runs none. */
  @type({ map: FlatmateState }) flatmates = new MapSchema<FlatmateState>();
  /** A flat's jar and cleanliness. Untouched in a shared place. */
  @type(HouseholdView) household = new HouseholdView();
}
