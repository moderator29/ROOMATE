/**
 * Delete one raccoon and everything they ever had.
 *
 * "Start again" in the Den promises, in its own words, to delete this
 * raccoon, their coins and everything they own. It used to clear the profile
 * and nothing else, and a save is four files rather than one: the profile,
 * the jar, the things on the shelf and the week of finished days.
 *
 * What a player got instead was a new raccoon haunted by the last one — the
 * dead player's whole Trail, their coins still in the Stash, their goals
 * still being saved for, their papers still on file. Worse than untidy: the
 * day is taken from the latest of the clock, the finished days and the
 * newest ledger entry, so a new raccoon inherited the old one's calendar and
 * opened life on day two hundred and one. Then the Jar, finding a ledger
 * that said 799 and a purse that said 250, wrote a correcting line onto a
 * stranger's history to make the books add up.
 *
 * So the wipe is one call, in one place, and every store that persists
 * anything is named here. A store added later that forgets to join this list
 * is the same bug again, which is why `wipe.test.ts` reads the save keys off
 * every module in the client and fails when one of them is not cleared.
 *
 * The order matters. The profile goes first: the jar follows the profile's
 * handle, so clearing it there means the jar's own reset recomputes the
 * handle from a profile that has already been emptied.
 */

import { useActivity } from './activity.ts';
import { useBadges } from './badges.ts';
import { useCloudSave } from './cloudSave.ts';
import { useDayRecap } from './dayRecap.ts';
import { useDeal } from './deal.ts';
import { useDiscoveries } from './discoveries.ts';
import { useFlatLog } from './flatLog.ts';
import { useFlatSave } from './flatSave.ts';
import { useJar } from './jar.ts';
import { useFlight } from './flight.ts';
import { useMend } from './mend.ts';
import { useOutfits } from './outfits.ts';
import { useGarage } from './garage.ts';
import { useHelp } from './help.ts';
import { useStay } from './stay.ts';
import { usePhone } from './phone.ts';
import { usePhoneBook } from './phoneBook.ts';
import { useNosy } from './nosy.ts';
import { useProfile } from './profile.ts';
import { useQuestsDone } from './questsDone.ts';
import { useStorySave } from './storySave.ts';
import { useThings } from './things.ts';
import { useTickets } from '../world/nightlife/tickets/ticketStore.ts';
import { useDailyStreak } from './dailyStreak.ts';
import { useNotices } from './notices.ts';
import { forgetEarnings } from './earn.ts';
import { useThisLife } from './thisLife.ts';
import { useComedyView } from '../comedy/useComedyView.ts';
import { useSavedPlaces } from '../map/saved.ts';
import { useLarder } from '../screens/larder/larderStore.ts';
import { useLife } from '../screens/life/lifeStore.ts';
import { useWork } from '../screens/work/workStore.ts';

export function wipeSave(): void {
  // First of all: whatever is earned from here on is another raccoon's.
  useThisLife.getState().startOver();
  forgetEarnings();
  useProfile.getState().reset();
  useJar.getState().reset();
  useDeal.getState().reset();
  useThings.getState().reset();
  useDayRecap.getState().clear();
  usePhone.getState().reset();
  usePhoneBook.getState().reset();
  useNosy.getState().clear();
  useGarage.getState().reset();
  useTickets.getState().reset();
  useDailyStreak.getState().reset();
  useNotices.getState().reset();
  useDiscoveries.getState().reset();
  useOutfits.getState().reset();
  useStorySave.getState().reset();
  useMend.getState().reset();
  useFlight.getState().reset();
  useStay.getState().reset();
  useFlatSave.getState().reset();
  useHelp.getState().reset();
  useCloudSave.getState().reset();
  useActivity.getState().reset();
  useQuestsDone.getState().reset();
  useBadges.getState().reset();
  useFlatLog.getState().reset();
  useWork.getState().reset();
  useLife.getState().reset();
  useLarder.getState().reset();
  useComedyView.getState().reset();
  useSavedPlaces.getState().reset();
}
