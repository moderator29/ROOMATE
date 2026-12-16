/**
 * The account card's steps, and what moves a player between them.
 *
 *   welcome -> signup -> code -> username -> done
 *   welcome -> signin -> (username, if they never chose one) -> done
 *   signin  -> forgot -> code -> newpass -> done
 *
 * The password typed at sign-up is held here, in memory only, until the
 * code is checked: the account is made at that moment, never before, so an
 * address nobody proved is never an account. It is dropped as soon as it
 * has been used, and never stored.
 */

import { create } from 'zustand';
import { t } from '@roomate/content';
import {
  claimAnswer,
  codeSentAnswer,
  resetGrantAnswer,
  sessionAnswer,
  type SessionAnswer,
} from '@roomate/shared';
import type { Refusal } from '../lib/messages.ts';
import { callAccounts } from './api.ts';
import { clearPendingRaccoon, pendingRaccoon } from './pendingRaccoon.ts';
import { accessToken, useSession } from './session.ts';

export type FlowStep =
  'welcome' | 'signup' | 'code' | 'username' | 'signin' | 'forgot' | 'newpass' | 'done';

export type FlowBusy = 'none' | 'send' | 'verify' | 'claim' | 'signin' | 'save';

export interface FlowStore {
  readonly step: FlowStep;
  /** What the code screen is for. */
  readonly purpose: 'signup' | 'reset';
  readonly email: string;
  readonly identifier: string;
  /** When a new code may be asked for, in ms since the epoch. */
  readonly resendAt: number;
  readonly busy: FlowBusy;
  readonly refusal: Refusal | null;
  /** A good-news line under the form ("New code sent"). */
  readonly notice: string | null;
  /** Names offered when a claim lost a race. */
  readonly offered: readonly string[];
  /** Bumped when the code boxes should clear (a wrong or dead code). */
  readonly codeRound: number;
  readonly go: (step: FlowStep) => void;
  readonly startSignup: (email: string, password: string) => Promise<void>;
  readonly resend: () => Promise<void>;
  readonly verifyCode: (code: string) => Promise<void>;
  readonly claim: (username: string) => Promise<void>;
  readonly signIn: (identifier: string, password: string) => Promise<void>;
  readonly startReset: (identifier: string) => Promise<void>;
  readonly finishReset: (password: string) => Promise<void>;
  /** Back to the first screen, everything forgotten. */
  readonly restart: (step: FlowStep) => void;
}

/** Held outside the store so no devtool or snapshot of state ever shows it. */
let heldPassword = '';
let heldGrant = '';

const now = (): number => Date.now();

