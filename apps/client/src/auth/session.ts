/**
 * Who is signed in.
 *
 * Every player has an account before playing (founder, 16 December). The
 * account screens (`flow.ts`, `AccountCard.tsx`) talk to `/api/auth/*`; when
 * one of them ends in a session, it is handed here (`adopt`) and put on the
 * one Supabase client, which keeps it in this browser and refreshes it.
 *
 * Session restore is the part that is not a button. A refresh must never
 * cost a player their game, so the stored session is read back before
 * anything draws, and the store starts in `starting` so no screen can flash
 * the sign-in card at somebody who is signed in. The ten-day rule runs here
 * too: a browser that has not played for ten days is signed out on start.
 *
 * The store holds an id, an email, a username and a name to greet by. It
 * never holds a token: the client keeps those, and nothing in the game
 * reads one.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { idleTooLong } from '@roomate/sim';
import type { CharacterId, SessionAnswer } from '@roomate/shared';
import { characterIdSchema } from '@roomate/shared';
import { supabase, accountsConfigured } from '../lib/supabase.ts';
import { clearActive, markActive, readLastActive, startActivityBeat } from './activity.ts';

export type SessionStatus = 'starting' | 'guest' | 'signedIn';

export interface SignedInPlayer {
  readonly id: string;
  readonly email: string;
  /** Null until the player has chosen one: the gate then asks for it. */
  readonly username: string | null;
  /** The name to greet them by: the username, or the profile's name before one. */
  readonly displayName: string;
  /** The raccoon kept on the account from the landing page, if any. */
  readonly raccoon: CharacterId | null;
}

export interface SessionStore {
  readonly status: SessionStatus;
  readonly player: SignedInPlayer | null;
  /** True while signing out. */
  readonly leaving: boolean;
  /** Puts a session from `/api/auth/*` on the client. False if it would not take. */
  readonly adopt: (answer: SessionAnswer) => Promise<boolean>;
  /** Records the username the route just gave this player. */
  readonly setUsername: (username: string) => void;
  readonly signOut: () => Promise<void>;
}

const userSchema = z.object({
  id: z.string().min(1),
  email: z.string().optional(),
  user_metadata: z.object({ raccoon: z.unknown().optional() }).loose().optional(),
});

const profileSchema = z.object({
  display_name: z.string().nullable().optional(),
  handle: z.string().nullable().optional(),
});

/** The player's own profile row: their username and display name. */
async function readProfile(id: string): Promise<{ username: string | null; name: string }> {
  const client = supabase();
  if (client === null) return { username: null, name: '' };
  const { data, error } = await client
    .from('profiles')
    .select('display_name, handle')
    .eq('id', id)
    .maybeSingle();
  if (error !== null) return { username: null, name: '' };
  const parsed = profileSchema.safeParse(data);
  if (!parsed.success) return { username: null, name: '' };
  return { username: parsed.data.handle ?? null, name: parsed.data.display_name ?? '' };
}

function playerFrom(user: unknown, username: string | null, name: string): SignedInPlayer | null {
  const parsed = userSchema.safeParse(user);
  if (!parsed.success) return null;
  const raccoon = characterIdSchema.safeParse(parsed.data.user_metadata?.raccoon);
  return {
    id: parsed.data.id,
    email: parsed.data.email ?? '',
    username,
    displayName: username ?? name,
    raccoon: raccoon.success ? raccoon.data : null,
  };
}

export const useSession = create<SessionStore>((set, get) => ({
  status: accountsConfigured ? 'starting' : 'guest',
  player: null,
  leaving: false,

  adopt: async (answer) => {
    const client = supabase();
    if (client === null) return false;
    const { data, error } = await client.auth.setSession(answer.session);
    if (error !== null || data.user === null) return false;
    markActive();
    startActivityBeat();
    const profile =
      answer.username === null
        ? await readProfile(data.user.id)
        : { username: answer.username, name: '' };
    const player = playerFrom(data.user, profile.username, profile.name);
    if (player === null) return false;
    set({
      status: 'signedIn',
      player: answer.raccoon === null ? player : { ...player, raccoon: answer.raccoon },
    });
    return true;
  },

  setUsername: (username) => {
    const player = get().player;
    if (player === null) return;
    set({ player: { ...player, username, displayName: username } });
  },

  signOut: async () => {
    const client = supabase();
    if (client === null) return;
    set({ leaving: true });
    await client.auth.signOut();
    clearActive();
    set({ leaving: false, status: 'guest', player: null });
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

  void (async () => {
    /* The ten-day rule, before the stored session is trusted. */
    const last = readLastActive();
    if (last !== null && idleTooLong(last, Date.now())) {
      await client.auth.signOut({ scope: 'local' });
      clearActive();
    }

    client.auth.onAuthStateChange((event, session) => {
      if (session === null) {
        if (event === 'SIGNED_OUT') clearActive();
        useSession.setState({ status: 'guest', player: null });
        return;
      }
      const known = useSession.getState().player;
      if (known !== null && known.id === session.user.id) return;
      /* A session that arrived some other way: read who it is, then say so. */
      void readProfile(session.user.id).then((profile) => {
        const player = playerFrom(session.user, profile.username, profile.name);
        if (player !== null) useSession.setState({ status: 'signedIn', player });
      });
    });

    const { data, error } = await client.auth.getSession();
    if (error !== null || data.session === null) {
      if (useSession.getState().status === 'starting') {
        useSession.setState({ status: 'guest', player: null });
      }
      return;
    }
    markActive();
    startActivityBeat();
    const profile = await readProfile(data.session.user.id);
    useSession.setState({
      status: 'signedIn',
      player: playerFrom(data.session.user, profile.username, profile.name),
    });
  })();
}

/**
 * The player's current access token, for the two username actions. Read
 * from the client at the moment of the call, so a refreshed token is used.
 */
export async function accessToken(): Promise<string | undefined> {
  const client = supabase();
  if (client === null) return undefined;
  const { data } = await client.auth.getSession();
  return data.session?.access_token;
}

/**
 * Whether an address is worth sending.
 *
 * Deliberately shallow: the only authority on whether an address exists is
 * the email that arrives at it, and a stricter pattern refuses real
 * addresses. This catches the typo before a player waits on a round trip.
 */
export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}
