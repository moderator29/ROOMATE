import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  HOME_HOSTS,
  INTERIORS,
  PORTALS,
  interiorAt,
  type CharacterId,
  type PortalDef,
} from '@roomate/content';
import { cancelKnock, stepKnock } from '../../game/playerKnock.ts';
import { targetFor } from '../../map/travelWorld.ts';
import { opensOnApproach } from '../../scene/autoDoors.ts';
import { callOn } from './callOn.ts';

vi.mock('../../audio/index.ts', () => ({ playSound: vi.fn() }));

/** His own front door from outside, as the portal data has it. */
function wayIn(home: string): PortalDef {
  const portal = PORTALS.find(({ to, from }) => to === home && INTERIORS[from] !== undefined);
  if (portal === undefined) throw new Error(`no way into ${home}`);
  return portal;
}

describe.each(HOME_HOSTS)('calling on $who', (host) => {
  const portal = wayIn(host.home);
  const outside = interiorAt(portal.from);
  if (outside === null) throw new Error('nowhere to knock from');
  beforeEach(cancelKnock);

  it('ends the journey on the step outside, never inside', () => {
    const target = targetFor(host.home);
    expect(target).toMatchObject({ place: host.door.place, inside: false });
    const door = outside.objects.find(({ id }) => id === host.door.objectId);
    expect(target?.landing.x).toBe(door?.interactAt?.x);
    expect(target?.landing.z).toBe(door?.interactAt?.z);
  });

  it('stays shut to whoever walks up, and opens by itself to him alone', () => {
    const door = outside.objects.find(({ id }) => id === host.door.objectId);
    if (door === undefined) throw new Error('no door to knock at');
    expect(opensOnApproach(door, 'boss')).toBe(false);
    expect(opensOnApproach(door, host.who)).toBe(true);
  });

  /** Knocks at an hour and plays the knock through. */
  function knock(hour: number, who: CharacterId = 'boss'): string[] {
    const heard: string[] = [];
    if (outside === null) return heard;
    const taken = callOn(portal, outside, {
      who,
      clock: () => ({ day: 1, minuteOfDay: hour * 60 }),
      refuse: (line) => heard.push(line),
      enter: () => heard.push('in'),
    });
    if (!taken) return ['not a knock'];
    const step = targetFor(host.home)?.landing ?? { x: 0, z: 0, facing: 0 };
    let body = { ...step, speed: 0 };
    expect(heard, 'nobody comes before he has knocked').toEqual([]);
    for (let i = 0; i < 300; i += 1) body = stepKnock(body, 1 / 30) ?? body;
    return heard;
  }

  it('is let in when he is in, and told kindly when he is not', () => {
    const heard = Array.from({ length: 24 }, (_, hour) => knock(hour));
    for (const answer of [['in'], [host.lines.away], [host.lines.asleep]]) {
      expect(heard).toContainEqual(answer);
    }
    expect(knock(0.67), 'twenty to one at night').toEqual(['in']);
    expect(knock(7.5), 'half past seven').toEqual(['in']);
  });

  it('is not a knock for the raccoon who lives there', () => {
    expect(knock(13, host.who)).toEqual(['not a knock']);
  });

  it('can be left again by the front door, to where he came from', () => {
    const out = PORTALS.find(({ from, to }) => from === host.home && to === portal.from);
    expect(out?.kind).toBe('door');
  });
});
