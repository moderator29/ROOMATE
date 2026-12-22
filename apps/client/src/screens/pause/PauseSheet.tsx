/**
 * Pause.
 *
 * It used to be a dimmed screen with a Resume button on it, which teaches
 * nothing: a player who opened it because they were lost closed it just as
 * lost. The founder's note on 2026-12-07 was "pause can pause to see more
 * ways to understand the game", and `docs/FEEL.md` section 9 turns that into
 * the rule this screen is built to — pause is where you find out what is
 * owed, what is due, who lives here, what each of them wants, and where
 * everything is.
 *
 * So, in the order a lost player needs them: the way back in, the rent, the
 * job the game is asking for, one sentence if you are still stuck, the
 * people, the map of every screen, and only then the way out.
 *
 * Reading order is top to bottom, and the ways out are last, so the key
 * that ends the session is furthest from the one that resumes it.
 *
 * `Sheet` draws it from the bottom edge held upright and from the right side
 * on a wider window. Upright it also holds what the HUD's two rows have no
 * place for: playing together, Nosy, and hiding the buttons.
 */

import { useState } from 'react';
import {
  ArrowLeft,
  Brush,
  CircleHelp,
  Compass,
  Ear,
  EyeOff,
  Smartphone,
  Gamepad2,
  Heart,
  House,
  HandCoins,
  LifeBuoy,
  Play,
  Settings,
  Users,
} from '../../ui/icons/index.ts';
import { isPrivateFlat, mp, t, tp } from '@roomate/content';
import { Button, Sheet, useIsUpright } from '../../ui/index.ts';
import { usePlayNet } from '../../net/play/playStore.ts';
import { usePlace } from '../../world/place/placeStore.ts';
import { useRouter } from '../../state/router.ts';
import { useProfile } from '../../state/profile.ts';
import { openPlaces } from '../../hud/phone/placesHome.ts';
import { useHudHidden } from '../../hud/hudHidden.ts';
import { useNosy } from '../../copilot/nosyStore.ts';
import { Pockets } from '../parts/Pockets.tsx';
import { FlatCard, NextCard, RentCard, TodayCard } from './PauseCards.tsx';
import { WayMap } from './WayMap.tsx';
import { MottoSignOff } from '../../motto/MottoSignOff.tsx';
import styles from './pause.module.css';

/** The four things a new player has to be told, in the order they need them. */
const HELP: readonly {
  readonly id: string;
  readonly icon: React.JSX.Element;
  readonly line: string;
}[] = [
  { id: 'move', icon: <Gamepad2 size={18} strokeWidth={2.4} />, line: t('flat.help.move') },
  { id: 'interact', icon: <Brush size={18} strokeWidth={2.4} />, line: t('flat.help.interact') },
  { id: 'needs', icon: <Heart size={18} strokeWidth={2.4} />, line: t('flat.help.needs') },
  { id: 'rent', icon: <HandCoins size={18} strokeWidth={2.4} />, line: t('flat.help.rent') },
];

export interface PauseSheetProps {
  readonly open: boolean;
  /** Close it and carry on playing. */
  readonly onResume: () => void;
  readonly onSettings: () => void;
  /** Ask to leave the flat. The screen above owns the confirmation. */
  readonly onLeave: () => void;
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
  /* The offer the HUD's own chip makes on a wider window (`PlayNetBar`). */
  const upright = useIsUpright();
  const place = usePlace((s) => s.place);
  const alone = usePlayNet((s) => !s.hosting && s.flatCode === null);
  const canInvite = upright && alone && isPrivateFlat(place);

