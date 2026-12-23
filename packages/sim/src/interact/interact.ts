/**
 * Can this raccoon do this, to this, right now?
 *
 * The resolver is the only place that answers. The client asks it to decide
 * what to offer and to predict the result; the server asks it to decide what
 * actually happened. It reads state and returns effects — it never mutates.
 */

import {
  INCIDENTAL_KINDS,
  INTERACT,
  REFUSAL,
  SEATING,
  SEAT_COPY,
  WORLD_TAGS,
  type InteriorDef,
  type Footwear,
  type InteractionDef,
  type InteractionTargetKind,
  type InteractionVerb,
  type NeedKey,
  type InteriorObjectDef,
} from '@roomate/content';
import type { Needs } from '../needs/needs.js';
import type { SimClock } from '../clock/clock.js';
import { findInteraction } from './catalogue.js';
import { NO_RESERVATIONS, type Reservations } from '../ai/reservations.js';
import { canDo, interactionsOf, seatingFor, type SeatRef } from './seating.js';
import { flatWorkRefusal } from '../economy/household.js';
import { offeredWithFeet, withFeetTag } from './feet.js';
import { patchForObject, type FloorDirt } from '../clean/floorDirt.js';
import { wallBetween } from '../world/wallBetween.js';

export interface ActorState {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly needs: Needs;
  /** True while a timed interaction is running. */
  readonly busy: boolean;
  /** What shows on his feet (`feetOf`), so a feet verb is only offered when it fits. */
  readonly feet: Footwear;
}

export interface HouseholdState {
  readonly balance: number;
  /** 0 to 100, higher is cleaner. */
  readonly cleanliness: number;
  /** The last day rent was settled for. 0 means never. */
  readonly rentPaidThroughDay: number;
  /** Chores finished since move-in. Quests count these. */
  readonly choresDone: number;
  /**
   * Late fees standing on the notice and not yet settled, in minor units.
   *
   * On the notice rather than out of the jar: see `chargeRentThrough`. It is
   * cleared the moment the arrears are paid in full.
   */
  readonly lateFeesMinor: number;
  /**
   * The home's weekly rent (or an owned home's upkeep), in minor units, from
   * its tier (`weeklyRentForHome`). Rent day charges this, never one figure
   * for every home.
   */
  readonly rentMinor: number;
  /**
   * Paid flat work done today (`FLAT_WORK`): the sim day and how many paid
   * jobs. Absent until the first one.
   */
  readonly flatWork?: { readonly day: number; readonly paid: number } | undefined;
  /**
   * Each floor patch's dirt, 0 to 100 (`clean/floorDirt.ts`). Absent in a
   * household saved before the floor had dirt of its own: it reads as new.
   */
  readonly floorDirt?: FloorDirt | undefined;
}

export interface InteractWorld {
  readonly apartment: InteriorDef;
  /**
   * What each device is set to, by object id (`homes/devices.ts`). A verb
   * that sets a device is only offered while the device is somewhere else.
   * Absent, every such verb is offered.
   */
  readonly devices?: readonly { readonly objectId: string; readonly setting: number }[];
  readonly actors: readonly ActorState[];
  readonly household: HouseholdState;
  readonly clock: SimClock;
  /** Who has which seat. Absent, every seat is free. */
  readonly reservations?: Reservations;
  /**
   * The acting raccoon's own coins, when they have a purse. Given, what an
   * action costs (a meal, a coffee, a long shower) comes out of it and never
   * out of the rent jar (SYS-117). Absent, the jar pays as it always has.
   */
  readonly pocketMinor?: number;
}

export interface InteractionEffects {
  readonly interactionId: string;
  readonly actorId: string;
  readonly objectId: string;
  readonly verb: InteractionVerb;
  readonly durationMinutes: number;
  readonly needDeltas: Partial<Record<NeedKey, number>>;
  /** Into (or, with no pocket, out of) the rent jar. */
  readonly moneyDelta: number;
  /** Out of the actor's own coins: zero or less. Paid when the action starts. */
  readonly pocketDelta: number;
  readonly cleanlinessDelta: number;
  readonly anim: InteractionDef['anim'];
  readonly isChore: boolean;
  /** The floor patch a sweep cleans, by id; absent for anything that is not a sweep. */
  readonly sweptPatch?: string;
  /** The setting the object's device goes to when the action starts. */
  readonly setsDevice?: number;
}

/**
 * Whether the actor lives here. Gate 1 only ever has residents; threading it
 * now means visiting costs a parameter rather than a rewrite.
 */
export type Residency = 'resident' | 'guest';

export type InteractResult =
  | {
      readonly ok: true;
      readonly effects: InteractionEffects;
      /** The seat it is done in, or null on his feet. */
      readonly on: SeatRef | null;
    }
  | { readonly ok: false; readonly reason: string };

