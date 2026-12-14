/**
 * Round towers with a glazed cab: the airport's control tower.
 *
 * Matching `docs/refs/benchmark/2026-12-14-next-gen/ref-airport-tower-terminal-rail-carpark.jpg`:
 * a pale concrete shaft with a dark glazed slot up one side, a flared
 * underside, a cab of outward-leaning glass between black mullions, a
 * white roof disc and masts on it, all on a round podium with a band of
 * glass. The silhouette survives to the far tier: it is a landmark.
 */

import type { KitTier, MastDef } from '@roomate/content';
import type { PartSink } from './sink.js';
import type { LocalRecords } from './records.js';

/** Panes round the cab, by tier. */
const PANES: Readonly<Record<KitTier, number>> = { near: 20, mid: 12, far: 0 };

export function emitMast(
  sink: PartSink,
  records: LocalRecords,
  mast: MastDef,
  tier: KitTier,
): void {
  const { x, z, height, shaftRadius, cabRadius, cabHeight, finish } = mast;
  const round = tier === 'far' ? 12 : 32;
  const podium = mast.podium;
  if (podium !== undefined) {
    sink.cylinder(finish, x, podium.height / 2, z, podium.radius, podium.height, {
      segments: round,
    });
    if (tier !== 'far') {
      sink.cylinder(
        'glass-dark',
        x,
        podium.height * 0.45,
        z,
        podium.radius + 0.06,
        podium.height * 0.42,
        { segments: round },
      );
      sink.cylinder('metal-black', x, podium.height + 0.15, z, podium.radius + 0.3, 0.3, {
        segments: round,
        under: true,
      });
    }
    records.solid.push({
      x0: x - podium.radius,
      x1: x + podium.radius,
      z0: z - podium.radius,
      z1: z + podium.radius,
    });
  } else {
    records.solid.push({
      x0: x - shaftRadius,
      x1: x + shaftRadius,
      z0: z - shaftRadius,
      z1: z + shaftRadius,
    });
  }
  sink.cylinder(finish, x, height / 2, z, shaftRadius, height, { segments: round });
  if (tier !== 'far') {
    /* The glazed slot up the front of the shaft: the stair and lift. */
    sink.box(
      'glass-dark',
      x,
      height / 2 + 2,
      z + shaftRadius - 0.14,
      shaftRadius * 0.6,
      height - 8,
      0.3,
    );
  }
  /* Two service platforms below the cab. */
  const ring = (y: number, r: number, h: number, look: 'metal-graphite' | 'render-white'): void =>
    sink.cylinder(look, x, y, z, r, h, { segments: round, under: true });
  ring(height - 7, shaftRadius + 1.2, 0.5, 'render-white');
  /* The flared underside of the cab, stepping out in three rings. */
  ring(height - 1.6, cabRadius * 0.7, 1.2, 'metal-graphite');
  ring(height - 0.6, cabRadius * 0.88, 0.8, 'metal-graphite');
  ring(height, cabRadius, 0.4, 'render-white');
  const y0 = height + 0.2;
  const y1 = y0 + cabHeight;
  if (tier === 'far') {
    sink.cylinder('glass-dark', x, (y0 + y1) / 2, z, cabRadius - 0.2, cabHeight);
  } else {
    /* The cab: panes leaning out, black mullions between them, a solid core inside. */
    sink.cylinder('metal-graphite', x, (y0 + y1) / 2, z, cabRadius * 0.55, cabHeight, {
      segments: 16,
    });
    const panes = PANES[tier];
    const lean = 0.18;
    const edge = cabRadius + Math.sin(lean) * cabHeight * 0.5;
    const paneWidth = 2 * edge * Math.tan(Math.PI / panes) + 0.02;
    for (let i = 0; i < panes; i += 1) {
      const angle = (i / panes) * Math.PI * 2;
      const nx = Math.sin(angle);
      const nz = Math.cos(angle);
      sink.quad(
        'glass-dark',
        x + nx * edge,
        (y0 + y1) / 2,
        z + nz * edge,
        paneWidth,
        cabHeight / Math.cos(lean),
        angle,
        lean,
      );
      if (tier === 'near') {
        const mx = x + Math.sin(angle + Math.PI / panes) * (edge + 0.02);
        const mz = z + Math.cos(angle + Math.PI / panes) * (edge + 0.02);
        sink.box(
          'metal-black',
          mx,
          (y0 + y1) / 2,
          mz,
          0.12,
          cabHeight / Math.cos(lean),
          0.12,
          angle + Math.PI / panes,
          lean,
        );
      }
    }
  }
  /* The roof disc, wider than the cab, and the masts on it. */
  sink.cylinder('render-white', x, y1 + 0.35, z, cabRadius + 0.9, 0.7, {
    segments: round,
    under: true,
  });
  sink.cylinder('metal-graphite', x, y1 + 1.3, z, cabRadius * 0.5, 1.2, { segments: 16 });
  sink.cylinder('steel', x + 1, y1 + 5, z, 0.09, 7.4);
  sink.cylinder('steel', x - 1.2, y1 + 3.6, z + 0.6, 0.07, 4.6);
  sink.cylinder('lamp', x + 1, y1 + 8.8, z, 0.14, 0.25);
}
