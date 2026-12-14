/**
 * Help, Report and the staff panel, photographed in every state a person
 * can meet, at the four playing sizes.
 *
 * The account server is played by this file: every PostgREST and auth call
 * the screens make is answered here, with rows shaped exactly as the
 * migrations return them, so the shots show real flows (a send that is
 * confirmed only by the id that came back, a refused send that keeps what
 * was typed, a staff reply that is unread) without a live database.
 *
 * It needs a client started with a Supabase address and key, any values:
 *
 *   VITE_SUPABASE_URL=http://accounts.test VITE_SUPABASE_PUBLISHABLE_KEY=e2e \
 *     pnpm --filter @roomate/client exec vite --port 5199
 *   E2E_BASE_URL=http://localhost:5199 E2E_ACCOUNTS_MOCK=http://accounts.test \
 *     pnpm exec playwright test lane6-help-admin
 *
 * Without `E2E_ACCOUNTS_MOCK` the build has no account server and these
 * screens only show their "not set up" state, so the spec skips.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page, type Route } from '@playwright/test';

const MOCK = process.env['E2E_ACCOUNTS_MOCK'] ?? '';
const OUT_HELP = 'docs/screens/help';
/** Shots are JPEG at CSS pixels, so the repository stays small (coordinator, 14 Dec). */
const SHOT = { type: 'jpeg', quality: 80, scale: 'css' } as const;
const OUT_ADMIN = 'docs/screens/admin';

const PLAYER = '7f1c2a44-1b7e-4a52-9d13-5b0f6c2e8a01';
const OTHER = '2b9e6d10-4c3a-4f8e-8a6b-0d1e2f3a4b5c';
const HOUR = 3_600_000;
const NOW = Date.parse('2026-12-14T18:40:00Z');
const at = (hoursAgo: number): string => new Date(NOW - hoursAgo * HOUR).toISOString();

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 40_000,
  level: 3,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

