/**
 * The Spell you are living through, and what anybody can do about it.
 *
 * Built like the choice panel on the concept boards: the situation in a
 * line at the top, then chunky stacked buttons, one per thing that can be
 * done. The player's own actions come first; under them, what the flat can
 * do for them, with the raccoon doing it chosen on a segmented control —
 * because the whole point of a shared flat is that somebody else can turn
 * up.
 *
 * Nothing here decides anything. The stage, the hours left, what is
 * offered and what it costs all come back from `packages/sim/src/life`.
 */

import { Clock, HandHeart, House, TriangleAlert, Users } from '../../ui/icons/index.ts';
import {
  formatNumber,
  tl,
  type CharacterId,
  type Spell,
  type SpellActionDef,
  type SpellDef,
} from '@roomate/content';
import { actionsFor, burdenOf, daysAway, hoursLeft, stageOf, type SimClock } from '@roomate/sim';
import { Badge, Button, Meter, Panel, SegmentedControl } from '../../ui/index.ts';
import { Coins } from '../parts/Coins.tsx';
import { PLAYER, fullName, shortName } from './lifeStore.ts';
import styles from './life.module.css';

const ICON = 18;

export interface SpellCardProps {
  readonly def: SpellDef;
  /** The other two raccoons in the flat: whoever the player is not. */
  readonly carers: readonly CharacterId[];
  readonly spell: Spell;
  readonly clock: SimClock;
  readonly carer: CharacterId;
  readonly onCarer: (who: CharacterId) => void;
  readonly onAct: (actionId: string, by: string) => void;
  readonly refusal: string | null;
}

function ActionList({
  actions,
  by,
  onAct,
  testId,
}: {
  readonly actions: readonly SpellActionDef[];
  readonly by: string;
  readonly onAct: (actionId: string, by: string) => void;
  readonly testId: string;
}): React.JSX.Element | null {
  if (actions.length === 0) return null;
  return (
    <ul className={styles.actions} data-testid={testId}>
      {actions.map((action) => (
        <li key={action.id} className={styles.action}>
          <Button
            block
            variant="secondary"
            onClick={() => {
              onAct(action.id, by);
            }}
            testId={`life-do-${action.id}`}
          >
            {action.label}
          </Button>
          <span className={styles.cost}>
            {action.line}
            {action.costMinor === undefined ? null : (
              <Coins amountMinor={action.costMinor} size="small" exact sign="out" />
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function SpellCard({
  def,
  carers,
  spell,
  clock,
  carer,
  onCarer,
  onAct,
  refusal,
}: SpellCardProps): React.JSX.Element {
  const stage = stageOf(def, spell);
  const left = Math.max(0, Math.ceil(hoursLeft(def, spell, clock)));
  const day = clock.day - spell.startedDay + 1;
  const mine = actionsFor(def, spell, PLAYER);
  const theirs = actionsFor(def, spell, carer);
  const away = stage?.awayFromFlat === true;
  // Only the days somebody has actually been out of the flat are billed.
  const burden = burdenOf(def, daysAway(def, spell, clock));

  return (
    <div className={styles.stack}>
      <Panel testId="life-spell">
        <div className={styles.head}>
          <h2 className={styles.name} data-testid="life-stage">
            {stage?.name ?? def.name}
          </h2>
          {away ? <Badge tone="coral">{tl('life.away')}</Badge> : null}
        </div>
        <p className={styles.line}>{stage?.line ?? def.line}</p>
        <p className={styles.quiet}>
          <Clock size={ICON} strokeWidth={2.6} />
          {day <= 1 ? tl('life.spell.day.one') : tl('life.spell.day', { day: formatNumber(day) })}
          {' · '}
          {left <= 1
            ? tl('life.stage.turns.one')
            : tl('life.stage.turns', { hours: formatNumber(left) })}
        </p>
        {stage?.careNeeded === undefined ? null : (
          <Meter
            label={
              spell.care >= stage.careNeeded
                ? tl('life.care.enough')
                : tl('life.care.need', {
                    care: formatNumber(spell.care),
                    needed: formatNumber(stage.careNeeded),
                  })
            }
            value={spell.care / stage.careNeeded}
            tone={spell.care >= stage.careNeeded ? 'jade' : 'gold'}
            testId="life-care"
          />
        )}
        <p className={styles.quiet} data-testid="life-helpers">
          <HandHeart size={ICON} strokeWidth={2.6} />
          {spell.helpers.length === 0
            ? tl('life.alone')
            : tl('life.helpers', { names: spell.helpers.map(fullName).join(' · ') })}
        </p>
        {refusal === null ? null : (
          <p className={styles.refusal} data-testid="life-refusal">
            <TriangleAlert size={ICON} strokeWidth={2.6} />
            {refusal}
          </p>
        )}
      </Panel>

      <div className={mine.length > 0 && theirs.length > 0 ? styles.wide : undefined}>
        {mine.length === 0 ? null : (
          <Panel title={tl('life.you.heading')}>
            <ActionList actions={mine} by={PLAYER} onAct={onAct} testId="life-mine" />
          </Panel>
        )}

        {theirs.length === 0 ? null : (
          <Panel title={tl('life.others.heading')}>
            <div className={styles.who}>
              <SegmentedControl<CharacterId>
                label={tl('life.others.heading')}
                options={carers.map((who) => ({ id: who, label: shortName(who) }))}
                value={carer}
                onChange={onCarer}
                block
                testId="life-carer"
              />
            </div>
            <ActionList actions={theirs} by={carer} onAct={onAct} testId="life-theirs" />
          </Panel>
        )}
      </div>

      {!away ? null : (
        <Panel title={tl('life.burden.heading')} testId="life-burden">
          <p className={styles.line}>{burden.line}</p>
          <p className={styles.quiet}>
            <House size={ICON} strokeWidth={2.6} />
            {tl('life.burden.rent')}
            <Coins amountMinor={burden.rentShareMinor} size="small" exact sign="out" />
          </p>
          <p className={styles.quiet}>
            <Users size={ICON} strokeWidth={2.6} />
            {tl('life.burden.chores')}
            {' · '}
            {formatNumber(burden.chores)}
          </p>
        </Panel>
      )}
    </div>
  );
}
