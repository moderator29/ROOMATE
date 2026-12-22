/**
 * The comedy scene for a flat, built from what the caller really holds: the
 * players in it, the flatmates who live there, and their needs.
 *
 * A flatmate a player is playing is not in the flat twice: the player stands
 * in for them. A flatmate is awake unless the hour falls in their own
 * sleeping band (`roommates.ts`), which is where the household AI sends them
 * to bed. Players are always awake: they are playing.
 */

import {
  FLAT_HOLD,
  ROOMMATES,
  type CharacterId,
  type FlatFact,
  type RoommateDef,
} from '@roomate/content';
import { createNeeds, type Needs } from '../needs/needs.js';
import type { ComedyActor, ComedyScene } from './scene.js';

/** Whether an hour falls in a band, wrapping past midnight when `to` is smaller. */
export function inBand(hour: number, from: number, to: number): boolean {
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

/** Whether a flatmate is up at this hour, by their own schedule. */
export function flatmateAwake(mate: RoommateDef, hour: number): boolean {
  return !mate.schedule.some(
    (band) =>
      (band.bias.sleep ?? 1) >= FLAT_HOLD.sleepBias && inBand(hour, band.fromHour, band.toHour),
  );
}

export interface FlatSceneInput {
  readonly day: number;
  readonly minute: number;
  readonly players: readonly {
    readonly id: string;
    readonly character: CharacterId;
    readonly needs?: Needs;
    /** In the middle of something they chose (`ComedyActor.busy`). */
    readonly busy?: boolean;
  }[];
  /** The flatmates who live here. The household's own list by default. */
  readonly mates?: readonly RoommateDef[];
  /** Flatmates' needs by character id, where the caller keeps them. */
  readonly mateNeeds?: Readonly<Partial<Record<CharacterId, Needs>>>;
  /** Flatmates out of the flat right now (at work, at the shop). */
  readonly away?: readonly CharacterId[];
  readonly facts: readonly FlatFact[];
  readonly cleanliness: number;
  readonly critical: boolean;
}

export function flatScene(input: FlatSceneInput): ComedyScene {
  const hour = input.minute / 60;
  const played = new Set(input.players.map((p) => p.character));
  const players: ComedyActor[] = input.players.map((p) => ({
    id: p.id,
    character: p.character,
    isPlayer: true,
    awake: true,
    home: true,
    busy: p.busy ?? false,
    needs: p.needs ?? createNeeds(),
  }));
  const mates: ComedyActor[] = (input.mates ?? ROOMMATES)
    .filter((mate) => !played.has(mate.id))
    .map((mate) => ({
      id: mate.id,
      character: mate.id,
      isPlayer: false,
      awake: flatmateAwake(mate, hour),
      home: !(input.away ?? []).includes(mate.id),
      needs: input.mateNeeds?.[mate.id] ?? createNeeds(),
    }));
  return {
    day: input.day,
    minute: input.minute,
    actors: [...players, ...mates],
    facts: input.facts,
    cleanliness: input.cleanliness,
    critical: input.critical,
  };
}