/** A token shaped like a JWT. Nothing checks its signature: the mock is the server. */
function fakeToken(): string {
  const part = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: PLAYER, role: 'authenticated', exp: 4_102_444_800 })}.sig`;
}

const USER = {
  id: PLAYER,
  aud: 'authenticated',
  role: 'authenticated',
  email: 'maple@example.com',
  app_metadata: { provider: 'email' },
  user_metadata: {},
  created_at: at(900),
};

const SESSION = JSON.stringify({
  access_token: fakeToken(),
  refresh_token: 'e2e-refresh',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: 4_102_444_800,
  user: USER,
});

const TICKETS = [
  {
    id: 41,
    user_id: PLAYER,
    kind: 'bug',
    summary: 'The sink keeps running after I wash up',
    detail: 'Every time I finish the dishes the tap stays on.',
    context: {
      version: 'a1b2c3d',
      device: 'phone',
      screen: '844x390',
      place: 'flat',
      lastAction: 'Wash up: sink',
    },
    status: 'waiting_on_player',
    created_at: at(26),
    updated_at: at(3),
  },
  {
    id: 38,
    user_id: PLAYER,
    kind: 'question',
    summary: 'How do I split the rent with a new roommate?',
    detail: '',
    context: {},
    status: 'resolved',
    created_at: at(80),
    updated_at: at(60),
  },
  {
    id: 44,
    user_id: OTHER,
    kind: 'behaviour',
    summary: 'Someone keeps pranking my bed every night',
    detail: 'Three nights in a row now.',
    context: {
      version: 'a1b2c3d',
      device: 'tablet',
      screen: '1180x820',
      place: 'flat',
      lastAction: '',
    },
    status: 'open',
    created_at: at(2),
    updated_at: at(2),
  },
  {
    id: 43,
    user_id: OTHER,
    kind: 'visual',
    summary: 'Hat clips through the ceiling lamp',
    detail: '',
    context: {
      version: 'a1b2c3d',
      device: 'desktop',
      screen: '1440x900',
      place: 'street',
      lastAction: '',
    },
    status: 'in_review',
    created_at: at(7),
    updated_at: at(5),
  },
];

const EVENTS = [
  {
    id: 101,
    ticket_id: 41,
    at: at(26),
    kind: 'opened',
    from_status: null,
    to_status: 'open',
    note: '',
    by_staff: false,
  },
  {
    id: 109,
    ticket_id: 41,
    at: at(3),
    kind: 'status',
    from_status: 'open',
    to_status: 'waiting_on_player',
    note: 'Thanks. Does it happen in a shared flat too?',
    by_staff: true,
  },
  {
    id: 90,
    ticket_id: 38,
    at: at(80),
    kind: 'opened',
    from_status: null,
    to_status: 'open',
    note: '',
    by_staff: false,
  },
  {
    id: 95,
    ticket_id: 38,
    at: at(60),
    kind: 'status',
    from_status: 'open',
    to_status: 'resolved',
    note: 'Open the rent card in the pause menu and pick Split.',
    by_staff: true,
  },
  {
    id: 120,
    ticket_id: 44,
    at: at(2),
    kind: 'opened',
    from_status: null,
    to_status: 'open',
    note: '',
    by_staff: false,
  },
  {
    id: 115,
    ticket_id: 43,
    at: at(7),
    kind: 'opened',
    from_status: null,
    to_status: 'open',
    note: '',
    by_staff: false,
  },
];

const PERMISSIONS = [
  'tickets.read',
  'tickets.update',
  'players.read',
  'economy.read',
  'staff.manage',
  'audit.read',
  'copilot.read',
  'copilot.manage',
] as const;

const RPC: Record<string, unknown> = {
  staff_me: { role: 'admin', can: Object.fromEntries(PERMISSIONS.map((p) => [p, true])) },
  staff_overview: {
    byStatus: { open: 6, in_review: 3, waiting_on_player: 2, resolved: 41, closed: 12 },
    byKindOpen: { bug: 3, behaviour: 2, visual: 1 },
    oldestOpenAt: at(30),
    players: 1284,
  },
  staff_find_players: [
    { id: OTHER, handle: 'wren', display_name: 'Wren', created_at: at(500), last_seen_at: at(1) },
    {
      id: PLAYER,
      handle: 'maple',
      display_name: 'Maple',
      created_at: at(900),
      last_seen_at: at(0),
    },
  ],
  staff_player_ledger: [
    { id: 9, amount_minor: -120_000, reason: 'rent', counterparty_id: null, created_at: at(20) },
    { id: 8, amount_minor: 35_000, reason: 'job', counterparty_id: null, created_at: at(28) },
    {
      id: 7,
      amount_minor: 100_000,
      reason: 'starting_balance',
      counterparty_id: null,
      created_at: at(500),
    },
  ],
  staff_economy_overview: {
    wallets: 1284,
    totalMinor: 482_150_000,
    lastDayByReason: {
      job: { count: 640, sumMinor: 22_400_000 },
      rent: { count: 210, sumMinor: -25_200_000 },
      transfer: { count: 88, sumMinor: 0 },
    },
  },
  staff_list: [
    { user_id: PLAYER, role: 'admin', handle: 'maple', display_name: 'Maple', granted_at: at(400) },
    { user_id: OTHER, role: 'support', handle: 'wren', display_name: 'Wren', granted_at: at(100) },
  ],
  staff_copilot_usage: {
    day: '2026-12-14',
    config: { modelEnabled: true, reason: 'Back on after the fix', updatedAt: at(48) },
    totals: { players: 2, questions: 18, modelQuestions: 7 },
    players: [
      {
        playerKey: 'k7f1c2a44b1e',
        questions: 14,
        modelQuestions: 6,
        fallbacks: 2,
        refusedTools: 0,
        lastAt: at(1),
      },
      {
        playerKey: 'k2b9e6d104c3',
        questions: 4,
        modelQuestions: 1,
        fallbacks: 0,
        refusedTools: 0,
        lastAt: at(4),
      },
    ],
  },
};

const AUDIT = [
  {
    id: 12,
    at: at(1),
    actor_role: 'admin',
    action: 'staff.grant',
    target_kind: 'user',
    target_id: OTHER,
    before: null,
    after: { role: 'support' },
  },
  {
    id: 11,
    at: at(3),
    actor_role: 'support',
    action: 'ticket.status',
    target_kind: 'ticket',
    target_id: '41',
    before: { status: 'open' },
    after: { status: 'waiting_on_player' },
  },
  {
    id: 10,
    at: at(48),
    actor_role: 'admin',
    action: 'copilot.switch',
    target_kind: 'copilot',
    target_id: 'settings',
    before: { enabled: true },
    after: { enabled: true, reason: 'Back on after the fix' },
  },
];

interface Options {
  /** What `submit_support_ticket` answers: an id, or a refusal. */
  readonly submit:
    { readonly id: number } | { readonly refuse: { code: string; message: string; hint?: string } };
  /** Whether the caller is staff. */
  readonly staff: boolean;
}

function json(route: Route, status: number, body: unknown): Promise<void> {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

/** Rows filtered the way PostgREST would for the filters these screens send. */
function filtered(table: string, url: URL): unknown[] {
  if (table === 'support_tickets') {
    const user = url.searchParams.get('user_id')?.replace('eq.', '');
    const statuses = url.searchParams.get('status');
    const kind = url.searchParams.get('kind')?.replace('eq.', '');
    return TICKETS.filter(
      (row) =>
        (user === undefined || row.user_id === user) &&
        (kind === undefined || row.kind === kind) &&
        (statuses === null || statuses.includes(row.status)),
    );
  }
  if (table === 'support_ticket_events') {
    const ids = url.searchParams.get('ticket_id') ?? '';
    return EVENTS.filter((row) => ids.includes(String(row.ticket_id)));
  }
  if (table === 'staff_audit_log') return AUDIT;
  if (table === 'profiles') return [{ display_name: 'Maple' }];
  return [];
}

async function playServer(page: Page, options: Options): Promise<void> {
  // Shots are of a settled screen, never a frame mid-fade.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(`${MOCK}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204 });
    if (path.startsWith('/auth/v1/user')) return json(route, 200, USER);
    if (path.startsWith('/auth/v1/')) return json(route, 200, {});
    if (path.startsWith('/rest/v1/rpc/')) {
      const name = path.slice('/rest/v1/rpc/'.length);
      if (name === 'submit_support_ticket') {
        return 'id' in options.submit
          ? json(route, 200, options.submit.id)
          : json(route, 400, { ...options.submit.refuse, details: null });
      }
      if (name === 'staff_me') return json(route, 200, options.staff ? RPC['staff_me'] : null);
      if (name in RPC) return json(route, 200, RPC[name]);
      return json(route, 200, null);
    }
    if (path.startsWith('/rest/v1/')) {
      const rows = filtered(path.slice('/rest/v1/'.length), url);
      const single = (request.headers()['accept'] ?? '').includes('vnd.pgrst.object');
      return json(route, 200, single ? (rows[0] ?? null) : rows);
    }
    return json(route, 404, {});
  });
  await page.addInitScript(
    ([profile, session]) => {
      window.localStorage.setItem('roomate.profile.v2', profile);
      window.localStorage.setItem('roomate.auth', session);
    },
    [PROFILE, SESSION] as const,
  );
}

