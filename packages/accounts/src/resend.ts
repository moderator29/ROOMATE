/**
 * Sends mail through Resend's HTTP API (`POST https://api.resend.com/emails`).
 *
 * The key is handed in by `vercel.ts`, read from `RESEND_API_KEY`. It goes in
 * one header and nowhere else: never logged, never in an error message.
 * A failed send throws a plain error that names the status only.
 */

import type { Mailer, OutgoingEmail } from './ports.js';

export type Fetch = (input: string, init: RequestInit) => Promise<Response>;

export const RESEND_ENDPOINT = 'https://api.resend.com/emails';

/** Who every email is from. The domain is verified in Resend by the founder. */
export const MAIL_FROM = 'ROOMATE <hello@getroomate.app>';

const SEND_TIMEOUT_MS = 6_000;

export function resendMailer(fetcher: Fetch, apiKey: string, from: string = MAIL_FROM): Mailer {
  return {
    async send(email: OutgoingEmail): Promise<void> {
      const response = await fetcher(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${apiKey}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [email.to],
          subject: email.subject,
          html: email.html,
          text: email.text,
        }),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`mail send failed: ${String(response.status)}`);
    },
  };
}
