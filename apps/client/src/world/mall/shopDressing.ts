/**
 * Every real model the shops' fits stand (`fitModels`), gathered across the
 * let units and grouped by file and part, so a model that stands in ten
 * cafes is still one instanced mesh per material.
 */

import {
  MALL_UNITS,
  mallTenantById,
  unitContract,
  type MallDressingPiece,
  type MallPlacement,
} from '@roomate/content';
import { fitModels } from './shopFit.ts';

export function shopDressing(): MallDressingPiece[] {
  const groups = new Map<
    string,
    { piece: Omit<MallDressingPiece, 'places'>; places: MallPlacement[] }
  >();
  MALL_UNITS.forEach((unit, index) => {
    const brand = unit.brandId === null ? undefined : mallTenantById(unit.brandId);
    if (brand === undefined) return;
    for (const model of fitModels(unitContract(unit), brand, index * 7)) {
      const key = `${model.asset}:${model.part}:${String(model.level)}`;
      let group = groups.get(key);
      if (group === undefined) {
        group = {
          piece: { asset: model.asset, part: model.part, level: model.level, shadow: true },
          places: [],
        };
        groups.set(key, group);
      }
      group.places.push({
        x: model.x,
        y: model.y,
        z: model.z,
        facing: model.facing,
        scale: model.scale,
        ...(model.rise === undefined ? {} : { rise: model.rise }),
      });
    }
  });
  return [...groups.values()].map(({ piece, places }) => ({ ...piece, places }));
}
