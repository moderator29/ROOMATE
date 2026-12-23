/**
 * Every control the game binds, in one table every lane reads.
 *
 * Nosy explains controls from it (`COPILOT.md` §4), the help screens and
 * coach marks draw from it, and a lane that binds a key reads its key from
 * here instead of writing a letter into a handler. A lane that adds or
 * rebinds a control changes this table in the same commit;
 * `bindings.test.ts` fails if two controls that can be live at once share a
 * key, or a row has no way to reach it.
 *
 * Keys are `KeyboardEvent.code` values where the physical key matters (the
 * movement block is the same four keys on every layout) and
 * `KeyboardEvent.key` values where the printed character matters (`/` and
 * `+` are where the keyboard puts them). Each row says which it is.
 *
 * Controls make no sound (the founder's rule), so no row has one.
 */

export type ControlId =
  'move' | 'run' | 'act' | 'zoom' | 'back' | 'hideHud' | 'eyes' | 'nosy' | 'brake';

/** When a control is live: everywhere in play, or only in one state. */
export type ControlScope = 'play' | 'driving' | 'screens';

export interface ControlBinding {
  readonly id: ControlId;
  /** What it is called on a card or a help line. */
  readonly name: string;
  /** On a phone or tablet. Twelve words or fewer. */
  readonly touch: string;
  /** On a keyboard and mouse. Twelve words or fewer. */
  readonly keysWords: string;
  /** `KeyboardEvent.code` values that trigger it, if it is bound by code. */
  readonly codes: readonly string[];
  /** `KeyboardEvent.key` values that trigger it, if it is bound by key. */
  readonly keys: readonly string[];
  /** Hold (true while down) or press (once per press). */
  readonly kind: 'hold' | 'press';
  readonly scope: ControlScope;
  /** The lane that owns the handler, and the file it lives in. */
  readonly owner: string;
  readonly boundIn: string;
}

export const CONTROL_BINDINGS: readonly ControlBinding[] = [
  {
    id: 'move',
    name: 'Walk',
    touch: 'Put a thumb down bottom left and drag.',
    keysWords: 'W, A, S, D or the arrow keys.',
    codes: ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
    keys: [],
    kind: 'hold',
    scope: 'play',
    owner: 'Lane 3',
    boundIn: 'apps/client/src/input/useInput.ts',
  },
  {
    id: 'run',
    name: 'Run',
    touch: 'Push the stick further out.',
    keysWords: 'Hold Shift while you move.',
    codes: [],
    keys: ['Shift'],
    kind: 'hold',
    scope: 'play',
    owner: 'Lane 3',
    boundIn: 'apps/client/src/input/useInput.ts',
  },
  {
    id: 'act',
    name: 'Use things',
    touch: 'Stand close, then tap the action key bottom right.',
    keysWords: 'Stand close, then click the action key.',
    codes: [],
    keys: [],
    kind: 'press',
    scope: 'play',
    owner: 'Lane 5',
    boundIn: 'apps/client/src/hud/ActionPrompt.tsx',
  },
  {
    id: 'zoom',
    name: 'Zoom',
    touch: 'Pinch with two fingers.',
    keysWords: 'Mouse wheel, trackpad pinch, or plus and minus.',
    codes: [],
    keys: ['+', '=', '-'],
    kind: 'press',
    scope: 'play',
    owner: 'Lane 3',
    boundIn: 'apps/client/src/input/useZoomGesture.ts',
  },
  {
    id: 'back',
    name: 'Back',
    touch: 'The back key, top left of any screen.',
    keysWords: 'Escape closes the top thing, then leaves the screen.',
    codes: [],
    keys: ['Escape'],
    kind: 'press',
    scope: 'screens',
    owner: 'Lane 5',
    boundIn: 'apps/client/src/state/useEscapeBack.ts',
  },
  {
    id: 'hideHud',
    name: 'Hide buttons',
    touch: 'The frame key, top right.',
    keysWords: 'Press H.',
    codes: [],
    keys: ['h', 'H'],
    kind: 'press',
    scope: 'play',
    owner: 'Lane 5',
    boundIn: 'apps/client/src/hud/HideHudKey.tsx',
  },
  {
    id: 'eyes',
    name: 'See through his eyes',
    touch: 'The eye key, on the right.',
    keysWords: 'Press V.',
    codes: [],
    keys: ['v', 'V'],
    kind: 'press',
    scope: 'play',
    owner: 'Lane 3',
    boundIn: 'apps/client/src/hud/EyesKey.tsx',
  },
  {
    id: 'nosy',
    name: 'Ask Nosy',
    touch: 'The Nosy key, top right.',
    keysWords: 'Press the slash key.',
    codes: [],
    keys: ['/'],
    kind: 'press',
    scope: 'play',
    owner: 'Lane 24',
    boundIn: 'the Nosy key in the HUD slot `nosy` (apps/client/src/hud/hudSlots.ts)',
  },
  {
    id: 'brake',
    name: 'Brake',
    touch: 'Hold the brake key while driving.',
    keysWords: 'Hold Space while driving.',
    codes: ['Space'],
    keys: [],
    kind: 'hold',
    scope: 'driving',
    owner: 'Lane 12',
    boundIn: 'apps/client/src/world/transit/DrivePrompt.tsx',
  },
];

export function controlBinding(id: ControlId): ControlBinding {
  const found = CONTROL_BINDINGS.find((binding) => binding.id === id);
  if (found === undefined) throw new Error(`No control binding called ${id}.`);
  return found;
}

/** Whether a keyboard event triggers a control, by its code or its key. */
export function matchesControl(
  id: ControlId,
  event: { readonly code: string; readonly key: string },
): boolean {
  const binding = controlBinding(id);
  return binding.codes.includes(event.code) || binding.keys.includes(event.key);
}
