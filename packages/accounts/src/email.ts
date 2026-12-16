/**
 * The three emails the route sends, as HTML and as plain text.
 *
 * Built for every mail client, which means tables and inline styles, a
 * system font stack and no images: nothing to block, nothing to track. No
 * pixel, no tracked links, no link at all in a code email (a code is typed,
 * never clicked, which is also what makes these hard to phish with).
 *
 * The code is the one big thing on the page, centred, in the game's gold on
 * its charcoal, spaced so it reads at a glance and copies cleanly.
 */

import type { OutgoingEmail } from './ports.js';

/** The game's interface colours (`apps/client/src/styles/tokens.css`). */
const C = {
  page: '#0d0e10',
  card: '#15161a',
  well: '#1f2125',
  line: '#2b2d32',
  text: '#f2f0eb',
  soft: '#b2b4ba',
  gold: '#f5b427',
} as const;

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export type CodeEmailKind = 'signup' | 'reset';

interface Letter {
  readonly subject: string;
  readonly preheader: string;
  readonly heading: string;
  readonly lines: readonly string[];
  readonly code: string | null;
  readonly footer: string;
}

function escape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function html(letter: Letter): string {
  const code =
    letter.code === null
      ? ''
      : `<tr><td align="center" style="padding:8px 32px 24px">
<div style="display:inline-block;padding:18px 28px;background:${C.well};border:1px solid ${C.line};border-radius:14px;font-family:${FONT};font-size:44px;line-height:52px;font-weight:700;letter-spacing:14px;color:${C.gold}">${escape(letter.code)}</div>
</td></tr>`;
  const lines = letter.lines
    .map(
      (line) =>
        `<tr><td style="padding:0 32px 12px;font-family:${FONT};font-size:16px;line-height:24px;color:${C.text}">${escape(line)}</td></tr>`,
    )
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>${escape(letter.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${C.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(letter.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page}">
<tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:${C.card};border:1px solid ${C.line};border-radius:20px">
<tr><td style="padding:28px 32px 8px;font-family:${FONT};font-size:15px;font-weight:800;letter-spacing:4px;color:${C.gold}">ROOMATE</td></tr>
<tr><td style="padding:4px 32px 16px;font-family:${FONT};font-size:24px;line-height:30px;font-weight:700;color:${C.text}">${escape(letter.heading)}</td></tr>
${letter.code === null ? lines : ''}
${code}
${letter.code === null ? '' : lines}
<tr><td style="padding:12px 32px 28px;font-family:${FONT};font-size:13px;line-height:20px;color:${C.soft};border-top:1px solid ${C.line}">${escape(letter.footer)}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function text(letter: Letter): string {
  const parts = ['ROOMATE', '', letter.heading, ''];
  if (letter.code !== null) parts.push(`Your code: ${letter.code}`, '');
  parts.push(...letter.lines, '', '--', letter.footer);
  return parts.join('\n');
}

function compose(to: string, letter: Letter): OutgoingEmail {
  return { to, subject: letter.subject, html: html(letter), text: text(letter) };
}

const FOOTER =
  'You are getting this because someone typed this address into ROOMATE. If it was not you, ignore it and nothing happens.';

/** The 4-digit code for signing up or for a new password. */
export function codeEmail(
  to: string,
  code: string,
  kind: CodeEmailKind,
  minutes: number,
): OutgoingEmail {
  const signup = kind === 'signup';
  return compose(to, {
    subject: signup ? `${code} is your ROOMATE code` : `${code} is your ROOMATE reset code`,
    preheader: signup
      ? 'Type it into the game to finish signing up.'
      : 'Type it into the game to set a new password.',
    heading: signup ? 'Your flat is nearly ready' : 'Let us get you back in',
    code,
    lines: [
      signup
        ? 'Type this code into ROOMATE to finish making your account.'
        : 'Type this code into ROOMATE, then choose a new password.',
      `It works for ${String(minutes)} minutes. Never share it: we will never ask for it.`,
    ],
    footer: FOOTER,
  });
}

/**
 * Sent instead of a code when somebody signs up with an address that
 * already has an account. The screen in front of them looks exactly the
 * same, so the page never tells a stranger whether an address is in use;
 * only the inbox's owner learns it.
 */
export function alreadyRegisteredEmail(to: string): OutgoingEmail {
  return compose(to, {
    subject: 'You already have a ROOMATE account',
    preheader: 'Sign in instead, or reset your password.',
    heading: 'You already live here',
    code: null,
    lines: [
      'Someone tried to make a new ROOMATE account with this email, but it already has one.',
      'If that was you, sign in instead. Forgot the password? Tap "Forgot password?" on the sign-in screen.',
    ],
    footer: FOOTER,
  });
}
