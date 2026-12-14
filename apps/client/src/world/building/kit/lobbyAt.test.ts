import { describe, expect, it } from 'vitest';
import type { LobbyZone } from '@roomate/world';
import { lobbyAt } from './lobbyAt.ts';

const LOBBIES: readonly LobbyZone[] = [
  { zone: 'tower-lobby', bounds: { minX: 0, maxX: 10, minZ: 0, maxZ: 8 }, y0: 0, y1: 4.5 },
  { zone: 'mall-atrium', bounds: { minX: 20, maxX: 40, minZ: 0, maxZ: 20 }, y0: 0, y1: 9 },
  { zone: 'hotel-lobby', bounds: { minX: 50, maxX: 60, minZ: 0, maxZ: 8 }, y0: 30, y1: 34 },
];

describe('the ear in a kit lobby', () => {
  it('names the lobby the viewer stands in, and none outside', () => {
    expect(lobbyAt(LOBBIES, 5, 4)).toBe('tower-lobby');
    expect(lobbyAt(LOBBIES, 30, 10)).toBe('mall-atrium');
    expect(lobbyAt(LOBBIES, 15, 4)).toBeNull();
  });

  it('does not put a street-level ear in a sky lobby', () => {
    expect(lobbyAt(LOBBIES, 55, 4)).toBeNull();
  });
});
