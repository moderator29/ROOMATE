/**
 * Every chip state keeps its label readable (WCAG 1.4.3, 4.5:1).
 *
 * Found on desktop, 14 December: a selected chip under the mouse took the
 * hover rule's pale label on its pale selected face, and the word vanished.
 * This reads the chip's states from `ui/family.module.css`, resolves their
 * colours through the token sheets, and checks each label against its face.
 *
 * A chip at rest is glass over the world; its face is taken as the glass's
 * own colour, the darkest the world can make it read.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const UI = fileURLToPath(new URL('../../apps/client/src/', import.meta.url));
const read = (path: string): string => readFileSync(join(UI, path), 'utf8');

const family = read('ui/family.module.css');
const surface = read('ui/surface.module.css');
const sheets = ['styles/tokens.css', 'styles/identity.css'].map(read).join('\n');

/** The first `:root` value of every custom property, as the page starts. */
const TOKENS = new Map<string, string>();
for (const m of sheets.matchAll(/^\s+(--[\w-]+):\s*([^;]+);/gm)) {
  if (!TOKENS.has(m[1] ?? '')) TOKENS.set(m[1] ?? '', (m[2] ?? '').trim());
}

/** A colour value down to `#rrggbb`: tokens followed, a glass mix read as its colour. */
function resolve(value: string): string {
  const v = value.trim();
  const token = /^var\((--[\w-]+)\)$/.exec(v);
  if (token) return resolve(TOKENS.get(token[1] ?? '') ?? '');
  const mix = /^color-mix\(in srgb,\s*(.+?)\s+\d+%,\s*transparent\)$/.exec(v);
  if (mix) return resolve(mix[1] ?? '');
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  throw new Error(`Cannot resolve a colour from "${value}"`);
}

/** The value of one property in the rule whose selector is exactly this. */
function prop(css: string, selector: string, name: string): string | undefined {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css);
  if (!rule) return undefined;
  return new RegExp(`(?:^|\\n)\\s*${name}:\\s*([^;]+);`).exec(rule[1] ?? '')?.[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

const need = (value: string | undefined, what: string): string => {
  if (value === undefined) throw new Error(`The chip sheet lost ${what}`);
  return value;
};

const glass = need(prop(surface, '.glass', 'background'), 'the glass face');
const rest = need(prop(family, '.chip', 'color'), 'the resting label');
const hover = need(
  prop(family, '.chipPressable:hover:not(:disabled, .chipSelected)', 'color'),
  'the hover label',
);
const disabled = need(prop(family, '.chipPressable:disabled', 'color'), 'the disabled label');
const selFace = need(prop(family, '.chipSelected.chipSelected', 'background'), 'the selected face');
const selLabel = need(prop(family, '.chipSelected.chipSelected', 'color'), 'the selected label');
const selHoverFace = need(
  prop(family, '.chipSelected.chipSelected:hover:not(:disabled)', 'background'),
  'the selected hover face',
);
const selHoverLabel = need(
  prop(family, '.chipSelected.chipSelected:hover:not(:disabled)', 'color'),
  'the selected hover label',
);
const selOffFace = need(
  prop(family, '.chipSelected.chipSelected:disabled', 'background'),
  'the selected disabled face',
);
const selOffLabel = need(
  prop(family, '.chipSelected.chipSelected:disabled', 'color'),
  'the selected disabled label',
);

describe('chip labels against their faces', () => {
  it.each([
    ['rest', rest, glass],
    ['hover', hover, glass],
    /* Pressing scales the chip; it changes no colour, so it reads as hover. */
    ['pressed', hover, glass],
    ['disabled', disabled, glass],
    ['selected', selLabel, selFace],
    ['selected and hovered', selHoverLabel, selHoverFace],
    ['selected and pressed', selHoverLabel, selHoverFace],
    ['selected and disabled', selOffLabel, selOffFace],
  ])('%s clears 4.5:1', (_state, label, face) => {
    expect(contrast(resolve(label), resolve(face))).toBeGreaterThanOrEqual(4.5);
  });

  it('never lets the hover rule reach a selected chip', () => {
    expect(family).toMatch(/\.chipPressable:hover:not\(:disabled, \.chipSelected\)/);
  });
});
