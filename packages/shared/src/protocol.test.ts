import { describe, expect, it } from 'vitest';
import {
  CLIENT_MESSAGE,
  buyVehicleIntentSchema,
  clientMessageSchemas,
  comedyChoiceIntentSchema,
  joinOptionsSchema,
  moveIntentSchema,
  roomCodeSchema,
  playerNameSchema,
} from './protocol.js';

describe('room codes', () => {
  it('accepts four allowed letters', () => {
    expect(roomCodeSchema.safeParse('BCDF').success).toBe(true);
  });

  it('refuses the wrong length, lower case, vowels and look-alike letters', () => {
    for (const bad of ['BCD', 'BCDFG', 'bcdf', 'BC1F', 'AIOD', 'BCDQ']) {
      expect(roomCodeSchema.safeParse(bad).success, `${bad} should be refused`).toBe(false);
    }
  });
});

describe('player names', () => {
  it('accepts ordinary and non-Latin names', () => {
    for (const good of ['Sam', "O'Hara", 'Ana-Lu', 'さくら']) {
      expect(playerNameSchema.safeParse(good).success, good).toBe(true);
    }
  });

  it('refuses empty, overlong and markup-bearing names', () => {
    for (const bad of ['', '   ', 'x'.repeat(17), '<script>', 'a;b']) {
      expect(playerNameSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe('move intents', () => {
  it('accepts a normal input', () => {
    expect(moveIntentSchema.safeParse({ seq: 1, x: 0.5, z: -1, run: false }).success).toBe(true);
  });

  it('refuses out-of-range, non-finite and negative sequence values', () => {
    const bad = [
      { seq: 1, x: 2, z: 0, run: false },
      { seq: 1, x: Number.NaN, z: 0, run: false },
      { seq: 1, x: Number.POSITIVE_INFINITY, z: 0, run: false },
      { seq: -1, x: 0, z: 0, run: false },
      { seq: 1.5, x: 0, z: 0, run: false },
    ];
    for (const input of bad) {
      expect(moveIntentSchema.safeParse(input).success, JSON.stringify(input)).toBe(false);
    }
  });
});

describe('join options', () => {
  it('allows joining without a code, to create a room', () => {
    expect(joinOptionsSchema.safeParse({ characterId: 'boss', name: 'Sam' }).success).toBe(true);
  });

  it('refuses an unknown character', () => {
    expect(joinOptionsSchema.safeParse({ characterId: 'dog', name: 'Sam' }).success).toBe(false);
  });
});

describe('buying a vehicle', () => {
  it('takes a kind and a request id, and nothing else', () => {
    const parsed = buyVehicleIntentSchema.safeParse({
      kindId: 'hatchback',
      requestId: 'press-1',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data).toEqual({ kindId: 'hatchback', requestId: 'press-1' });
  });

  it('will not carry a price, however the client spells it', () => {
    /*
     * `docs/VEHICLE-CONTRACT.md` §4. A client that can name the price it
     * pays is a client that buys a lorry for one coin, so a price put on
     * the wire is dropped before the server ever sees it rather than
     * quietly believed.
     */
    const parsed = buyVehicleIntentSchema.safeParse({
      kindId: 'delivery',
      requestId: 'press-2',
      priceMinor: 1,
      price: 1,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(Object.keys(parsed.data).sort()).toEqual(['kindId', 'requestId']);
  });

  it('refuses a kind that is not a name', () => {
    for (const kindId of ['', 'Hatchback', '../../etc', 'a'.repeat(40), 'van 1']) {
      expect(buyVehicleIntentSchema.safeParse({ kindId, requestId: 'r' }).success).toBe(false);
    }
    expect(buyVehicleIntentSchema.safeParse({ kindId: 'van', requestId: '' }).success).toBe(false);
  });
});

describe('comedy on the wire', () => {
  it('takes a run id and one of the ten answers, and never a figure', () => {
    const ok = comedyChoiceIntentSchema.safeParse({
      runId: 'd3-60-midnight-thief',
      choice: 'excuse',
      priceMinor: 900,
    });
    expect(ok.success).toBe(true);
    expect(ok.data).toEqual({ runId: 'd3-60-midnight-thief', choice: 'excuse' });
    expect(comedyChoiceIntentSchema.safeParse({ runId: 'd3', choice: 'win' }).success).toBe(false);
    expect(comedyChoiceIntentSchema.safeParse({ runId: 'D3 <b>', choice: 'film' }).success).toBe(
      false,
    );
    expect(clientMessageSchemas[CLIENT_MESSAGE.comedyChoice]).toBe(comedyChoiceIntentSchema);
  });
});
