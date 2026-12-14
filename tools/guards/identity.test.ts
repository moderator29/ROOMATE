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
      `.${base}:hover:not(:disabled`,
      `.${base}:active:not(:disabled)`,
      `.${base}:disabled`,
      `.${base}:focus-visible`,
    ].filter((selector) => !has(selector));
    expect(missing).toEqual([]);
  });

  it('keeps a worded control visible while it loads', () => {
    expect(has('.control.loading:disabled')).toBe(true);
  });

  it("gives every member v2's 44 px reach, placed in any order", () => {
    expect(family).toMatch(
      /:where\(\.control, \.iconKey, \.skip, \.chip, \.row, \.card, \.line\) \{\n {2}position: relative;/,
    );
    for (const base of ['control', 'iconKey', 'skip']) {
      expect(family).toContain(`.${base}::after`);
    }
    expect(family).toContain('inset: calc(-1 * var(--key-reach));');
    expect(family).toContain('.chipPressable::after');
    expect(family).not.toMatch(/composes:[^;]*\breach/);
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
    'app/FlowMark.module.css',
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
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    const attribute = css.slice(css.indexOf("html[data-motion='reduced']"));
    for (const token of tokens) {
      expect(reduced).toContain(`${token ?? ''}: 0ms`);
      expect(attribute).toContain(`${token ?? ''}: 0ms`);
    }
  });
});

