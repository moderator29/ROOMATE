/**
 * The building kit: ten parts, and every building in the game is made of
 * them.
 *
 * A part is a box with a position, a size, a turn and a colour — nothing
 * else. That is deliberate: a renderer can draw a thousand of them as one
 * `InstancedMesh` per part type with a per-instance colour, so a street of a
 * hundred buildings costs about eighteen draw calls and no downloaded bytes
 * at all. Variety comes from colour and silhouette, which is what the
 * reference streets are actually made of.
 *
 * Still pure data: no three.js in this file.
 */

import {
  BUILD_SCALE,
  DEEP_END_LOT,
  MARKET_STALL,
  MARKET_STALL_BUILT,
  REST,
  STREET_LAMP,
  STREET_PLANTER,
} from '@roomate/content';
import type { BuildingRecord, DistrictLayout, DressingRecord, Facing } from './types.js';
import { rotationOf } from './generate.js';

export type KitPart =
  | 'road'
  | 'pavement'
  | 'base'
  | 'band'
  | 'window'
  | 'door'
  | 'shopfront'
  | 'awning'
  | 'sign'
  | 'balcony'
  | 'roof'
  | 'stair'
  | 'trunk'
  | 'crown'
  | 'post'
  | 'bench'
  | 'bin'
  | 'planter'
  | 'stall'
  /**
   * A round face: a blank sign's disc, a postbox's domed cap, a hydrant's
   * bonnet. The district's twenty-faced blob, squashed — the same shape a
   * tree crown is, so it adds no material and no draw call.
   */
  | 'dome'
  /**
   * A triangular plate: a warning sign's face. The hipped roof shape stood
   * on end, which is likewise a shape the street already uploads.
   */
  | 'wedge'
  /** Paint on the road: centre dashes, crossing stripes, the gutter line. */
  | 'marking'
  /**
   * Anything that lights up after dark — a window with somebody behind it,
   * a shop sign, a lamp head. Drawn unlit and only once the lamps are on,
   * so it costs nothing at all by day and one draw call at night.
   */
  | 'glow';

/** One box. The renderer turns a list of these into instanced meshes. */
export interface KitInstance {
  readonly part: KitPart;
  /** Centre of the box, in district metres. Y is up from the ground. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly rotationY: number;
  /** A tilt about the box's own X, for an awning. Radians, usually 0. */
  readonly tiltX: number;
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  readonly colour: string;
  /**
   * When this light keeps its own hours, 0 to 1. Only a `glow` box carries
   * it: it is the pane's place in the evening — how late it comes on and how
   * early whoever is behind it goes to bed — and `paneGlow` turns it into a
   * brightness for an hour. A hash of the pane's own name, so it is the same
   * window on every device and the same window every night.
   */
  readonly glowPhase?: number;
}

/**
 * Grow a built prop about its own base, so it stands on the city's ruler.
 *
 * `y` and the three sizes scale straight; `x` and `z` scale about the point
 * the prop was placed at, so a stall's canopy stays over its own counter and
 * a lamp's arm stays over its own post. The prop does not move.
 */
export function onRuler(
  at: { readonly x: number; readonly z: number },
  parts: readonly KitInstance[],
): readonly KitInstance[] {
  if (BUILD_SCALE === 1) return parts;
  return parts.map((part) => ({
    ...part,
    x: at.x + (part.x - at.x) * BUILD_SCALE,
    z: at.z + (part.z - at.z) * BUILD_SCALE,
    y: part.y * BUILD_SCALE,
    sx: part.sx * BUILD_SCALE,
    sy: part.sy * BUILD_SCALE,
    sz: part.sz * BUILD_SCALE,
  }));
}

/** How much of a building is drawn, by how far away it is. */
export type LodTier = 'near' | 'mid' | 'far';

interface Local {
  /** Across the front. */
  readonly u: number;
  readonly y: number;
  /** Out of the front; positive is towards the street. */
  readonly v: number;
}

function place(
  part: KitPart,
  building: BuildingRecord,
  at: Local,
  size: { sx: number; sy: number; sz: number },
  colour: string,
  tiltX = 0,
): KitInstance {
  const angle = rotationOf(building.facing);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return {
    part,
    x: building.x + at.u * cos + at.v * sin,
    y: at.y,
    z: building.z - at.u * sin + at.v * cos,
    rotationY: angle,
    tiltX,
    ...size,
    colour,
  };
}

/**
 * Glass sits **on** the wall, not in it.
 *
 * It used to be inset seven centimetres with a ten-centimetre thickness,
 * which puts the whole pane two centimetres *behind* the facade: every
 * window, every shopfront and every door in this district has been sealed
 * inside its own building since the kit was written, and that — not the
 * palette and not the polygon count — is why
 * `docs/screens/lane2/street-390x844.jpg` is a wall with two white bands on
 * it and nothing at all at eye level. A pane now straddles the surface, so
 * half of it stands out, and a lit pane stands clear of the glass again.
 */
const GLASS_THICKNESS = 0.12;
/** A window's frame: how wide its jambs and head are, and how far it stands proud, metres. */
const FRAME_M = 0.09;
const FRAME_PROUD = 0.1;
/** The sill under it: how much wider than the frame, how deep and how thick, metres. */
const SILL_OVER = 0.16;
const SILL_DEPTH = 0.26;
const SILL_M = 0.08;

/**
 * The surround a near window wears: two jambs and a head in the trim colour,
 * and a sill that stands out under it and catches the light (and the snow).
 * Without it a pane is a flat card on a wall. Four boxes in the band batch:
 * matrices, not draw calls.
 */
