import { describe, expect, it, vi } from 'vitest';
import { alreadyRegisteredEmail, codeEmail } from './email.js';
import { MAIL_FROM, RESEND_ENDPOINT, resendMailer } from './resend.js';

/** A request body the tests sent, as text. */
function bodyText(init: RequestInit | undefined): string {
  return typeof init?.body === 'string' ? init.body : '';
}

describe('the code email', () => {
  const mail = codeEmail('pebble@example.com', '0427', 'signup', 10);

  it('puts the code in the subject, big in the HTML and in the plain text', () => {
    expect(mail.subject).toBe('0427 is your ROOMATE code');
    expect(mail.html).toContain('>0427</div>');
    expect(mail.html).toMatch(/font-size:44px/);
    expect(mail.text).toContain('Your code: 0427');
    expect(mail.text).toContain('10 minutes');
  });

  it('has no images, no links and nothing that could track', () => {
    for (const body of [mail.html, alreadyRegisteredEmail('a@b.co').html]) {
      expect(body).not.toMatch(/<img|<a\s|https?:\/\/|<script|url\(/i);
    }
  });

  it('a reset email says reset, and the taken-address note carries no code', () => {
    expect(codeEmail('a@b.co', '1111', 'reset', 10).subject).toMatch(/reset code/);
    const note = alreadyRegisteredEmail('a@b.co');
    expect(note.text).not.toMatch(/\d{4}/);
    expect(note.subject).toBe('You already have a ROOMATE account');
  });

  it('escapes what it prints', () => {
    expect(codeEmail('a@b.co', '<b>', 'signup', 10).html).not.toContain('<b>');
  });
});

describe('the Resend sender', () => {
  it('posts one email from ROOMATE with the key in the header only', async () => {
    const fetcher = vi.fn((_input: string, _init: RequestInit) =>
      Promise.resolve(new Response('{"id":"x"}', { status: 200 })),
    );
    await resendMailer(fetcher, 'key-under-test').send(codeEmail('a@b.co', '1234', 'signup', 10));
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe(RESEND_ENDPOINT);
    expect(init?.method).toBe('POST');
    const headers = new Headers(init?.headers);
    expect(headers.get('authorization')).toBe('Bearer key-under-test');
    const body = JSON.parse(bodyText(init)) as Record<string, unknown>;
    expect(body['from']).toBe(MAIL_FROM);
    expect(MAIL_FROM).toBe('ROOMATE <hello@getroomate.app>');
    expect(body['to']).toEqual(['a@b.co']);
    expect(typeof body['html']).toBe('string');
    expect(typeof body['text']).toBe('string');
    expect(bodyText(init)).not.toContain('key-under-test');
  });

  it('a refused send throws a message with the status and never the key', async () => {
    const fetcher = (): Promise<Response> => Promise.resolve(new Response('no', { status: 403 }));
    const sending = resendMailer(fetcher, 'key-under-test').send(
      codeEmail('a@b.co', '1234', 'signup', 10),
    );
    await expect(sending).rejects.toThrow('mail send failed: 403');
    await sending.catch((e: unknown) => {
      expect(String(e)).not.toContain('key-under-test');
    });
  });
});
