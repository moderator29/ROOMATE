/**
 * The in-flat HUD.
 *
 * Laid out from the founder's board, `docs/refs/brand/11-roomate-ingame-hud-board.png`,
 * and cut down to the corners after the 9 December ruling: the household and
 * the three meters top left with the quest under them, the hour, the purse
 * and the screen keys top right, one slim bar of rounded-square keys bottom
 * right ending in Go (`WayOut.tsx`), and the stick bottom left. Nothing is
 * drawn over the middle of the room; `hud-layout.spec.ts` measures it.
 *
 * Everything it shows comes from `useGameStore`, and everything it does goes
 * through `GameApi`. It knows no rules.
 */

import { useEffect, useRef, useState } from 'react';
import { t, type InteractionVerb } from '@roomate/content';
import {
  Armchair,
  Brush,
  ChefHat,
  Settings,
  ShowerHead,
  Smile,
  Sparkles,
  Tv,
} from '../ui/icons/index.ts';
import { ActionPanel } from './ActionPanel.tsx';
import { ActionPrompt } from './ActionPrompt.tsx';
import { HourAndRent } from './HourAndRent.tsx';
import { Curtain } from './Curtain.tsx';
import { CoinPill } from './CoinPill.tsx';
import { EmoteButton } from './EmoteButton.tsx';
import { EventSheet } from './EventSheet.tsx';
import { useInterfaceHour } from '../ui/useInterfaceHour.ts';
import { HudFlags } from './HudFlags.tsx';
import { Nameplates } from './Nameplates.tsx';
import { PairChips } from './PairChips.tsx';
import { OffscreenMarkers } from './OffscreenMarkers.tsx';
import { EyesKey } from './EyesKey.tsx';
import { HideHudKey } from './HideHudKey.tsx';
import { HudSlot } from './HudSlot.tsx';
import { useHudHidden } from './hudHidden.ts';
import { StatusChip } from './StatusChip.tsx';
import { QuestCard } from './QuestCard.tsx';
import { Phone } from './phone/Phone.tsx';
import { PhoneKey } from './phone/PhoneKey.tsx';
import { usePhone } from '../state/phone.ts';
import { StreakChip } from './streak/StreakChip.tsx';
import { StreakMilestone } from './streak/StreakMilestone.tsx';
import { useFirstMinute } from './useFirstMinute.ts';
import { useStreakKeeper } from './streak/useStreakKeeper.ts';

import { panelAsked } from './panelFlag.ts';
import { RoomTitle } from './RoomTitle.tsx';
import { SpeechLayer } from './SpeechLayer.tsx';
import { ComedyLayer } from '../comedy/ComedyLayer.tsx';
import { useSlotBelow } from './useSlotBelow.ts';
import { ConfrontationLayer } from '../screens/confrontation/index.ts';
import { useChatStore } from './chat/chatStore.ts';
import { JourneySheet } from '../screens/journey/index.ts';
import { IconButton } from '../kit/index.ts';
import {
  RadialMenu,
  useIsSmallSideways,
  useIsSmallUpright,
  useIsUpright,
  type RadialAction,
} from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useGameStore } from '../game/store.ts';
import { useOpeningScene } from './useOpeningScene.ts';
import { useProfile } from '../state/profile.ts';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';
import { StoryCardSlot } from '../story/missions/index.ts';

export interface HudProps {
  readonly game: GameApi;
  /** Opens the settings screen. The shell owns that screen, not the HUD. */
  readonly onSettings?: () => void;
}