function windowSurround(
  building: BuildingRecord,
  turn: boolean,
  along: number,
  onWall: number,
  sign: number,
  y: number,
  width: number,
  height: number,
): KitInstance[] {
  const box = (
    dAlong: number,
    dy: number,
    w: number,
    h: number,
    depth: number,
    proud: number,
  ): KitInstance => {
    const out = onWall + sign * proud;
    const at = turn
      ? { u: out, y: y + dy, v: along + dAlong }
      : { u: along + dAlong, y: y + dy, v: out };
    const size = turn ? { sx: depth, sy: h, sz: w } : { sx: w, sy: h, sz: depth };
    return place('band', building, at, size, building.trim);
  };
  const half = width / 2 + FRAME_M / 2;
  return [
    box(-half, 0, FRAME_M, height + FRAME_M * 2, FRAME_PROUD, FRAME_PROUD / 2),
    box(half, 0, FRAME_M, height + FRAME_M * 2, FRAME_PROUD, FRAME_PROUD / 2),
    box(0, height / 2 + FRAME_M / 2, width + FRAME_M * 2, FRAME_M, FRAME_PROUD, FRAME_PROUD / 2),
    box(0, -height / 2 - SILL_M / 2, width + SILL_OVER * 2, SILL_M, SILL_DEPTH, SILL_DEPTH / 2),
  ];
}
/** How far a lit pane stands proud of the glass it covers, in metres. */
/** The Deep End's smoked shop glass. */
const CLUB_GLASS = '#07090d';
const GLOW_PROUD = 0.09;
const GLOW_THICKNESS = 0.06;

/**
 * A bench, in metres, measured against the people who sit on it.
 *
 * Shape rather than tuning, like the glass thickness above: it is what the
 * kit draws. A number that changes how the *game* behaves still belongs in
 * `packages/content`.
 *
 * It was 1.8 m wide with its seat at 0.45, and both were chosen rather than
 * measured. The crowd's own constants say what that meant: a median
 * townsperson is 1.31 m tall and stands with their hip at 0.44 m, and the
 * shortest person this city generates stands with their hip at **0.36 m**
 * — *below the seat*. Nobody on this street could sit on it. Against a
 * 1.70 m adult a real bench seat is 0.45 m, which is 26%, and a real bench
 * is 1.8 m wide, which is 1.06 times their height. The numbers here are the
 * raccoon cut (`docs/DECISIONS.md`, 22 December), and `streetProps.test.ts`
 * holds them to it as the bench is drawn.
 */
export const BENCH = {
  /** Two sitters at 0.75 m each. */
  width: 1.5,
  depth: 0.4,
  /** The surface somebody sits on, not the middle of the slab. */
  seatY: REST.seat.cut.cushionM,
  /** The slab itself, and how far the back stands above the seat. */
  slab: 0.1,
  backY: 0.2,
  backHeight: 0.34,
} as const;

/** Road paint, in metres. Measured by eye against reference 05, not copied. */
const PAINT_Y = 0.045;
const GUTTER_Y = 0.043;
const DASH = 2.2;
const GAP = 2.6;
const LINE = 0.22;
const BAR = 0.52;
const BAR_GAP = 0.46;
const CROSSING_DEPTH = 2.4;

/**
 * A stable number in 0..1 for a named feature of a building.
 *
 * The kit takes no RNG — it is a pure function of the record — but a street
 * where every window is lit reads as an office block and one where none is
 * reads as a power cut. So which pane has somebody behind it is a hash of
 * its own name, which is the same answer on every device and the same
 * answer every night.
 */
function bitOf(name: string): number {
  let hash = 2_166_136_261;
  for (let i = 0; i < name.length; i += 1) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 16_777_619);
  }
  return ((hash >>> 0) % 1024) / 1024;
}

/** The warm this feature burns, picked from the district's own night palette. */
function glowOf(palette: readonly string[], name: string): string {
  const first = palette[0] ?? '#ffd98a';
  const index = Math.floor(bitOf(`${name}:hue`) * palette.length);
  const picked = palette[Math.min(palette.length - 1, index)] ?? first;
  /*
   * And then dimmed or lifted a little, per pane.
   *
   * Six warms over a thousand windows still reads as a texture: the block
   * repeats, and the eye finds the repeat. A bulb behind a curtain is not
   * the same bulb as one behind bare glass, so each pane carries its own
   * brightness within a quarter either way of the colour it picked. Still a
   * hash of its own name, so it is the same window on every device.
   */
  return shade(picked, 0.78 + bitOf(`${name}:lux`) * 0.44);
}

/** A hex colour, multiplied. Clamped, so a lift cannot run off the end. */
function shade(hex: string, factor: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  if (!Number.isFinite(value)) return hex;
  const channel = (shift: number): number =>
    Math.max(0, Math.min(255, Math.round(((value >> shift) & 255) * factor)));
  const out = (channel(16) << 16) | (channel(8) << 8) | channel(0);
  return `#${out.toString(16).padStart(6, '0')}`;
}

/** A glow box with its own evening: `glowPhase` from the light's own name. */
function lit(instance: KitInstance, name: string): KitInstance {
  return { ...instance, glowPhase: bitOf(`${name}:when`) };
}

/**
 * How brightly a pane burns at this hour, 0 to 1.
 *
 * The street's lamps fade up at dusk and down at dawn together, and until
 * now every lit window did exactly the same — so four in the morning looked
 * like nine at night, which is the one thing a night street must not do.
 * A pane has its own evening instead: it comes on within an hour or so of
 * the lamps, and whoever is behind it goes to bed somewhere between the
 * early hours offered here. A few are still up at four, which is what a
 * real block looks like.
 *
 * Pure, and the hours come from `packages/content` through the caller: the
 * kit holds no tuning.
 */