function sizeOf(info: {
  project: { use: { viewport?: { width: number; height: number } | null } };
}): string {
  const viewport = info.project.use.viewport;
  return `${String(viewport?.width ?? 0)}x${String(viewport?.height ?? 0)}`;
}

test.skip(MOCK === '', 'needs a client built with an account server address (E2E_ACCOUNTS_MOCK)');

test('help: compose, refused, sent and the request list', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'upright only proves the rotate card');
  test.setTimeout(120_000);
  const size = sizeOf(info);
  await mkdir(OUT_HELP, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await playServer(page, {
    submit: { refuse: { code: 'P0001', message: 'too many', hint: 'rate' } },
    staff: false,
  });
  await page.goto('/#help');
  await expect(page.getByTestId('help-form')).toBeVisible();
  await page.screenshot({ path: `${OUT_HELP}/compose-empty-${size}.jpg`, ...SHOT });

  await page.getByTestId('help-kind-bug').click();
  await page.getByTestId('help-summary').fill('The sink keeps running after I wash up');
  await page.getByTestId('help-detail').fill('Every time I finish the dishes the tap stays on.');
  await page.screenshot({ path: `${OUT_HELP}/compose-filled-${size}.jpg`, ...SHOT });

  await page.getByTestId('help-send').click();
  await expect(page.getByTestId('help-refusal')).toBeVisible();
  // Refused: what was typed is still there.
  await expect(page.getByTestId('help-summary')).toHaveValue(
    'The sink keeps running after I wash up',
  );
  await page.screenshot({ path: `${OUT_HELP}/compose-refused-${size}.jpg`, ...SHOT });

  await page.unroute(`${MOCK}/**`);
  await playServer(page, { submit: { id: 45 }, staff: false });
  await page.getByTestId('help-summary').fill('The sink keeps running after I wash up!');
  await page.getByTestId('help-send').click();
  await expect(page.getByTestId('help-sent')).toBeVisible();
  await page.screenshot({ path: `${OUT_HELP}/compose-sent-${size}.jpg`, ...SHOT });
  await page
    .getByTestId('help-sent')
    .screenshot({ path: `${OUT_HELP}/crop-sent-${size}.jpg`, ...SHOT });

  await page.getByTestId('segment-mine').click();
  await expect(page.getByTestId('help-ticket-41')).toBeVisible();
  await page.screenshot({ path: `${OUT_HELP}/requests-${size}.jpg`, ...SHOT });
  await page.getByTestId('help-ticket-41').getByRole('button').first().click();
  await expect(page.getByTestId('help-event-109')).toBeVisible();
  await page.screenshot({ path: `${OUT_HELP}/requests-open-${size}.jpg`, ...SHOT });
  await page
    .getByTestId('help-ticket-41')
    .screenshot({ path: `${OUT_HELP}/crop-ticket-${size}.jpg`, ...SHOT });

  expect(errors).toEqual([]);
});

