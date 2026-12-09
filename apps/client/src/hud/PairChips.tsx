/**
 * The choices, beside the pair.
 *
 * Lesson 8 of the founder's experience references, from reference 17: a
 * short stack of small pills floating next to the two characters, with the
 * world still visible behind them. No sheet, no modal, nothing across the
 * middle. On a landscape phone 390 pixels tall that is not one option among
 * several — it is the only interaction menu that leaves the game on screen.
 *
 * What is behind each chip is not new. `respondTo` has priced four
 * approaches by personality, memory, warmth and tiredness since the
 * temperament pass and nothing had ever called it: the one thing a player
 * could do to a roommate was say hello, once, for ever. A chip is the hand
 * on that system, and what comes back is a line in that raccoon's own voice,
 * a mark over their head, a look on their body and a bond that moved.
 *
 * Three rules it keeps:
 *
 * - **The order never changes.** A chip that cannot be taken is dimmed with
 *   its reason written under it, not removed, so nothing moves under a thumb
 *   that is already on its way down.
 * - **It sits on the camera side of the pair.** The yaw is fixed at 45
 *   degrees, so the open floor is south-east of whoever is standing there,
 *   which is where this hangs.
 * - **Touch first.** Every chip is at least 44 pixels tall, nothing depends
 *   on hover, and the stack never takes a touch that was meant for the room.
 */

import { useCallback, useEffect, useRef } from 'react';
import { PAIR, PAIR_COPY, type PairApproachId } from '@roomate/content';
import { ChipIcon, tap } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { clearAnchor, setAnchor } from '../game/anchors.ts';
import { readPlacement } from '../overlay/placements.ts';
import { useGameStore } from '../game/store.ts';
import { useCameraLevel } from '../scene/cameraView.ts';
import type { GameApi } from '../game/types.ts';
import styles from './pairChips.module.css';

/**
 * How far above the floor the stack stands, in metres.
 *
 * Low on purpose. The projector hangs an anchored element *above* its point,
 * and four chips and a kicker are a little over two hundred pixels: anchored
 * at chest height the top of the stack ran off a 390 pixel screen and the
 * name of whoever it was about went under the top bar. At the ankles it
 * stands on the floor beside the pair, which is where the reference puts it
 * anyway.
 */
const STACK_HEIGHT = 0.12;

/** How far onto the open floor it steps, in metres, on each camera axis. */
const ASIDE = 0.72;

/**
 * The band of screen the stack is allowed to stand in, in pixels.
 *
 * It is anchored to a pair of raccoons who walk where they like, and a
 * landscape phone is 390 pixels tall: a stack of four chips beside somebody
 * standing near the bottom of the frame ran off the bottom of the screen,
 * which was measured at 844x390 with only the first chip left on it. So the
 * stack is slid back into the band between the top bar and the controls
 * along the bottom — it still belongs to the pair and still points at them,
 * it just never leaves the screen. `CLAUDE.md` §3: short screens first.
 *
 * `rail` is the right-hand edge it keeps off: the actions wheel, the primary
 * button and the ways-out panel all live there, and two controls under one
 * thumb is a tap that does the wrong thing. 184 cleared the wheel but not the
 * panel, so the first frames came back with "Nothing of theirs" and "Paws
 * empty" read through the block's address. The panel is `min(268px, 68vw)`
 * wide with a `--s-4` margin outside it (`wayOut.module.css`), so 268 + 16.
 */
const BAND = { top: 72, bottom: 12, left: 12, rail: 284 } as const;

export interface PairChipsProps {
  readonly game: GameApi;
}

