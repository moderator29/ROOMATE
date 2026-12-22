/**
 * Pause: a breath, and three doors.
 *
 * It had become the drawer everything without a home went into: the rent,
 * the week, the people, the pockets and a list of every screen. Each of
 * those has its own place now (the Jar, the objective, Mates, his pockets,
 * Places and the map), so what is left is read in one look: the way back in,
 * where he stands, settings, help and the way out.
 */

import { useState } from 'react';
import {
  ArrowLeft,
  Brush,
  CircleHelp,
  Compass,
  EyeOff,
  Gamepad2,
  Heart,
  House,
  HandCoins,
  LifeBuoy,
  Play,
  Settings,
  type IconComponent,
} from '../../ui/icons/index.ts';
import { formatNumber, t, tp } from '@roomate/content';
import { formatClock } from '@roomate/sim';
import { Sheet } from '../../ui/index.ts';
import { Button, Icon, List, Row } from '../../kit/index.ts';
import { useGameStore } from '../../game/store.ts';
import { useRouter } from '../../state/router.ts';
import { useProfile } from '../../state/profile.ts';
import { useHudHidden } from '../../hud/hudHidden.ts';
import { needLabel, nextStep } from './nextStep.ts';
import { rentStanding } from './rent.ts';
import { MottoSignOff } from '../../motto/MottoSignOff.tsx';
import styles from './pause.module.css';

interface HelpLine {
  readonly id: string;
  readonly icon: IconComponent;
  readonly line: string;
}

/** The four things a new player has to be told, in the order they need them. */
const HELP: readonly HelpLine[] = [
  { id: 'move', icon: Gamepad2, line: t('flat.help.move') },
  { id: 'interact', icon: Brush, line: t('flat.help.interact') },
  { id: 'needs', icon: Heart, line: t('flat.help.needs') },
  { id: 'rent', icon: HandCoins, line: t('flat.help.rent') },
];

export interface PauseSheetProps {
  readonly open: boolean;
  /** Close it and carry on playing. */
  readonly onResume: () => void;
  readonly onSettings: () => void;
  /** Ask to leave the flat. The screen above owns the confirmation. */
  readonly onLeave: () => void;
}

/** The hour he stopped at, and how long the rent leaves him. */
function WhereHeStands(): React.JSX.Element {
  const clock = useGameStore((s) => s.clock);
  const daysUntilRent = useGameStore((s) => s.daysUntilRent);
  const { balance, rentPaidThroughDay, rentMinor } = useGameStore((s) => s.household);
  const { dueIn, late } = rentStanding({
    day: clock.day,
    daysUntilRent,
    rentPaidThroughDay,
    balance,
    rentMinor,
  });
  let rent = tp('pause.rent.due', { days: formatNumber(dueIn) });
  if (dueIn === 1) rent = tp('pause.rent.due.one');
  if (dueIn <= 0) rent = tp('pause.rent.due.today');
  if (late) rent = tp('pause.rent.late');
  return (
    <p className={styles.where} data-testid="pause-where">
      <span>{tp('pause.day', { day: formatNumber(clock.day), clock: formatClock(clock) })}</span>
      <span>{rent}</span>
    </p>
  );
}

/** One sentence for a player who still does not know what to do. */
function NextStep(): React.JSX.Element {
  const needs = useGameStore((s) => s.needs);
  const { cleanliness, balance, rentMinor } = useGameStore((s) => s.household);
  const step = nextStep({ needs, cleanliness, balance, rentMinor });
  return (
    <div className={styles.next} data-testid="pause-next">
      <Icon icon={Compass} size="l" />
      <p>
        <strong>{tp('pause.next.title')}</strong>
        {step.kind === 'need'
          ? tp('pause.next.need', { need: needLabel(step.need) })
          : tp(`pause.next.${step.kind}`)}
      </p>
    </div>
  );
}

export function PauseSheet({
  open,
  onResume,
  onSettings,
  onLeave,
}: PauseSheetProps): React.JSX.Element {
  const [helping, setHelping] = useState(false);
  const go = useRouter((s) => s.go);
  const resetTour = useProfile((s) => s.resetWelcome);

  const close = (): void => {
    setHelping(false);
    onResume();
  };
  /** Shuts the sheet first, so the next screen never opens over it. */
  const closeThen = (then: () => void) => (): void => {
    close();
    then();
  };

  return (
    <Sheet
      open={open}
      title={helping ? t('flat.help.title') : tp('pause.title')}
      onClose={close}
      testId="pause-sheet"
    >
      {helping ? (
        <div className={styles.stack} data-testid="pause-help">
          <NextStep />
          <ul className={styles.help}>
            {HELP.map((item) => (
              <li key={item.id}>
                <Icon icon={item.icon} size="l" />
                {item.line}
              </li>
            ))}
          </ul>
          <List>
            {/* Asked for again, given again: a tour that opened on its own
                last card would be a button that does nothing. */}
            <Row
              icon={Compass}
              title={tp('pause.tour')}
              detail={tp('pause.tour.note')}
              onClick={closeThen(() => {
                resetTour();
                go('welcome');
              })}
              testId="pause-tour"
            />
            {/* The request screen keeps the flat's place and the last thing
                touched, so the report arrives with its context. */}
            <Row
              icon={LifeBuoy}
              title={t('help.row')}
              detail={t('help.row.line')}
              onClick={closeThen(() => {
                go('help');
              })}
              testId="pause-report"
            />
            <Row
              icon={EyeOff}
              title={tp('pause.hide')}
              onClick={closeThen(() => {
                if (!useHudHidden.getState().hidden) useHudHidden.getState().toggle();
              })}
              testId="pause-hide"
            />
          </List>
          <Button
            variant="secondary"
            block
            icon={ArrowLeft}
            onClick={() => {
              setHelping(false);
            }}
            testId="pause-help-back"
          >
            {tp('pause.help.back')}
          </Button>
        </div>
      ) : (
        <div className={styles.stack}>
          <WhereHeStands />
          <Button
            variant="primary"
            block
            size="l"
            icon={Play}
            onClick={onResume}
            testId="pause-resume"
          >
            {tp('pause.resume')}
          </Button>
          <List>
            <Row
              icon={Settings}
              title={tp('pause.settings')}
              onClick={closeThen(onSettings)}
              testId="pause-settings"
            />
            <Row
              icon={CircleHelp}
              title={tp('pause.help')}
              onClick={() => {
                setHelping(true);
              }}
              testId="pause-help-open"
            />
            <Row
              icon={House}
              title={tp('pause.leave')}
              detail={tp('pause.note')}
              onClick={closeThen(onLeave)}
              testId="pause-leave"
            />
          </List>
          {/* Pause is the calm; the motto signs it off in small type. */}
          <MottoSignOff size="foot" />
        </div>
      )}
    </Sheet>
  );
}
