/**
 * The phone.
 *
 * The founder's brief of 8 December: *"The phone is a major navigation
 * centre, not a button"*, and the rule that goes with it — **do not create
 * attractive app icons that open incomplete or unrelated placeholder
 * screens.** So this ships with eight apps and every one of them opens
 * something that already works: two that live on the phone (Messages and
 * the Wallet) and six that hand over to screens the game has had for weeks.
 * There is no grid of stubs behind a nice icon, and there is no app whose
 * screen is "coming soon", because there is no such screen in this product.
 *
 * It replaces the unlabelled grid button that was the only way into seven
 * destinations on a phone, so nothing has been added to the HUD: one key
 * where one key was, and a great deal more behind it.
 *
 * Landscape first, as CLAUDE.md §3 requires: it is a side sheet, never a
 * bottom one, it is 390px tall at the main playing size and every row in it
 * clears 44px.
 */

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Backpack,
  CalendarDays,
  Car,
  Coins,
  Hammer,
  Map as MapIcon,
  MessageSquare,
  Store,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { formatCoins, t, tt } from '@roomate/content';
import { formatClock } from '@roomate/sim';
import { cx } from '../../ui/cx.ts';
import { feedback, tap } from '../../ui/index.ts';
import { useDismissable } from '../../ui/useDismissable.ts';
import { usePresence } from '../../ui/usePresence.ts';
import { useGameStore } from '../../game/store.ts';
import { useRouter, type Route } from '../../state/router.ts';
import { usePhone, unreadCount, type PhoneApp } from '../../state/phone.ts';
import { useActivityTheme } from '../../theme/contextTheme.ts';
import { useFlatThread } from './useFlatThread.ts';
import { Messages } from './Messages.tsx';
import { Wallet } from './Wallet.tsx';
import styles from './phone.module.css';

/** Must match the exit animation in the stylesheet. */
const EXIT_MS = 220;

/** An app that lives on the phone, or one that hands over to a screen. */
interface AppDef {
  readonly id: string;
  readonly label: string;
  readonly icon: React.JSX.Element;
  readonly group: 'social' | 'money' | 'out' | 'you';
  /** Where it goes: a screen of the phone's own, or a route of the game's. */
  readonly target: { readonly app: PhoneApp } | { readonly route: Route };
}

const ICON = { size: 22, strokeWidth: 2.4 } as const;

const APPS: readonly AppDef[] = [
  {
    id: 'messages',
    label: t('phone.app.messages'),
    icon: <MessageSquare {...ICON} aria-hidden />,
    group: 'social',
    target: { app: 'messages' },
  },
  {
    id: 'friends',
    label: t('phone.app.friends'),
    icon: <Users {...ICON} aria-hidden />,
    group: 'social',
    target: { route: 'friends' },
  },
  {
    id: 'wallet',
    label: t('phone.app.wallet'),
    icon: <Coins {...ICON} aria-hidden />,
    group: 'money',
    target: { app: 'wallet' },
  },
  {
    id: 'work',
    label: t('phone.app.work'),
    icon: <Hammer {...ICON} aria-hidden />,
    group: 'money',
    target: { route: 'work' },
  },
  {
    id: 'shop',
    label: t('phone.app.shop'),
    icon: <Store {...ICON} aria-hidden />,
    group: 'out',
    target: { route: 'shop' },
  },
  {
    id: 'yard',
    label: tt('yard.title'),
    icon: <Car {...ICON} aria-hidden />,
    group: 'out',
    target: { route: 'forecourt' },
  },
  {
    id: 'map',
    label: t('phone.app.map'),
    icon: <MapIcon {...ICON} aria-hidden />,
    group: 'out',
    target: { route: 'map' },
  },
  {
    id: 'bag',
    label: t('phone.app.bag'),
    icon: <Backpack {...ICON} aria-hidden />,
    group: 'you',
    target: { route: 'inventory' },
  },
  {
    id: 'ranks',
    label: t('tab.leaderboard'),
    icon: <Trophy {...ICON} aria-hidden />,
    group: 'you',
    target: { route: 'leaderboard' },
  },
  {
    id: 'events',
    label: t('phone.app.events'),
    icon: <CalendarDays {...ICON} aria-hidden />,
    group: 'you',
    target: { route: 'events' },
  },
];