export function PairChips({ game }: PairChipsProps): React.JSX.Element | null {
  const pair = useGameStore((s) => s.pair);
  const action = useGameStore((s) => s.action);
  const approach = useGameStore((s) => s.approach);
  /* Pulled back above the room, the whole flat is in frame and a stack of
     pills beside one raccoon is clutter on a picture of a floor plan. */
  const level = useCameraLevel();

  /**
   * Where the stack stands, held still.
   *
   * It belongs beside the pair, and the other half of the pair is walking —
   * so a point read straight off the roommate drifts a little every frame,
   * and a control that drifts is a control a thumb misses. The point only
   * moves when the pair has genuinely gone somewhere, `PAIR.driftMetres`
   * worth, so the stack sits still while it is being read and follows when
   * it is actually left behind.
   */
  const stood = useRef<[number, number, number] | null>(null);

  const anchor = useCallback((element: HTMLDivElement | null): void => {
    if (!element) {
      stood.current = null;
      clearAnchor('pair-chips');
      return;
    }
    setAnchor('pair-chips', element, () => {
      const here = useGameStore.getState().pair;
      if (here === null) return stood.current ?? [0, STACK_HEIGHT, 0];
      const want: [number, number, number] = [here.x + ASIDE, STACK_HEIGHT, here.z + ASIDE];
      const held = stood.current;
      if (held === null || Math.hypot(held[0] - want[0], held[2] - want[2]) > PAIR.driftMetres) {
        stood.current = want;
        return want;
      }
      return held;
    });
  }, []);

  /*
   * Slid back onto the screen, every frame, like the speech layer's bubbles.
   * The projector hangs the element above its point, so the stack covers
   * the band from `y - height` to `y`; this is how far it has to move for
   * both edges to be inside the band.
   */
  const hold = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const settle = (): void => {
      frame = requestAnimationFrame(settle);
      const element = hold.current;
      if (element === null) return;
      const at = readPlacement('pair-chips');
      if (at === null || at.hidden) return;
      const height = element.offsetHeight;
      const floor = window.innerHeight - BAND.bottom;
      let lift = 0;
      if (at.y > floor) lift = floor - at.y;
      if (at.y - height + lift < BAND.top) lift = BAND.top - (at.y - height);
      element.style.setProperty('--lift', `${String(Math.round(lift))}px`);

      /* The anchor is centred on its point, so the stack reaches half its
         width either side of it. */
      const half = element.offsetWidth / 2;
      const right = window.innerWidth - BAND.rail;
      let slide = 0;
      if (at.x + half > right) slide = right - (at.x + half);
      if (at.x - half + slide < BAND.left) slide = BAND.left - (at.x - half);
      element.style.setProperty('--slide', `${String(Math.round(slide))}px`);
    };
    frame = requestAnimationFrame(settle);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  /* Not while he is already doing something: a raccoon mid-chore is not
     standing having a conversation, and the card for that action owns the
     corner the answer would land in. */
  if (pair === null || action !== null || approach !== null) return null;
  if (level !== 'character' && level !== 'room') return null;

  const take = (id: PairApproachId): void => {
    tap();
    game.pairAct(pair.id, id);
  };

  return (
    <div className={styles.layer} data-testid="pair-chips">
      <div className={styles.anchor} ref={anchor}>
        <div className={styles.hold} ref={hold}>
          <p className={styles.kicker}>
            {PAIR_COPY.kicker} <strong>{pair.name}</strong>
          </p>
          <ul className={styles.stack}>
            {pair.offers.map((offer) => (
              <li key={offer.chip.id}>
                <button
                  type="button"
                  className={cx(styles.chip, !offer.ok && styles.shut)}
                  disabled={!offer.ok}
                  aria-label={`${offer.chip.spoken} ${pair.name}`}
                  data-testid={`pair-chip-${offer.chip.id}`}
                  onClick={() => {
                    take(offer.chip.id);
                  }}
                >
                  <span className={styles.mark}>
                    <ChipIcon icon={offer.chip.icon} />
                  </span>
                  {/*
                  A dimmed chip says why instead of saying its own name: the
                  mark on it already says which chip it is, and the reason is
                  the only thing a dead control has left to tell anybody.
                */}
                  <span className={cx(styles.label, !offer.ok && styles.why)}>
                    {offer.ok ? offer.chip.label : offer.refusal}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