test('admin: every tab on real-shaped data', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'upright only proves the rotate card');
  test.setTimeout(180_000);
  const size = sizeOf(info);
  await mkdir(OUT_ADMIN, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await playServer(page, { submit: { id: 1 }, staff: true });
  await page.goto('/admin.html');
  await expect(page.getByTestId('admin-overview')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${OUT_ADMIN}/overview-${size}.jpg`, ...SHOT });

  await page.getByTestId('admin-tab-queue').click();
  await expect(page.getByTestId('admin-ticket-44')).toBeVisible();
  await page.screenshot({ path: `${OUT_ADMIN}/queue-${size}.jpg`, ...SHOT });
  await page.getByTestId('admin-ticket-44').click();
  await expect(page.getByTestId('admin-ticket-view')).toBeVisible();
  await page.screenshot({ path: `${OUT_ADMIN}/ticket-${size}.jpg`, ...SHOT });
  await page
    .getByTestId('admin-ticket-view')
    .screenshot({ path: `${OUT_ADMIN}/crop-ticket-${size}.jpg`, ...SHOT });

  await page.getByTestId('admin-tab-players').click();
  await page.getByTestId('admin-players-query').fill('wren');
  await page.getByTestId('admin-players-search').click();
  await page.getByTestId(`admin-player-${OTHER}`).click();
  await expect(page.getByTestId('admin-player-ledger')).toBeVisible();
  await page.screenshot({ path: `${OUT_ADMIN}/players-${size}.jpg`, ...SHOT });

  await page.getByTestId('admin-tab-economy').click();
  await expect(page.getByTestId('admin-economy')).toBeVisible();
  await page.screenshot({ path: `${OUT_ADMIN}/economy-${size}.jpg`, ...SHOT });

  await page.getByTestId('admin-tab-staff').click();
  await expect(page.getByTestId('admin-staff')).toBeVisible();
  await page.screenshot({ path: `${OUT_ADMIN}/staff-${size}.jpg`, ...SHOT });

  await page.getByTestId('admin-tab-audit').click();
  await expect(page.getByTestId('admin-audit-12')).toBeVisible();
  await page.screenshot({ path: `${OUT_ADMIN}/audit-${size}.jpg`, ...SHOT });

  await page.getByTestId('admin-tab-copilot').click();
  await expect(page.getByTestId('admin-copilot')).toBeVisible();
  await page.screenshot({ path: `${OUT_ADMIN}/copilot-${size}.jpg`, ...SHOT });
  await page
    .getByTestId('admin-copilot')
    .screenshot({ path: `${OUT_ADMIN}/crop-copilot-${size}.jpg`, ...SHOT });

  expect(errors).toEqual([]);
});

test('admin: a player who is not staff is turned away kindly', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'one size proves a refusal');
  await mkdir(OUT_ADMIN, { recursive: true });
  await playServer(page, { submit: { id: 1 }, staff: false });
  await page.goto('/admin.html');
  await expect(page.getByTestId('admin-denied')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${OUT_ADMIN}/denied-${sizeOf(info)}.jpg`, ...SHOT });
});
