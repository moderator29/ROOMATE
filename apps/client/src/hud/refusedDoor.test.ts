/**
 * A door that says no says why. The sheet used to shut whatever the door
 * answered, and the reason was drawn inside it: at room 904 without a card
 * nothing happened and nobody said why.
 */

import { createElement as h } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MEND,
  HOSPITAL,
  OVERNIGHT_COPY,
  OVERNIGHT_KEYED_DOORS,
  PORTALS,
  coins,
  type PortalDef,
} from '@roomate/content';
import { createNeeds, simMinute, type SimClock } from '@roomate/sim';
import { useJar } from '../state/jar.ts';
import { useMend } from '../state/mend.ts';
import { useProfile } from '../state/profile.ts';
import { useStay } from '../state/stay.ts';
import { useToasts } from '../state/toasts.ts';
import { doorSaysNo } from '../world/place/doorSaysNo.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { byTestId, mount, openPage, pass, press, settled } from './miniDom.testkit.ts';
import { WayOut } from './WayOut.tsx';

const NOON: SimClock = { day: 3, minuteOfDay: 12 * 60 };
const door = (find: (portal: PortalDef) => boolean): PortalDef => {
  const found = PORTALS.find(find);
  if (found === undefined) throw new Error('no such door');
  return found;
};
const MEND_DOOR = door(({ from, to }) => from === HOSPITAL && to !== null);
const HOTEL_DOOR = door(({ id }) => id in OVERNIGHT_KEYED_DOORS);

let leave: () => Promise<void> = () => Promise.resolve();

/** The sheet at a door, with the game's own two askers behind it. */
async function standAt(portal: PortalDef, clock: SimClock): Promise<void> {
  leave = await mount(
    h(WayOut, {
      place: portal.from,
      portals: [{ portal, distance: 0.5 }],
      onTake: (taken: PortalDef) => {
        const no = doorSaysNo(taken, {
          inMend: taken.from === HOSPITAL,
          clock,
          say: () => undefined,
        });
        if (no !== null) usePlace.getState().refuse(no);
        return no === null;
      },
    }),
  );
  await press('go-key');
}
const line = (): string | undefined => byTestId('portal-refused')?.textContent;

beforeEach(() => {
  openPage();
  useJar.getState().reset();
  useProfile.setState({ coinsMinor: coins(1300) });
  useMend.setState({ stay: null });
  useStay.getState().reset();
  useToasts.setState({ toasts: [] });
  usePlace.getState().clearRefusal();
});
afterEach(async () => {
  await leave();
});

/** Lying in bed one, with the drip half done. */
function inBed(): SimClock {
  const needs = createNeeds({ energy: 20, hygiene: 24, hunger: 50, social: 50, sanity: 50 });
  if (!useMend.getState().join('seen-now', NOON, needs).ok) throw new Error('no list');
  const called = useMend.getState().stay?.calledAt ?? 0;
  if (!useMend.getState().lieDown(called).ok) throw new Error('no bed');
  const minute = called + Math.floor(MEND.treatment.minutes / 2);
  return { day: Math.floor(minute / 1440) + 1, minuteOfDay: minute % 1440 };
}

describe('a door that says no', () => {
  it('at the Mend, with him still in the bed, says so, and the sheet stays', async () => {
    const clock = inBed();
    const no = useMend.getState().leave(simMinute(clock));
    expect(no.ok).toBe(false);
    await standAt(MEND_DOOR, clock);
    await press(`portal-${MEND_DOOR.id}`);
    expect(line()).toBe(no.line);
    expect(byTestId('go-sheet') === null).toBe(false);
  });

  it('at the hotel, without a key card, says so, and the sheet stays', async () => {
    await standAt(HOTEL_DOOR, NOON);
    await press(`portal-${HOTEL_DOOR.id}`);
    expect(line()).toBe(OVERNIGHT_COPY.noStay);
    expect(byTestId('go-sheet') === null).toBe(false);
  });

  it('is said out loud when the sheet is away: a friend who is not in', async () => {
    await standAt(MEND_DOOR, NOON);
    await press(`portal-${MEND_DOOR.id}`);
    await settled(() => {
      usePlace.getState().refuse('Nobody home.');
    });
    expect(useToasts.getState().toasts.map(({ message }) => message)).toEqual(['Nobody home.']);
  });
});

describe('a door that is taken', () => {
  it('closes the sheet, and nothing is said', async () => {
    await standAt(MEND_DOOR, NOON);
    await press(`portal-${MEND_DOOR.id}`);
    await pass(1000);
    expect(line()).toBeUndefined();
    expect(byTestId('go-sheet') === null).toBe(true);
    expect(useToasts.getState().toasts).toEqual([]);
  });

  it('lights the Go key while it is in reach', async () => {
    await standAt(MEND_DOOR, NOON);
    expect(byTestId('go-key')?.getAttribute('data-lit')).toBe('');
  });
});