export function paneGlow(
  phase: number,
  hour: number,
  hours: {
    /** When the lamps come up. Panes follow over the next hour or so. */
    readonly lampsOn: number;
    /** The earliest and latest a window goes dark. */
    readonly sleepFrom: number;
    readonly sleepTo: number;
    /** How long a pane takes to come on or go off, in sim hours. */
    readonly fade: number;
  },
): number {
  const spread = 1.2;
  const wrap = (value: number): number => ((value % 24) + 24) % 24;
  const on = wrap(hours.lampsOn + phase * spread);
  const sleepSpan = wrap(hours.sleepTo - hours.sleepFrom);
  /* Decorrelated from the hour it came on: a pane that lights late is not
     the same pane that sits up late. Times seven and take the fraction. */
  const bed = (phase * 7.3) % 1;
  const off = wrap(hours.sleepFrom + bed * sleepSpan);
  const now = wrap(hour);
  const since = wrap(now - on);
  const window = wrap(off - on);
  if (window <= 0 || since >= window) return 0;
  const fade = Math.max(0.01, hours.fade);
  return Math.max(0, Math.min(1, since / fade, (window - since) / fade));
}

/** How many of a facade's panes have somebody behind them after dark. */
const LIT_SHARE = 0.46;

function windowsOf(
  building: BuildingRecord,
  glass: string,
  nightGlow: readonly string[],
): KitInstance[] {
  const out: KitInstance[] = [];
  const shopGround =
    building.archetype === 'shophouse' ||
    building.archetype === 'kiosk' ||
    building.archetype === 'hall';
  const firstFloor = shopGround ? 1 : 0;
  const windowHeight = Math.min(1.5, building.floorHeight * 0.5);

  /*
   * All four walls, not two.
   *
   * Until today a building had panes on its front and its back and blank
   * slabs down both sides — and looking along a street is looking at
   * exactly those sides, so a street at night was a corridor of windowless
   * grey. References 05, 07 and 11 all read from the flanks as much as from
   * the frontages. A side wall costs matrices, not draw calls.
   */
  const faces: readonly { readonly along: number; readonly out: number; readonly turn: boolean }[] =
    [
      { along: building.width, out: building.depth / 2, turn: false },
      { along: building.width, out: -building.depth / 2, turn: false },
      { along: building.depth, out: building.width / 2, turn: true },
      { along: building.depth, out: -building.width / 2, turn: true },
    ];

  faces.forEach((face, faceIndex) => {
    const cols = Math.max(1, Math.round(building.windowCols * (face.along / building.width)));
    const stride = face.along / cols;
    const windowWidth = Math.min(1.3, stride * 0.55);
    const sign = face.out >= 0 ? 1 : -1;
    /* On the surface, straddling it: half the pane stands out of the wall. */
    const onWall = face.out;

    for (let floor = firstFloor; floor < building.floors; floor += 1) {
      const y = floor * building.floorHeight + building.floorHeight * 0.55;
      for (let col = 0; col < cols; col += 1) {
        const along = -face.along / 2 + stride * (col + 0.5);
        const size = face.turn
          ? { sx: GLASS_THICKNESS, sy: windowHeight, sz: windowWidth }
          : { sx: windowWidth, sy: windowHeight, sz: GLASS_THICKNESS };
        const at = face.turn ? { u: onWall, y, v: along } : { u: along, y, v: onWall };
        out.push(place('window', building, at, size, glass));
        /* The street face wears a surround; the flanks and back stay plain cards (the cell budget). */
        if (faceIndex === 0) {
          out.push(
            ...windowSurround(
              building,
              face.turn,
              along,
              onWall,
              sign,
              y,
              windowWidth,
              windowHeight,
            ),
          );
        }

        /* Somebody is in, or they are not. Reference 06 is lit windows in a
           dark facade, never a wall of them. */
        const name = `${building.id}:${faceIndex}:${floor}:${col}`;
        if (bitOf(name) < LIT_SHARE) {
          const pane = face.turn
            ? { sx: GLOW_THICKNESS, sy: windowHeight * 0.94, sz: windowWidth * 0.94 }
            : { sx: windowWidth * 0.94, sy: windowHeight * 0.94, sz: GLOW_THICKNESS };
          const proud = face.turn
            ? { u: onWall + sign * GLOW_PROUD, y, v: along }
            : { u: along, y, v: onWall + sign * GLOW_PROUD };
          out.push(lit(place('glow', building, proud, pane, glowOf(nightGlow, name)), name));
        }
      }
    }
  });
  return out;
}

/**
 * How tall this building's roof stands above its top floor, in metres.
 *
 * A sixth of its narrow side, between 55 cm and a metre and a half: a wide
 * hall is shallow, a shophouse is steep, and no tenement turns into a
 * cottage. Exported because the camera has to know where a roof ends — a
 * lens that clears the walls and then sits *inside* a pitch is the brown
 * slab across the corner of `docs/screens/street/day-corner-shop-844x390.jpg`.
 */
export function roofPitchOf(building: BuildingRecord): number {
  return Math.min(1.5, Math.max(0.55, Math.min(building.width, building.depth) * 0.16));
}

/**
 * Everything a building is made of at this level of detail.
 * `far` is one box and a roof; `near` is the whole kit.
 */
