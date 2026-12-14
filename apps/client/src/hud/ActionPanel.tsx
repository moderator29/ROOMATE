/**
 * The contextual interaction panel: what you can do with the thing in front
 * of you, in one control.
 *
 * `docs/INTERACTION-CONTRACT.md` §6 step 4. Five things used to put a verb
 * under the player's thumb and each had its own prompt — an object, a
 * roommate, a way out, a shop counter, a lift. This is the one panel they
 * all become, and it reads exactly one thing: the list
 * `useInteractionTargets()` hands over.
 *
 * It decides nothing about the world. Whether a verb may be taken, and the
 * sentence saying why not, arrive already written on the simulation's side
 * (§2). What this file owns is the half the contract gives it: the order,
 * what fits on a 390 pixel screen, which single row gets the gold, what
 * goes behind More, the press and the way out of a running action.
 *
 * Every state is drawn and none of them is a dead control:
 *
 *   ready    a row you can press
 *   running  a ring, the action's own name and a way to stop it
 *   shut     the row, dimmed, with the simulation's line under it
 *   cannot   the same, for a need or a purse rather than an hour
 *
 * A refused row is not a button at all. A disabled control with no
 * explanation is the thing the founder has objected to twice; a row that
 * says "You are 40 Coin short" under the verb explains itself and has
 * nothing dead to press.
 */

import { useMemo, useState } from 'react';
import {
  Car,
  DoorOpen,
  Footprints,
  Hand,
  MoreHorizontal,
  Store,
  UserRound,
  X,
} from '../ui/icons/index.ts';
import { ACTION_COPY, PANEL_COPY, t } from '@roomate/content';
import type { InteractionKind } from '@roomate/shared';
import { Sheet, tap } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useIsShort } from '../ui/useMediaQuery.ts';
import { DoingCard } from './DoingCard.tsx';
import { ProgressRing } from './ProgressRing.tsx';
import { SHORT_ROWS, TALL_ROWS, planPanel, type PanelRow } from './actionPanel.ts';
import { useInteractionTargets } from '../game/useInteractionTargets.ts';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import styles from './actionPanel.module.css';

export interface ActionPanelProps {
  readonly game: GameApi;
}

/** One icon per kind of thing, so a roommate never reads as a cupboard. */
const KIND_ICON: Readonly<Record<InteractionKind, React.JSX.Element>> = {
  object: <Hand size={20} strokeWidth={2.6} aria-hidden />,
  character: <UserRound size={20} strokeWidth={2.6} aria-hidden />,
  portal: <DoorOpen size={20} strokeWidth={2.6} aria-hidden />,
  venue: <Store size={20} strokeWidth={2.6} aria-hidden />,
  vehicle: <Car size={20} strokeWidth={2.6} aria-hidden />,
};

/**
 * The second line of a row: what it acts on, or why it cannot be taken.
 *
 * The reason wins when there is one. A player looking at a dimmed row wants
 * the reason and already knows which thing it is about, because the row
 * above or below names it.
 */
function underOf(row: PanelRow): string {
  const { state } = row;
  if (state.kind === 'shut' || state.kind === 'cannot') return state.line;
  return row.targetName;
}

/** How long it takes, in sim minutes, where it is long enough to matter. */
function minutesOf(row: PanelRow): string | null {
  if (row.seconds === null || row.seconds < 60) return null;
  return t('hud.panel.minutes', { n: String(Math.round(row.seconds / 60)) });
}

function Row({
  row,
  lead,
  onAct,
  onStop,
  trailing,
  short = false,
}: {
  readonly row: PanelRow;
  readonly lead: boolean;
  readonly onAct: (row: PanelRow) => void;
  readonly onStop: () => void;
  /** Sits at the end of the row. On a short screen this is where More goes. */
  readonly trailing?: React.JSX.Element;
  /** A phone held sideways, where the panel is one rung deep. */
  readonly short?: boolean;
}): React.JSX.Element {
  const under = underOf(row);
  const minutes = minutesOf(row);

  if (row.state.kind === 'running') {
    return (
      <div className={cx(styles.row, styles.runningRow)} data-testid="panel-running">
        <span className={styles.ring}>
          {/* The rung is 56 pixels deep on a phone held sideways, and a ring
              drawn at its full size made the row taller than the rung and
              pushed the panel up under the ways out. */}
          <ProgressRing
            value={row.state.progress}
            label={row.label}
            showValue={false}
            size={short ? 32 : 56}
          />
        </span>
        <span className={styles.text}>
          {short ? null : <span className={styles.kicker}>{ACTION_COPY.doingKicker}</span>}
          <span className={styles.label}>{row.label}</span>
          {short ? null : <span className={styles.under}>{row.targetName}</span>}
        </span>
        <button
          type="button"
          className={styles.stop}
          data-testid="action-cancel"
          onClick={() => {
            tap();
            onStop();
          }}
        >
          <X size={16} aria-hidden />
          <span>{t('hud.action.stop')}</span>
        </button>
      </div>
    );
  }

  /*
   * Refused: a row, not a button. It keeps its place in the list and says
   * why in the simulation's own words, and there is nothing on it to press
   * that would do nothing.
   */
  if (row.state.kind !== 'ready') {
    return (
      <div className={styles.rowWrap}>
        <p className={cx(styles.row, styles.refused)} data-testid="panel-refused">
          <span className={styles.tile}>{KIND_ICON[row.kind]}</span>
          <span className={styles.text}>
            <span className={styles.label}>{row.label}</span>
            <span className={styles.reason}>{under}</span>
          </span>
        </p>
        {trailing}
      </div>
    );
  }

  return (
    <div className={styles.rowWrap}>
      <button
        type="button"
        className={cx(styles.row, styles.ready)}
        data-testid="panel-row"
        data-lead={lead ? 'true' : undefined}
        onClick={() => {
          tap();
          onAct(row);
        }}
      >
        <span className={cx(styles.tile, lead ? styles.leadTile : undefined)}>
          {row.walk ? <Footprints size={20} strokeWidth={2.6} aria-hidden /> : KIND_ICON[row.kind]}
        </span>
        <span className={styles.text}>
          <span className={styles.label}>{row.label}</span>
          <span className={styles.under}>
            <span className={styles.underName}>{under}</span>
            {row.walk ? <span className={styles.walkTag}>{PANEL_COPY.walk}</span> : null}
          </span>
        </span>
        {minutes === null || trailing !== undefined ? null : (
          <span className={styles.minutes}>{minutes}</span>
        )}
      </button>
      {trailing}
    </div>
  );
}

