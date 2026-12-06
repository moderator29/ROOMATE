import { useMemo, useState } from 'react';
import { Hand, RotateCw, Sofa } from 'lucide-react';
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
import { Button, Chip, EmptyState, Panel, Screen, TabBar, cx, feedback, vars } from '../ui/index.ts';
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
            back('inventory');
          }}
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          activeId="home"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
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
        <>
          <Panel title={t('place.pick')}>
            <ul className={styles.picker}>
              {waiting.map((entry, index) => (
                <li key={entry.lineId} style={vars({ '--i': String(index) })}>
                  <button
                    type="button"
                    className={cx(
                      styles.thing,
                      holding?.lineId === entry.lineId && styles.thingOn,
                    )}
                    onClick={() => {
                      setHoldingId(entry.lineId);
                      setRefusal(null);
                      feedback('select');
                    }}
                    data-testid={`place-thing-${entry.itemId}`}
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
                style={vars({ '--columns': String(plan.columns) })}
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
                    )}
                    disabled={!cell.free}
                    aria-label={t('place.cell', {
                      x: formatNumber(Math.round(cell.x * 10) / 10),
                      z: formatNumber(Math.round(cell.z * 10) / 10),
                    })}
                    onClick={() => {
                      if (holding === undefined) return;
                      const done = putDown(holding.lineId, cell.x, cell.z, turn);
                      if (done.ok) {
                        setRefusal(null);
                        feedback('confirm');
                        pushToast(t('place.moved'), 'info');
                      } else {
                        setRefusal(done.reason);
                        feedback('error');
                      }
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
            {refusal === null ? null : (
              <p className={styles.refusal} data-testid="place-refusal">
                {refusal}
              </p>
            )}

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
        </>
      )}
    </Screen>
  );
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