export function buildingParts(
  building: BuildingRecord,
  tier: LodTier,
  glass: string,
  nightGlow: readonly string[] = [],
): readonly KitInstance[] {
  const height = building.floors * building.floorHeight;
  if (height <= 0) return [];

  const out: KitInstance[] = [];
  out.push(
    place(
      'base',
      building,
      { u: 0, y: height / 2, v: 0 },
      { sx: building.width, sy: height, sz: building.depth },
      building.facade,
    ),
  );
  /*
   * A roof with a pitch on it.
   *
   * It was a slab 36 cm thick — a flat cap on a cube, which is the loudest
   * box signal in a frame full of buildings
   * (`docs/world/WHY-EVERYTHING-IS-A-BOX.md`). The renderer draws the
   * `roof` part as a hipped shape now, so the height here is a pitch
   * rather than a lip: shallow on a wide hall, steeper on a narrow
   * shophouse, and never so tall it turns a tenement into a cottage.
   */
  const pitch = roofPitchOf(building);
  out.push(
    place(
      'roof',
      building,
      { u: 0, y: height + pitch / 2, v: 0 },
      { sx: building.width + 0.45, sy: pitch, sz: building.depth + 0.45 },
      building.roof,
    ),
  );
  if (tier === 'far') return out;

  // Floor bands: what makes a tall block read as storeys rather than a slab.
  for (let floor = 1; floor < building.floors; floor += 1) {
    out.push(
      place(
        'band',
        building,
        { u: 0, y: floor * building.floorHeight, v: 0 },
        { sx: building.width + 0.12, sy: 0.16, sz: building.depth + 0.12 },
        building.trim,
      ),
    );
  }

  const shopGround =
    building.archetype === 'shophouse' ||
    building.archetype === 'kiosk' ||
    building.archetype === 'hall';

  if (shopGround) {
    /*
     * A shopfront is a window, not a glass wall.
     *
     * Uncapped, the market hall's frontage is twenty metres of glass three
     * metres high, and lit at night it read as a blank cream slab filling
     * half the phone. Reference `13-plaza-stalls-playful-props.png` keeps a
     * big frontage to a band of window over a solid stall front, which is
     * also how a shop looks from across a road.
     */
    const frontWidth = Math.min(9, building.width * 0.82);
    const frontHeight = Math.min(2.4, building.floorHeight * 0.62);
    out.push(
      place(
        'shopfront',
        building,
        { u: 0, y: building.floorHeight * 0.52, v: building.depth / 2 },
        { sx: frontWidth, sy: frontHeight, sz: GLASS_THICKNESS },
        /* The club's glass is smoked dark, so its neon and bulbs carry the front. */
        building.id === DEEP_END_LOT ? CLUB_GLASS : glass,
      ),
    );
    /*
     * A shop with the lights on. This is the single thing that makes a dark
     * street read as a place people are in rather than a street at 4 a.m.:
     * reference 06's whole lower half is light spilling out of frontages.
     * Not the club: its glass stays dark behind the neon (`DEEP_END_FRONT`).
     */
    if (building.id !== DEEP_END_LOT)
      out.push(
        lit(
          place(
            'glow',
            building,
            { u: 0, y: building.floorHeight * 0.52, v: building.depth / 2 + GLOW_PROUD },
            { sx: frontWidth * 0.94, sy: frontHeight * 0.9, sz: GLOW_THICKNESS },
            glowOf(nightGlow, `${building.id}:front`),
          ),
          `${building.id}:front`,
        ),
      );
    /*
     * Mullions and a transom over the lit glass, in the building's trim:
     * a shop window is panes in a frame, not one flat lit panel (15
     * December, the coordinator's read of the peach slab on the Row).
     */
    const frameOut = building.depth / 2 + GLOW_PROUD + GLOW_THICKNESS + 0.03;
    const frameY = building.floorHeight * 0.52;
    const panes = Math.max(2, Math.round(frontWidth / 1.6));
    for (let i = 0; i <= panes; i += 1) {
      out.push(
        place(
          'door',
          building,
          { u: -frontWidth / 2 + (i * frontWidth) / panes, y: frameY, v: frameOut },
          { sx: 0.09, sy: frontHeight, sz: 0.06 },
          building.trim,
        ),
      );
    }
    out.push(
      place(
        'door',
        building,
        { u: 0, y: frameY + frontHeight * 0.22, v: frameOut },
        { sx: frontWidth, sy: 0.08, sz: 0.06 },
        building.trim,
      ),
    );
  }

  out.push(
    place(
      'door',
      building,
      {
        u: shopGround ? building.width * 0.5 - 0.75 : 0,
        y: 1.05,
        v: building.depth / 2 + 0.05,
      },
      { sx: 1.1, sy: 2.1, sz: 0.2 },
      building.trim,
    ),
  );

  if (tier === 'mid') {
    // One banded window per floor instead of a grid: the silhouette survives,
    // the instance count falls by about eight to one.
    for (let floor = shopGround ? 1 : 0; floor < building.floors; floor += 1) {
      out.push(
        place(
          'window',
          building,
          {
            u: 0,
            y: floor * building.floorHeight + building.floorHeight * 0.55,
            v: building.depth / 2,
          },
          {
            sx: building.width * 0.72,
            sy: Math.min(1.4, building.floorHeight * 0.45),
            sz: GLASS_THICKNESS,
          },
          glass,
        ),
      );
      const band = `${building.id}:${floor}:band`;
      if (bitOf(band) < LIT_SHARE) {
        out.push(
          lit(
            place(
              'glow',
              building,
              {
                u: 0,
                y: floor * building.floorHeight + building.floorHeight * 0.55,
                v: building.depth / 2 + GLOW_PROUD,
              },
              {
                sx: building.width * 0.68,
                sy: Math.min(1.4, building.floorHeight * 0.45) * 0.9,
                sz: GLOW_THICKNESS,
              },
              glowOf(nightGlow, band),
            ),
            band,
          ),
        );
      }
    }
  } else {
    out.push(...windowsOf(building, glass, nightGlow));
  }

  /* Not the club: its front is the old baths' stone screen and canopy (`DEEP_END_FRONT`). */
  if (building.awning !== null && building.id !== DEEP_END_LOT) {
    out.push(
      place(
        'awning',
        building,
        { u: 0, y: building.floorHeight * 0.92, v: building.depth / 2 + 0.55 },
        /* Capped: a twelve-metre awning reads as a ramp, not a shopfront. */
        { sx: Math.min(6, building.width * 0.88), sy: 0.12, sz: 1.3 },
        building.awning,
        -0.22,
      ),
    );
  }

  if (building.sign !== null) {
    const signWidth = Math.min(3.2, building.width * 0.55);
    const signY = Math.min(height - 0.4, building.floorHeight * 1.12);
    out.push(
      place(
        'sign',
        building,
        { u: 0, y: signY, v: building.depth / 2 + 0.12 },
        { sx: signWidth, sy: 0.56, sz: 0.14 },
        building.sign,
      ),
    );
    /* The board's face, lit. A sign that does not light is a sign you
       cannot read from across the road, which is reference 07's whole
       argument for signage. */
    out.push(
      lit(
        place(
          'glow',
          building,
          { u: 0, y: signY, v: building.depth / 2 + 0.12 + 0.08 },
          { sx: signWidth * 0.86, sy: 0.38, sz: 0.06 },
          glowOf(nightGlow, `${building.id}:sign`),
        ),
        `${building.id}:sign`,
      ),
    );
  }

  if (building.balconies && tier === 'near') {
    for (let floor = 1; floor < building.floors; floor += 1) {
      const y = floor * building.floorHeight;
      out.push(
        place(
          'balcony',
          building,
          { u: 0, y: y + 0.08, v: building.depth / 2 + 0.45 },
          { sx: building.width * 0.62, sy: 0.14, sz: 0.95 },
          building.trim,
        ),
      );
      out.push(
        place(
          'balcony',
          building,
          { u: 0, y: y + 0.52, v: building.depth / 2 + 0.9 },
          { sx: building.width * 0.62, sy: 0.75, sz: 0.1 },
          building.trim,
        ),
      );
    }
  }

  if (tier === 'near' && !shopGround) {
    out.push(
      place(
        'stair',
        building,
        { u: 0, y: 0.1, v: building.depth / 2 + 0.45 },
        { sx: 1.7, sy: 0.2, sz: 0.9 },
        building.trim,
      ),
    );
  }

  return out;
}

