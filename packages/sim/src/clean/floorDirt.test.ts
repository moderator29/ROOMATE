import { describe, expect, it } from 'vitest';
import { FLAT_3B, FLOOR_DIRT, FLOOR_PATCHES, ECONOMY } from '@roomate/content';
import { findInteraction as findDef } from '../interact/catalogue.js';
import {
  createFloorDirt,
  crumbsOn,
  dirtOn,
  dirtyFloor,
  patchForObject,
  sweepFloor,
  sweptCrumbs,
} from './floorDirt.js';
import { createHousehold, applyInteractionToHousehold, stepHousehold, applyAgentInteractionToHousehold } from '../economy/household.js';
import {
  resolveInteraction,
  interactablesInRange,
  type HouseholdState,
  type InteractWorld,
} from '../interact/interact.js';
import { createClock } from '../clock/clock.js';
import { createNeeds } from '../needs/needs.js';

const living = FLOOR_PATCHES.find((p) => p.id === 'living');
if (living === undefined) throw new Error('Flat 3B has no living-room floor.');

function worldAt(x: number, z: number, cleanliness: number, floorLevel: number): InteractWorld {
  const household = createHousehold();
  return {
    apartment: FLAT_3B,
    clock: createClock(),
    household: {
      ...household,
      cleanliness,
      floorDirt: Object.fromEntries(FLOOR_PATCHES.map((p) => [p.id, floorLevel])),
    },
    actors: [{ id: 'local', x, z, needs: createNeeds(), busy: false, feet: 'none' }],
  };
}

describe('the floor gathers dirt', () => {
  it('starts lived in and rises as the flat is lived in, kitchen fastest', () => {
    const start = createFloorDirt();
    expect(dirtOn(start, 'kitchen')).toBe(FLOOR_DIRT.startLevel);
    const later = dirtyFloor(start, 3, 4);
    for (const patch of FLOOR_PATCHES) expect(dirtOn(later, patch.id)).toBeGreaterThan(dirtOn(start, patch.id));
    expect(dirtOn(later, 'kitchen') - FLOOR_DIRT.startLevel).toBeGreaterThan(
      dirtOn(later, 'hall') - FLOOR_DIRT.startLevel,
    );
  });

  it('is stepped with the household, and an old save without it reads as new', () => {
    const old: HouseholdState = { ...createHousehold(), floorDirt: undefined };
    expect(dirtOn(old.floorDirt, 'living')).toBe(FLOOR_DIRT.startLevel);
    const step = stepHousehold(old, 2, 2, createClock(), 1);
    expect(dirtOn(step.household.floorDirt, 'living')).toBeGreaterThan(FLOOR_DIRT.startLevel);
  });
});

describe('the crumbs', () => {
  it('lie in the same places every time, and fill up crumb by crumb', () => {
    const few = crumbsOn(living, 30, 7);
    const again = crumbsOn(living, 30, 7);
    const more = crumbsOn(living, 80, 7);
    expect(again).toEqual(few);
    expect(more.length).toBeGreaterThan(few.length);
    expect(more.slice(0, few.length)).toEqual(few);
    expect(crumbsOn(living, 0, 7)).toHaveLength(0);
  });

  it('really move: stroke by stroke into the pile, then into the dustpan', () => {
    const lying = crumbsOn(living, 90, 3);
    const spread = (cs: readonly { x: number; z: number }[]): number =>
      cs.reduce((sum, c) => sum + Math.hypot(c.x - living.pileX, c.z - living.pileZ), 0) / cs.length;
    const before = spread(sweptCrumbs(lying, living, 0));
    const halfway = spread(sweptCrumbs(lying, living, FLOOR_DIRT.sweepShare / 2));
    const swept = sweptCrumbs(lying, living, FLOOR_DIRT.sweepShare);
    expect(halfway).toBeLessThan(before);
    expect(spread(swept)).toBeLessThan(FLOOR_DIRT.pileRadiusM * 1.5);
    expect(swept.every((c) => c.binned === 0)).toBe(true);
    expect(sweptCrumbs(lying, living, 1).every((c) => c.binned === 1)).toBe(true);
  });
});

