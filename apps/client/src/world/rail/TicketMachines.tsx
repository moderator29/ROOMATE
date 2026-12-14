/**
 * The row of ticket machines on the concourse's west wall.
 *
 * Each is a proper machine: a dark plinth, a brushed steel body with a
 * hood over the screen, a header band with the train pictogram, the screen
 * itself showing real destinations and real prices (quoted by the network
 * from this station, at this minute), a card pad, a ticket slot with its
 * lit surround, and the light on top that says whether it is free.
 *
 * The screen here is what is seen from across the hall; the one the player
 * uses is Lane 5's design system v2 with Lane 25's parts (queue Q3).
 */

import { useMemo } from 'react';
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from 'three';
import { RAIL_COPY, RIVERSIDE_CENTRAL, formatCoins, tailwayStop } from '@roomate/content';
import { quoteTailwayTicket } from '@roomate/sim';
import { Many, UNIT_PLANE, type Piece } from './parts.tsx';
import { machineHeaderTexture } from './signTextures.ts';
import type { StationMaterials } from './stationMaterials.ts';

const Q = RIVERSIDE_CENTRAL.concourse;
const SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';
/** The destinations on the first page, nearest and most asked for first. */
const FACE_EAST = Math.PI / 2;

const PAGE = ['airport-terminal', 'tower-quay', 'lampside', 'harbour', 'hillcrest', 'the-green'];

/** The machine's touch screen as a canvas: header, destinations with honest prices. */
function screenTexture(minute: number): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 512;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = '#101418';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#f2f2ee';
  g.font = `700 30px ${SANS}`;
  g.fillText(RAIL_COPY['machine.header'], 22, 50);
  g.fillStyle = '#9aa3ab';
  g.font = `400 17px ${SANS}`;
  g.fillText(RAIL_COPY['machine.choose'], 22, 80);
  PAGE.forEach((id, i) => {
    const y = 104 + i * 62;
    g.fillStyle = '#1d242b';
    g.beginPath();
    g.roundRect(16, y, c.width - 32, 52, 10);
    g.fill();
    g.fillStyle = '#f2f2ee';
    g.font = `600 19px ${SANS}`;
    g.fillText(tailwayStop(id)?.name ?? id, 30, y + 33);
    const quote = quoteTailwayTicket('central', id, minute);
    g.textAlign = 'right';
    g.fillStyle = '#e8c35a';
    g.font = `700 19px ${SANS}`;
    g.fillText(quote.ok ? formatCoins(quote.quote.fareMinor) : '—', c.width - 30, y + 33);
    g.textAlign = 'left';
  });
  g.fillStyle = '#6f7a84';
  g.font = `400 14px ${SANS}`;
  g.fillText(RAIL_COPY['machine.idle'], 22, c.height - 20);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

interface TicketMachinesProps {
  readonly materials: StationMaterials;
  readonly minute: number;
}

export function TicketMachines({ materials: m, minute }: TicketMachinesProps): React.JSX.Element {
  /* One material each for every screen and every header, so the batch draws each set at once. */
  const screen = useMemo(() => {
    const map = screenTexture(minute);
    return map === null ? null : new MeshBasicMaterial({ map, toneMapped: false });
  }, [minute]);
  const header = useMemo(() => {
    const map = machineHeaderTexture(RIVERSIDE_CENTRAL.colours.signBlue);
    return map === null ? null : new MeshBasicMaterial({ map, toneMapped: false });
  }, []);
  const parts = useMemo(() => {
    const plinth: Piece[] = [];
    const body: Piece[] = [];
    const dark: Piece[] = [];
    const faces: Piece[] = [];
    const heads: Piece[] = [];
    const lamp: Piece[] = [];
    const slotGlow: Piece[] = [];
    for (let i = 0; i < Q.machines; i += 1) {
      const z = -5 - i * 1.5;
      plinth.push({ at: [-31.25, 0.06, z], size: [0.75, 0.12, 1.12] });
      body.push({ at: [-31.25, 0.95, z], size: [0.66, 1.66, 1.04] });
      /* The hood over the screen, and the header band under the lamp. */
      body.push({ at: [-30.86, 1.78, z], size: [0.14, 0.06, 1.0] });
      dark.push({ at: [-30.92, 1.9, z], size: [0.02, 0.17, 1.02] });
      heads.push({ at: [-30.905, 1.9, z], size: [0.98, 0.16, 1], turn: FACE_EAST });
      faces.push({ at: [-30.895, 1.33, z], size: [0.44, 0.62, 1], turn: FACE_EAST });
      /* A ledge for a bag under the screen, and the service door below the slot. */
      body.push({ at: [-30.82, 0.99, z + 0.08], size: [0.2, 0.03, 0.6] });
      dark.push({ at: [-30.915, 0.3, z], size: [0.02, 0.36, 0.86] });
      /* Bezel round the screen, the card pad and the ticket slot. */
      dark.push({ at: [-30.91, 1.33, z], size: [0.02, 0.66, 0.66] });
      dark.push({ at: [-30.9, 0.88, z - 0.26], size: [0.03, 0.14, 0.2] });
      dark.push({ at: [-30.9, 0.62, z + 0.12], size: [0.03, 0.05, 0.36] });
      slotGlow.push({ at: [-30.895, 0.62, z + 0.12], size: [0.02, 0.035, 0.3] });
      lamp.push({ at: [-31.25, 1.8, z], size: [0.22, 0.05, 0.22] });
    }
    return { plinth, body, dark, lamp, slotGlow, faces, heads };
  }, []);
  return (
    <group>
      <Many pieces={parts.plinth} material={m.plinth} />
      <Many pieces={parts.body} material={m.stainless} />
      <Many pieces={parts.dark} material={m.darkMetal} castShadow={false} />
      <Many pieces={parts.slotGlow} material={m.greenLamp} castShadow={false} />
      <Many pieces={parts.lamp} material={m.greenLamp} castShadow={false} />
      {screen !== null && (
        <Many pieces={parts.faces} material={screen} geometry={UNIT_PLANE} castShadow={false} />
      )}
      {header !== null && (
        <Many pieces={parts.heads} material={header} geometry={UNIT_PLANE} castShadow={false} />
      )}
    </group>
  );
}
