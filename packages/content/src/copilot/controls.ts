/**
 * The controls Nosy can explain, as data.
 *
 * Every row is a control the game really has, written from the code that
 * binds it, so Nosy never teaches a gesture that does nothing:
 *
 * - move and run: `apps/client/src/input/useInput.ts` (WASD and the arrows,
 *   Shift to run) and `Joystick.tsx` (lean further to run);
 * - zoom: `apps/client/src/input/zoomGesture.ts` (pinch, wheel, plus and
 *   minus);
 * - act: the action key on the right rail, as `flat.help.interact` says;
 * - back: `apps/client/src/state/useEscapeBack.ts` and the sheets' own
 *   Escape.
 *
 * When a lane adds or rebinds a control, this table changes in the same
 * commit. `copilot.test.ts` in the sim checks every row is reachable.
 */

export type CopilotControlId = 'move' | 'run' | 'act' | 'zoom' | 'back';

export interface CopilotControlDef {
  readonly id: CopilotControlId;
  /** What it is called on a card. */
  readonly name: string;
  /** On a phone or tablet. Twelve words or fewer. */
  readonly touch: string;
  /** On a keyboard and mouse. Twelve words or fewer. */
  readonly keys: string;
}

export const COPILOT_CONTROLS: readonly CopilotControlDef[] = [
  {
    id: 'move',
    name: 'Walk',
    touch: 'Put a thumb down bottom left and drag.',
    keys: 'W, A, S, D or the arrow keys.',
  },
  {
    id: 'run',
    name: 'Run',
    touch: 'Push the stick further out.',
    keys: 'Hold Shift while you move.',
  },
  {
    id: 'act',
    name: 'Use things',
    touch: 'Stand close, then tap the action key bottom right.',
    keys: 'Stand close, then click the action key.',
  },
  {
    id: 'zoom',
    name: 'Zoom',
    touch: 'Pinch with two fingers.',
    keys: 'Mouse wheel, trackpad pinch, or plus and minus.',
  },
  {
    id: 'back',
    name: 'Back',
    touch: 'The back key, top left of any screen.',
    keys: 'Escape closes the top thing, then leaves the screen.',
  },
];

export function copilotControlById(id: string): CopilotControlDef | undefined {
  return COPILOT_CONTROLS.find((control) => control.id === id);
}
