/**
 * Who is signed in, and the four things a player can do about it.
 *
 * Sign up, sign in, sign out, forgotten password — and the fifth that is not
 * a button: session restore. A refresh must never cost a player their game,
 * so the stored session is read back before anything draws, and the store
 * starts in `starting` rather than `guest` so no screen can flash "playing
 * as a guest" at somebody who is signed in.
 *
 * The store holds an email, an id and a display name. It never holds a
 * token: the client keeps those, refreshes them, and nothing in the game
 * reads one.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { supabase, accountsConfigured } from '../lib/supabase.ts';
import { authRefusal, unconfiguredRefusal, type Refusal } from '../lib/messages.ts';

/**
 * `starting` is the moment before the stored session has been read.
 * `recovering` is a player who followed a password reset link and owes us a
 * new password before anything else happens.
 */
export type SessionStatus = 'starting' | 'guest' | 'signedIn' | 'recovering';

/** What the account screens are waiting for, when they are waiting. */
export type AccountBusy = 'none' | 'signin' | 'signup' | 'reset' | 'signout' | 'password';

export interface SignedInPlayer {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
}

export interface SessionStore {
  readonly status: SessionStatus;
  readonly player: SignedInPlayer | null;
  readonly busy: AccountBusy;
  /** The last refusal, or null. Cleared by the next attempt. */
  readonly refusal: Refusal | null;
  /** True once a reset link has gone out, so the card can say so. */
  readonly resetSent: boolean;
  /** True when sign-up succeeded but the address needs confirming first. */
  readonly awaitingConfirm: boolean;
  readonly signIn: (email: string, password: string) => Promise<boolean>;
  readonly signUp: (email: string, password: string, displayName: string) => Promise<boolean>;
  readonly signOut: () => Promise<void>;
  readonly sendReset: (email: string) => Promise<boolean>;
  /** Finishes a password reset: the new password for a recovering session. */
  readonly setPassword: (password: string) => Promise<boolean>;
  readonly clearRefusal: () => void;
}

const userSchema = z.object({
  id: z.string().min(1),
  email: z.string().optional(),
  user_metadata: z.object({ display_name: z.string().optional() }).optional(),
});

/** The name a player asked for at sign-up, if they asked for one. */
function askedName(user: unknown): string {
  const parsed = userSchema.safeParse(user);
  return parsed.success ? (parsed.data.user_metadata?.display_name ?? '') : '';
}

/** The name a new player is given until they choose one in the creator. */
const NAME_MAX = 14;

/**
 * What the sign-up trigger writes on a profile before anybody has typed a
 * name: `handle_new_user` in the database. A player who typed one at sign-up
 * gets it put on the row the first time they sign in, because a project that
 * asks for the address to be confirmed hands back no session to write it
 * with. Anything else on the row is the player's own and is never touched.
 */
const UNNAMED = 'New Roommate';

function playerFrom(user: unknown, displayName: string): SignedInPlayer | null {
  const parsed = userSchema.safeParse(user);
  if (!parsed.success) return null;
  return { id: parsed.data.id, email: parsed.data.email ?? '', displayName };
}

/**
 * The name on this player's own profile row, so the account panel can greet
 * them by it.
 *
 * The id is passed in and the query filters on it. Every signed-in player
 * may read every profile — that is what makes a friends list possible — so
 * an unfiltered `maybeSingle` asks for one row out of all of them and fails
 * the moment a second player exists. A failure costs the greeting and
 * nothing else: the row is written by the trigger on sign-up either way.
 */
async function readDisplayName(profileId: string): Promise<string> {
  const client = supabase();
  if (client === null) return '';
  const { data, error } = await client
    .from('profiles')
    .select('display_name')
    .eq('id', profileId)
    .maybeSingle();
  if (error !== null) return '';
  const parsed = z.object({ display_name: z.string() }).safeParse(data);
  return parsed.success ? parsed.data.display_name : '';
}

/**
 * The name to greet this player by, putting the one they asked for on the
 * profile row if it is still carrying the trigger's placeholder.
 */
async function settleDisplayName(profileId: string, asked: string): Promise<string> {
  const stored = await readDisplayName(profileId);
  if (asked === '' || (stored !== '' && stored !== UNNAMED)) return stored;
  const client = supabase();
  if (client === null) return stored;
  const name = asked.slice(0, NAME_MAX);
  const { error } = await client
    .from('profiles')
    .update({ display_name: name })
    .eq('id', profileId);
  return error === null ? name : stored;
}

