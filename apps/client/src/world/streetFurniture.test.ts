/**
 * The furniture on the carriageway, measured the way the pavement's was.
 *
 * `streetProps.test.ts` settled the method and found four props built at
 * the wrong size because nobody had ever measured them against anybody:
 * real street furniture has a known height against a 1.70 m adult, our
 * crowd has a known height in its own metres, and the ratio is arithmetic.
 * The pieces from `docs/refs/props/sheet-05-road.png` are held to the same
 * measure here, before a player walks past one.
 *
 * It also guards the three things that are not about height at all: that
 * the furniture adds no material to the district — a batch is a shape and
 * a material, so a piece drawn in a batch the street already has costs no
 * draw call — that nothing with a body to it stands in a traffic lane, and
 * that the blank signs stay blank.
 *
 * What it found the first time it ran: the blank sign at the end of every
 * east-west street stood **two metres off the centre line of the street
 * crossing it**, in the traffic. A sign was being placed a fixed seven
 * metres in from the end of a street, and the junction at that end is nine
 * metres of tarmac wide.
 */

import { describe, expect, it } from 'vitest';
import { BUILD_SCALE, CROWD_KINDS, MARKET_ROW } from '@roomate/content';
import {
  generateDistrict,
  planDistrict,
  planInstances,
  streetFurniture,
  streetParts,
  streetPiece,
  type KitInstance,
  type StreetPieceKind,
} from '@roomate/world';
import { batchOf } from './districtMaterials.ts';
import { DISTRICT_LOD } from './lodTuning.ts';
import { FIGURE } from './life/body.ts';

const LAYOUT = generateDistrict(MARKET_ROW);
const FURNITURE = streetFurniture(LAYOUT);

/** Somewhere to stand, so the streaming kit hands over its nearest tier. */
const ORIGIN = { x: 0, z: 0 };

/*
 * How tall somebody of that build stands on the pavement, with the city's
 * ruler applied. `BUILD_SCALE` is the whole point: the figure is authored a
 * little over a metre tall and the street's people are scaled up to the
 * ruler the flat's raccoon and the architecture already use, so a prop is
 * measured against the person who will really stand beside it.
 */
function heightOf(scale: number): number {
  return (FIGURE.headY + FIGURE.headRadius) * scale * BUILD_SCALE;
}

/** The commonest person in the crowd, which is who a street is built for. */
const TOWNSPERSON = heightOf(
  [...CROWD_KINDS].sort((a, b) => b.weight - a.weight)[0]?.heightScale ?? 1,
);

/** One piece, stood at the origin facing north, as the kit builds it. */
function piece(kind: StreetPieceKind): readonly KitInstance[] {
  return streetPiece(kind, { x: 0, z: 0, rotationY: 0 });
}

/** The highest point of a piece, in metres off the pavement. */
function topOf(kind: StreetPieceKind): number {
  return piece(kind).reduce((top, part) => Math.max(top, part.y + part.sy / 2), 0);
}

/** That height as a share of the person standing next to it. */
const against = (kind: StreetPieceKind): number => topOf(kind) / TOWNSPERSON;

