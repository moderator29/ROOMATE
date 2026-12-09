/**
 * The in-flat HUD.
 *
 * Laid out from the founder's board, `docs/refs/brand/11-roomate-ingame-hud-board.png`,
 * and trimmed to one slim bar after `docs/refs/city/24-realistic-flat-interior-hud.jpg`:
 * a single top strip carrying the household, the hour, the purse and the
 * three meters; quest and alert cards below it; the radial wheel and the
 * action button over the right thumb. Bottom left belongs to the joystick
 * and nothing is drawn there.
 *
 * Everything it shows comes from `useGameStore`, and everything it does goes
 * through `GameApi`. It knows no rules.
 */

import { useState } from 'react';
import { j, t, type InteractionVerb } from '@roomate/content';
import { Armchair, Brush, ChefHat, Route, Settings, ShowerHead, Sparkles, Tv } from 'lucide-react';
import { ActionPanel } from './ActionPanel.tsx';
import { ActionPrompt } from './ActionPrompt.tsx';
import { AlertCard } from './AlertCard.tsx';
import { ClockPill } from './ClockPill.tsx';
import { Curtain } from './Curtain.tsx';
import { CoinPill } from './CoinPill.tsx';
import { EmoteButton } from './EmoteButton.tsx';
import { EventSheet } from './EventSheet.tsx';
import { HudFlags } from './HudFlags.tsx';
import { Nameplates } from './Nameplates.tsx';
import { PairChips } from './PairChips.tsx';
import { OffscreenMarkers } from './OffscreenMarkers.tsx';
import { NeedsPanel } from './NeedsPanel.tsx';
import { RoommatePanel } from './RoommatePanel.tsx';
import { QuestCard } from './QuestCard.tsx';
import { Phone } from './phone/Phone.tsx';
import { PhoneKey } from './phone/PhoneKey.tsx';

import { panelAsked } from './panelFlag.ts';
import { RoomTitle } from './RoomTitle.tsx';
import { SpeechLayer } from './SpeechLayer.tsx';
import { ConfrontationLayer } from '../screens/confrontation/index.ts';
import { JourneySheet } from '../screens/journey/index.ts';
import { RadialMenu, type RadialAction } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';

export interface HudProps {
  readonly game: GameApi;
  /** Opens the settings screen. The shell owns that screen, not the HUD. */
  readonly onSettings?: () => void;
}

