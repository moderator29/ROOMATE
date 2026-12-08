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

import { t, type InteractionVerb } from '@roomate/content';
import {
  Brush,
  ChefHat,
  Drama,
  MessageCircle,
  Settings,
  Sparkles,
  UserRoundPlus,
} from 'lucide-react';
import { ActionPrompt } from './ActionPrompt.tsx';
import { AlertCard } from './AlertCard.tsx';
import { ClockPill } from './ClockPill.tsx';
import { Curtain } from './Curtain.tsx';
import { CoinPill } from './CoinPill.tsx';
import { FlatTabs } from './FlatTabs.tsx';
import { EmoteButton } from './EmoteButton.tsx';
import { EventSheet } from './EventSheet.tsx';
import { HudFlags } from './HudFlags.tsx';
import { Nameplates } from './Nameplates.tsx';
import { OffscreenMarkers } from './OffscreenMarkers.tsx';
import { NeedsPanel } from './NeedsPanel.tsx';
import { RoommatePanel } from './RoommatePanel.tsx';
import { QuestCard } from './QuestCard.tsx';

import { RoomTitle } from './RoomTitle.tsx';
import { SpeechLayer } from './SpeechLayer.tsx';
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

  const actions: readonly RadialAction[] = [
    {
      id: 'cook',
      label: 'Cook',
      icon: <ChefHat size={16} aria-hidden />,
      onSelect: nearestWith(['cook', 'brew', 'eat', 'raid']),
    },
    {
      id: 'chores',
      label: 'Chores',
      icon: <Brush size={16} aria-hidden />,
      onSelect: nearestWith(['wash', 'tidy', 'fold', 'dry']),
    },
    {
      id: 'prank',
      label: 'Prank',
      icon: <Drama size={16} aria-hidden />,
      onSelect: () => {
        game.emote('alert');
      },
    },
    {
      id: 'chat',
      label: 'Chat',
      icon: <MessageCircle size={16} aria-hidden />,
      onSelect: () => {
        game.emote('heart');
      },
    },
    {
      id: 'invite',
      label: 'Invite',
      icon: <UserRoundPlus size={16} aria-hidden />,
      onSelect: () => {
        game.emote('question');
      },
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
            <FlatTabs place="top" />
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
      <HudFlags />

      {/* Names over heads, which the Den can switch off. */}
      {nameplates ? <Nameplates /> : null}
      <OffscreenMarkers />

      <RoomTitle />
      <SpeechLayer />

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
          centreLabel="Actions"
          /* One gold per screen: the contextual action pill beside this is
             the primary, so the wheel steps back to the panel colours. */
          centreTone="night"
          testId="radial-menu"
        />
      </div>

      <div className={styles.actions} data-testid="hud-actions">
        <EmoteButton game={game} />
        <ActionPrompt game={game} />
      </div>

      {/* The seven-item bar from the board, docked where there is room for
          it. On a narrow screen this stands down and the button above
          takes over. */}
      <FlatTabs place="bottom" />

      <EventSheet game={game} />
    </div>
  );
}
