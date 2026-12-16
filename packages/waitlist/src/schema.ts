/** What a visitor may send to join the list. Everything else is refused. */

import { z } from 'zod';

export const WAITLIST_SOURCES = ['hero', 'early-access', 'footer'] as const;

export const WaitlistJoin = z
  .object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    source: z.enum(WAITLIST_SOURCES).default('early-access'),
  })
  .strict();

export type WaitlistJoin = z.infer<typeof WaitlistJoin>;

/** A confirmation token as it arrives in the link: 43 base64url characters. */
export const ConfirmToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
