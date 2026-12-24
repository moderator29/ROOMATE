/**
 * The real models that dress the mall's public floor: approved CC0 pieces
 * from the asset gallery (`assets/gallery/register.json`), drawn instanced in
 * place of code-built boxes. The food court's tables and chairs, the ferns
 * that skirt the planters, the plants on the galleries, the chalkboard menus
 * at the food court's mouth and the wet-floor signs where the cleaners work.
 *
 * Each piece names its gallery asset, the node inside the file it takes (a
 * Poly Haven file often holds several variants side by side), the level of
 * detail it is drawn at, and every place it stands. Positions are on plan,
 * `y` is the floor it stands on, `facing` in radians (0 looks along +z).
 */

import { seatCut, topCut, type HeightCut } from '../furniture/cutHeight.js';
import type { PbrSetId } from '../render/look.js';
import { ATRIUM_PLANTERS, MALL_VOID, mallLevelY } from './layout.js';
import {
  MALL_CLEAN_SPOTS,
  MALL_FOOD_COURT,
  MALL_FOOD_HALL,
  MALL_GALLERY_PLANTER,
  MALL_GALLERY_PLANTERS,
  foodCourtTables,
  foodHallClusters,
} from './floor.js';

export interface MallPlacement {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
  readonly scale: number;
}

export interface MallDressingPiece {
  /** The gallery asset id: an approved entry in the register. */
  readonly asset: string;
  /** The node inside the file to draw; its own footprint's middle is the pivot. */
  readonly part: string;
  /** Level of detail served: 0 full, 1 half, 2 far. */
  readonly level: 0 | 1 | 2;
  /** The level served past `fromM` metres from the camera. Left out: the one level at any distance. */
  readonly further?: { readonly level: 1 | 2; readonly fromM: number };
  /** Whether it throws a shadow: furniture does, plants and signs do not. */
  readonly shadow: boolean;
  readonly places: readonly MallPlacement[];
}

const TURN = Math.PI / 2;

function at(x: number, y: number, z: number, facing = 0, scale = 1): MallPlacement {
  return { x, y, z, facing, scale };
}

function foodCourtTablesPlaced(): MallPlacement[] {
  const y = mallLevelY(MALL_FOOD_COURT.level);
  return foodCourtTables().map((t, i) => at(t.x, y, t.z, (i % 2) * TURN));
}

/** Four chairs round each table, each turned to face it. */
function foodCourtChairs(): MallPlacement[] {
  const f = MALL_FOOD_COURT;
  const y = mallLevelY(f.level);
  return foodCourtTables().flatMap((t) =>
    [0, TURN, 2 * TURN, 3 * TURN].map((turn) =>
      at(t.x + Math.sin(turn) * f.chairOffset, y, t.z + Math.cos(turn) * f.chairOffset, turn),
    ),
  );
}

/** Ferns along both long rims of every spine planter, and in the food court's dividers. */
function ferns(): MallPlacement[] {
  const out: MallPlacement[] = [];
  const rimTop = 0.47;
  ATRIUM_PLANTERS.forEach((r, p) => {
    const span = r.x1 - r.x0 - 1.2;
    for (let i = 0; i < 5; i += 1) {
      const x = r.x0 + 0.6 + (span * i) / 4;
      out.push(at(x, rimTop, r.z0 + 0.75, i * 1.3 + p, 1.25));
      out.push(at(x + 0.25, rimTop, r.z1 - 0.75, i * 1.7 + p, 1.25));
    }
  });
  const y = mallLevelY(MALL_FOOD_COURT.level) + 0.5;
  for (const z of [-1.35, 1.35]) {
    for (let i = 0; i < 7; i += 1) out.push(at(32.3 + i * 0.9, y, z, i * 2.1, 1.1));
  }
  return out;
}

/** A leafy plant in each low planter on the galleries' glass. */
function galleryPlants(): MallPlacement[] {
  return MALL_GALLERY_PLANTERS.flatMap((p) => {
    const y = mallLevelY(p.level) + MALL_GALLERY_PLANTER.height - 0.05;
    /* Four plants shoulder to shoulder, each turned its own way, so the box reads full. */
    return [-0.85, -0.3, 0.3, 0.85].map((du, i) => at(p.x + du, y, p.z, p.x + i * 1.9, 1.7));
  });
}

/** The menu boards at the food court's mouth, turned to the gallery. */
function menuBoards(): MallPlacement[] {
  const y = mallLevelY(MALL_FOOD_COURT.level);
  return [at(29.6, y, 2.6), at(29.6, y, -2.6)];
}

/** Where the cleaners have just been: one sign by each pause on their rounds. */
function wetFloorSigns(): MallPlacement[] {
  return Object.values(MALL_CLEAN_SPOTS).map((spot, i) =>
    at(spot.x + 0.7, mallLevelY(spot.level), spot.z + Math.sign(spot.z) * 0.8, 0.4 + i * 1.2),
  );
}

/** Three lamps to a cluster, at three heights round the cluster's middle. */
function pendants(): MallPlacement[] {
  const h = MALL_FOOD_HALL;
  const y = mallLevelY(MALL_FOOD_COURT.level);
  return foodHallClusters().flatMap((c, k) =>
    h.pendantDrops.map((drop, i) => {
      const a = (i / h.pendantDrops.length) * Math.PI * 2 + k;
      return at(
        c.x + Math.sin(a) * h.pendantSpread,
        y + drop,
        c.z + Math.cos(a) * h.pendantSpread,
        a,
      );
    }),
  );
}