describe('sweeping changes the game', () => {
  it('sweeps the patch nearest where he stands', () => {
    expect(patchForObject(FLAT_3B, 'rug')?.id).toBe('living');
    expect(patchForObject(FLAT_3B, 'island')?.id).toBe('kitchen');
  });

  it('takes the patch to nothing and gives the flat back what it held', () => {
    const result = sweepFloor(createFloorDirt(), 'living');
    expect(dirtOn(result.floor, 'living')).toBe(0);
    expect(dirtOn(result.floor, 'kitchen')).toBe(FLOOR_DIRT.startLevel);
    expect(result.cleanlinessGain).toBeCloseTo(FLOOR_DIRT.startLevel * FLOOR_DIRT.cleanlinessPerDirt);
  });

  it('is a real chore: Sweep Floor at the rug cleans the living floor and raises cleanliness', () => {
    const rug = FLAT_3B.objects.find((o) => o.id === 'rug');
    if (rug === undefined) throw new Error('no rug');
    const world = worldAt(rug.x, rug.z, 40, 80);
    const result = resolveInteraction(world, 'local', 'rug', 'sweep');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.effects.sweptPatch).toBe('living');
    const after = applyInteractionToHousehold(world.household, result.effects, 1);
    expect(dirtOn(after.floorDirt, 'living')).toBe(0);
    expect(after.cleanliness).toBeCloseTo(40 + 1 + 80 * FLOOR_DIRT.cleanlinessPerDirt);
    expect(after.choresDone).toBe(world.household.choresDone + 1);
  });

  it('pays less on a floor that is already clean', () => {
    const rug = FLAT_3B.objects.find((o) => o.id === 'rug');
    if (rug === undefined) throw new Error('no rug');
    const dirty = worldAt(rug.x, rug.z, 40, 90);
    const clean = worldAt(rug.x, rug.z, 40, 5);
    const a = resolveInteraction(dirty, 'local', 'rug', 'sweep');
    const b = resolveInteraction(clean, 'local', 'rug', 'sweep');
    if (!a.ok || !b.ok) throw new Error('sweep refused');
    expect(applyInteractionToHousehold(dirty.household, a.effects, 1).cleanliness).toBeGreaterThan(
      applyInteractionToHousehold(clean.household, b.effects, 1).cleanliness,
    );
  });

  it('a roommate sweeping cleans the floor too, never the jar', () => {
    const world = worldAt(4, 3, 30, 70);
    const result = resolveInteraction(world, 'local', 'rug', 'sweep');
    if (!result.ok) throw new Error('sweep refused');
    const after = applyAgentInteractionToHousehold(world.household, result.effects);
    expect(dirtOn(after.floorDirt, 'living')).toBe(0);
    expect(after.balance).toBe(world.household.balance);
    expect(after.cleanliness).toBeLessThanOrEqual(ECONOMY.cleanlinessMax);
  });

  it('is offered as a verb at the rug', () => {
    expect(findDef('rug', 'sweep')?.id).toBe('sweep-floor');
  });
});

describe('the switches in the flat', () => {
  const socket = FLAT_3B.objects.find((o) => o.id === 'socket-tv');
  if (socket?.interactAt === undefined) throw new Error('no socket');
  const at = socket.interactAt;
  const base = worldAt(at.x, at.z, 60, 20);

  it('offers Plug In only while the TV is unplugged, and Unplug only while it is in', () => {
    const plugged: InteractWorld = { ...base, devices: [{ objectId: 'socket-tv', setting: 1 }] };
    const pulled: InteractWorld = { ...base, devices: [{ objectId: 'socket-tv', setting: 0 }] };
    const verbs = (w: InteractWorld): readonly string[] =>
      interactablesInRange(w, 'local').find((i) => i.objectId === 'socket-tv')?.interactions.map((d) => d.id) ?? [];
    expect(verbs(plugged)).toEqual(['tv-unplug']);
    expect(verbs(pulled)).toEqual(['tv-plug-in']);
    expect(resolveInteraction(plugged, 'local', 'socket-tv', 'switch-on').ok).toBe(false);
    const plugIn = resolveInteraction(pulled, 'local', 'socket-tv', 'switch-on');
    expect(plugIn.ok && plugIn.effects.setsDevice).toBe(1);
  });

  it('a TV that is not plugged in will not play, and says why', () => {
    const tv = FLAT_3B.objects.find((o) => o.id === 'tv');
    if (tv?.interactAt === undefined) throw new Error('no tv');
    const near = worldAt(tv.interactAt.x, tv.interactAt.z, 60, 20);
    const pulled: InteractWorld = { ...near, devices: [{ objectId: 'socket-tv', setting: 0 }] };
    const plugged: InteractWorld = { ...near, devices: [{ objectId: 'socket-tv', setting: 1 }] };
    const watch = resolveInteraction(pulled, 'local', 'tv', 'watch');
    expect(watch.ok).toBe(false);
    if (!watch.ok) expect(watch.reason).toMatch(/plugged/);
    expect(resolveInteraction(plugged, 'local', 'tv', 'watch').ok).toBe(true);
  });
});