export function Hud({ game, onSettings }: HudProps): React.JSX.Element {
  // The time of day reaches the whole HUD from here: one attribute, and the
  // stylesheet tints every card and pill off it.
  const phase = useGameStore((s) => s.phase);
  const nameplates = useProfile((s) => s.settings.nameplates);
  /* Read once per mount: the control the flat draws must not change under a
     player's thumb halfway through a game. */
  const [panel] = useState(panelAsked);
  /* The Your Journey card, as a side sheet over the right thumb. */
  const [journeyOpen, setJourneyOpen] = useState(false);

  /**
   * The wheel asks the flat for the nearest thing that answers to these
   * verbs, wherever it is, and the flat walks the raccoon over to it.
   *
   * It used to search only what was already within arm's reach, so tapping
   * Chores in the bedroom shrugged at you with a question mark while the
   * sink stood four metres away with the washing up in it.
   */
  const nearestWith = (verbs: readonly InteractionVerb[]): (() => void) => {
    return () => {
      game.interactNearest(verbs);
    };
  };

  /*
   * Five verbs, and every one of them finds a real thing in the flat and
   * starts a real interaction.
   *
   * Three of these used to be `game.emote(...)` — Prank raised an alert
   * mark, Chat a heart, Invite a question — so three of the five buttons on
   * the control every player touches in their first minute were animations
   * with a verb written on them. CLAUDE.md §6 forbids filler a player can
   * see, and `docs/FEEL.md` §10 says a door that opens onto nothing is
   * worse than no door. Pranking and talking to a roommate are real systems
   * we have not built yet, so they are off the wheel until they are, rather
   * than drawn as though they work. Nothing is lost by it: the four marks
   * those three raised are the emote button's own job, and it sits in the
   * cluster beside this wheel.
   */
  const actions: readonly RadialAction[] = [
    {
      id: 'cook',
      label: t('hud.wheel.cook'),
      icon: <ChefHat size={16} aria-hidden />,
      onSelect: nearestWith(['prepare', 'cook', 'brew', 'eat', 'raid']),
    },
    {
      id: 'chores',
      label: t('hud.wheel.chores'),
      icon: <Brush size={16} aria-hidden />,
      onSelect: nearestWith(['wash', 'tidy', 'fold', 'dry', 'water']),
    },
    {
      id: 'rest',
      label: t('hud.wheel.rest'),
      icon: <Armchair size={16} aria-hidden />,
      onSelect: nearestWith(['sit', 'chill', 'lean', 'nap', 'sleep']),
    },
    {
      id: 'wash',
      label: t('hud.wheel.wash'),
      icon: <ShowerHead size={16} aria-hidden />,
      onSelect: nearestWith(['shower', 'toilet', 'brush', 'change']),
    },
    {
      id: 'unwind',
      label: t('hud.wheel.unwind'),
      icon: <Tv size={16} aria-hidden />,
      onSelect: nearestWith(['watch', 'play', 'read']),
    },
  ];

  return (
    <div className={styles.hud} data-phase={phase} data-testid="hud">
      {/* Over everything, including the canvas, until the room is drawn. */}
      <Curtain />

      {/*
        One bar, not four panels. The faces, the hour, the purse, the way to
        the other screens and the three meters used to be five separate cards
        stacked down the top right of a 390 px phone, each with its own
        outline and its own shadow; the founder's note on 2026-12-08 was one
        slim bar holding the time, the mood, the household and the actions.
        So they share a single surface, and only the things you press keep an
        edge of their own.
      */}
      <div className={styles.top}>
        <div className={cx(styles.card, styles.strip)} data-testid="hud-strip">
          <div className={styles.stripRow}>
            <RoommatePanel />
            <ClockPill />
            <span className={styles.stripGap} />
            <CoinPill />
            {/* Where the unlabelled grid button stood. The phone's own grid
                carries those destinations now, and a good deal more. */}
            <PhoneKey />
            <button
              type="button"
              className={styles.iconButton}
              aria-label={j('journey.open')}
              onClick={() => {
                setJourneyOpen(true);
              }}
              data-testid="journey-open"
            >
              <Route size={20} aria-hidden />
            </button>
            <button
              type="button"
              className={cx(styles.iconButton, styles.settingsButton)}
              aria-label={t('hud.settings')}
              onClick={onSettings}
              disabled={onSettings === undefined}
            >
              <Settings size={20} aria-hidden />
            </button>
          </div>
          <NeedsPanel />
        </div>
      </div>

      {/* No markup: it mirrors player settings the stylesheet needs. */}
      <HudFlags panel={panel} />

      {/* Names over heads, which the Den can switch off. */}
      {nameplates ? <Nameplates /> : null}
      <OffscreenMarkers />

      <RoomTitle />
      <SpeechLayer />
      {/* The choices, beside the pair, in the world: lesson 8 of the
          experience references. `PairChips.tsx` says why they live there
          and not in a sheet. */}
      <PairChips game={game} />

      <div className={styles.cards} data-testid="hud-cards">
        <QuestCard />
        <AlertCard />
      </div>

      <div className={styles.radial}>
        <RadialMenu
          actions={actions}
          /* The fan stays in the left half of the circle: the button sits by
             the right edge, so a pill swung rightwards would leave a 390 px
             screen. Five pills this wide also need the full half: a shallower
             arc stacks them on top of each other. */
          arcFrom={260}
          arcTo={100}
          radius={140}
          centreIcon={<Sparkles size={26} aria-hidden />}
          centreLabel={t('hud.wheel.label')}
          /* One gold per screen: the contextual action pill beside this is
             the primary, so the wheel steps back to the panel colours. */
          centreTone="night"
          testId="radial-menu"
        />
      </div>

      <div className={styles.actions} data-testid="hud-actions">
        <EmoteButton game={game} />
        {/* The contextual panel while it is being proved against the flat,
            the action button otherwise: INTERACTION-CONTRACT §6 step 4. */}
        {panel ? <ActionPanel game={game} /> : <ActionPrompt game={game} />}
      </div>

      <Phone />

      <EventSheet game={game} />
      {/* Somebody at the door, over the room they are standing in. */}
      <ConfrontationLayer game={game} />
      <JourneySheet
        open={journeyOpen}
        onClose={() => {
          setJourneyOpen(false);
        }}
      />
    </div>
  );
}
