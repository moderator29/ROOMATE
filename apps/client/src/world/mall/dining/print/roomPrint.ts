/**
 * One restaurant's printed things, asked for by size in metres: its menu's
 * lines with their real prices, its lit line, its notice, its pictures and
 * its poster. Each is a cell of the dining print atlas, painted once in the
 * room's own colours and the brand's own lettering.
 */

import {
  LETTERING,
  brandById,
  formatCoins,
  type RestaurantLook,
  type WallArtKind,
} from '@roomate/content';
import type { Rgb, UvRect } from '../../fitKit.ts';
import { N, type Cols } from '../cols.ts';
import { diningPrint } from './atlas.ts';
import {
  dishCard,
  heading,
  menuRows,
  neon,
  notice,
  picture,
  poster,
  type ArtPalette,
  type Lettering,
  type MenuRow,
} from './paint.ts';

/** Atlas pixels per metre of writing: a menu line stays crisp from the doors. */
const TEXT_DENSITY = 220;
/** Atlas pixels per metre of a picture, which is read as shapes, not detail. */
const ART_DENSITY = 110;

export interface RoomPrint {
  /** `rows` lines of the menu from line `start` (it wraps), `width` by `height` metres, in `ink`. */
  menu(rows: number, start: number, width: number, height: number, ink: Rgb): UvRect;
  /** One dish, its name over its price, fitted to a tag, a tile or a screen. */
  dish(index: number, width: number, height: number, ink: Rgb): UvRect;
  /** One line of writing: the house's name, a section, a price. */
  line(text: string, width: number, height: number, ink: Rgb): UvRect;
  /** The house's lit line, in a tube of `colour`. */
  neon(width: number, height: number, colour: Rgb): UvRect;
  /** The small notice by the counter. */
  notice(width: number, height: number): UvRect;
  /** The `index`-th picture the room hangs (it wraps), and what kind it is. */
  art(index: number, width: number, height: number): UvRect;
}

function hex(colour: Rgb): string {
  return colour
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
}

/** The darker of two colours, by a plain luminance: a picture's ink. */
function darker(a: Rgb, b: Rgb): Rgb {
  const lum = (c: Rgb): number => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  return lum(a) < lum(b) ? a : b;
}

export function roomPrint(look: RestaurantLook, c: Cols): RoomPrint {
  const atlas = diningPrint();
  const brand = brandById(look.brandId);
  const house = brand?.name ?? '';
  const type: Lettering = LETTERING[brand?.signage.lettering ?? 'monoline'];
  const lines: readonly MenuRow[] = (brand?.menu ?? []).map((line) => ({
    name: line.name,
    price: formatCoins(line.priceMinor),
  }));
  const palette: ArtPalette = {
    ground: N.linen,
    a: c.seat,
    b: c.wallTrim,
    c: c.top,
    ink: darker(c.wood, c.wall),
  };
  const px = (metres: number, density: number): number => Math.max(8, metres * density);
  const id = look.brandId;
  return {
    menu(rows, start, width, height, ink) {
      /* Never a dish twice on one board: a short menu leaves the lower rows clear. */
      const from = lines.length === 0 ? 0 : start % lines.length;
      const picked = lines.slice(from, from + rows);
      return atlas.cell(
        `${id}:menu:${start}:${rows}:${hex(ink)}:${width.toFixed(2)}x${height.toFixed(2)}`,
        px(width, TEXT_DENSITY),
        px(height, TEXT_DENSITY),
        menuRows(picked, rows, ink, type),
      );
    },
    dish(index, width, height, ink) {
      const row = lines[index % Math.max(1, lines.length)] ?? { name: house, price: '' };
      return atlas.cell(
        `${id}:dish:${index % Math.max(1, lines.length)}:${hex(ink)}:${width.toFixed(2)}x${height.toFixed(2)}`,
        px(width, TEXT_DENSITY * 1.4),
        px(height, TEXT_DENSITY * 1.4),
        dishCard(row, ink, type),
      );
    },
    line(text, width, height, ink) {
      return atlas.cell(
        `${id}:line:${text}:${hex(ink)}:${width.toFixed(2)}x${height.toFixed(2)}`,
        px(width, TEXT_DENSITY),
        px(height, TEXT_DENSITY),
        heading(text, ink, type),
      );
    },
    neon(width, height, colour) {
      return atlas.cell(
        `${id}:neon:${width.toFixed(2)}x${height.toFixed(2)}`,
        px(width, TEXT_DENSITY * 0.6),
        px(height, TEXT_DENSITY * 0.6),
        neon(look.print.neon, colour, type),
      );
    },
    notice(width, height) {
      return atlas.cell(
        `${id}:notice:${width.toFixed(2)}x${height.toFixed(2)}`,
        px(width, TEXT_DENSITY),
        px(height, TEXT_DENSITY),
        notice(look.print.notice, N.white, N.black, c.wallTrim, type),
      );
    },
    art(index, width, height) {
      const kinds = look.print.art;
      const kind: WallArtKind = kinds[index % kinds.length] ?? 'shapes';
      const key = `${id}:art:${index % kinds.length}:${width.toFixed(2)}x${height.toFixed(2)}`;
      const w = px(width, ART_DENSITY);
      const h = px(height, ART_DENSITY);
      if (kind === 'poster')
        return atlas.cell(
          key,
          px(width, TEXT_DENSITY * 0.7),
          px(height, TEXT_DENSITY * 0.7),
          poster(look.print.poster, house, palette, type),
        );
      return atlas.cell(key, w, h, picture(kind, palette, index + id.length));
    },
  };
}
