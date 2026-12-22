/**
 * What the phone's home screen lists, until the shell's own module lands.
 *
 * The contract is `docs/team/places-sheet-contract.md`: the five places,
 * their routes and the badge belong to `apps/client/src/places/`. This has
 * the same names and shapes, over today's screens, so the change to it is
 * one import path in the three files that read this one.
 */

import { useNotices } from '../../state/notices.ts';
import { unreadCount, usePhone } from '../../state/phone.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { useRouter, type Route } from '../../state/router.ts';
import {
  House,
  Map as MapIcon,
  UserRound,
  Users,
  Wallet,
  type IconComponent,
} from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { unreadTotal } from '@roomate/sim';
import { useFlatThread } from './useFlatThread.ts';

export type PlaceId = 'flat' | 'me' | 'city' | 'wallet' | 'mates';

export interface PlaceDef {
  readonly id: PlaceId;
  readonly word: string;
  readonly icon: IconComponent;
  readonly route: Route;
}

/** The five, in order. */
export const PLACES: readonly PlaceDef[] = [
  { id: 'flat', word: t('phone.place.flat'), icon: House, route: 'home' },
  { id: 'me', word: t('phone.place.me'), icon: UserRound, route: 'den' },
  { id: 'city', word: t('phone.place.city'), icon: MapIcon, route: 'map' },
  { id: 'wallet', word: t('phone.place.wallet'), icon: Wallet, route: 'jar' },
  { id: 'mates', word: t('phone.place.mates'), icon: Users, route: 'friends' },
];

/** Open the phone. With `at`, go straight to that place. */
export function openPlaces(at?: PlaceId): void {
  const place = PLACES.find((one) => one.id === at);
  if (place === undefined) usePhone.getState().show();
  else useRouter.getState().go(place.route);
}

/** Unread messages plus unseen notices: the number on the phone key. */
export function usePlacesBadge(): number {
  const seen = usePhone((s) => s.read);
  const thread = useFlatThread();
  const chats = usePhoneBook((s) => unreadTotal(s.book));
  const notices = useNotices((s) => s.unseen);
  const news = unreadCount(
    thread.map((message) => message.id),
    seen,
  );
  return news + chats + notices;
}