/** A gallery model that is sat on or up to: its cut, and how much of its depth is left. */
export interface ModelCut {
  readonly cut: HeightCut;
  readonly depthKeeps: number;
}

/** The café set, measured off its file on 24 December: seat 0.39 up and 0.42 deep, table 0.726. */
export const MODEL_CUTS: Readonly<Record<string, ModelCut>> = {
  outdoor_table_chair_set_01_chair_01: { cut: seatCut(0.39), depthKeeps: 0.85 },
  outdoor_table_chair_set_01_table: { cut: topCut(0.726), depthKeeps: 1 },
};

export const MALL_DRESSING: readonly MallDressingPiece[] = [
  {
    asset: 'ph-modern-ceiling-lamp-01',
    part: 'modern_ceiling_lamp_01',
    level: 2,
    shadow: false,
    places: pendants(),
  },
  {
    asset: 'ph-outdoor-table-chair-set-01',
    part: 'outdoor_table_chair_set_01_table',
    level: 1,
    shadow: true,
    places: foodCourtTablesPlaced(),
  },
  {
    asset: 'ph-outdoor-table-chair-set-01',
    part: 'outdoor_table_chair_set_01_chair_01',
    level: 1,
    shadow: true,
    places: foodCourtChairs(),
  },
  { asset: 'ph-fern-02', part: 'fern_02_b', level: 2, shadow: false, places: ferns() },
  {
    asset: 'ph-calathea-orbifolia-01',
    part: 'calathea_orbifolia_01_a',
    level: 1,
    shadow: false,
    places: galleryPlants(),
  },
  {
    asset: 'ph-standing-chalkboard-01',
    part: 'standing_chalkboard_01',
    level: 1,
    shadow: true,
    places: menuBoards(),
  },
  {
    asset: 'ph-wetfloorsign-01',
    part: 'WetFloorSign_01',
    level: 1,
    shadow: false,
    places: wetFloorSigns(),
  },
];

/**
 * The poured terrazzo the public floor takes once the mall is entered: the
 * approved CC0 set `acg-terrazzo013`, baked by `pnpm textures:mall`. One
 * picture covers `tileMetres` of floor; the normal map is kept faint so the
 * floor still reads polished.
 */
export const MALL_FLOOR_SURFACE = {
  base: '/assets/textures/mall/terrazzo',
  tileMetres: 2,
  normalScale: 0.35,
} as const;

/**
 * The plaster the mall's walls, soffits and shop interiors take once the
 * mall is entered: the street's own CC0 plaster set (ambientCG Plaster001,
 * already served for the street), whose grain map is stored mid-grey, so the
 * material's colour is the tint doubled. The tint is a warm neutral, never
 * pure white (`docs/design/VISUAL-REBOOT.md` §2.4).
 */
export const MALL_WALL_SURFACE = {
  base: '/assets/textures/surfaces/plaster',
  tileMetres: 2.5,
  normalScale: 0.6,
  tint: '#e4d9c7',
} as const;

/**
 * The digital ad screens hung from the slab edges over the void, facing in:
 * each cycles the mall's own tenants' ads (name, tagline, colours), so the
 * atrium moves and glows without a borrowed image. `y` is the screen's
 * middle; `faces` is the way it looks across z.
 */
export interface MallAdScreen {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly faces: 1 | -1;
}

export const MALL_AD = {
  width: 3.6,
  height: 1.5,
  /** Seconds each ad holds, and the slide between two. */
  hold: 7,
  slide: 0.6,
  /**
   * How many tenants the screens carry. One strip of twelve 512 px cells is
   * about 2,600 px tall: inside every phone's 4096 px texture limit.
   */
  ads: 12,
} as const;

export const MALL_AD_SCREENS: readonly MallAdScreen[] = (['l1', 'l2'] as const).flatMap((level) =>
  [-15, 3.75, 18.75].flatMap((x, i) => [
    {
      x: x + (level === 'l2' ? 3.75 : 0),
      y: mallLevelY(level) - 1.45,
      z: MALL_VOID.z0 + 0.05,
      faces: 1 as const,
    },
    {
      x: x + (i === 1 ? 3.75 : 0),
      y: mallLevelY(level) - 1.45,
      z: MALL_VOID.z1 - 0.05,
      faces: -1 as const,
    },
  ]),
);

/**
 * The soft contact shade under every piece of furniture: a dark ellipse on
 * the floor, `spread` times the piece's footprint, so a chair sits on the
 * stone on every tier, including phones that draw no ambient occlusion.
 */
export const MALL_CONTACT_SHADE = { spread: 1.35, opacity: 0.55, lift: 0.012 } as const;

/**
 * The baked PBR sets (`render/look.ts` `PBR_SETS`) the mall's stone and
 * timber take once entered: the columns and the info desk in travertine,
 * counter tops in pale marble, counter fronts and the food court's plinth in
 * dark marble, the food court's feature wall in slatted oak. `tint`
 * multiplies the scan, warming a cool one onto the palette.
 */
export const MALL_PBR = {
  travertine: { set: 'travertine', tint: '#ffffff', normalScale: 0.8 },
  marble: { set: 'marble-white', tint: '#fff8ee', normalScale: 0.5 },
  marbleDark: { set: 'marble-dark', tint: '#ffffff', normalScale: 0.5 },
  slatWall: { set: 'slat-wall', tint: '#ffffff', normalScale: 1 },
} as const satisfies Readonly<
  Record<string, { readonly set: PbrSetId; readonly tint: string; readonly normalScale: number }>
>;
