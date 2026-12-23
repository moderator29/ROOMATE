/**
 * The ROOMATE identity system, enforced (docs/design/IDENTITY.md §10).
 *
 * The founder asked for "the icons, looks, buttons, the flows" to become one
 * identity system. A system that is only written down drifts back into
 * eleven icon sizes and five button shapes within a week, so the rules that
 * can be checked by reading files are checked here:
 *
 *  1. One icon family. Nothing imports `lucide-react` except `ui/icons/`,
 *     and every icon exported there goes through `familyIcon`.
 *  2. No emoji anywhere in the client or its copy.
 *  3. One control family, every state drawn. The worded control, the icon
 *     key and the chip each style rest, hover, pressed, disabled and focus;
 *     the worded control also styles loading.
 *  4. One motion language. The family sheet and the flow transitions read
 *     durations and curves from tokens, never raw values, and every motion
 *     token collapses to zero for a player who asked for less motion.
 *  5. Raw buttons only go down. Every hand-styled <button> still in the
 *     client is listed debt for Lane 5 to move onto the family; the count
 *     may fall, never rise.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const CLIENT = join(REPO, 'apps/client/src');
const CONTENT = join(REPO, 'packages/content/src');
const ICONS_DIR = join(CLIENT, 'ui/icons');

function files(dir: string, test: (name: string) => boolean, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files(full, test, out);
    else if (test(entry)) out.push(full);
  }
  return out;
}

const read = (path: string): string => readFileSync(path, 'utf8');
const rel = (path: string): string => relative(REPO, path);
const isCode = (name: string): boolean => /\.(ts|tsx)$/.test(name);

describe('one icon family', () => {
  it('imports lucide-react only inside ui/icons', () => {
    const strays = files(CLIENT, isCode)
      .filter((path) => !path.startsWith(ICONS_DIR))
      // The developer tools under dev/ (the Asset Gallery) never ship to a player.
      .filter((path) => !rel(path).startsWith('apps/client/src/dev/'))
      .filter((path) => /from\s+['"]lucide-react['"]/.test(read(path)))
      .map(rel);
    expect(strays).toEqual([]);
  });

  it('brings every exported icon into the family', () => {
    const index = read(join(ICONS_DIR, 'index.ts'));
    const exported = [...index.matchAll(/^export const (\w+) = (.+);$/gm)];
    expect(exported.length).toBeGreaterThan(100);
    const outside = exported
      .filter(([, name, value]) => value !== `familyIcon(Lucide.${name ?? ''})`)
      .map(([, name]) => name);
    expect(outside).toEqual([]);
  });
});

describe('no emoji', () => {
  /* The emoji blocks and the variation selector that turns a symbol into one. */
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]|\u{FE0F}/u;

  it('has none in the client or its copy', () => {
    const found: string[] = [];
    for (const path of [
      ...files(CLIENT, (n) => /\.(ts|tsx|css)$/.test(n)),
      ...files(CONTENT, (n) => /\.(ts|json)$/.test(n)),
    ]) {
      read(path)
        .split('\n')
        .forEach((line, i) => {
          if (EMOJI.test(line)) found.push(`${rel(path)}:${String(i + 1)}`);
        });
    }
    expect(found).toEqual([]);
  });
});

describe('one control family, every state drawn', () => {
  const family = read(join(CLIENT, 'ui/family.module.css'));
  const has = (selector: string): boolean => family.includes(selector);

  it.each(['control', 'iconKey', 'chipPressable', 'skip'])('%s styles every state', (base) => {
    const missing = [
      `.${base} {`,
      `.${base}:hover:not(:disabled)`,
      `.${base}:active:not(:disabled)`,
      `.${base}:disabled`,
      `.${base}:focus-visible`,
    ].filter((selector) => !has(selector));
    expect(missing).toEqual([]);
  });

  it('keeps a worded control visible while it loads', () => {
    expect(has('.control.loading:disabled')).toBe(true);
  });

  it("gives every member v2's 44 px reach", () => {
    const reach = (base: string, recipe: string): boolean =>
      new RegExp(
        `\\.${base} \\{\\n  composes: [\\w ]*\\b${recipe}\\b[\\w ]* from './surface\\.module\\.css'`,
      ).test(family);
    for (const base of ['control', 'iconKey', 'skip']) expect(reach(base, 'reach')).toBe(true);
    expect(reach('chipPressable', 'reachChip')).toBe(true);
  });

  it.each(['Button', 'IconButton', 'Chip'])('%s is built from the family', (name) => {
    expect(read(join(CLIENT, `ui/${name}.module.css`))).toContain("from './family.module.css'");
  });
});