describe('no button outside the family', () => {
  /*
   * A hand-written <button> belongs to the family when the first class it is
   * given composes a member from `ui/family.module.css` (in its own sheet,
   * so its layout stays its own). The shared components that pass a class
   * built from the family are members by construction.
   */
  const MEMBERS = new Set(['ui/Button.tsx', 'ui/Chip.tsx', 'ui/IconButton.tsx']);
  /* The two-browser network harness at /net.html and the dev harnesses: not screens a player reaches. */
  const HARNESS = /^net\/(?:JoinGate|NetHud|NetGame|ConnectionOverlay)\.tsx$|\/harness\//;
  /*
   * Not controls in the family's sense: a portrait you tap is the portrait,
   * and a speech bubble you tap is the line someone said, over their head.
   */
  const NOT_CONTROLS = new Set([
    'ui/Avatar.tsx avatar',
    'hud/chat/NetSpeechLayer.tsx bubbleButton',
    /* A pin on the city map: the place itself, drawn by the map. */
    'map/ui/MapMarkers.tsx marker',
    /* The dimmed world behind a sheet: tapping it closes the sheet. */
    'shell/ScreenSheet.tsx scrim',
  ]);
  function outside(): string[] {
    const found: string[] = [];
    for (const path of files(CLIENT, (n) => n.endsWith('.tsx'))) {
      const name = relative(CLIENT, path).split('\\').join('/');
      if (MEMBERS.has(name) || HARNESS.test(name)) continue;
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
          `\\.${first?.[2] ?? '-'} \\{[^}]*composes:[^;]*family\\.module\\.css`,
        );
        const id = `${name} ${first?.[2] ?? '(no class)'}`;
        if (!rule.test(css) && !NOT_CONTROLS.has(id)) found.push(id);
      }
    }
    return found;
  }

  it('has none', () => {
    expect(outside()).toEqual([]);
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

/* ------------------------------------------------------------------------ */
/* Lane 6's [25] audit of 14 December night: one guard per finding.        */
/* ------------------------------------------------------------------------ */

const client = (name: string): string => relative(CLIENT, name).split('\\').join('/');
const clientCss = (): string[] => files(CLIENT, (n) => n.endsWith('.css'));
const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');
/** The sheets that define the tokens, and the /net.html harness. */
const TOKEN_SHEET = /^styles\//;
const HARNESS_SHEET = /^net\/(?:net|join|actions)\.css$|\/harness\//;

describe('[25] icon sizes and strokes', () => {
  const STEPS = new Set([14, 18, 22, 28, 40, 64, 96]);

  it('writes every literal icon size on the family scale', () => {
    const off: string[] = [];
    for (const path of files(CLIENT, (n) => n.endsWith('.tsx'))) {
      const source = read(path);
      const names = [
        ...source.matchAll(
          /import \{([^}]*)\} from '[./]*(?:ui\/|lifekit\/)?icons(?:\/index)?\.ts'/g,
        ),
      ]
        .flatMap((m) => (m[1] ?? '').split(','))
        .map((n) => n.trim().split(' as ').pop()?.trim() ?? '')
        .filter((n) => n !== '' && !n.startsWith('type '));
      for (const name of names) {
        for (const tag of source.matchAll(new RegExp(`<${name}\\b[^<>]*?size=\\{(\\d+)\\}`, 'g'))) {
          if (!STEPS.has(Number(tag[1]))) off.push(`${client(path)} ${name} ${tag[1] ?? ''}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('never sets a stroke on a component: the family owns the weight', () => {
    const off = files(CLIENT, (n) => n.endsWith('.tsx'))
      .filter((path) => !path.startsWith(ICONS_DIR))
      .filter((path) => /<[A-Z][\w.]*\b[^<>]*?\sstrokeWidth=/.test(read(path)))
      .map(client);
    expect(off).toEqual([]);
  });
});

describe('[25] inline SVG', () => {
  /* Our own icons: on the 24 grid with the family's stroke. */
  const ICONS = [
    'hud/chat/ChatIcon.tsx',
    'ui/ChipIcon.tsx',
    'ui/CoinMark.tsx',
    'ui/ReactionMark.tsx',
  ];
  /* Drawings, not icons: a meter, maps, the wordmark, faces and scenery. */
  const ART = [
    'hud/ProgressRing.tsx',
    'overlay/RotateCard.tsx',
    'screens/CreateCharacterScreen.tsx',
    'screens/TitleScreen.tsx',
    'map/ui/MapDrawing.tsx',
    'world/nightlife/tickets/MarkSvg.tsx',
    'ui/FlatRaccoon.tsx',
    'ui/NightCity.tsx',
    'ui/Wordmark.tsx',
    'world/venue/KeeperFace.tsx',
  ];

  it('draws SVG only in a listed icon or drawing', () => {
    const drawn = files(CLIENT, (n) => n.endsWith('.tsx'))
      .filter((path) => read(path).includes('<svg'))
      .map(client)
      .filter((name) => !name.includes('/harness/'))
      .filter((name) => !ICONS.includes(name) && !ART.includes(name));
    expect(drawn).toEqual([]);
  });

  it.each(ICONS)('%s is on the family grid and stroke', (name) => {
    const source = read(join(CLIENT, name));
    expect(source).toContain('familyStroke');
    expect(source).toContain('viewBox="0 0 24 24"');
    expect(source).not.toMatch(/strokeWidth="[\d.]+"/);
  });
});

describe('[25] one button family', () => {
  /* Each shared control's pressable class, composed from the family. */
  const MEMBERS: readonly [string, string][] = [
    ['ui/ChoiceButton.module.css', 'choice'],
    ['ui/HotKey.module.css', 'key'],
    ['ui/MenuRow.module.css', 'row'],
    ['ui/OptionTile.module.css', 'tile'],
    ['ui/TabBar.module.css', 'tab'],
    ['ui/Toggle.module.css', 'row'],
    ['ui/CoinChip.module.css', 'add'],
    ['ui/SegmentedControl.module.css', 'segment'],
  ];

  it.each(MEMBERS)('%s .%s is a member', (sheet, cls) => {
    expect(read(join(CLIENT, sheet))).toMatch(
      new RegExp(`\\.${cls} \\{[^}]*composes:[^;]*from '\\./family\\.module\\.css'`),
    );
  });
});

describe('[25] durations on the scale', () => {
  it('writes no raw duration outside the token sheets', () => {
    const off: string[] = [];
    for (const path of clientCss()) {
      const name = client(path);
      if (TOKEN_SHEET.test(name) || HARNESS_SHEET.test(name)) continue;
      for (const m of stripComments(read(path)).matchAll(/(?<![\w.-])(\d*\.?\d+)m?s\b/g)) {
        if (Number(m[1]) !== 0) off.push(`${name} ${m[0]}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('names no bare easing keyword in a transition or animation', () => {
    const off: string[] = [];
    for (const path of clientCss()) {
      const name = client(path);
      if (TOKEN_SHEET.test(name) || HARNESS_SHEET.test(name)) continue;
      for (const m of stripComments(read(path)).matchAll(
        /(?:transition|animation)[\w-]*:([^;]+);/g,
      )) {
        if (/(?<![\w-])(?:ease|ease-in|ease-out|ease-in-out)(?![\w-])/.test(m[1] ?? '')) {
          off.push(name);
        }
      }
    }
    expect(off).toEqual([]);
  });
});

describe('[25] every token used is defined', () => {
  it('reads no custom property that nothing sets', () => {
    const sheets = clientCss().map(read);
    const code = files(CLIENT, isCode).map(read);
    const defined = new Set([
      ...sheets.flatMap((css) => [...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])),
      ...code.flatMap((ts) => [...ts.matchAll(/'(--[\w-]+)'/g)].map((m) => m[1])),
      ...code.flatMap((ts) => [...ts.matchAll(/\['(--[\w-]+)'/g)].map((m) => m[1])),
    ]);
    const missing = new Set<string>();
    for (const path of clientCss()) {
      if (HARNESS_SHEET.test(client(path))) continue;
      for (const m of read(path).matchAll(/var\((--[\w-]+)/g)) {
        if (!defined.has(m[1])) missing.add(`${client(path)} ${m[1] ?? ''}`);
      }
    }
    expect([...missing]).toEqual([]);
  });
});

describe('[25] one stagger', () => {
  it('staggers with --stagger, never a raw step', () => {
    const off = [
      ...files(CLIENT, (n) => n.endsWith('.tsx'))
        .filter((path) => /animationDelay/.test(read(path)))
        .map(client),
      ...clientCss()
        .filter((path) => /calc\([^)]*\*\s*\d+m?s\)/.test(read(path)))
        .map(client),
    ];
    expect(off).toEqual([]);
  });
});

describe('[25] one set of enters and exits', () => {
  const motion = read(join(CLIENT, 'styles/motion.css'));
  const shared = new Set([...motion.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]));

  /** Whether a keyframe body is one of the shared moves, drawn again. */
  function redrawsShared(body: string): boolean {
    const steps = [...body.matchAll(/(from|to|0%|100%)\s*\{([^}]*)\}/g)];
    const all = [...body.matchAll(/([\w%,\s.]+)\{/g)].map((m) => (m[1] ?? '').trim());
    if (all.some((key) => !['from', 'to', '0%', '100%'].includes(key))) return false;
    const decls = steps.map((s) => s[2] ?? '');
    if (decls.some((d) => /[-\w]+\s*:/.test(d.replace(/(opacity|transform)\s*:[^;]+;/g, ''))))
      return false;
    return decls.some(
      (d) =>
        /opacity:\s*0;/.test(d) &&
        (!/transform/.test(d) ||
          /transform:\s*(translate[XY]\(-?[\d.]+px\)|scale\(0?\.\d+\))\s*;/.test(d)),
    );
  }

  it('redraws no shared move in a module', () => {
    const off: string[] = [];
    for (const path of clientCss()) {
      const name = client(path);
      if (TOKEN_SHEET.test(name) || HARNESS_SHEET.test(name)) continue;
      const css = stripComments(read(path));
      for (const m of css.matchAll(/@keyframes ([\w-]+) \{/g)) {
        const start = (m.index ?? 0) + m[0].length;
        let depth = 1;
        let end = start;
        while (depth > 0 && end < css.length) {
          if (css[end] === '{') depth += 1;
          if (css[end] === '}') depth -= 1;
          end += 1;
        }
        if (redrawsShared(css.slice(start, end - 1))) off.push(`${name} ${m[1] ?? ''}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('names only animations that exist', () => {
    const KEYWORDS =
      /^(none|both|forwards|backwards|infinite|linear|alternate|reverse|normal|alternate-reverse|paused|running|step-end|step-start)$/;
    const off: string[] = [];
    for (const path of clientCss()) {
      const name = client(path);
      if (TOKEN_SHEET.test(name) || HARNESS_SHEET.test(name)) continue;
      const css = stripComments(read(path));
      const local = new Set([...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]));
      for (const m of css.matchAll(/animation(?:-name)?\s*:([^;]+);/g)) {
        const value = m[1] ?? '';
        for (const g of value.matchAll(/global\(([\w-]+)\)/g)) {
          if (!shared.has(g[1])) off.push(`${name} ${g[1] ?? ''}`);
        }
        const bare = value
          .replace(/global\([\w-]+\)/g, '')
          .replace(/var\([^()]*(?:\([^()]*\))?[^()]*\)/g, '')
          .replace(/(?:calc|cubic-bezier|steps)\([^;]*?\)/g, '');
        for (const word of bare.match(/[A-Za-z][\w-]*/g) ?? []) {
          if (!KEYWORDS.test(word) && !local.has(word)) off.push(`${name} ${word}`);
        }
      }
    }
    expect(off).toEqual([]);
  });
});

describe('[25] one flow veil', () => {
  it.each([
    ['app/Router.module.css', 'veil'],
    ['app/GameReveal.module.css', 'veil'],
    ['app/SceneLoading.module.css', 'loading'],
    ['hud/hud.module.css', 'curtain'],
    ['world/place/transition.module.css', 'scrim'],
  ])('%s .%s is the flow veil', (sheet, cls) => {
    expect(read(join(CLIENT, sheet))).toMatch(
      new RegExp(`\\.${cls} \\{\\n  composes: veil\\b[^;]*from '[./]+ui/flowVeil\\.module\\.css'`),
    );
  });
});

describe('[25] reduced motion, one way', () => {
  /*
   * `styles/global.css` stops every animation and transition, for the
   * operating system's setting and the game's own, and the motion tokens
   * collapse for code that waits. A module may only choose a still pose
   * (a transform that is not motion), never its own timing.
   */
  const POSES = new Set([
    'hud/hud.module.css',
    'ui/SpeechBubble.module.css',
    'world/transit/drive.module.css',
  ]);

  it('handles reduced motion only in the token sheets', () => {
    const off = clientCss()
      .map((path) => [client(path), read(path)] as const)
      .filter(([name]) => !TOKEN_SHEET.test(name) && !HARNESS_SHEET.test(name) && !POSES.has(name))
      .filter(([, css]) => css.includes('prefers-reduced-motion'))
      .map(([name]) => name);
    expect(off).toEqual([]);
  });

  it('lets a pose block hold no timing', () => {
    for (const name of POSES) {
      const css = read(join(CLIENT, name));
      const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
      expect(block.slice(0, block.indexOf('\n}\n'))).not.toMatch(/duration|delay|\d+m?s\b/);
    }
  });
});

describe('one coin (ruled 14 December, critique A-4)', () => {
  it('draws money only with CoinMark', () => {
    const index = read(join(ICONS_DIR, 'index.ts'));
    for (const glyph of ['Coins', 'CircleDollarSign', 'Banknote', 'Coin']) {
      expect(index).not.toMatch(new RegExp(`export const ${glyph} =`));
    }
    const pictures = files(CLIENT, isCode)
      .filter((path) => read(path).includes('/brand/coin.svg'))
      .map(client);
    expect(pictures).toEqual([]);
  });
});
