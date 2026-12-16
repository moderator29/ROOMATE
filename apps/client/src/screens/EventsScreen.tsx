import { CalendarClock, CalendarDays, Check, ListChecks, Zap } from './lifekit/icons.ts';
import {
  DAY_CHORE_TARGET,
  ECONOMY,
  HOUSE_EVENTS,
  PHASE_LABEL,
  QUESTS,
  formatCoinsFull,
  formatList,
  formatNumber,
  formatPercent,
  t,
  type DayPhase,
  type HouseEventDef,
  type QuestDef,
} from '@roomate/content';
import { Badge, Button, Chip, EmptyState, TabBar, cx, vars } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import { useDayRecap, type DaySummary } from '../state/dayRecap.ts';
import { useQuestsDone } from '../state/questsDone.ts';
import { cellDay, rentWeekOf } from './eventsWeek.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { ScreenSheet } from '../shell/ScreenSheet.tsx';
import { TonightPanel } from '../world/nightlife/tickets/TonightPanel.tsx';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeSection } from './lifekit/LifeSection.tsx';
import { useSavedDay } from './lifekit/useSavedDay.ts';
import styles from './EventsScreen.module.css';

/** The lease is one week, so the calendar is one week long. */
const WEEK = Array.from({ length: ECONOMY.rentEveryDays }, (_, index) => index + 1);

/** When an event can land, in the player's words. */
function whenText(event: HouseEventDef): string {
  if (event.phases.length === 0) return t('events.house.anytime');
  return formatList(event.phases.map((phase) => PHASE_LABEL[phase]));
}

/** True when this one can land in the hour the flat is in now. */
function canLandNow(event: HouseEventDef, phase: DayPhase): boolean {
  return event.phases.length === 0 || event.phases.includes(phase);
}

/**
 * Whether a quest is finished. The sim's own record comes first
 * (`state/questsDone.ts`): it is the only witness for the fed-days and
 * meet-the-roommates jobs. Without it, what the shell can see for itself:
 * the days the player has lived and the lifetime counters.
 */
function questDone(
  quest: QuestDef,
  recorded: readonly string[],
  history: readonly DaySummary[],
  rentPaid: number,
  chores: number,
): boolean {
  if (recorded.includes(quest.id)) return true;
  switch (quest.kind) {
    case 'balance-at-least':
      return rentPaid > 0 || history.some((day) => day.balanceEnd >= quest.target);
    case 'cleanliness-at-least':
      return history.some((day) => day.cleanliness >= quest.target);
    case 'chores-done':
      return chores >= quest.target;
    case 'days-fed':
    case 'roommates-met':
      return false;
  }
}

/**
 * The week, the jobs and the log.
 *
 * Everything here is read from the days the player has actually finished:
 * the recap store keeps the last week, and the rent calendar comes from the
 * economy tuning. Nothing is invented and nothing says "coming soon".
 */
