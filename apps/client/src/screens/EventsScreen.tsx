import { CalendarClock, CalendarDays, Check, ListChecks } from 'lucide-react';
import {
  DAY_CHORE_TARGET,
  ECONOMY,
  QUESTS,
  formatCoinsFull,
  t,
  type QuestDef,
} from '@roomate/content';
import { Badge, Button, Chip, EmptyState, Panel, Screen, TabBar, cx, vars } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { useDayRecap, type DaySummary } from '../state/dayRecap.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './EventsScreen.module.css';

/** The lease is one week, so the calendar is one week long. */
const WEEK = Array.from({ length: ECONOMY.rentEveryDays }, (_, index) => index + 1);

/**
 * Whether a quest can be called finished from what the shell actually knows:
 * the days the player has lived and the lifetime counters. A quest the shell
 * has no evidence for stays open rather than guessing either way.
 */
function questDone(
  quest: QuestDef,
  history: readonly DaySummary[],
  rentPaid: number,
  chores: number,
): boolean {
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
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const history = useDayRecap((s) => s.history);
  const stats = useProfile((s) => s.stats);

  const lastDay = history[0]?.day ?? 0;
  const today = Math.min(lastDay + 1, ECONOMY.rentEveryDays);

  return (
    <Screen
      fill
      testId="events-screen"
      header={
        <SubHeader
          title={t('events.title')}
          onBack={() => {
            back('home');
          }}
          right={
            <Chip icon={<CalendarClock size={16} strokeWidth={2.6} aria-hidden />}>
              {`${t('events.day')} ${String(today)}`}
            </Chip>
          }
        />
      }
      footer={
        <TabBar
          items={SHELL_TABS}
          activeId="home"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <Panel title={t('events.week.heading')}>
        <ol className={styles.week}>
          {WEEK.map((day) => {
            const rentDay = day === ECONOMY.rentEveryDays;
            const done = history.some((entry) => entry.day === day);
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
            {formatCoinsFull(ECONOMY.rentAmount)}
          </span>
        </div>
      </Panel>

      <Panel title={t('events.quests.heading')}>
        <ul className={styles.quests}>
          {QUESTS.map((quest, index) => {
            const done = questDone(quest, history, stats.rentPaid, stats.choresDone);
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
                  {t('events.quest.due')} {quest.dueDay} ·{' '}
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
      </Panel>

      <Panel title={t('events.log.heading')} fill>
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
                <span className={styles.logDay}>
                  {t('events.day')} {day.day}
                </span>
                <span className={styles.note}>
                  {day.choresDone} / {DAY_CHORE_TARGET} · {day.cleanliness}% ·{' '}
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
      </Panel>
    </Screen>
  );
}
