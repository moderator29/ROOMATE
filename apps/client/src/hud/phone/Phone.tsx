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
  Bell,
  BellOff,
  UserPlus,
  CalendarDays,
  Car,
  PiggyBank,
  Hammer,
  Map as MapIcon,
  MessageSquare,
  Store,
  Trophy,
  Users,
  X,
  Ear,
} from '../../ui/icons/index.ts';
import { formatCoins, t, tt } from '@roomate/content';
import { cx } from '../../ui/cx.ts';
import { SheetHandle, feedback, tap, vars } from '../../ui/index.ts';
import { motionMs } from '../../ui/motion.ts';
import { useDismissable } from '../../ui/useDismissable.ts';
import { usePresence } from '../../ui/usePresence.ts';
import { useGameStore } from '../../game/store.ts';
import { useRouter, type Route } from '../../state/router.ts';
import { usePhone, unreadCount, type PhoneApp } from '../../state/phone.ts';
import { useNotices } from '../../state/notices.ts';
import { Notices } from './Notices.tsx';
import { roomGroupId, usePhoneBook } from '../../state/phoneBook.ts';
import { findThread, formatClock, hasEnded, unreadTotal } from '@roomate/sim';
import { useActivityTheme } from '../../theme/contextTheme.ts';
import { useFlatThread } from './useFlatThread.ts';
import { Messages } from './Messages.tsx';
import { Nosy } from './Nosy.tsx';
import { Tonight } from './Tonight.tsx';
import { useContacts } from './useContacts.ts';
import { useCastReplies } from './useCastReplies.ts';
import { useArrivalNotice } from './useArrivalNotice.ts';
import { useKeyboardInset } from './useKeyboardInset.ts';
import { ContactAvatar, presenceLabel } from './ContactAvatar.tsx';
import msg from './messages.module.css';
import { Wallet } from './Wallet.tsx';
import styles from './phone.module.css';

/** An app that lives on the phone, or one that hands over to a screen. */
interface AppDef {
  readonly id: string;
  readonly label: string;
  readonly icon: React.JSX.Element;
  /** The app's own colour, a token: its icon tile is tinted in it. */
  readonly tint: string;
  /** Where it goes: a screen of the phone's own, or a route of the game's. */
  readonly target: { readonly app: PhoneApp } | { readonly route: Route };
}

const ICON = { size: 20, strokeWidth: 2 } as const;

const APPS: readonly AppDef[] = [
  {
    id: 'messages',
    tint: 'var(--c-jade)',
    label: t('phone.app.messages'),
    icon: <MessageSquare {...ICON} aria-hidden />,
    target: { app: 'messages' },
  },
  {
    id: 'friends',
    tint: 'var(--c-violet)',
    label: t('phone.app.friends'),
    icon: <Users {...ICON} aria-hidden />,
    target: { route: 'friends' },
  },
  {
    id: 'wallet',
    tint: 'var(--c-earned)',
    label: t('phone.app.wallet'),
    icon: <PiggyBank {...ICON} aria-hidden />,
    target: { app: 'wallet' },
  },
  {
    id: 'work',
    tint: 'var(--c-warn)',
    label: t('phone.app.work'),
    icon: <Hammer {...ICON} aria-hidden />,
    target: { route: 'work' },
  },
  {
    id: 'shop',
    tint: 'var(--c-coral)',
    label: t('phone.app.shop'),
    icon: <Store {...ICON} aria-hidden />,
    target: { route: 'shop' },
  },
  {
    id: 'yard',
    tint: 'var(--m-accent-transport)',
    label: tt('yard.title'),
    icon: <Car {...ICON} aria-hidden />,
    target: { route: 'forecourt' },
  },
  {
    id: 'map',
    tint: 'var(--m-accent-recreation)',
    label: t('phone.app.map'),
    icon: <MapIcon {...ICON} aria-hidden />,
    target: { route: 'map' },
  },
  {
    id: 'bag',
    tint: 'var(--c-accent)',
    label: t('phone.app.bag'),
    icon: <Backpack {...ICON} aria-hidden />,
    target: { route: 'inventory' },
  },
  {
    id: 'ranks',
    tint: 'var(--c-earned)',
    label: t('tab.leaderboard'),
    icon: <Trophy {...ICON} aria-hidden />,
    target: { route: 'leaderboard' },
  },
  {
    id: 'events',
    tint: 'var(--c-accent-nightlife)',
    label: t('phone.app.events'),
    icon: <CalendarDays {...ICON} aria-hidden />,
    target: { route: 'events' },
  },
  {
    id: 'nosy',
    tint: 'var(--c-violet-deep)',
    label: t('phone.app.nosy'),
    icon: <Ear {...ICON} aria-hidden />,
    target: { app: 'nosy' },
  },
  {
    id: 'notices',
    tint: 'var(--m-accent-health)',
    label: t('phone.app.notices'),
    icon: <Bell {...ICON} aria-hidden />,
    target: { app: 'notices' },
  },
];

