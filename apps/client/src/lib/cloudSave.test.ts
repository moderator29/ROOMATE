import { describe, expect, it } from 'vitest';
import { fingerprint, restoreSnapshot, summarise, takeSnapshot } from './cloudSave.ts';

function storage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => {
      map.clear();
    },
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => [...map.keys()][index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

const SAVE = {
  'roomate.profile.v2': JSON.stringify({ name: 'Maple', xp: 0 }),
  'roomate.flat.v1': JSON.stringify({ clock: { day: 12, minuteOfDay: 600 } }),
  'roomate.jar.v1': '{}',
};

describe('the cloud snapshot', () => {
  it('takes every save file and nothing that belongs to this device only', () => {
    const snap = takeSnapshot(
      storage({
        ...SAVE,
        'roomate.help.v1': '{}',
        'roomate.cloud.v1': '{}',
        'roomate.auth': 'token',
        'roomate.audio': '{}',
      }),
    );
    expect(Object.keys(snap.keys)).toEqual([
      'roomate.flat.v1',
      'roomate.jar.v1',
      'roomate.profile.v2',
    ]);
  });

  it('fingerprints the same save the same way, whatever order it was stored in', () => {
    const a = takeSnapshot(storage(SAVE));
    const b = takeSnapshot(
      storage({
        'roomate.jar.v1': '{}',
        'roomate.flat.v1': SAVE['roomate.flat.v1'],
        'roomate.profile.v2': SAVE['roomate.profile.v2'],
      }),
    );
    expect(fingerprint(a)).toBe(fingerprint(b));
    const c = takeSnapshot(storage({ ...SAVE, 'roomate.jar.v1': '{"x":1}' }));
    expect(fingerprint(c)).not.toBe(fingerprint(a));
  });

  it('restores over the old save and leaves the device files alone', () => {
    const device = storage({
      'roomate.profile.v2': '{"name":"Old"}',
      'roomate.things.v1': '{}',
      'roomate.help.v1': '{"seen":{}}',
    });
    restoreSnapshot(device, takeSnapshot(storage(SAVE)));
    expect(device.getItem('roomate.things.v1')).toBeNull();
    expect(device.getItem('roomate.profile.v2')).toBe(SAVE['roomate.profile.v2']);
    expect(device.getItem('roomate.help.v1')).toBe('{"seen":{}}');
  });

  it('reads the level and day the leaderboard columns carry, and survives junk', () => {
    expect(summarise(takeSnapshot(storage(SAVE)))).toEqual({ level: 1, day: 12 });
    expect(summarise(takeSnapshot(storage({ 'roomate.profile.v2': '{not json' })))).toEqual({
      level: 1,
      day: 1,
    });
  });
});