/** Where the raccoon has to stand: the authored spot, or the object itself. */
export function interactSpot(object: InteriorObjectDef): {
  readonly x: number;
  readonly z: number;
} {
  if (object.interactAt !== undefined) return object.interactAt;
  /* A laptop is used from its front, on his feet as in a chair: never from behind the lid. */
  const before = SEATING.screens.includes(object.kind) ? SEATING.standBeforeM : 0;
  const turn = (object.rotation * Math.PI) / 180;
  return { x: object.x + Math.sin(turn) * before, z: object.z + Math.cos(turn) * before };
}

export function distanceToObject(
  actor: Pick<ActorState, 'x' | 'z'>,
  object: InteriorObjectDef,
): number {
  const spot = interactSpot(object);
  return Math.hypot(actor.x - spot.x, actor.z - spot.z);
}

/** Whether he can lay a hand on it from where he stands: near enough, and no wall between. */
export function inReachOf(
  apartment: InteriorDef,
  actor: Pick<ActorState, 'x' | 'z'>,
  object: InteriorObjectDef,
  reach: number = INTERACT.reachMetres,
): boolean {
  return (
    distanceToObject(actor, object) <= reach && !wallBetween(apartment, actor, interactSpot(object))
  );
}

function findObject(apartment: InteriorDef, objectId: string): InteriorObjectDef | undefined {
  return apartment.objects.find((o) => o.id === objectId);
}

function findActor(world: InteractWorld, actorId: string): ActorState | undefined {
  return world.actors.find((a) => a.id === actorId);
}

/** The first gate a raccoon fails, with the line the player should read. */
export function gateRefusal(def: InteractionDef, needs: Needs): string | undefined {
  for (const gate of def.requires ?? []) {
    const value = needs[gate.need];
    if (gate.min !== undefined && value < gate.min) return gate.refusal;
    if (gate.max !== undefined && value > gate.max) return gate.refusal;
  }
  return undefined;
}

export function resolveInteraction(
  world: InteractWorld,
  actorId: string,
  objectId: string,
  verb: InteractionVerb,
  residency: Residency = 'resident',
): InteractResult {
  const actor = findActor(world, actorId);
  if (!actor) return { ok: false, reason: REFUSAL.unknownObject };

  const object = findObject(world.apartment, objectId);
  if (!object) return { ok: false, reason: REFUSAL.unknownObject };

  const def = findInteraction(object.kind, verb);
  /* The player's resolver: a roommates' own verb is not his to ask for. */
  if (!def || def.roommatesOnly === true || !canDo(object, def))
    return { ok: false, reason: REFUSAL.noSuchVerb };
  if (!deviceAllows(world, object.id, def)) return { ok: false, reason: REFUSAL.alreadySet };
  if (def.setsDevice === undefined && !powered(world, object.id)) {
    return { ok: false, reason: REFUSAL.unplugged };
  }

  if (actor.busy) return { ok: false, reason: REFUSAL.busy };

  if (!offeredWithFeet(def, actor.feet)) return { ok: false, reason: REFUSAL.alreadyWearing };

  if (residency === 'guest' && def.residentsOnly === true) {
    return { ok: false, reason: REFUSAL.guest };
  }

  const { apartment, reservations = NO_RESERVATIONS } = world;
  const seating = seatingFor(apartment, object, def, reservations, actorId);
  if (seating === null) return { ok: false, reason: REFUSAL.seatTaken };

  /* What is done in a chair is started from the chair, not from the far side of the room. */
  const at = findObject(apartment, seating.on?.objectId ?? objectId) ?? object;
  if (!inReachOf(apartment, actor, at)) {
    return { ok: false, reason: REFUSAL.outOfRange };
  }

  const gate = gateRefusal(def, actor.needs);
  if (gate !== undefined) return { ok: false, reason: gate };

  const cost = Math.max(0, -def.moneyDelta);
  const pocket = world.pocketMinor;
  const fromPocket = cost > 0 && pocket !== undefined;
  if (fromPocket && pocket < cost) return { ok: false, reason: REFUSAL.brokePocket };
  if (!fromPocket && cost > 0 && world.household.balance < cost) {
    return { ok: false, reason: REFUSAL.broke };
  }

  if (def.moneyDelta > 0) {
    const capped = flatWorkRefusal(world.household, world.clock.day);
    if (capped !== null) return { ok: false, reason: capped };
  }

  return {
    ok: true,
    on: seating.on,
    effects: {
      interactionId: def.id,
      actorId,
      objectId,
      verb,
      durationMinutes: def.durationMinutes,
      needDeltas: def.needDeltas,
      moneyDelta: fromPocket ? 0 : def.moneyDelta,
      pocketDelta: fromPocket ? -cost : 0,
      cleanlinessDelta: def.cleanlinessDelta,
      anim: seating.anim,
      isChore: def.chore === true,
      ...bodyExtras(world.apartment, object.id, def),
    },
  };
}

/** False when the verb would set a device to what it is already set to. */
export function deviceAllows(world: InteractWorld, objectId: string, def: InteractionDef): boolean {
  if (def.setsDevice === undefined || world.devices === undefined) return true;
  const device = world.devices.find((d) => d.objectId === objectId);
  return device === undefined || device.setting !== def.setsDevice;
}