function box(
  part: KitPart,
  item: DressingRecord,
  y: number,
  size: { sx: number; sy: number; sz: number },
  colour: string,
): KitInstance {
  return {
    part,
    x: item.x,
    y,
    z: item.z,
    rotationY: item.rotationY,
    tiltX: 0,
    ...size,
    colour,
  };
}

/**
 * A box set a little way from a dressing item's own origin.
 *
 * `u` runs across the item's front and `v` out of it, towards the street —
 * the same two axes `place` uses for a building, because the generator turns
 * a bench the same way it turns a facade: away from the middle of its block.
 * It is what a bench needs to have a back behind its seat rather than
 * through it.
 */
function boxAt(
  part: KitPart,
  item: DressingRecord,
  at: Local,
  size: { sx: number; sy: number; sz: number },
  colour: string,
): KitInstance {
  const sin = Math.sin(item.rotationY);
  const cos = Math.cos(item.rotationY);
  return {
    part,
    x: item.x + at.u * cos + at.v * sin,
    y: at.y,
    z: item.z - at.u * sin + at.v * cos,
    rotationY: item.rotationY,
    tiltX: 0,
    ...size,
    colour,
  };
}

/**
 * A street lamp: column, collar, bracket, lantern, lens and light.
 *
 * It used to be a post with a squashed blob on top and the lit pane
 * centred on the same point and wider than the blob, which photographed
 * as a yellow card floating in the air. `STREET_LAMP` in
 * `packages/content` says why, and holds every number below.
 *
 * Every part is one the district already batches — `post` and `sign` are
 * chunks, `dome` is the blob a tree crown is, `glow` is the glow — so the
 * fitting costs matrices and **no draw call**. The collar is near-tier
 * only: twenty centimetres at the foot of a four-metre object is not
 * worth a matrix across the whole mid tier.
 */