export const useSession = create<SessionStore>((set, get) => ({
  status: accountsConfigured ? 'starting' : 'guest',
  player: null,
  busy: 'none',
  refusal: null,
  resetSent: false,
  awaitingConfirm: false,

  signIn: async (email, password) => {
    const client = supabase();
    if (client === null) {
      set({ refusal: unconfiguredRefusal() });
      return false;
    }
    set({ busy: 'signin', refusal: null });
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error !== null) {
      set({ busy: 'none', refusal: authRefusal(error) });
      return false;
    }
    const name = await settleDisplayName(data.user.id, askedName(data.user));
    set({
      busy: 'none',
      status: 'signedIn',
      player: playerFrom(data.user, name),
      awaitingConfirm: false,
    });
    return true;
  },

  signUp: async (email, password, displayName) => {
    const client = supabase();
    if (client === null) {
      set({ refusal: unconfiguredRefusal() });
      return false;
    }
    set({ busy: 'signup', refusal: null });
    const name = displayName.trim().slice(0, NAME_MAX);
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: name } },
    });
    if (error !== null) {
      set({ busy: 'none', refusal: authRefusal(error) });
      return false;
    }
    /*
     * No session back means the project asks for the address to be confirmed
     * first. The account and its 500 Coin exist either way — the wallet, the
     * ledger line and the welcome note are written by the trigger inside the
     * same transaction as the profile row — so the card says to confirm and
     * come back, rather than pretending nothing happened.
     */
    if (data.session === null) {
      set({ busy: 'none', awaitingConfirm: true });
      return true;
    }
    if (name !== '') {
      await client.from('profiles').update({ display_name: name }).eq('id', data.session.user.id);
    }
    set({
      busy: 'none',
      status: 'signedIn',
      player: playerFrom(data.session.user, name),
      awaitingConfirm: false,
    });
    return true;
  },

  signOut: async () => {
    const client = supabase();
    if (client === null) return;
    set({ busy: 'signout', refusal: null });
    await client.auth.signOut();
    set({ busy: 'none', status: 'guest', player: null, resetSent: false });
  },

  sendReset: async (email) => {
    const client = supabase();
    if (client === null) {
      set({ refusal: unconfiguredRefusal() });
      return false;
    }
    set({ busy: 'reset', refusal: null, resetSent: false });
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    if (error !== null) {
      set({ busy: 'none', refusal: authRefusal(error) });
      return false;
    }
    set({ busy: 'none', resetSent: true });
    return true;
  },

  setPassword: async (password) => {
    const client = supabase();
    if (client === null) {
      set({ refusal: unconfiguredRefusal() });
      return false;
    }
    set({ busy: 'password', refusal: null });
    const { data, error } = await client.auth.updateUser({ password });
    if (error !== null) {
      set({ busy: 'none', refusal: authRefusal(error) });
      return false;
    }
    const name = await readDisplayName(data.user.id);
    set({
      busy: 'none',
      status: 'signedIn',
      player: playerFrom(data.user, name),
      resetSent: false,
    });
    return true;
  },

  clearRefusal: () => {
    if (get().refusal === null) return;
    set({ refusal: null });
  },
}));

let started = false;

/**
 * Read the stored session and keep the store in step with it.
 *
 * Called once, as early as a screen can call it. Safe to call again: the
 * second call does nothing, so a screen may ask on mount without knowing
 * whether another one got there first.
 */
export function startSession(): void {
  if (started) return;
  started = true;
  const client = supabase();
  if (client === null) {
    useSession.setState({ status: 'guest' });
    return;
  }

  client.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') {
      useSession.setState({ status: 'recovering', busy: 'none' });
      return;
    }
    if (session === null) {
      useSession.setState({ status: 'guest', player: null });
      return;
    }
    if (useSession.getState().status === 'recovering') return;
    const known = useSession.getState().player;
    useSession.setState({
      status: 'signedIn',
      player: playerFrom(session.user, known?.displayName ?? ''),
    });
  });

  void (async () => {
    const { data, error } = await client.auth.getSession();
    if (error !== null || data.session === null) {
      if (useSession.getState().status === 'starting') {
        useSession.setState({ status: 'guest', player: null });
      }
      return;
    }
    if (useSession.getState().status === 'recovering') return;
    const name = await readDisplayName(data.session.user.id);
    useSession.setState({ status: 'signedIn', player: playerFrom(data.session.user, name) });
  })();
}

/**
 * Whether an address is worth sending.
 *
 * Deliberately shallow: the only authority on whether an address exists is
 * the email that arrives at it, and a stricter pattern refuses real
 * addresses. This catches the typo — a missing @, a missing dot — before a
 * player waits on a round trip for it.
 */
export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/** The one password rule, kept here so both forms refuse the same thing. */
export const PASSWORD_MIN = 8;