export function EventsScreen(): React.JSX.Element {
  useSavedDay();
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const history = useDayRecap((s) => s.history);
  const stats = useProfile((s) => s.stats);
  const phase = useGameStore((s) => s.phase);
  const rentMinor = useGameStore((s) => s.household.rentMinor);
  // The clock only means something once the flat has been walked in.
  const live = useGameStore((s) => s.roommates).length > 0;

  const lastDay = history[0]?.day ?? 0;
  /*
   * Which day of the rent week it is, from the day the flat is on (live, or
   * as saved): day 200 is day 4 of its week, not day 1 because no recap was
   * kept. Before the first day ends the recap is the only clock there is.
   */
  const clockDay = useGameStore((s) => s.clock.day);
  const dayNow = Math.max(clockDay, lastDay + 1);
  const week = rentWeekOf(dayNow, ECONOMY.rentEveryDays);
  const today = week.today;
  const recorded = useQuestsDone((s) => s.done);

  return (
    <ScreenSheet
      title={t('events.title')}
      onBack={() => {
        back();
      }}
      right={
        <Chip icon={<CalendarClock size={16} strokeWidth={2.6} aria-hidden />}>
          {t('events.day.n', { day: today })}
        </Chip>
      }
      rail={
        <TabBar
          items={SHELL_TABS}
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
      size="wide"
      testId="events-screen"
    >
      <TonightPanel />

      <LifeLayout
        summary={
          <LifeSection title={t('events.week.heading')}>
            <ol className={styles.week}>
              {WEEK.map((day) => {
                const rentDay = day === ECONOMY.rentEveryDays;
                const done = history.some((entry) => entry.day === cellDay(week, day));
                return (
                  <li
                    key={day}
                    className={cx(
                      styles.dayCell,
                      day === today && styles.todayCell,
                      rentDay && styles.rentCell,
                    )}
                    data-testid={`events-day-${String(day)}`}
                  >
                    <span className={styles.dayNumber}>{day}</span>
                    <span className={styles.dayMark} aria-hidden="true">
                      {rentDay ? (
                        <img src="/brand/coin.svg" alt="" width={16} height={16} />
                      ) : done ? (
                        <Check size={16} strokeWidth={3} />
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className={styles.rentNote}>
              <span className={styles.rentTitle}>{t('events.rent.title')}</span>
              <span className={styles.note}>{t('events.rent.line')}</span>
              <span className={styles.rentAmount}>
                <img className={styles.coin} src="/brand/coin.svg" alt="" width={18} height={18} />
                {formatCoinsFull(rentMinor)}
              </span>
            </div>
          </LifeSection>
        }
      >
        <LifeSection title={t('events.quests.heading')}>
          <ul className={styles.quests}>
            {QUESTS.map((quest, index) => {
              const done = questDone(quest, recorded, history, stats.rentPaid, stats.choresDone);
              return (
                <li
                  key={quest.id}
                  className={styles.quest}
                  style={vars({ '--i': String(index) })}
                  data-testid={`events-quest-${quest.id}`}
                >
                  <span className={styles.questIcon} aria-hidden="true">
                    {done ? (
                      <Check size={18} strokeWidth={3} />
                    ) : (
                      <ListChecks size={18} strokeWidth={2.4} />
                    )}
                  </span>
                  <span className={styles.questName}>{quest.title}</span>
                  <Badge tone={done ? 'jade' : 'quiet'} label={quest.title}>
                    {done ? t('events.quest.done') : t('events.quest.open')}
                  </Badge>
                  <span className={styles.questLine}>{done ? quest.done : quest.condition}</span>
                  <span className={styles.note}>
                    {t('events.quest.due.n', { day: quest.dueDay })} · {t('events.quest.reward')}{' '}
                    <img
                      className={styles.coin}
                      src="/brand/coin.svg"
                      alt=""
                      width={16}
                      height={16}
                    />
                    {formatCoinsFull(quest.reward)}
                  </span>
                </li>
              );
            })}
          </ul>
        </LifeSection>

        <LifeSection title={t('events.house.heading')}>
          <p className={styles.note}>{t('events.house.note')}</p>
          <ul className={styles.quests}>
            {[...HOUSE_EVENTS]
              .sort(
                (a, b) =>
                  Number(live && canLandNow(b, phase)) - Number(live && canLandNow(a, phase)) ||
                  b.weight - a.weight,
              )
              .map((event, index) => {
                const now = live && canLandNow(event, phase);
                return (
                  <li
                    key={event.id}
                    className={styles.quest}
                    style={vars({ '--i': String(index) })}
                    data-testid={`events-house-${event.id}`}
                  >
                    <span className={styles.questIcon} aria-hidden="true">
                      <Zap size={18} strokeWidth={2.4} />
                    </span>
                    <span className={styles.questName}>{event.title}</span>
                    <Badge tone={now ? 'gold' : 'quiet'} label={event.title}>
                      {now ? t('events.house.now') : whenText(event)}
                    </Badge>
                    <span className={styles.questLine}>{event.line}</span>
                    <span className={styles.note}>
                      {t('events.house.choices.n', { count: formatNumber(event.choices.length) })}
                    </span>
                  </li>
                );
              })}
          </ul>
        </LifeSection>

        <LifeSection title={t('events.log.heading')}>
          {history.length === 0 ? (
            <div className={styles.centre}>
              <EmptyState
                icon={<CalendarDays size={40} strokeWidth={2} />}
                title={t('events.empty.title')}
                line={t('events.log.empty')}
                action={
                  <Button
                    onClick={() => {
                      go('play');
                    }}
                    testId="events-play"
                  >
                    {t('events.start.action')}
                  </Button>
                }
                testId="events-empty"
              />
            </div>
          ) : (
            <ul className={styles.log}>
              {history.map((day, index) => (
                <li
                  key={day.day}
                  className={styles.logRow}
                  style={vars({ '--i': String(index) })}
                  data-testid={`events-log-${String(day.day)}`}
                >
                  <span className={styles.logGrade}>{day.grade}</span>
                  <span className={styles.logDay}>{t('events.day.n', { day: day.day })}</span>
                  <span className={styles.note}>
                    {t('ranks.of.n', {
                      value: formatNumber(day.choresDone),
                      target: formatNumber(DAY_CHORE_TARGET),
                    })}
                    {' · '}
                    {formatPercent(day.cleanliness)} ·{' '}
                    <img
                      className={styles.coin}
                      src="/brand/coin.svg"
                      alt=""
                      width={16}
                      height={16}
                    />
                    {formatCoinsFull(day.balanceEnd)}
                  </span>
                  <span className={styles.logLine}>{day.line}</span>
                </li>
              ))}
            </ul>
          )}
        </LifeSection>
      </LifeLayout>
    </ScreenSheet>
  );
}
