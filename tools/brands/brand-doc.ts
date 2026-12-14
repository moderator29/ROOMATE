/**
 * Writes the catalogue half of `docs/world/BRANDS.md` from the brand data.
 *
 * `pnpm brands:doc`. The page's rules and notes above the marker are
 * written by hand; everything below the marker is this script's, so the
 * list of brands, their prices, staff and colours can never disagree with
 * `packages/content/src/brands/`. Re-run after any brand edit, then `pnpm format`
 * (the tables are padded by the formatter, not here).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BRANDS,
  MAKER_TIER_PRICE,
  VEHICLE_MAKERS,
  brandById,
  brandShelfStock,
  type Brand,
  type VehicleMaker,
} from '../../packages/content/src/brands/index.ts';
import { NIGHT_BRANDS } from '../../packages/content/src/brands/night.ts';
import { RIVAL_BRANDS } from '../../packages/content/src/brands/rivals.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = resolve(HERE, '../../docs/world/BRANDS.md');
const MARKER =
  '<!-- Everything below is written by `pnpm brands:doc`. Edit the data, not this. -->';

const RIVALS = new Set(RIVAL_BRANDS.map((brand) => brand.id));
const NIGHT = new Set(NIGHT_BRANDS.map((brand) => brand.id));

const SECTIONS = {
  food: 'Food',
  shop: 'Shops',
  leisure: 'Leisure and services',
  rivals: 'Rivals, and the categories the late-night brief added',
  night: 'Lane 13’s own venues, entered in the bible',
  established: 'The Row’s own shops, on the standard',
} as const;

function clock(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

function hours(brand: Brand): string {
  return brand.hours.opens === brand.hours.closes
    ? 'open all hours'
    : `${clock(brand.hours.opens)} to ${clock(brand.hours.closes)}`;
}

function coins(minor: number): string {
  return String(minor / 100);
}

function section(brand: Brand): keyof typeof SECTIONS {
  if (brand.venueId !== undefined) return 'established';
  if (RIVALS.has(brand.id)) return 'rivals';
  if (NIGHT.has(brand.id)) return 'night';
  return brand.sector;
}

function entry(brand: Brand): string[] {
  const lines = [`### ${brand.name}`, '', `*${brand.tagline}*`, ''];
  const venue = brand.venueId === undefined ? '' : ` **Trades as venue:** \`${brand.venueId}\`.`;
  lines.push(
    `- **Category:** ${brand.category}. **Format:** ${brand.format}. **First branch:** ${brand.district}. **Hours:** ${hours(brand)}.${venue}`,
  );
  const flat = brand.mark.flat === undefined ? '' : '; flat split set by hand';
  lines.push(`- **Mark:** ${brand.mark.idea} (${brand.mark.shapes.length} shapes${flat}.)`);
  lines.push(`- **Packaging:** ${brand.packaging} **Interior:** ${brand.interior}`);
  const p = brand.palette;
  lines.push(
    `- **Palette:** primary \`${p.primary}\`, secondary \`${p.secondary}\`, accent \`${p.accent}\`, ink \`${p.ink}\`, paper \`${p.paper}\`.`,
  );
  const s = brand.signage;
  const second = s.secondary === undefined ? '' : ` with a ${s.secondary}`;
  lines.push(
    `- **Signage:** ${s.kind}${second}, ${s.lettering} lettering in ${s.letterCase} case, ${s.letters} letters, ${s.light} at night, a ${s.finish} frame. ${s.front}`,
  );
  const staff = brand.staff
    .map((role) => `${role.title} x${role.count} (${role.duty.replace(/\.$/u, '')})`)
    .join('; ');
  lines.push(`- **Staff:** ${staff}.`);
  const u = brand.uniform;
  lines.push(`- **Uniform:** ${u.pieces.join(', ')}; ${u.main} with ${u.trim} trim. ${u.note}`);
  if (brand.menu !== undefined) {
    const menu = brand.menu.map((line) => `${line.name} ${coins(line.priceMinor)}`).join(' · ');
    lines.push(`- **Menu (Coins):** ${menu}.`);
  }
  if (brand.services !== undefined) {
    const services = brand.services
      .map((line) => `${line.name} ${coins(line.priceMinor)}, ${line.minutes} min`)
      .join(' · ');
    lines.push(`- **Services (Coins, sim minutes):** ${services}.`);
  }
  if (brand.shelves !== undefined) {
    const rules = brand.shelves.rules
      .map((rule) => `${rule.category} ${rule.depth} (${rule.end})`)
      .join(', ');
    const staples =
      brand.shelves.staples === undefined
        ? ''
        : `, always stocking ${brand.shelves.staples.join(', ')}`;
    lines.push(
      `- **Shelves:** ${rules}; price x${brand.shelves.priceMultiplier}; ${brandShelfStock(brand).length} lines from the catalogue${staples}.`,
    );
  }
  if (brand.vehicles !== undefined) lines.push(`- **On the floor:** ${brand.vehicles.join(', ')}.`);
  if (brand.tenants !== undefined) {
    const names = brand.tenants.map((id) => BRANDS.find((other) => other.id === id)?.name ?? id);
    lines.push(`- **Counters:** ${names.join(', ')}.`);
  }
  lines.push('');
  return lines;
}

function catalogue(): string {
  const out = [
    '## Every brand',
    '',
    '| Brand | Category | District | Tagline | Hours |',
    '| --- | --- | --- | --- | --- |',
    ...BRANDS.map(
      (brand) =>
        `| ${brand.name} | ${brand.category} | ${brand.district} | ${brand.tagline} | ${hours(brand)} |`,
    ),
    '',
  ];
  let current = '';
  for (const brand of BRANDS) {
    const key = section(brand);
    if (key !== current) {
      current = key;
      out.push(`## ${SECTIONS[key]}`, '');
    }
    out.push(...entry(brand));
  }
  return out.join('\n');
}

function maker(entry: VehicleMaker): string[] {
  const p = entry.palette;
  const soldAt =
    entry.dealership.soldAt === 'own'
      ? 'its own showroom'
      : (brandById(entry.dealership.soldAt)?.name ?? entry.dealership.soldAt);
  return [
    `### ${entry.name}`,
    '',
    `*${entry.tagline}*`,
    '',
    `- **Tier:** ${entry.tier} (x${MAKER_TIER_PRICE[entry.tier]} on a kind's list price). **Wheels:** ${entry.wheels}. **Segments:** ${entry.segments.join(', ')}. **Game kinds today:** ${entry.kinds.length === 0 ? 'none yet (Lane 19)' : entry.kinds.join(', ')}.`,
    `- **Badge:** ${entry.badge.idea}`,
    `- **Palette:** primary \`${p.primary}\`, secondary \`${p.secondary}\`, accent \`${p.accent}\`, ink \`${p.ink}\`, paper \`${p.paper}\`.`,
    `- **Design language:** ${entry.design.language} ${entry.design.cues.join(' ')} **Lights:** ${entry.design.lights}`,
    `- **Dealership:** sold at ${soldAt}. ${entry.dealership.look} Front: ${entry.dealership.finish}.`,
    '',
  ];
}

function makers(): string {
  return [
    '## Vehicle makers',
    '',
    'The automotive market (`brands/makers.ts`). Lane 19 names and designs the models against it; Lane 12 prices and drives them; Lane 11 builds the showrooms.',
    '',
    '| Maker | Wheels | Tier | Segments | Sold at |',
    '| --- | --- | --- | --- | --- |',
    ...VEHICLE_MAKERS.map(
      (entry) =>
        `| ${entry.name} | ${entry.wheels} | ${entry.tier} | ${entry.segments.join(', ')} | ${entry.dealership.soldAt === 'own' ? 'own showroom' : (brandById(entry.dealership.soldAt)?.name ?? entry.dealership.soldAt)} |`,
    ),
    '',
    ...VEHICLE_MAKERS.flatMap(maker),
  ].join('\n');
}

const page = readFileSync(PAGE, 'utf8');
const at = page.indexOf(MARKER);
if (at < 0) throw new Error(`No marker in ${PAGE}; add it where the catalogue starts.`);
writeFileSync(PAGE, `${page.slice(0, at + MARKER.length)}\n\n${catalogue()}\n${makers()}\n`);
process.stdout.write(
  `Wrote ${BRANDS.length} brands and ${VEHICLE_MAKERS.length} vehicle makers into docs/world/BRANDS.md\n`,
);