const GROUP_LABEL = {
  social: t('phone.group.social'),
  money: t('phone.group.money'),
  out: t('phone.group.out'),
  you: t('phone.group.you'),
} as const;

const GROUPS = ['social', 'money', 'out', 'you'] as const;

export function Phone(): React.JSX.Element | null {
  const open = usePhone((s) => s.open);
  const app = usePhone((s) => s.app);
  const seen = usePhone((s) => s.read);
  const goTo = usePhone((s) => s.goTo);
  const hide = usePhone((s) => s.hide);
  const markRead = usePhone((s) => s.markRead);
  const go = useRouter((s) => s.go);
  const clock = useGameStore((s) => s.clock);
  const balance = useGameStore((s) => s.household.balance);
  const thread = useFlatThread();
  /* The phone's own OS look, while it is out. */
  useActivityTheme('phone', open);
  const panel = useDismissable(open, hide);
  const { mounted, state } = usePresence(open, EXIT_MS);

  /* Opening the thread is reading it. Done here rather than in the list so
     the mark happens once per visit, not once per render of a bubble. */
  useEffect(() => {
    if (!open || app !== 'messages') return;
    markRead(thread.map((message) => message.id));
  }, [open, app, thread, markRead]);

  if (!mounted) return null;
  const leaving = state === 'leaving';
  const unread = unreadCount(
    thread.map((message) => message.id),
    seen,
  );

  const leave = (route: Route): void => {
    tap();
    hide();
    go(route);
  };

  const title = app === 'home' ? t('phone.home') : t(`phone.app.${app}`);

  return createPortal(
    <>
      <div
        className={cx(styles.scrim, leaving && styles.scrimOut)}
        onClick={hide}
        aria-hidden="true"
      />
      <div
        className={cx(styles.phone, leaving && styles.leaving)}
        role="dialog"
        aria-modal="true"
        aria-label={t('phone.open')}
        inert={leaving}
        tabIndex={-1}
        ref={panel}
        data-testid="phone"
      >
        <div className={styles.status}>
          <span className={styles.clock}>{formatClock(clock)}</span>
          <span className={styles.statusCoins}>
            <Coins size={14} strokeWidth={2.6} aria-hidden />
            {formatCoins(balance)}
          </span>
        </div>

        <header className={styles.bar}>
          {app === 'home' ? (
            <span className={styles.heading}>{title}</span>
          ) : (
            <button
              type="button"
              className={styles.back}
              onClick={() => {
                feedback('close');
                goTo('home');
              }}
              data-testid="phone-back"
            >
              <ArrowLeft size={18} strokeWidth={2.6} aria-hidden />
              <span className={styles.heading}>{title}</span>
            </button>
          )}
          <button
            type="button"
            className={styles.close}
            onClick={() => {
              feedback('none');
              hide();
            }}
            aria-label={t('phone.close')}
            data-testid="phone-close"
          >
            <X size={18} strokeWidth={2.6} aria-hidden />
          </button>
        </header>

        <div className={styles.screen}>
          {app === 'home' ? (
            <div className={styles.apps} data-testid="phone-apps">
              {GROUPS.map((group) => (
                <section key={group} className={styles.group}>
                  <h3 className={styles.groupName}>{GROUP_LABEL[group]}</h3>
                  <div className={styles.tiles}>
                    {APPS.filter((item) => item.group === group).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={styles.tile}
                        data-testid={`phone-app-${item.id}`}
                        onClick={() => {
                          if ('route' in item.target) {
                            leave(item.target.route);
                            return;
                          }
                          tap();
                          goTo(item.target.app);
                        }}
                      >
                        <span className={styles.tileIcon}>{item.icon}</span>
                        <span className={styles.tileLabel}>{item.label}</span>
                        {item.id === 'messages' && unread > 0 ? (
                          <span
                            className={styles.badge}
                            data-testid="phone-unread"
                            aria-label={t('phone.unread', { count: unread })}
                          >
                            {unread}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : null}

          {app === 'messages' ? <Messages thread={thread} /> : null}
          {app === 'wallet' ? (
            <Wallet
              onOpenJar={() => {
                leave('jar');
              }}
            />
          ) : null}
        </div>
      </div>
    </>,
    document.body,
  );
}
