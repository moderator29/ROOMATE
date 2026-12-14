import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as CloudModule from '../lib/cloudSave.ts';
import type { RemoteSave } from '../lib/cloudSave.ts';

const readRemote = vi.fn();
const writeRemote = vi.fn();

vi.mock('../lib/cloudSave.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof CloudModule>();
  return {
    ...actual,
    readRemote: () => readRemote() as unknown,
    writeRemote: (...args: unknown[]) => writeRemote(...args) as unknown,
  };
});

const files = new Map<string, string>();
vi.stubGlobal('window', {
  localStorage: {
    get length() {
      return files.size;
    },
    clear: () => {
      files.clear();
    },
    getItem: (key: string) => files.get(key) ?? null,
    key: (index: number) => [...files.keys()][index] ?? null,
    removeItem: (key: string) => {
      files.delete(key);
    },
    setItem: (key: string, value: string) => {
      files.set(key, value);
    },
  },
});

const { useCloudSave } = await import('./cloudSave.ts');
const { fingerprint, takeSnapshot } = await import('../lib/cloudSave.ts');

const remote = (updatedAt: string): RemoteSave => ({
  updatedAt,
  snapshot: { v: 1, keys: { 'roomate.profile.v2': '{"xp":900}' } },
  summary: { level: 4, day: 30 },
});

describe('useCloudSave', () => {
  beforeEach(() => {
    files.clear();
    files.set('roomate.profile.v2', '{"xp":0}');
    readRemote.mockReset();
    writeRemote.mockReset();
    useCloudSave.getState().reset();
  });

  it('makes the first cloud save when the account has none', async () => {
    readRemote.mockResolvedValue({ ok: true, value: null });
    writeRemote.mockResolvedValue({ ok: true, value: 't1' });
    await useCloudSave.getState().sync();
    expect(writeRemote).toHaveBeenCalledWith(expect.anything(), { kind: 'new' });
    expect(useCloudSave.getState().state).toEqual({ status: 'saved', at: 't1' });
  });

  it('asks the player when the account already has a save this device never saw', async () => {
    readRemote.mockResolvedValue({ ok: true, value: remote('t9') });
    await useCloudSave.getState().sync();
    expect(writeRemote).not.toHaveBeenCalled();
    expect(useCloudSave.getState().state.status).toBe('conflict');
  });

  it('sends a changed save only against the row it last saw', async () => {
    files.set('roomate.cloud.v1', JSON.stringify({ syncedAt: 't1', print: 'old-print' }));
    readRemote.mockResolvedValue({ ok: true, value: remote('t1') });
    writeRemote.mockResolvedValue({ ok: true, value: 't2' });
    await useCloudSave.getState().sync();
    expect(writeRemote).toHaveBeenCalledWith(expect.anything(), { kind: 'seen', at: 't1' });
    expect(useCloudSave.getState().state).toEqual({ status: 'saved', at: 't2' });
  });

  it('does not write when nothing changed on either side', async () => {
    const print = fingerprint(takeSnapshot(window.localStorage));
    files.set('roomate.cloud.v1', JSON.stringify({ syncedAt: 't1', print }));
    readRemote.mockResolvedValue({ ok: true, value: remote('t1') });
    await useCloudSave.getState().sync();
    expect(writeRemote).not.toHaveBeenCalled();
    expect(useCloudSave.getState().state).toEqual({ status: 'saved', at: 't1' });
  });

  it('says offline and keeps the device save when the network is gone', async () => {
    readRemote.mockResolvedValue({ ok: false, failure: 'offline' });
    await useCloudSave.getState().sync();
    expect(useCloudSave.getState().state).toEqual({ status: 'offline' });
    expect(files.get('roomate.profile.v2')).toBe('{"xp":0}');
  });

  it('loads the account save only when the player picks it', async () => {
    readRemote.mockResolvedValue({ ok: true, value: remote('t9') });
    expect(await useCloudSave.getState().useCloud()).toBe(true);
    expect(files.get('roomate.profile.v2')).toBe('{"xp":900}');
    expect(JSON.parse(files.get('roomate.cloud.v1') ?? '{}')).toMatchObject({ syncedAt: 't9' });
  });

  it('overwrites the account save when the player keeps this device', async () => {
    readRemote.mockResolvedValue({ ok: true, value: remote('t9') });
    writeRemote.mockResolvedValue({ ok: true, value: 't10' });
    await useCloudSave.getState().keepDevice();
    expect(writeRemote).toHaveBeenCalledWith(expect.anything(), { kind: 'any' });
    expect(useCloudSave.getState().state).toEqual({ status: 'saved', at: 't10' });
  });
});