export function Hud({ game, onSettings }: HudProps): React.JSX.Element {
  // The time of day reaches the whole HUD from here: one attribute, and the
  // stylesheet tints every card and pill off it.
  const phase = useGameStore((s) => s.phase);
  useInterfaceHour(phase);
  const nameplates = useProfile((s) => s.settings.nameplates);
  /* Read once per mount: the control the flat draws must not change under a
     player's thumb halfway through a game. */
  const [panel] = useState(panelAsked);
  /* The Your Journey card, as a side sheet over the right thumb. */
  const [journeyOpen, setJourneyOpen] = useState(false);
  /* The column top left; the network bar stands in the slot under it. */
  const left = useRef<HTMLDivElement>(null);
  /*
   * One thing at a time. While somebody is standing in front of you, or the
   * Journey card is open, the floating choices in the room are put away and
   * the chat sheet shuts, so the screen holds that one thing and nothing
   * stacks under it.
   */
  const confronted = useGameStore((s) => s.confrontation !== null);
  const focused = confronted || journeyOpen;
  /* The buttons put away for a look at the room (benchmark 05). */
  const hidden = useHudHidden((s) => s.hidden);
  /* Sideways the phone carries its own hour and purse; the chip would sit half under it. */
  const phoneOpen = usePhone((s) => s.open);
  const upright = useIsUpright();
  /* No room on the line for the days: they are read in the status card, as they are upright. */
  const smallSideways = useIsSmallSideways();
  /* A small phone has room for one key where the others have Do and React. */
  const smallUpright = useIsSmallUpright();
  const foldReact = smallUpright || smallSideways;
  const [reacting, setReacting] = useState(false);
  useStreakKeeper();
  useFirstMinute();
  useOpeningScene();
  useSlotBelow(left, hidden);
  useEffect(() => {
    if (confronted) setJourneyOpen(false);
  }, [confronted]);
  useEffect(() => {
    if (focused) useChatStore.getState().closeSheet();
  }, [focused]);

  /**
   * The wheel asks the flat for the nearest thing that answers to these
   * verbs, wherever it is, and the flat walks the raccoon over to it.
   *
   * It used to search only what was already within arm's reach, so tapping
   * Chores in the bedroom shrugged at you with a question mark while the
   * sink stood four metres away with the washing up in it.
   */
  const nearestWith = (
    verbs: readonly InteractionVerb[],
    first?: readonly InteractionVerb[],
  ): (() => void) => {
    return () => {
      game.interactNearest(verbs, first);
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
      /* The cooker first, wherever he is: Cook opens the cupboards there (ACT-094). */
      onSelect: nearestWith(['prepare', 'cook', 'brew', 'eat', 'raid'], ['prepare']),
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
    ...(foldReact
      ? [
          {
            id: 'react',
            label: t('hud.emote.key'),
            icon: <Smile size={16} aria-hidden />,
            onSelect: () => {
              setReacting(true);
            },
          },
        ]
      : []),
  ];

  return (
    <div className={styles.hud} data-rm="ink" data-phase={phase} data-testid="hud">
      {/* Over everything, including the canvas, until the room is drawn. */}
      <Curtain />

      {/*
        Corners, not a bar, and one key high (D-001, 14 December). Top left
        is one line: who is home and how you are folded into a chip, then
        the quest as a slim pill, then the slot Play together stands in
        (`useSlotBelow` publishes where this line ends). Top right is the
        hour and the purse, the screen keys and the key that puts all of it
        away. Everything between is room.
      */}
      {hidden ? null : (
        <div className={styles.topLeft} ref={left} data-top-strip="" data-hud-rest="">
          <StatusChip
            onJourney={() => {
              setJourneyOpen(true);
            }}
          />
          <div className={styles.cards} data-testid="hud-cards" data-due="errand">
            <StoryCardSlot quest={<QuestCard />} />
          </div>
        </div>
      )}

      {focused || hidden ? null : <HudSlot id="map" />}

      <div
        className={styles.topRight}
        data-testid="hud-corner"
        data-top-strip=""
        data-hud-rest="keys"
      >
        {/*
          One thing on screen at a time (the founder, 9 December). Somebody
          at the door, or the journey open, takes the room: the hour, the
          purse and the two keys that would open yet another screen stand
          down with the left column. Settings does not — it is the way out,
          and a player who cannot pause during a confrontation is trapped.
        */}
        {focused || hidden ? null : (
          <>
            {phoneOpen || upright || smallSideways ? null : <StreakChip />}
            {phoneOpen && !upright ? null : (
              <div className={cx(styles.card, styles.chip)} data-testid="hud-clock" data-due="self">
                <HourAndRent game={game} />
                <CoinPill />
              </div>
            )}
            <PhoneKey />
          </>
        )}
        {/* Lane 24's copilot key, left of pause (`hudSlots.ts`). */}
        {focused || hidden ? null : <HudSlot id="nosy" />}
        {focused ? null : <HideHudKey />}
        {hidden ? null : (
          <span className={styles.settingsButton} data-hud-live="">
            <IconButton
              icon={Settings}
              size="s"
              label={t('hud.settings')}
              onClick={onSettings}
              disabled={onSettings === undefined}
            />
          </span>
        )}
      </div>

      {focused || hidden || (phoneOpen && !upright) ? null : <EyesKey />}

      {/* No markup: it mirrors player settings the stylesheet needs. */}
      <HudFlags panel={panel} />

      {/* Names over heads, which the Den can switch off. */}
      {nameplates && !hidden ? <Nameplates /> : null}
      {hidden ? null : <OffscreenMarkers />}

      <RoomTitle />
      {/* A roommate's small talk does not share the screen with an eviction. */}
      {focused ? null : <SpeechLayer />}
      {/* The choices, beside the pair, in the world: lesson 8 of the
          experience references. `PairChips.tsx` says why they live there
          and not in a sheet. */}
      {focused || hidden ? null : <PairChips game={game} />}

      <div className={cx(styles.radial, hidden && styles.away)} data-hud-rest="" data-due="all">
        <RadialMenu
          actions={actions}
          /* The key stands on the bottom bar, where an arc squeezes its top
             pills together, so the five stack straight up from it instead:
             a pill and a gap apart, and the first clear of the key. */
          column={48}
          /* Six in one stack would stand on the hour, the coins and the phone. */
          {...(smallSideways ? { rows: 3 } : {})}
          centreIcon={
            <>
              <Sparkles size={18} aria-hidden />
              <span className={styles.keyWord} aria-hidden>
                {t('hud.wheel.key')}
              </span>
            </>
          }
          centreLabel={t('hud.wheel.label')}
          /* One gold per screen: the contextual action pill beside this is
             the primary, so the wheel steps back to the panel colours. */
          centreTone="night"
          testId="radial-menu"
        />
      </div>

      <div
        className={cx(styles.actions, hidden && styles.away)}
        data-testid="hud-actions"
        data-hud-rest=""
        data-due="act"
      >
        <EmoteButton game={game} open={reacting} onOpen={setReacting} folded={foldReact} />
        {/* The contextual panel while it is being proved against the flat,
            the action button otherwise: INTERACTION-CONTRACT §6 step 4. */}
        {focused ? null : panel ? <ActionPanel game={game} /> : <ActionPrompt game={game} />}
      </div>

      <Phone onWalkTo={game.walkTo} />
      <StreakMilestone />
      {/* A bit's catch cam, five-way choice, chips and Clip it. */}
      <ComedyLayer />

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
