/**
 * The in-flat HUD.
 *
 * Laid out from the founder's board, `docs/refs/brand/11-roomate-ingame-hud-board.png`:
 * roommates top left, day and clock top centre, money and needs top right,
 * quest and alert cards low, the radial wheel and the action button over the
 * right thumb. Bottom left belongs to the joystick and nothing is drawn
 * there.
 *
 * Everything it shows comes from `useGameStore`, and everything it does goes
 * through `GameApi`. It knows no rules.
 */

import {
  Brush,
  ChefHat,
  Coins,
  Drama,
  House,
  MessageCircle,
  Settings,
  UserRoundPlus,
} from 'lucide-react';
import { formatCoins } from '@roomate/content';
import { ActionPrompt } from './ActionPrompt.tsx';
import { AlertCard } from './AlertCard.tsx';
import { ClockPill } from './ClockPill.tsx';
import { FlatTabs } from './FlatTabs.tsx';
import { EmoteButton } from './EmoteButton.tsx';
import { EventSheet } from './EventSheet.tsx';
import { NeedsPanel } from './NeedsPanel.tsx';
import { RoommatePanel } from './RoommatePanel.tsx';
import { QuestCard } from './QuestCard.tsx';

import { RoomTitle } from './RoomTitle.tsx';
import { SpeechLayer } from './SpeechLayer.tsx';
import { RadialMenu, type RadialAction } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';

export interface HudProps {
  readonly game: GameApi;
  /** Opens the settings screen. The shell owns that screen, not the HUD. */
  readonly onSettings?: () => void;
}

export function Hud({ game, onSettings }: HudProps): React.JSX.Element {
  const balance = useGameStore((s) => s.household.balance);
  const nearby = useGameStore((s) => s.nearby);

  /** The wheel runs the nearest matching verb, or says why it cannot. */
  const nearestWith = (verbs: readonly string[]): (() => void) => {
    return () => {
      for (const target of nearby) {
        const match = target.interactions.find((def) => verbs.includes(def.verb));
        if (match) {
          game.interact(target.objectId, match.verb);
          return;
        }
      }
      game.emote('question');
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
    <div className={styles.hud} data-testid="hud">
      <div className={styles.top}>
        <RoommatePanel />
        <ClockPill />
        <div className={styles.topRight}>
          <div className={styles.topRightRow}>
            <span className={cx(styles.pill, styles.coinChip)} data-testid="coin-chip">
              <Coins size={16} aria-hidden color="var(--c-gold)" />
              <span aria-label={`${formatCoins(balance)} coins`}>{formatCoins(balance)}</span>
            </span>
            <FlatTabs place="top" />
            <button
              type="button"
              className={cx(styles.iconButton, styles.settingsButton)}
              aria-label="Settings"
              onClick={onSettings}
              disabled={onSettings === undefined}
            >
              <Settings size={20} aria-hidden />
            </button>
          </div>
        </div>
      </div>

      <NeedsPanel />

      <RoomTitle />
      <SpeechLayer />

      <div className={styles.cards}>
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
          centreIcon={<House size={26} aria-hidden />}
          centreLabel="Actions"
          testId="radial-menu"
        />
      </div>

      <div className={styles.actions}>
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