export const useFlow = create<FlowStore>((set, get) => {
  /** A session from the route: onto the client, then on to the next step. */
  async function arrive(answer: SessionAnswer): Promise<boolean> {
    const adopted = await useSession.getState().adopt(answer);
    if (!adopted) {
      set({ busy: 'none', refusal: { message: t('account.error.generic'), retryable: true } });
      return false;
    }
    set({ busy: 'none', step: answer.username === null ? 'username' : 'done' });
    return true;
  }

  return {
    step: 'welcome',
    purpose: 'signup',
    email: '',
    identifier: '',
    resendAt: 0,
    busy: 'none',
    refusal: null,
    notice: null,
    offered: [],
    codeRound: 0,

    go: (step) => {
      set({ step, refusal: null, notice: null });
    },

    restart: (step) => {
      heldPassword = '';
      heldGrant = '';
      set({
        step,
        purpose: 'signup',
        email: '',
        identifier: '',
        resendAt: 0,
        busy: 'none',
        refusal: null,
        notice: null,
        offered: [],
      });
    },

    startSignup: async (email, password) => {
      set({ busy: 'send', refusal: null, notice: null });
      const result = await callAccounts('signup-start', { email: email.trim() }, codeSentAnswer);
      if (!result.ok) {
        set({ busy: 'none', refusal: result.refusal });
        return;
      }
      heldPassword = password;
      set({
        busy: 'none',
        step: 'code',
        purpose: 'signup',
        email: email.trim().toLowerCase(),
        resendAt: now() + result.data.resendAfterS * 1000,
        codeRound: get().codeRound + 1,
      });
    },

    resend: async () => {
      const { purpose, email, identifier } = get();
      set({ busy: 'send', refusal: null, notice: null });
      const result =
        purpose === 'signup'
          ? await callAccounts('signup-start', { email }, codeSentAnswer)
          : await callAccounts('reset-start', { identifier }, codeSentAnswer);
      if (!result.ok) {
        const wait = result.error.retryAfterS;
        set({
          busy: 'none',
          refusal: result.refusal,
          ...(wait === undefined ? {} : { resendAt: now() + wait * 1000 }),
        });
        return;
      }
      set({
        busy: 'none',
        notice: t('account.code.sent'),
        resendAt: now() + result.data.resendAfterS * 1000,
        codeRound: get().codeRound + 1,
      });
    },

    verifyCode: async (code) => {
      const { purpose, email, identifier } = get();
      set({ busy: 'verify', refusal: null, notice: null });
      if (purpose === 'signup') {
        const raccoon = pendingRaccoon();
        const result = await callAccounts(
          'signup-verify',
          { email, code, password: heldPassword, ...(raccoon === null ? {} : { raccoon }) },
          sessionAnswer,
        );
        if (!result.ok) {
          // The auth server would not take that password: the code is still
          // good, so back to the password box and pick another.
          const weak = result.error.error === 'weakPassword';
          set({
            busy: 'none',
            refusal: result.refusal,
            codeRound: get().codeRound + 1,
            ...(weak ? { step: 'signup' as const } : {}),
          });
          return;
        }
        heldPassword = '';
        clearPendingRaccoon();
        await arrive(result.data);
        return;
      }
      const result = await callAccounts('reset-verify', { identifier, code }, resetGrantAnswer);
      if (!result.ok) {
        set({ busy: 'none', refusal: result.refusal, codeRound: get().codeRound + 1 });
        return;
      }
      heldGrant = result.data.grant;
      set({ busy: 'none', step: 'newpass' });
    },

    claim: async (username) => {
      set({ busy: 'claim', refusal: null, offered: [] });
      const token = await accessToken();
      if (token === undefined) {
        set({ busy: 'none', refusal: { message: t('account.error.signedOut'), retryable: false } });
        return;
      }
      const result = await callAccounts('username-claim', { username }, claimAnswer, token);
      if (!result.ok) {
        set({
          busy: 'none',
          refusal: result.refusal,
          offered: result.error.suggestions ?? [],
        });
        return;
      }
      useSession.getState().setUsername(result.data.username);
      set({ busy: 'none', step: 'done' });
    },

    signIn: async (identifier, password) => {
      set({ busy: 'signin', refusal: null, notice: null });
      const result = await callAccounts(
        'login',
        { identifier: identifier.trim(), password },
        sessionAnswer,
      );
      if (!result.ok) {
        set({ busy: 'none', refusal: result.refusal });
        return;
      }
      await arrive(result.data);
    },

    startReset: async (identifier) => {
      set({ busy: 'send', refusal: null, notice: null });
      const trimmed = identifier.trim();
      const result = await callAccounts('reset-start', { identifier: trimmed }, codeSentAnswer);
      if (!result.ok) {
        set({ busy: 'none', refusal: result.refusal });
        return;
      }
      set({
        busy: 'none',
        step: 'code',
        purpose: 'reset',
        identifier: trimmed,
        resendAt: now() + result.data.resendAfterS * 1000,
        codeRound: get().codeRound + 1,
      });
    },

    finishReset: async (password) => {
      const { identifier } = get();
      set({ busy: 'save', refusal: null });
      const result = await callAccounts(
        'reset-finish',
        { identifier, grant: heldGrant, password },
        sessionAnswer,
      );
      if (!result.ok) {
        const dead = result.error.error === 'expired';
        set({
          busy: 'none',
          refusal: result.refusal,
          ...(dead ? { step: 'forgot' as const } : {}),
        });
        return;
      }
      heldGrant = '';
      await arrive(result.data);
    },
  };
});