function lampParts(item: DressingRecord, near: boolean, metal: string): readonly KitInstance[] {
  const s = item.scale;
  const top = STREET_LAMP.postHeight * s;
  /* Out over the kerb: `v` runs out of the item's front, and the generator
     turns a lamp to face the street it stands beside. */
  const reach = STREET_LAMP.armReach * s;
  const armY = top - STREET_LAMP.armDrop * s;
  const headY = armY - (STREET_LAMP.headHeight / 2) * s;
  const lensY = headY - ((STREET_LAMP.headHeight + STREET_LAMP.lensDepth) / 2) * s;
  const out: KitInstance[] = [
    box(
      'post',
      item,
      top / 2,
      {
        sx: STREET_LAMP.postThick * s,
        sy: top,
        sz: STREET_LAMP.postThick * s,
      },
      metal,
    ),
    /* The bracket, half a metre of it, reaching from the column outwards. */
    boxAt(
      'post',
      item,
      { u: 0, y: armY, v: reach / 2 },
      {
        sx: STREET_LAMP.armThick * s,
        sy: STREET_LAMP.armThick * s,
        sz: reach,
      },
      metal,
    ),
    boxAt(
      'dome',
      item,
      { u: 0, y: headY, v: reach },
      {
        sx: STREET_LAMP.headWidth * s,
        sy: STREET_LAMP.headHeight * s,
        sz: STREET_LAMP.headWidth * s,
      },
      STREET_LAMP.headColour,
    ),
    boxAt(
      'sign',
      item,
      { u: 0, y: lensY, v: reach },
      {
        sx: STREET_LAMP.lensWidth * s,
        sy: STREET_LAMP.lensDepth * s,
        sz: STREET_LAMP.lensWidth * s,
      },
      STREET_LAMP.lensColour,
    ),
    /* The light itself, which only exists once the lamps are on. It hangs
       **under** the lantern now rather than through it, and it is narrower
       than the fitting, so what glows is the lamp and not the sky. */
    boxAt(
      'glow',
      item,
      { u: 0, y: lensY - STREET_LAMP.lensDepth * s, v: reach },
      {
        sx: STREET_LAMP.glowWidth * s,
        sy: STREET_LAMP.glowDepth * s,
        sz: STREET_LAMP.glowWidth * s,
      },
      STREET_LAMP.glowColour,
    ),
  ];
  if (!near) return out;
  out.push(
    box(
      'post',
      item,
      (STREET_LAMP.collarHeight / 2) * s,
      {
        sx: STREET_LAMP.collarWidth * s,
        sy: STREET_LAMP.collarHeight * s,
        sz: STREET_LAMP.collarWidth * s,
      },
      metal,
    ),
  );
  return out;
}

/**
 * Street furniture, in the same instanced form as the buildings.
 *
 * **A bench, a bin and a planter are drawn at `mid` as well as at `near`.**
 * They used to return `[]` for anything past the near tier, which is 45
 * metres — so the pavement either side of the one block a player stands on
 * was bare by construction, and that pavement is most of a landscape frame.
 * The parts share the street's instanced batches, so the mid tier costs
 * matrices and not one extra draw call: measured at 21 calls before and 21
 * after, with 224 more boxes in them.
 */
function builtDressing(item: DressingRecord, tier: LodTier, metal: string): readonly KitInstance[] {
  if (tier === 'far') return [];
  const near = tier === 'near';
  switch (item.kind) {
    case 'tree':
      /*
       * Drawn by the planting library (Lane 28), not by the kit. The layout
       * still says where a street tree stands; `districtPlanting` in
       * `packages/world/src/landscape/` decides what grows there, and
       * `apps/client/src/world/landscape/Planting.tsx` draws it with real
       * limbs, leaf clusters, wind and levels of detail.
       */
      return [];
    case 'lamp':
      return lampParts(item, near, metal);
    case 'bench': {
      /* Seat, back and two plinths: a bench you can tell is a bench from
         across the road, and one a raccoon can sit *on* rather than in.
         The back goes behind the seat, so the sitter faces the street. */
      const seat = boxAt(
        'bench',
        item,
        { u: 0, y: BENCH.seatY - BENCH.slab / 2, v: 0 },
        { sx: BENCH.width, sy: BENCH.slab, sz: BENCH.depth },
        item.colour,
      );
      if (!near) return [seat];
      return [
        seat,
        boxAt(
          'bench',
          item,
          { u: 0, y: BENCH.seatY + BENCH.backY, v: -BENCH.depth / 2 + 0.05 },
          { sx: BENCH.width, sy: BENCH.backHeight, sz: 0.08 },
          item.colour,
        ),
        boxAt(
          'bench',
          item,
          { u: -BENCH.width / 2 + 0.16, y: (BENCH.seatY - BENCH.slab) / 2, v: 0 },
          { sx: 0.1, sy: BENCH.seatY - BENCH.slab, sz: BENCH.depth * 0.8 },
          metal,
        ),
        boxAt(
          'bench',
          item,
          { u: BENCH.width / 2 - 0.16, y: (BENCH.seatY - BENCH.slab) / 2, v: 0 },
          { sx: 0.1, sy: BENCH.seatY - BENCH.slab, sz: BENCH.depth * 0.8 },
          metal,
        ),
      ];
    }
    case 'bin': {
      /*
       * A bin, not a pillar box. It stood 1.09 m to the top of its lid,
       * which is 83% of a median townsperson — chest height on the crowd
       * and over the shoulder of the shortest of them. A street bin is
       * about 1.0 m against a 1.70 m adult, which is 59%, and that ratio
       * against 1.31 m is what is here.
       */
      const body = box('bin', item, 0.35, { sx: 0.44, sy: 0.7, sz: 0.44 }, metal);
      return near
        ? [body, box('bin', item, 0.74, { sx: 0.5, sy: 0.08, sz: 0.5 }, item.colour)]
        : [body];
    }
    case 'planter':
      /*
       * Tub and shrub, which together stood at 1.25 m — taller than most
       * of the people walking past it. A planted tub is about 1.0 m
       * against a 1.70 m adult; this is that ratio against 1.31 m, and the
       * tub keeps its own share of it.
       */
      /* The tub. What grows in it is the planting library's (Lane 28). */
      return [
        box(
          'planter',
          item,
          STREET_PLANTER.height / 2,
          { sx: STREET_PLANTER.width, sy: STREET_PLANTER.height, sz: STREET_PLANTER.width },
          metal,
        ),
      ];
    case 'car':
      /*
       * Drawn by the fleet, not by the kit. A parked car used to be a slab
       * with a smaller slab on it — the shape the founder circled in
       * `docs/refs/founder/02-street-cars-wrong.png` — and it now goes
       * through the same five instanced meshes as the moving traffic, with
       * a bonnet, a cabin set back, glass, wheels and lamps. The layout
       * still says where it stands; the renderer reads that directly.
       */
      return [];
    case 'stall':
      /*
       * The *street* stall, which is not the market hall's stall and was
       * missed when that one was measured: its counter still stood at
       * 1.0 m, 76% of a median townsperson, where the hall's came down to
       * 0.69 m for exactly this reason. One number, in `MARKET_STALL`,
       * now serves both, so the next person to measure a counter moves it
       * once.
       */
      return [
        box(
          'stall',
          item,
          MARKET_STALL_BUILT.height / 2,
          { sx: 2.2, sy: MARKET_STALL_BUILT.height, sz: 1.4 },
          metal,
        ),
        box('awning', item, MARKET_STALL.awningHeight, { sx: 2.6, sy: 0.12, sz: 1.8 }, item.colour),
      ];
    default:
      return [];
  }
}