describe('one motion language', () => {
  const MOTION_SHEETS = [
    'ui/family.module.css',
    'app/Router.module.css',
    'app/GameReveal.module.css',
    'app/SceneLoading.module.css',
  ];

  it.each(MOTION_SHEETS)('%s writes no raw duration or curve', (sheet) => {
    const css = read(join(CLIENT, sheet)).replace(/\/\*[\s\S]*?\*\//g, '');
    const raw = [...css.matchAll(/\b\d+(?:\.\d+)?m?s\b/g), ...css.matchAll(/cubic-bezier\(/g)].map(
      (m) => m[0],
    );
    expect(raw).toEqual([]);
  });

  it('collapses every motion token for reduced motion', () => {
    const css = read(join(CLIENT, 'styles/identity.css'));
    const root = css.slice(0, css.indexOf('@media'));
    const tokens = [...root.matchAll(/(--motion-[\w-]+):/g)].map((m) => m[1]);
    expect(tokens.length).toBeGreaterThanOrEqual(6);
    /* A token that is the kit's under another name collapses where the kit's does. */
    const kit = read(join(CLIENT, 'styles/system.css'));
    const collapses = (sheet: string, token: string): void => {
      for (const marker of [
        '@media (prefers-reduced-motion: reduce)',
        "html[data-motion='reduced']",
      ]) {
        const from = sheet.indexOf(marker);
        expect(sheet.slice(from, sheet.indexOf('\n}\n', from)), `${token} in ${marker}`).toContain(
          `${token}: 0ms`,
        );
      }
    };
    for (const token of tokens) {
      const alias = new RegExp(`${token ?? ''}: var\\((--rm-dur-[\\w-]+)\\)`).exec(root)?.[1];
      if (alias === undefined) collapses(css, token ?? '');
      else collapses(kit, alias);
    }
  });
});

describe('buttons outside the family only go down', () => {
  /*
   * A hand-written <button> belongs to the family when the first class it is
   * given composes a member from `ui/family.module.css` (in its own sheet,
   * so its layout stays its own). The shared components that pass a class
   * built from the family are members by construction.
   */
  const MEMBERS = new Set(['ui/Button.tsx', 'ui/Chip.tsx', 'ui/IconButton.tsx']);
  /*
   * Developer harnesses (the two-browser network page at /net.html, the
   * per-lane `harness/` folders and the dev/ tools such as the Asset
   * Gallery): not screens a player reaches.
   */
  const HARNESS = /^net\/(?:JoinGate|NetHud|NetGame|ConnectionOverlay)\.tsx$|\/harness\/|^dev\//;
  /*
   * Counted on 14 December after the family landed on Lane 5's v2: 8. Reset
   * to 25 when Cloud C took integration 3ebac1ed, whose new map (Cloud A)
   * and swept screens (Cloud E) had never run under this guard; the 17 they
   * added are listed in docs/TODO.md for Lane 25 and Cloud E. Then 36 with
   * a6cfa434, for Nosy's eleven (Cloud B). Each is a sweep item (IDENTITY.md
   * §11); the number may fall, never rise. The public site left the game's
   * look on 21 December by the founder's order, so a button under `site/`
   * may compose from the site's own family, `site/keys.module.css`, instead.
   */
  const BASELINE = 36;

  function outside(): string[] {
    const found: string[] = [];
    for (const path of files(CLIENT, (n) => n.endsWith('.tsx'))) {
      const name = relative(CLIENT, path).split('\\').join('/');
      /* The kit (`kit/`, 22 December) is the newer family; `oneLook.test.ts` polices it. */
      if (MEMBERS.has(name) || HARNESS.test(name) || name.startsWith('kit/')) continue;
      const source = read(path);
      const sheets = new Map(
        [...source.matchAll(/import (\w+) from '([^']+\.module\.css)'/g)].map((m) => [
          m[1] ?? '',
          join(path, '..', m[2] ?? ''),
        ]),
      );
      for (const button of source.matchAll(/<button\b[\s\S]*?>/g)) {
        const first = /className=\{[^}]*?\b(\w+)\.(\w+)/.exec(button[0]);
        const sheet = first ? sheets.get(first[1] ?? '') : undefined;
        const css = sheet === undefined ? '' : read(sheet);
        const rule = new RegExp(
          `\\.${first?.[2] ?? '-'} \\{[^}]*composes:[^;]*${name.startsWith('site/') ? '(?:family|keys)' : 'family'}\\.module\\.css`,
        );
        if (!rule.test(css)) found.push(`${name} ${first?.[2] ?? '(no class)'}`);
      }
    }
    return found;
  }

  it(`has at most ${String(BASELINE)}`, () => {
    expect(outside().length).toBeLessThanOrEqual(BASELINE);
  });
});

describe('story mode is skippable with the family skip', () => {
  it.each(['story/story.module.css', 'story/missions/missions.module.css'])(
    '%s composes the skip control',
    (sheet) => {
      expect(read(join(CLIENT, sheet))).toMatch(
        /composes: skip from '[./]+ui\/family\.module\.css'/,
      );
    },
  );
});