/**
 * Whether a thing that runs off a socket has power: false only when a socket
 * in the flat names it (`powers`) and that socket is off. Anything with no
 * socket of its own is wired in.
 */
export function powered(world: InteractWorld, objectId: string): boolean {
  const socket = world.apartment.objects.find((o) => o.powers === objectId);
  if (socket === undefined || world.devices === undefined) return true;
  const device = world.devices.find((d) => d.objectId === socket.id);
  return device === undefined || device.setting > 0;
}

/** What a sweep or a switch carries beyond the common effects. */
export function bodyExtras(
  apartment: InteriorDef,
  objectId: string,
  def: InteractionDef,
): Pick<InteractionEffects, 'sweptPatch' | 'setsDevice'> {
  const patch = def.sweeps === true ? patchForObject(apartment, objectId) : undefined;
  return {
    ...(patch === undefined ? {} : { sweptPatch: patch.id }),
    ...(def.setsDevice === undefined ? {} : { setsDevice: def.setsDevice }),
  };
}

export interface Interactable {
  readonly objectId: string;
  readonly kind: InteractionTargetKind;
  /** The room name, for the prompt. */
  readonly room: InteriorObjectDef['room'];
  readonly distance: number;
  /**
   * Every verb the object offers, whether or not it would be allowed now —
   * except a verb that contradicts what he is wearing, which is not offered
   * at all — each with the tag he should read for it.
   */
  readonly interactions: readonly InteractionDef[];
  /**
   * True for the things that are never what the player meant: the rug under
   * their feet, the picture on the wall. Offered, but never offered first.
   */
  readonly incidental: boolean;
}

/**
 * Everything in reach, nearest first. The HUD shows the first one's primary
 * verb on the action button and the rest in the sheet.
 *
 * `reach` is a little wider than the strict one so a prompt that is already
 * up does not flicker when the player drifts on the boundary; the resolver
 * still refuses anything genuinely out of range.
 */
export function interactablesInRange(
  world: InteractWorld,
  actorId: string,
  reach: number = INTERACT.reachMetres,
): readonly Interactable[] {
  const actor = findActor(world, actorId);
  if (!actor) return [];

  const found: Interactable[] = [];
  for (const object of world.apartment.objects) {
    /* First, because everything after it is dear and most of a home is out of reach. */
    const distance = distanceToObject(actor, object);
    if (distance > reach || wallBetween(world.apartment, actor, interactSpot(object))) continue;
    const interactions = interactionsOf(object)
      .filter(
        (def) =>
          def.roommatesOnly !== true &&
          offeredWithFeet(def, actor.feet) &&
          deviceAllows(world, object.id, def),
      )
      .map((def) => withSeatTag(world, actorId, object, withFeetTag(def, actor.feet)));
    if (interactions.length === 0) continue;
    found.push({
      objectId: object.id,
      kind: object.kind,
      room: object.room,
      distance,
      interactions,
      incidental: INCIDENTAL_KINDS.includes(object.kind),
    });
  }
  /*
   * Nearest first, but anything incidental sorts behind everything that is
   * not. Distance is measured to an object's middle, so a rug three metres
   * across measured as nearer than the fridge the raccoon was standing at —
   * and the action button, the floor ring and the world tags all read the
   * first entry, so the whole room pointed at the carpet.
   */
  return found.sort((a, b) => {
    if (a.incidental !== b.incidental) return a.incidental ? 1 : -1;
    return a.distance - b.distance;
  });
}

/** The verb as he should read it when the seats it wants are taken: he stands, or he waits. */
function withSeatTag(
  { apartment, reservations }: InteractWorld,
  who: string,
  object: InteriorObjectDef,
  def: InteractionDef,
): InteractionDef {
  if (reservations === undefined) return def;
  const seating = seatingFor(apartment, object, def, reservations, who);
  if (seating === null) return { ...def, tag: SEAT_COPY.taken };
  return seating.full ? { ...def, tag: `${def.tag}${SEAT_COPY.standing}` } : def;
}

/** The room a point is in, or undefined when it is in a doorway or a wall. */
export function roomAt(
  apartment: InteriorDef,
  x: number,
  z: number,
): InteriorDef['rooms'][number] | undefined {
  return apartment.rooms.find(
    (room) => x >= room.x[0] && x < room.x[1] && z >= room.z[0] && z < room.z[1],
  );
}

/**
 * Where a floating action tag hangs, in world metres.
 *
 * The apartment data has no anchor of its own yet, so it is derived from the
 * footprint: centre of the object, a little above its top. When the apartment
 * grows a `tagAt` field this is the one function that has to read it.
 *
 * Capped at `WORLD_TAGS.markCeiling`, because "a little above its top" puts
 * a tall object's mark above the room. The front door's sat at 2.28m, in
 * the sky over a wall that is cut down to let the camera in, pointing at
 * nothing a player could see.
 */
export function tagAnchor(object: InteriorObjectDef): readonly [number, number, number] {
  const above = Math.min(object.height + 0.28, WORLD_TAGS.markCeiling);
  return [object.x, Math.max(above, WORLD_TAGS.markFloor), object.z];
}