/**
 * The same, stood on the city's ruler.
 *
 * Every dimension above is authored in the kit's own metres, which were set
 * against a townsperson of about 1.31 m. The city now has one ruler and its
 * commonest person stands at `TOWNSPERSON_HEIGHT_M`, so a prop is grown
 * about its own base by `BUILD_SCALE` on the way out: taller, wider and
 * deeper in the same proportion, standing in the same place on the same
 * pavement.
 *
 * It is done here, once, rather than by multiplying a hundred authored
 * numbers. Nothing above changes, so every ratio the prop tests hold — a
 * counter at 53% of the keeper behind it, a bench seat at 26% of the
 * shortest hip — comes out at the number it came out at before, which is
 * what proves the ruler moved and the proportions did not.
 *
 * Only what stands on the ground is scaled. The streets, the pavements and
 * the buildings keep their metres: a storey was already 3.0 to 3.3 m, which
 * is a real storey, and the people were the ones out of scale with it.
 */
export function dressingParts(
  item: DressingRecord,
  tier: LodTier,
  metal: string,
): readonly KitInstance[] {
  const parts = builtDressing(item, tier, metal);
  /* A bench is written in the sitter's own metres (`BENCH`): scaled again it stood 7 cm over them. */
  return item.kind === 'bench' ? parts : onRuler(item, parts);
}

/** One painted ladder across one carriageway, a stride back from a junction. */
export interface CrossingRecord {
  readonly id: string;
  /** The middle of the ladder, in district metres. */
  readonly x: number;
  readonly z: number;
  /** The axis of the street being crossed; the bars run across it. */
  readonly axis: 'x' | 'z';
  /** How far it reaches across the carriageway, in metres. */
  readonly span: number;
  /** How deep the ladder is along the street, in metres. */
  readonly depth: number;
}

/**
 * Every crossing in the district, worked out from the streets themselves.
 *
 * A junction is where two carriageways meet, which the generator already
 * knows; the crossing is a ladder of bars laid a stride back from it on each
 * arm. The paint reads this, and so does everything that treats a crossing
 * as a place rather than a pattern: the push buttons on the kerb, and the
 * hold they put on the traffic.
 */
export function districtCrossings(layout: DistrictLayout): readonly CrossingRecord[] {
  const out: CrossingRecord[] = [];
  for (const street of layout.streets) {
    const alongX = street.axis === 'x';
    for (const other of layout.streets) {
      if (other.axis === street.axis) continue;
      const crossAt = alongX ? other.from.x : other.from.z;
      const spanFrom = alongX ? street.from.x : street.from.z;
      const spanTo = alongX ? street.to.x : street.to.z;
      if (crossAt < spanFrom + 2 || crossAt > spanTo - 2) continue;
      const centre = alongX ? (street.from.z + street.to.z) / 2 : (street.from.x + street.to.x) / 2;
      const back = other.width / 2 + 1.5;
      for (const side of [-1, 1]) {
        const at = crossAt + back * side;
        if (at < spanFrom || at > spanTo) continue;
        out.push({
          id: `${street.id}-${other.id}-${side < 0 ? 'a' : 'b'}`,
          x: alongX ? at : centre,
          z: alongX ? centre : at,
          axis: street.axis,
          span: street.width,
          depth: CROSSING_DEPTH,
        });
      }
    }
  }
  return out;
}

/**
 * The ground: one slab per carriageway and one kerbed pavement per block.
 * Twenty-odd boxes for the whole district, so the street is drawn in two
 * draw calls rather than in a mesh somebody has to author.
 */
