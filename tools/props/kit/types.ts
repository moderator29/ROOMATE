/**
 * What a prop in the kit is: a recipe modelled by us, or a model sourced
 * from an open library and refined. Both end up as gallery candidates with
 * one id, one category and one entry in `packages/content/src/props/kit.ts`.
 */

import type { Part, Vec3 } from '../mesh.ts';
import type { SwatchId } from '../palette.ts';

export type KitGroup = 'flat' | 'street' | 'shop';
/** The intake's budget kinds (`packages/content/src/perf/assetBudgets.ts`). */
export type KitKind = 'prop-small' | 'prop' | 'furniture' | 'tree' | 'building';
/** Where it is placed: on the floor, on a wall, hung from the ceiling, or on a surface such as a worktop. */
export type KitMount = 'floor' | 'wall' | 'ceiling' | 'surface';

interface KitBase {
  /** The kit id lanes place by, `kit/<family>/<name>` (the names in `docs/SMALL-DETAILS.md`). */
  readonly id: string;
  readonly name: string;
  readonly group: KitGroup;
  /** The gallery's category tree: [category, subcategory]. */
  readonly register: readonly [string, string];
  readonly kind: KitKind;
  readonly mount: KitMount;
  /** Extra tags beyond the group, for example `snow`, `kitchen`, `bathroom`, `cafe`. */
  readonly tags: readonly string[];
  /** One line: where it is used. */
  readonly use: string;
}

/** Modelled in code by us (`tools/props/`), ROOMATE-owned. */
export interface KitRecipe extends KitBase {
  readonly source: 'recipe';
  readonly build: () => Part[];
}

/** One downloaded model in a sourced prop, placed in the prop's own frame. */
export type SourcePiece = (
  | {
      readonly from: 'polyhaven';
      readonly slug: string;
      /** For a file holding several variants side by side, the node to keep (or a comma list of nodes kept together). */
      readonly part?: string;
    }
  | { readonly from: 'sketchfab'; readonly uid: string }
) & {
  /** Real height in metres; the piece is scaled evenly to it. Otherwise the file's own metres are kept. */
  readonly height?: number;
  readonly at?: Vec3;
  /** Degrees about x, y, z. */
  readonly turn?: Vec3;
  /**
   * The re-material pass: each of the piece's materials whose name contains a
   * key has its colour map greyed and is worn in that palette swatch, keeping
   * its own weave, grain and UVs. `*` matches every material.
   */
  readonly tint?: Readonly<Record<string, SwatchId>>;
  /** Shortens the bottom `fraction` of the model's height (its legs) to `scale` of what it was. */
  readonly legs?: { readonly fraction: number; readonly scale: number };
};

/**
 * A prop made from open-library models (Poly Haven CC0, Sketchfab CC0 or
 * CC BY), refined to the kit: real scale, floor-centre pivot, recoloured into
 * the palette, joined with parts we model (`extra`) where the set needs them.
 */
export interface KitSourced extends KitBase {
  readonly source: 'sourced';
  readonly pieces: readonly SourcePiece[];
  readonly extra?: () => Part[];
  /** The largest texture side in pixels (default 1024): lower it when the download budget is tight. */
  readonly textureSize?: number;
}

/** A prop that is already in the gallery (approved or integrated): the kit names it, nothing is rebuilt. */
export interface KitExisting extends KitBase {
  readonly source: 'existing';
  readonly gallery: string;
}

export type KitProp = KitRecipe | KitSourced | KitExisting;

/** The gallery and file id of a kit prop: `kit/living/tv-slim` is `kit-living-tv-slim`. */
export const galleryId = (prop: KitProp): string =>
  prop.source === 'existing' ? prop.gallery : prop.id.replaceAll('/', '-');