export function ActionPanel({ game }: ActionPanelProps): React.JSX.Element | null {
  const targets = useInteractionTargets();
  const approach = useGameStore((s) => s.approach);
  const short = useIsShort();
  const [moreOpen, setMoreOpen] = useState(false);

  const plan = useMemo(() => planPanel(targets, short ? SHORT_ROWS : TALL_ROWS), [targets, short]);

  /*
   * A phone held sideways has one rung here and it is 56 pixels deep.
   *
   * The right edge was measured before this was drawn: at 844x390 the band
   * between the pause button and the bottom holds the wheel, the ways out
   * and this, and there is no room in it for a list. So on a short screen
   * the panel is the row a thumb would land on with More beside it, and
   * everything else — every other verb, every reason — is one tap away in
   * the sheet. On a tablet and on a desktop the whole list is drawn.
   */
  const inlineMore = short && plan.more.length > 0;
  const openMore = (): void => {
    tap();
    setMoreOpen(true);
  };

  const act = (row: PanelRow): void => {
    setMoreOpen(false);
    game.act(row.targetId, row.actionId);
  };

  /*
   * While the raccoon walks over there is nothing to choose: the panel steps
   * aside for the card that says where he is going and how to call it off.
   * The same card `ActionPrompt` drew, so the two never drift apart.
   */
  if (approach) {
    return (
      <DoingCard
        kicker={ACTION_COPY.goingKicker}
        name={approach.phase === 'turning' ? ACTION_COPY.turningTo : ACTION_COPY.walkingTo}
        about={approach.objectName ?? approach.tag}
        progress={null}
        onStop={game.cancelApproach}
        stopLabel={t('hud.action.stop')}
        testId="action-approaching"
        walking
      />
    );
  }

  return (
    <>
      <section className={styles.panel} data-testid="action-panel" aria-label={PANEL_COPY.aria}>
        <p className={styles.heading}>{PANEL_COPY.title}</p>

        {plan.empty ? (
          <p className={styles.empty} data-testid="panel-empty">
            {PANEL_COPY.empty}
          </p>
        ) : (
          plan.rows.map((row, index) => (
            <Row
              key={row.key}
              row={row}
              lead={row.key === plan.leadKey}
              onAct={act}
              onStop={game.cancelAction}
              short={short}
              {...(inlineMore && index === 0
                ? {
                    trailing: (
                      <button
                        type="button"
                        className={styles.moreKey}
                        data-testid="panel-more"
                        aria-label={PANEL_COPY.more}
                        onClick={openMore}
                      >
                        <MoreHorizontal size={20} strokeWidth={2.6} aria-hidden />
                        <span className={styles.moreCount}>{plan.more.length}</span>
                      </button>
                    ),
                  }
                : {})}
            />
          ))
        )}

        {inlineMore || plan.more.length === 0 ? null : (
          <button
            type="button"
            className={cx(styles.row, styles.moreRow)}
            data-testid="panel-more"
            onClick={openMore}
          >
            <span className={styles.tile}>
              <MoreHorizontal size={20} strokeWidth={2.6} aria-hidden />
            </span>
            <span className={styles.text}>
              <span className={styles.label}>{PANEL_COPY.more}</span>
              <span className={styles.under}>
                {t('hud.panel.more', { n: String(plan.more.length) })}
              </span>
            </span>
          </button>
        )}
      </section>

      <Sheet
        open={moreOpen}
        title={PANEL_COPY.moreTitle}
        onClose={() => {
          setMoreOpen(false);
        }}
        testId="panel-sheet"
      >
        <div className={styles.sheetList}>
          {plan.more.map((row) => (
            <Row key={row.key} row={row} lead={false} onAct={act} onStop={game.cancelAction} />
          ))}
        </div>
      </Sheet>
    </>
  );
}