export function streetParts(layout: DistrictLayout): readonly KitInstance[] {
  const { road, pavement, paint } = layout.def.palette;
  const out: KitInstance[] = [];

  const flat = (
    part: KitPart,
    x: number,
    z: number,
    sx: number,
    sz: number,
    colour: string,
    y = PAINT_Y,
  ): KitInstance => ({ part, x, y, z, rotationY: 0, tiltX: 0, sx, sy: 0.02, sz, colour });

  for (const street of layout.streets) {
    const alongX = street.axis === 'x';
    const midX = (street.from.x + street.to.x) / 2;
    const midZ = (street.from.z + street.to.z) / 2;
    const length = alongX ? street.to.x - street.from.x : street.to.z - street.from.z;
    out.push({
      part: 'road',
      x: midX,
      y: 0.02,
      z: midZ,
      rotationY: 0,
      tiltX: 0,
      sx: alongX ? length : street.width,
      sy: 0.04,
      sz: alongX ? street.width : length,
      colour: road,
    });

    /*
     * The centre line, dashed.
     *
     * Reference 05's road is a road before you have looked at a single
     * vehicle on it, and the reason is paint: a dashed centre line, stop
     * bars and crossings. Ours was a flat grey carpet. Dashes are instanced
     * boxes two centimetres thick lying on the tarmac, so the whole
     * district's paint costs no draw call of its own at all — it batches
     * with every other solid box in the street.
     */
    const dashes = Math.max(1, Math.floor(length / (DASH + GAP)));
    for (let i = 0; i < dashes; i += 1) {
      const along = street.from[alongX ? 'x' : 'z'] + (i + 0.5) * (length / dashes);
      out.push(
        alongX
          ? flat('marking', along, midZ, DASH, LINE, paint)
          : flat('marking', midX, along, LINE, DASH, paint),
      );
    }

    /* The gutter: a darker line where the tarmac meets the kerb, both sides. */
    const half = street.width / 2 - 0.3;
    for (const side of [-1, 1]) {
      out.push(
        alongX
          ? flat('marking', midX, midZ + half * side, length, 0.22, road, GUTTER_Y)
          : flat('marking', midX + half * side, midZ, 0.22, length, road, GUTTER_Y),
      );
    }
  }

  /*
   * Crossings, on every arm of every junction.
   *
   * A junction is where two carriageways meet, which the generator already
   * knows; the crossing is a ladder of bars laid a stride back from it, and
   * it is the one piece of street furniture that tells a player on foot
   * where they are expected to walk.
   */
  for (const crossing of districtCrossings(layout)) {
    const alongX = crossing.axis === 'x';
    const centre = alongX ? crossing.z : crossing.x;
    const at = alongX ? crossing.x : crossing.z;
    const bars = Math.max(2, Math.floor(crossing.span / (BAR + BAR_GAP)));
    for (let i = 0; i < bars; i += 1) {
      const across = centre - crossing.span / 2 + (i + 0.5) * (crossing.span / bars);
      out.push(
        alongX
          ? flat('marking', at, across, CROSSING_DEPTH, BAR, paint)
          : flat('marking', across, at, BAR, CROSSING_DEPTH, paint),
      );
    }
  }

  const kerb = layout.def.grid.pavement;
  for (const block of layout.blocks) {
    out.push({
      part: 'pavement',
      x: block.x + block.width / 2,
      y: 0.07,
      z: block.z + block.depth / 2,
      rotationY: 0,
      tiltX: 0,
      sx: block.width + kerb * 2,
      sy: 0.14,
      sz: block.depth + kerb * 2,
      colour: pavement,
    });
  }

  return out;
}

/**
 * The ground inside each block, for a district whose streets the road kit
 * draws (`apps/client/src/world/road/`, ROADS.md §12): one slab per block,
 * flush with the kit's footway top, and nothing past the block's edge. The
 * carriageway, kerbs, footways and paint are the kit's.
 */
export function blockGround(layout: DistrictLayout): readonly KitInstance[] {
  return layout.blocks.map((block) => ({
    part: 'pavement' as const,
    x: block.x + block.width / 2,
    y: 0.07,
    z: block.z + block.depth / 2,
    rotationY: 0,
    tiltX: 0,
    sx: block.width,
    sy: 0.14,
    sz: block.depth,
    colour: layout.def.palette.pavement,
  }));
}

/** The quarter turn a facing is, for anything outside this module. */
export function facingRadians(facing: Facing): number {
  return rotationOf(facing);
}

/** A patch of light lying on the ground, in district metres. */
export interface LightPool {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** Metres. A shop throws a wider, softer patch than a lamp does. */
  readonly radius: number;
  readonly strength: number;
}

/**
 * Everywhere the street is lit from, once the lamps are on.
 *
 * Lamps throw a round pool under themselves; a lit shopfront throws a wider
 * one over the pavement in front of it, which is most of what reference
 * `06-night-market-neon.png` is made of — the bright things in that frame
 * are the ground outside the shops, not the shops. Both go into one
 * instanced mesh, so the whole district's light costs one draw call.
 */
export function lightPools(layout: DistrictLayout, lampRadius: number): readonly LightPool[] {
  const out: LightPool[] = [];
  for (const item of layout.dressing) {
    if (item.kind !== 'lamp') continue;
    /*
     * Under the lantern, not under the column. The lamp leans out over the
     * kerb on a bracket, and a pool centred on the post would put the
     * brightest paving half a metre back from the light making it.
     */
    const reach = STREET_LAMP.armReach * item.scale;
    out.push({
      id: item.id,
      x: item.x + Math.sin(item.rotationY) * reach,
      z: item.z + Math.cos(item.rotationY) * reach,
      radius: lampRadius,
      strength: 1,
    });
  }
  for (const building of layout.buildings) {
    const shopGround =
      building.archetype === 'shophouse' ||
      building.archetype === 'kiosk' ||
      building.archetype === 'hall';
    if (!shopGround) continue;
    const angle = rotationOf(building.facing);
    /* A pace and a half out from the glass, which is where the light lands. */
    const reach = building.depth / 2 + 1.5;
    out.push({
      id: `front-${building.id}`,
      x: building.x + Math.sin(angle) * reach,
      z: building.z + Math.cos(angle) * reach,
      radius: Math.max(3.4, Math.min(7, building.width * 0.6)),
      strength: 0.85,
    });
  }
  return out;
}