describe('the street furniture from the road sheet', () => {
  it('puts furniture on every street in the district', () => {
    expect(LAYOUT.streets.length).toBeGreaterThan(0);
    expect(FURNITURE.length).toBeGreaterThan(100);
  });

  it('adds no material the district was not already drawing', () => {
    /*
     * A batch is a shape and a material, and the whole district owns four
     * shapes and five materials between them. Nothing here may add one.
     */
    const streamed = planInstances(LAYOUT, planDistrict(LAYOUT, ORIGIN, DISTRICT_LOD));
    const kit = new Set([...streetParts(LAYOUT), ...streamed].map((part) => batchOf(part.part)));
    for (const part of FURNITURE) {
      expect(kit.has(batchOf(part.part)), `${part.part} needs a new batch`).toBe(true);
    }
  });

  it('costs three draw calls, which is what it costs', () => {
    /*
     * The claim this test was written to hold was that the furniture costs
     * none, because every batch it uses is one "the street already has".
     * That is not what `DistrictView.tsx` does. It groups the ground —
     * carriageways, paint, pavements and this furniture — into its own
     * meshes, and the streaming kit into another set. Two subtrees means
     * two `InstancedMesh`es for a batch both of them use, and two meshes
     * are two draw calls however much they have in common.
     *
     * The ground was one mesh, `box`, and nothing but paint and tarmac was
     * ever in it. The furniture puts a post, a sign plate, a dome and a
     * wedge in there too, so the ground is four meshes now. Three calls,
     * paid out of the fourteen the street had spare. They are affordable
     * and they are not free, and a comment saying otherwise is how a
     * budget stops meaning anything.
     */
    const ground = new Set(streetParts(LAYOUT).map((part) => batchOf(part.part)));
    const withFurniture = new Set([...ground, ...FURNITURE.map((p) => batchOf(p.part))]);
    expect(ground.size).toBe(1);
    expect(withFurniture.size - ground.size).toBe(3);
  });

  it('builds every piece out of a handful of boxes', () => {
    /* The sofa in the flat is seven primitives. Nothing on the street is
       allowed to be an authored model wearing a kit's clothes. */
    const kinds: readonly StreetPieceKind[] = [
      'traffic-light',
      'bollard',
      'sign-round',
      'sign-triangle',
      'barrier',
      'postbox',
      'hydrant',
    ];
    for (const kind of kinds) {
      expect(piece(kind).length, `${kind} is empty`).toBeGreaterThan(2);
      expect(piece(kind).length, `${kind} is not a kit prop`).toBeLessThanOrEqual(16);
    }
  });

  it('stands a signal over the crowd and under the lamps', () => {
    /* A signal tops out at about 3.0 m against a 1.70 m adult, which is
       1.76 of them; a lamp is 5 m, which is 2.94. */
    expect(against('traffic-light')).toBeGreaterThan(1.5);
    expect(against('traffic-light')).toBeLessThan(2.1);
  });

  it('gives the signal three lenses and no more', () => {
    const head = piece('traffic-light');
    /* A lens is a small square face. The cap is in kit metres, so it takes
       the ruler the same way the lens it is picking out does. */
    const lenses = head.filter((part) => part.sx === part.sy && part.sx < 0.2 * BUILD_SCALE);
    expect(lenses.length).toBe(3);
    expect(new Set(lenses.map((lens) => lens.colour)).size).toBe(3);
  });

  it('keeps a bollard low enough to step over', () => {
    /* A real bollard is about 0.9 m against an adult: 53%. */
    expect(against('bollard')).toBeGreaterThan(0.4);
    expect(against('bollard')).toBeLessThan(0.65);
  });

  it('hangs a blank sign where a reader can see it, and leaves it blank', () => {
    /* A sign tops out at about 2.3 m against an adult, which is 1.35. */
    for (const kind of ['sign-round', 'sign-triangle'] as const) {
      expect(against(kind)).toBeGreaterThan(1.1);
      expect(against(kind)).toBeLessThan(1.6);
      /*
       * Blank, and structurally so: a post, a foot and exactly two plates.
       * Nothing smaller is ever added to a face, because a glyph cut into
       * geometry is a language and a language is a country.
       */
      const faces = piece(kind).filter((part) => part.part === 'dome' || part.part === 'wedge');
      expect(faces.length).toBe(2);
      expect(piece(kind).length).toBe(4);
    }
  });

  it('stands the postbox and the hydrant at their own heights', () => {
    /* A pillar postbox is about 1.4 m against an adult (0.82); an
       above-ground hydrant about 0.75 m (0.44). */
    expect(against('postbox')).toBeGreaterThan(0.7);
    expect(against('postbox')).toBeLessThan(0.95);
    expect(against('hydrant')).toBeGreaterThan(0.35);
    expect(against('hydrant')).toBeLessThan(0.65);
  });

  it('keeps a works barrier at waist height, with its feet splayed', () => {
    /* A real barrier is about 1.0 m against an adult: 59%. */
    expect(against('barrier')).toBeGreaterThan(0.5);
    expect(against('barrier')).toBeLessThan(0.75);
    /* Four legs, leaning two ways: an A-frame from the end, not a ladder. */
    const legs = piece('barrier').filter((part) => part.tiltX !== 0);
    expect(legs.length).toBe(4);
    expect(new Set(legs.map((leg) => Math.sign(leg.tiltX))).size).toBe(2);
  });

  it('leaves nothing with a body in a traffic lane', () => {
    /*
     * The fault this test was written for. A post in a lane is a crash,
     * and `transit/lanes.ts` runs a lane centre 1.8 m either side of every
     * centre line. Anything with height has to be on the pavement; the
     * paint, the drains, the kerb line and the bump lie flat.
     */
    const lane = 1.8 + 1.2;
    for (const street of LAYOUT.streets) {
      const alongX = street.axis === 'x';
      const centre = alongX ? street.from.z : street.from.x;
      const from = alongX ? street.from.x : street.from.z;
      const to = alongX ? street.to.x : street.to.z;
      for (const part of FURNITURE) {
        if (part.y + part.sy / 2 <= 0.14) continue;
        const along = alongX ? part.x : part.z;
        const across = alongX ? part.z : part.x;
        if (along < from || along > to) continue;
        expect(
          Math.abs(across - centre),
          `a ${part.part} stands in a traffic lane on ${street.id}`,
        ).toBeGreaterThan(lane);
      }
    }
  });

  it('gives every block a kerb line round its pavement', () => {
    const kerb = FURNITURE.filter((part) => part.colour === '#e2ddcd');
    expect(kerb.length).toBe(LAYOUT.blocks.length * 4);
    for (const band of kerb) expect(band.sy).toBeLessThan(0.05);
  });
});
