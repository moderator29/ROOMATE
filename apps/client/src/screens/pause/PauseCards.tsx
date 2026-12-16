/**
 * The three things a lost player needs to be told, as three plates.
 *
 * Matched to the concept board's "Your Journey" card (docs/refs/01): a dark
 * violet panel with a gold-ruled heading, the figure in the display face,
 * and the measure under it. Each plate carries the door to the screen that
 * holds the rest of it, so nothing here is a read-only dead end.
 *
 * None of these decides anything. They draw what the running flat already
 * knows, folded by the two pure readings beside them.
 */

import {
  ChevronRight,
  Coins,
  Compass,
  ListChecks,
  Users,
  type IconComponent,
} from '../../ui/icons/index.ts';
import { formatCoinsFull, formatNumber, tp } from '@roomate/content';
import { Avatar, Meter, cx, feedback } from '../../ui/index.ts';
import { useGameStore } from '../../game/store.ts';
import { useHousehold } from '../../state/household.ts';
import { useRouter, type Route } from '../../state/router.ts';
import { needLabel, nextStep } from './nextStep.ts';
import { rentStanding } from './rent.ts';
import styles from './pause.module.css';

const MARK = { size: 18, stroke: 2.6 } as const;

interface CardProps {
  readonly title: string;
  readonly icon: IconComponent;
  readonly route: Route;
  /** What the button at the foot of the plate says. */
  readonly go: string;
  readonly lead?: boolean;
  readonly onLeave: () => void;
  readonly children: React.ReactNode;
  readonly testId: string;
}

/**
 * One plate: a heading bar, a body, and the screen it opens.
 *
 * The plate is a section and the door is a button at the foot of it, rather
 * than the whole plate being one button. A meter, a list of roommates and an
 * avatar are flow content, and flow content inside a button is markup a
 * browser is entitled to rearrange underneath us.
 */
function Card({
  title,
  icon: Icon,
  route,
  go: label,
  lead = false,
  onLeave,
  children,
  testId,
}: CardProps): React.JSX.Element {
  const go = useRouter((s) => s.go);
  return (
    <section className={cx(styles.card, lead && styles.leadCard)} data-testid={testId}>
      <header className={styles.cardHead}>
        <span className={styles.cardMark}>
          <Icon size={MARK.size} strokeWidth={MARK.stroke} aria-hidden />
        </span>
        <h3 className={styles.cardTitle}>{title}</h3>
      </header>

      {children}

      <button
        type="button"
        className={styles.cardGo}
        onClick={() => {
          feedback('tap');
          onLeave();
          go(route);
        }}
        data-testid={`${testId}-go`}
      >
        {label}
        <ChevronRight size={18} strokeWidth={2.6} aria-hidden />
      </button>
    </section>
  );
}

/** How long there is, in the words that fit the number. */
function whenLine(dueIn: number, late: boolean): string {
  if (late) return tp('pause.rent.late');
  if (dueIn <= 0) return tp('pause.rent.due.today');
  if (dueIn === 1) return tp('pause.rent.due.one');
  return tp('pause.rent.due', { days: formatNumber(dueIn) });
}

export interface PauseCardProps {
  readonly onLeave: () => void;
}