export function Phone(): React.JSX.Element | null {
  const open = usePhone((s) => s.open);
  const app = usePhone((s) => s.app);
  const seen = usePhone((s) => s.read);
  const goTo = usePhone((s) => s.goTo);
  const hide = usePhone((s) => s.hide);
  const markRead = usePhone((s) => s.markRead);
  const chat = usePhone((s) => s.chat);
  const openChat = usePhone((s) => s.openChat);
  const book = usePhoneBook((s) => s.book);
  const setMuted = usePhoneBook((s) => s.setMuted);
  const contacts = useContacts();
  const go = useRouter((s) => s.go);
  const clock = useGameStore((s) => s.clock);
  const balance = useGameStore((s) => s.household.balance);
  const thread = useFlatThread();
  /* The phone's own OS look, while it is out. */
  useActivityTheme('phone', open);
  const panel = useDismissable(open, hide);
  const { mounted, state } = usePresence(open, motionMs('--motion-exit'));
  const inset = useKeyboardInset(open);
  useCastReplies();
  useArrivalNotice();
  /* Above the early return below: a hook after it ran only once the phone
     opened, and React threw on the first press of the phone key. */
  const unseenNotices = useNotices((s) => s.unseen);

  /* Opening the flat's news is reading it. Done here rather than in the list so
     the mark happens once per visit, not once per render of a bubble. */
  useEffect(() => {
    if (!open || app !== 'messages' || chat.kind !== 'flat') return;
    markRead(thread.map((message) => message.id));
  }, [open, app, chat.kind, thread, markRead]);

  if (!mounted) return null;
  const leaving = state === 'leaving';
  const flatUnread = unreadCount(
    thread.map((message) => message.id),
    seen,
  );
  const unread = flatUnread + unreadTotal(book);
  const inChat = app === 'messages' && chat.kind !== 'list';
  const openThread =
    app === 'messages' && chat.kind === 'thread' ? findThread(book, chat.id) : undefined;
  const openContact =
    openThread?.kind === 'direct'
      ? (contacts.find((contact) => contact.key === openThread.members[0]) ?? null)
      : null;

  const leave = (route: Route): void => {
    tap();
    hide();
    go(route);
  };

  const title =
    app === 'home'
      ? t('phone.home')
      : app === 'messages' && chat.kind === 'flat'
        ? t('phone.thread.flat')
        : app === 'messages' && chat.kind === 'new'
          ? t('phone.contacts.title')
          : app === 'messages' && chat.kind === 'invite'
            ? t('phone.invite.title')
            : app === 'messages' && chat.kind === 'group'
              ? t('phone.msgs.group')
              : t(`phone.app.${app}`);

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
        style={inset > 0 ? { bottom: `${String(inset + 8)}px` } : undefined}
        data-testid="phone"
      >
        <SheetHandle onClose={hide} />
        <div className={styles.status}>
          <span className={styles.clock}>{formatClock(clock)}</span>
          {/* The flat's Jar, never the player's own coins (those are the
              HUD's crown coin): the piggy bank and the word, every time. */}
          <span className={styles.statusCoins} data-testid="phone-status-jar">
            <PiggyBank size={14} strokeWidth={2} aria-hidden />
            {t('phone.status.jar', { amount: formatCoins(balance) })}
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
                if (inChat) openChat({ kind: 'list' });
                else goTo('home');
              }}
              aria-label={t('phone.back')}
              data-testid="phone-back"
            >
              <ArrowLeft size={18} strokeWidth={2} aria-hidden />
              {openThread === undefined ? (
                <span className={styles.heading}>{title}</span>
              ) : (
                <span className={msg.who} data-testid="phone-chat-who">
                  <ContactAvatar contact={openContact} group={openThread.kind === 'group'} />
                  <span className={msg.whoText}>
                    <span className={msg.name}>{openContact?.name ?? openThread.name}</span>
                    <span className={msg.line} data-testid="phone-chat-presence">
                      {openContact === null
                        ? hasEnded(openThread)
                          ? t('phone.group.left')
                          : openThread.members.length === 0
                            ? t('phone.group.waiting')
                            : t('phone.presence.members', { count: openThread.members.length + 1 })
                        : presenceLabel(openContact)}
                    </span>
                  </span>
                </span>
              )}
            </button>
          )}
          {openThread !== undefined &&
          roomGroupId(openThread.id) !== null &&
          !hasEnded(openThread) ? (
            <button
              type="button"
              className={styles.close}
              onClick={() => {
                feedback('open');
                openChat({ kind: 'invite', id: openThread.id });
              }}
              aria-label={t('phone.invite.title')}
              data-testid="phone-group-add"
            >
              <UserPlus size={18} strokeWidth={2} aria-hidden />
            </button>
          ) : null}
          {openThread === undefined ? null : (
            <button
              type="button"
              className={styles.close}
              onClick={() => {
                feedback('select');
                setMuted(openThread.id, !openThread.muted);
              }}
              aria-label={openThread.muted ? t('phone.thread.unmute') : t('phone.thread.mute')}
              aria-pressed={openThread.muted}
              data-testid="phone-mute"
            >
              {openThread.muted ? (
                <BellOff size={18} strokeWidth={2} aria-hidden />
              ) : (
                <Bell size={18} strokeWidth={2} aria-hidden />
              )}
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
            <X size={18} strokeWidth={2} aria-hidden />
          </button>
        </header>

        <div
          className={cx(
            styles.screen,
            (app === 'messages' || app === 'nosy') && styles.screenFlush,
          )}
        >
          {app === 'home' ? (
            <>
              <Tonight />
              <div className={styles.apps} data-testid="phone-apps">
                {APPS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.tile}
                    style={vars({ '--tint': item.tint })}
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
                    {item.id === 'notices' && unseenNotices > 0 ? (
                      <span
                        className={styles.badge}
                        data-testid="phone-notices-unseen"
                        aria-label={t('phone.notices.unseen', { count: unseenNotices })}
                      >
                        {unseenNotices}
                      </span>
                    ) : null}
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
            </>
          ) : null}

          {app === 'messages' ? (
            <Messages flat={thread} flatUnread={flatUnread} contacts={contacts} />
          ) : null}
          {app === 'nosy' ? (
            <Nosy
              onRoute={leave}
              onWallet={() => {
                goTo('wallet');
              }}
            />
          ) : null}
          {app === 'notices' ? <Notices /> : null}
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
