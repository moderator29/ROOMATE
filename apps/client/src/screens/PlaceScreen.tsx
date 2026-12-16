import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Hand,
  RotateCw,
  Sofa,
} from '../ui/icons/index.ts';
import {
  FLAT_3B,
  PLACEMENT,
  buyable,
  formatNumber,
  isPlaceable,
  placeableFor,
  t,
  type RoomId,
} from '@roomate/content';
import {
  Button,
  Chip,
  EmptyState,
  IconButton,
  Panel,
  Screen,
  TabBar,
  cx,
  feedback,
  vars,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { spotTakes, useThings } from '../state/things.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './PlaceScreen.module.css';

/**
 * Put it down: choosing the corner a bought thing stands in.
 *
 * Deliberately a plan and a grid rather than dragging a sofa around the live
 * 3D view. A thumb on a phone cannot place a thing to the centimetre, and a
 * free placement that half works is worse than a snap that always does: the
 * squares are the flat's own quarter-metre navigation cells, the pale ones
 * will not take what you are holding, and the reason is written underneath in
 * a sentence rather than left for the player to guess.
 *
 * Every rule here comes from `packages/sim/src/items/placement.ts` — this
 * screen asks "would this spot do?" per square and draws the answer. It owns
 * no geometry and no collision of its own.
 */

/** A thing of the player's own, waiting for a corner or already in one. */
interface Waiting {
  readonly lineId: number;
  readonly itemId: string;
  readonly name: string;
  readonly standing: boolean;
}

/** Which third of a span a point falls in: 0, 1 or 2. */
function third(value: number, span: readonly [number, number]): 0 | 1 | 2 {
  const at = (value - span[0]) / Math.max(1e-6, span[1] - span[0]);
  return at < 1 / 3 ? 0 : at < 2 / 3 ? 1 : 2;
}

/**
 * Where a square is, in words a person would use: "at the back, on the
 * left", not "3.4 across, -1.6 back" (Lane F, wave 90). The plan's top row
 * is the back of the room, as the Nudge-it-back key already says.
 */
function spotWords(x: number, z: number, roomId: string): string {
  const def = FLAT_3B.rooms.find((entry) => entry.id === roomId);
  if (def === undefined) return t('place.where.centre');
  const depth = third(z, def.z);
  const side = third(x, def.x);
  if (depth === 1 && side === 1) return t('place.where.centre');
  return t('place.where', {
    depth: t(
      depth === 0 ? 'place.where.back' : depth === 2 ? 'place.where.front' : 'place.where.mid',
    ),
    side: t(
      side === 0 ? 'place.where.left' : side === 2 ? 'place.where.right' : 'place.where.middle',
    ),
  });
}

export function PlaceScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const lines = useThings((s) => s.items);
  const placements = useThings((s) => s.placements);
  const putDown = useThings((s) => s.putDown);
  const pickUp = useThings((s) => s.pickUp);
  const pushToast = useToasts((s) => s.push);

  const waiting = useMemo<readonly Waiting[]>(
    () =>
      lines
        .filter((line) => isPlaceable(line.itemId))
        .map((line) => ({
          lineId: line.id,
          itemId: line.itemId,
          name: buyable(line.itemId)?.name ?? line.itemId,
          standing: placements.some((spot) => spot.lineId === line.id),
        })),
    [lines, placements],
  );

  const [holdingId, setHoldingId] = useState<number | null>(null);
  const [room, setRoom] = useState<RoomId>('living');
  const [turn, setTurn] = useState(0);
  const [refusal, setRefusal] = useState<string | null>(null);
  /*
   * The square the player has picked, before anything is put anywhere.
   *
   * A square is a quarter of a metre, which on a phone is smaller than a
   * thumb. So a tap chooses rather than commits: the four nudges move the
   * choice one square at a time with a proper target each, and the one
   * button that actually puts the thing down is a full-width one. A
   * mis-tap costs a correction, never a sofa in the wrong corner.
   */
  const [chosen, setChosen] = useState<{ readonly x: number; readonly z: number } | null>(null);

  /* Whatever the player picked, or the first thing with no corner yet. */
  const holding =
    waiting.find((entry) => entry.lineId === holdingId) ??
    waiting.find((entry) => !entry.standing) ??
    waiting[0];

  const plan = useMemo(() => {
    if (holding === undefined) return null;
    const def = FLAT_3B.rooms.find((entry) => entry.id === room);
    if (def === undefined) return null;
    const columns = Math.round((def.x[1] - def.x[0]) / PLACEMENT.grid);
    const rows = Math.round((def.z[1] - def.z[0]) / PLACEMENT.grid);
    const cells: {
      readonly key: string;
      readonly x: number;
      readonly z: number;
      readonly free: boolean;
      readonly taken: boolean;
    }[] = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const x = def.x[0] + (column + 0.5) * PLACEMENT.grid;
        const z = def.z[0] + (row + 0.5) * PLACEMENT.grid;
        const spot = placements.find(
          (entry) =>
            Math.abs(entry.x - x) < PLACEMENT.grid && Math.abs(entry.z - z) < PLACEMENT.grid,
        );
        cells.push({
          key: `${String(column)}-${String(row)}`,
          x,
          z,
          free: spotTakes(
            { items: lines, placements, nextId: 1 },
            holding.lineId,
            holding.itemId,
            x,
            z,
            turn,
          ),
          taken: spot !== undefined && spot.lineId !== holding.lineId,
        });
      }
    }
    return { columns, rows, cells, free: cells.filter((cell) => cell.free).length };
  }, [holding, lines, placements, room, turn]);

  /**
   * Move the chosen square one along, without leaving the room on screen.
   *
   * Clamped to the room the plan is drawing, because a choice the player
   * cannot see is a choice they cannot check before they commit it.
   */
  const nudge = (dx: number, dz: number): void => {
    const def = FLAT_3B.rooms.find((entry) => entry.id === room);
    if (chosen === null || def === undefined) return;
    const half = PLACEMENT.grid / 2;
    const x = clamp(chosen.x + dx * PLACEMENT.grid, def.x[0] + half, def.x[1] - half);
    const z = clamp(chosen.z + dz * PLACEMENT.grid, def.z[0] + half, def.z[1] - half);
    setChosen({ x, z });
    setRefusal(null);
  };

  const standing = placements.length;

  return (
    <Screen
      fill
      wide
      testId="place-screen"
      header={
        <SubHeader
          title={t('place.title')}
          onBack={() => {
            back();
          }}
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
      /*
       * The nudges and the one button that commits sit in the fixed footer,
       * in the thumb zone, while the plan scrolls above them. On a phone the
       * room is taller than the screen, and a button you have to scroll to
       * is a button you press twice.
       */
      footer={
        waiting.length === 0 ? undefined : (
          <div className={styles.foot}>
            <div className={styles.nudges} role="group" aria-label={t('place.plan')}>
              <IconButton
                icon={<ArrowLeft size={20} strokeWidth={2.6} />}
                label={t('place.nudge.left')}
                disabled={chosen === null}
                onClick={() => {
                  nudge(-1, 0);
                }}
                testId="place-nudge-left"
              />
              <IconButton
                icon={<ArrowUp size={20} strokeWidth={2.6} />}
                label={t('place.nudge.up')}
                disabled={chosen === null}
                onClick={() => {
                  nudge(0, -1);
                }}
                testId="place-nudge-up"
              />
              <IconButton
                icon={<ArrowDown size={20} strokeWidth={2.6} />}
                label={t('place.nudge.down')}
                disabled={chosen === null}
                onClick={() => {
                  nudge(0, 1);
                }}
                testId="place-nudge-down"
              />
              <IconButton
                icon={<ArrowRight size={20} strokeWidth={2.6} />}
                label={t('place.nudge.right')}
                disabled={chosen === null}
                onClick={() => {
                  nudge(1, 0);
                }}
                testId="place-nudge-right"
              />
            </div>

            {/*
              What is picked, or why it will not go there — beside the button
              that was pressed, not back up the page where the refusal would
              be off the screen on a phone.
            */}
            {refusal !== null ? (
              <p className={styles.refusal} data-testid="place-refusal">
                {refusal}
              </p>
            ) : chosen === null ? null : (
              <p className={styles.note} data-testid="place-chosen">
                {t('place.chosen', { where: spotWords(chosen.x, chosen.z, room) })}
              </p>
            )}

            <Button
              block
              icon={<Check size={18} strokeWidth={2.6} />}
              disabled={chosen === null || holding === undefined}
              onClick={() => {
                if (holding === undefined || chosen === null) return;
                const done = putDown(holding.lineId, chosen.x, chosen.z, turn);
                if (done.ok) {
                  setRefusal(null);
                  feedback('confirm');
                  pushToast(t('place.moved'), 'info');
                } else {
                  setRefusal(done.reason);
                  feedback('error');
                }
              }}
              testId="place-go"
            >
              {t('place.go')}
            </Button>
          </div>
        )
      }
    >
      {waiting.length === 0 ? (
        <Panel title={t('place.heading')} fill>
          <div className={styles.centre}>
            <EmptyState
              icon={<Sofa size={40} strokeWidth={2} />}
              title={t('place.empty.title')}
              line={t('place.empty.line')}
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    go('shop');
                  }}
                  testId="place-to-shop"
                >
                  {t('place.empty.action')}
                </Button>
              }
              testId="place-empty"
            />
          </div>
        </Panel>
      ) : (
        <div className={styles.layout}>
          <Panel title={t('place.pick')}>
            <ul className={styles.picker}>
              {waiting.map((entry, index) => (
                <li key={entry.lineId} style={vars({ '--i': String(index) })}>
                  <button
                    type="button"
                    className={cx(styles.thing, holding?.lineId === entry.lineId && styles.thingOn)}
                    onClick={() => {
                      setHoldingId(entry.lineId);
                      setChosen(null);
                      setRefusal(null);
                      feedback('select');
                    }}
                    data-testid={`place-thing-${entry.itemId}-${String(entry.lineId)}`}
                  >
                    <span className={styles.thingName}>{entry.name}</span>
                    <span className={styles.thingWhere}>
                      {entry.standing ? t('inventory.standing') : t('inventory.nowhere')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className={styles.note} data-testid="place-standing">
              {t('place.standing.n', { count: formatNumber(standing) })}
            </p>
          </Panel>

          <Panel title={t('place.room')} fill>
            <div className={styles.rooms} role="group" aria-label={t('place.room')}>
              {FLAT_3B.rooms.map((entry) => (
                <Chip
                  key={entry.id}
                  selected={room === entry.id}
                  onClick={() => {
                    setRoom(entry.id);
                    setChosen(null);
                    setRefusal(null);
                  }}
                  testId={`place-room-${entry.id}`}
                >
                  {entry.name}
                </Chip>
              ))}
            </div>

            <p className={styles.note}>{t('place.spot')}</p>

            {plan === null ? null : (
              <div
                className={styles.plan}
                style={vars({
                  '--columns': String(plan.columns),
                  '--rows': String(plan.rows),
                  /* How wide the plan may be for its height: see the CSS. */
                  '--ratio': (plan.columns / plan.rows).toFixed(3),
                })}
                data-testid="place-plan"
              >
                {plan.cells.map((cell) => (
                  <button
                    key={cell.key}
                    type="button"
                    className={cx(
                      styles.cell,
                      cell.free ? styles.free : styles.blocked,
                      cell.taken && styles.taken,
                      isChosen(chosen, cell) && styles.chosen,
                    )}
                    disabled={!cell.free}
                    aria-label={t('place.cell', { where: spotWords(cell.x, cell.z, room) })}
                    onClick={() => {
                      setChosen({ x: cell.x, z: cell.z });
                      setRefusal(null);
                      feedback('select');
                    }}
                    data-testid={`place-cell-${cell.key}`}
                  />
                ))}
              </div>
            )}

            {plan !== null && plan.free === 0 ? (
              <p className={styles.refusal} data-testid="place-nospot">
                {t('place.nospot')}
              </p>
            ) : null}

            <div className={styles.actions}>
              <Button
                variant="secondary"
                icon={<RotateCw size={18} strokeWidth={2.6} />}
                disabled={holding === undefined || !canTurn(holding.itemId)}
                onClick={() => {
                  setTurn((was) => (was + 90) % 360);
                  setRefusal(null);
                }}
                testId="place-turn"
              >
                {t('place.turn')}
              </Button>
              <Button
                variant="secondary"
                icon={<Hand size={18} strokeWidth={2.6} />}
                disabled={holding === undefined || !holding.standing}
                onClick={() => {
                  if (holding === undefined) return;
                  pickUp(holding.lineId);
                  setRefusal(null);
                  feedback('cancel');
                  pushToast(t('place.lifted'), 'info');
                }}
                testId="place-lift"
              >
                {t('place.lift')}
              </Button>
            </div>
          </Panel>
        </div>
      )}
    </Screen>
  );
}

/** Keep a number inside a room's own edges. */
function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/** Whether this square is the one the player has picked. */
function isChosen(
  chosen: { readonly x: number; readonly z: number } | null,
  cell: { readonly x: number; readonly z: number },
): boolean {
  if (chosen === null) return false;
  const half = PLACEMENT.grid / 2;
  return Math.abs(chosen.x - cell.x) < half && Math.abs(chosen.z - cell.z) < half;
}

/**
 * Whether turning this thing would change anything.
 *
 * A square footprint turns to no effect, and a button that does nothing is
 * worse than one that is plainly out of reach.
 */
function canTurn(itemId: string): boolean {
  const def = placeableFor(itemId);
  return def !== undefined && Math.abs(def.width - def.depth) > 0.001;
}