/** What is owed, when, and how far the jar has got. */
export function RentCard({ onLeave }: PauseCardProps): React.JSX.Element {
  const day = useGameStore((s) => s.clock.day);
  const daysUntilRent = useGameStore((s) => s.daysUntilRent);
  const balance = useGameStore((s) => s.household.balance);
  const rentPaidThroughDay = useGameStore((s) => s.household.rentPaidThroughDay);
  const rentMinor = useGameStore((s) => s.household.rentMinor);
  const reading = rentStanding({ day, daysUntilRent, rentPaidThroughDay, balance, rentMinor });
  const pressing = reading.late || reading.dueIn <= 1;

  return (
    <Card
      title={tp('pause.rent.title')}
      icon={Coins}
      route="jar"
      go={tp('pause.rent.go')}
      lead
      onLeave={onLeave}
      testId="pause-rent"
    >
      <div className={styles.figureRow}>
        <span className={styles.figure}>
          <span className={styles.figureMark}>
            <Coins size={20} strokeWidth={2.6} aria-hidden />
          </span>
          {formatCoinsFull(rentMinor)}
        </span>
        <span
          className={cx(styles.when, pressing && styles.whenSoon)}
          data-testid="pause-rent-when"
        >
          {whenLine(reading.dueIn, reading.late)}
        </span>
      </div>

      <div className={styles.meter}>
        <Meter
          label={tp('pause.rent.meter')}
          value={reading.fraction}
          tone={pressing && reading.shortMinor > 0 ? 'coral' : 'gold'}
          testId="pause-rent-meter"
        />
      </div>

      <p className={styles.line}>
        {reading.shortMinor === 0 ? (
          tp('pause.rent.covered')
        ) : (
          <>
            {tp('pause.rent.jar')}
            {': '}
            <span className={styles.strong}>{formatCoinsFull(balance)}</span>
            {'. '}
            {tp('pause.rent.short')}
            {': '}
            <span className={styles.strong}>{formatCoinsFull(reading.shortMinor)}</span>
          </>
        )}
      </p>
    </Card>
  );
}

/** The job the game is asking for, and how far along it is. */
export function TodayCard({ onLeave }: PauseCardProps): React.JSX.Element {
  const quest = useGameStore((s) => s.quest);
  const progress = useGameStore((s) => s.questProgress);

  return (
    <Card
      title={tp('pause.today.title')}
      icon={ListChecks}
      route="events"
      go={tp('pause.today.go')}
      onLeave={onLeave}
      testId="pause-today"
    >
      {quest === null ? (
        <p className={styles.condition}>{tp('pause.today.none')}</p>
      ) : (
        <>
          <div className={styles.figureRow}>
            <span className={styles.questName}>{quest.title}</span>
            <span className={styles.when}>
              {tp('pause.today.due', { day: formatNumber(quest.dueDay) })}
            </span>
          </div>
          <p className={styles.line}>{quest.condition}</p>
          <div className={styles.meter}>
            <Meter
              label={tp('pause.today.progress')}
              value={progress}
              tone="jade"
              showValue
              testId="pause-today-meter"
            />
          </div>
        </>
      )}
    </Card>
  );
}

/** Who lives here, what they are doing, and what each of them wants. */
export function FlatCard({ onLeave }: PauseCardProps): React.JSX.Element {
  const roommates = useGameStore((s) => s.roommates);
  const folk = useHousehold();

  return (
    <Card
      title={tp('pause.flat.title')}
      icon={Users}
      route="friends"
      go={tp('pause.flat.go')}
      onLeave={onLeave}
      testId="pause-flat"
    >
      {roommates.length === 0 ? (
        <p className={styles.condition}>{tp('pause.flat.alone')}</p>
      ) : (
        <ul className={styles.mates}>
          {roommates.map((mate) => {
            const them = folk.find((person) => person.id === mate.id);
            return (
              <li key={mate.id} className={styles.mate}>
                <Avatar characterId={mate.id} size={38} />
                <span className={styles.mateText}>
                  <span className={styles.mateTop}>
                    <span className={styles.mateName}>{mate.name}</span>
                    <span className={styles.mateDoing}>{mate.doing}</span>
                  </span>
                  <span className={styles.mateWants}>{them?.focus ?? mate.doing}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** One sentence for a player who still does not know what to do. */
export function NextCard(): React.JSX.Element {
  const needs = useGameStore((s) => s.needs);
  const cleanliness = useGameStore((s) => s.household.cleanliness);
  const balance = useGameStore((s) => s.household.balance);
  const rentMinor = useGameStore((s) => s.household.rentMinor);
  const step = nextStep({ needs, cleanliness, balance, rentMinor });

  const line =
    step.kind === 'need'
      ? tp('pause.next.need', { need: needLabel(step.need) })
      : tp(`pause.next.${step.kind}`);

  return (
    <div className={styles.next} data-testid="pause-next">
      <span className={styles.nextMark}>
        <Compass size={MARK.size} strokeWidth={MARK.stroke} aria-hidden />
      </span>
      <span>
        <span className={styles.nextTitle}>{tp('pause.next.title')}</span>
        <span className={styles.nextLine}>{line}</span>
      </span>
    </div>
  );
}