  return (
    <Sheet
      open={open}
      title={helping ? t('flat.help.title') : tp('pause.title')}
      onClose={() => {
        setHelping(false);
        onResume();
      }}
      testId="pause-sheet"
    >
      {helping ? (
        <div className={styles.stack} data-testid="pause-help">
          <ul className={styles.help}>
            {HELP.map((item) => (
              <li key={item.id} className={styles.helpRow}>
                <span className={styles.helpIcon} aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.line}</span>
              </li>
            ))}
          </ul>
          {/* The tour, as an offer rather than a toll gate: it used to sit
              between Play and the flat, eleven cards deep. */}
          <Button
            variant="secondary"
            block
            icon={<Compass size={18} strokeWidth={2.6} />}
            onClick={() => {
              // Asked for again, given again: a tour that opened on its own
              // last card would be a button that does nothing.
              resetTour();
              setHelping(false);
              onResume();
              go('welcome');
            }}
            testId="pause-tour"
          >
            {tp('pause.tour')}
          </Button>
          <p className={styles.note}>{tp('pause.tour.note')}</p>
          {/* Stuck in a way the four lines cannot fix: a bug, a player, a
              question. The request screen keeps the flat's place and the
              last thing touched, so the report arrives with its context. */}
          <Button
            variant="secondary"
            block
            icon={<LifeBuoy size={18} strokeWidth={2.6} />}
            onClick={() => {
              setHelping(false);
              onResume();
              go('help');
            }}
            testId="pause-report"
          >
            {t('help.row')}
          </Button>
          <p className={styles.note}>{t('help.row.line')}</p>
          <Button
            variant="secondary"
            block
            icon={<ArrowLeft size={18} strokeWidth={2.6} />}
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
          <Button
            block
            size="l"
            icon={<Play size={18} strokeWidth={2.8} />}
            onClick={onResume}
            testId="pause-resume"
          >
            {tp('pause.resume')}
          </Button>
          {/* The two ways out sit at the top, not under seven cards (wave 90). */}
          <div className={styles.topRow}>
            <Button
              variant="secondary"
              block
              icon={<Settings size={18} strokeWidth={2.6} />}
              onClick={() => {
                onResume();
                onSettings();
              }}
              testId="pause-settings"
            >
              {tp('pause.settings')}
            </Button>
            <Button
              variant="secondary"
              block
              icon={<House size={18} strokeWidth={2.6} />}
              onClick={() => {
                onResume();
                onLeave();
              }}
              testId="pause-leave"
            >
              {tp('pause.leave')}
            </Button>
          </div>

          {canInvite ? (
            <Button
              variant="secondary"
              block
              icon={<Users size={18} strokeWidth={2.6} />}
              onClick={() => {
                onResume();
                usePlayNet.getState().host();
              }}
              testId="pause-together"
            >
              {mp('net.open')}
            </Button>
          ) : null}

          <p className={styles.lead}>{tp('pause.lead')}</p>

          <RentCard onLeave={onResume} />
          <TodayCard onLeave={onResume} />
          <NextCard />
          <section className={styles.pockets}>
            <h3 className={styles.pocketsTitle}>{t('flat.pockets.title')}</h3>
            <Pockets onUsed={onResume} />
          </section>

          <FlatCard onLeave={onResume} />

          <section className={styles.ways}>
            <h3 className={styles.pocketsTitle}>{tp('pause.ways.title')}</h3>
            <WayMap onLeave={onResume} />
          </section>

          {/*
            On a phone held sideways the top edge keeps three things: the
            hour and the purse, the phone, and this menu (wave 53). The hide
            key and Nosy's ear live here instead, one tap behind pause.
          */}
          <Button
            variant="secondary"
            block
            icon={<Smartphone size={18} strokeWidth={2.6} />}
            onClick={() => {
              onResume();
              openPlaces();
            }}
            testId="pause-places"
          >
            {tp('pause.places')}
          </Button>
          <Button
            variant="secondary"
            block
            icon={<EyeOff size={18} strokeWidth={2.6} />}
            onClick={() => {
              onResume();
              if (!useHudHidden.getState().hidden) useHudHidden.getState().toggle();
            }}
            testId="pause-hide"
          >
            {tp('pause.hide')}
          </Button>
          <Button
            variant="secondary"
            block
            icon={<Ear size={18} strokeWidth={2.6} />}
            onClick={() => {
              onResume();
              useNosy.getState().setOpen(true, true);
            }}
            testId="pause-nosy"
          >
            {tp('pause.nosy')}
          </Button>
          <Button
            variant="secondary"
            block
            icon={<CircleHelp size={18} strokeWidth={2.6} />}
            onClick={() => {
              setHelping(true);
            }}
            testId="pause-help-open"
          >
            {tp('pause.help')}
          </Button>

          <p className={styles.note}>{tp('pause.note')}</p>
          {/* Pause is the calm; the motto signs it off in small type. */}
          <MottoSignOff size="foot" />
        </div>
      )}
    </Sheet>
  );
}
