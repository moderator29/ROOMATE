# The phone, messages and daily streaks

**Lane 4 brief, 14 December 2026. Built by Lane 4. Lane 3 reads
`usePhoneInHand` for the phone-in-hand animation; Lane 5's design system is
adopted as it lands; Lane 6's support replies arrive as notices.**

> "in message make it possible that it's not only different people sending
> message I can send msg too people too and clean ... I should see when a
> friend in online and also one big thing streak too daily streak a
> notification for it too" (founder, 14 December)

> "the messages should be upgrade high end should have inbox and direct msg
> ... And also a option to invite people to a group and it would be in chat
> option to send msg there" (founder, 14 December, evening)

> "Do not display fake live status. It must come from real presence/session
> state." · "A phone with a send button that cannot send is not finished."
> (the directive he sent)

---

## 1. What it is

The phone is the player's social and daily-life hub, opened from one key in
the top strip as a narrow side sheet (two fifths of a landscape phone at
most, so the game still shows). Messages is a real inbox. Every status on
it is reported by something that knows: the game server for players, the
running flat for the cast. Streaks reward showing up, never punish missing
a day harshly, and pay out once, through the real wallet.

## 2. Who you can message, and how presence is known

| Contact                                 | Where they come from          | Presence                                                      | Why it is true                               |
| --------------------------------------- | ----------------------------- | ------------------------------------------------------------- | -------------------------------------------- |
| A roommate (the cast)                   | the flat's household          | **Online** + what they are doing; **Asleep**                  | read off the simulation's own goal for him   |
| A player in this flat or place          | the game server's player list | **Online**; **Connection dropped** (in the room, socket gone) | the server's `connected` flag                |
| Anyone talked to before who is not here | the phone's saved threads     | **Offline**                                                   | they are in no list that could say otherwise |

A phone cannot see a player in another flat yet. It does not pretend to.
Cross-flat friends need the friends list in Supabase (`friendships`, already
in the schema) plus a messages table; that is §8.

## 3. The inbox, step by step

1. Phone key (a gold count when anything is unread) → Messages.
2. The inbox: **New chat** (gold, the one important action), **New group**,
   the flat's news pinned on top, then every conversation newest first —
   avatar with presence dot, name, last line ("You: …" for your own),
   time, unread count, a muted mark.
3. New chat → contacts in three groups (In the flat, Players here now,
   Talked to before), each with its dot and status line → tap → the
   conversation.
4. The conversation: header with face, name and live status (or "Typing");
   mute bell; history; notice when the other side is asleep or offline;
   compose bar that rides above the on-screen keyboard; send.
5. Own bubbles right, in gold; theirs left. Under each own bubble: time and
   **Sending → Sent → Delivered → Read**. Failed says why (not connected, no
   answer, they left, not taking messages, no links, keep it kind, too
   fast) and is a retry button.
6. Back → inbox. Close → the game, exactly where it was.

## 4. Groups and invites

- **Flat groups** (roommates only): kept on the device; each roommate reads
  and the first two answer, so "hi all" is not answered five times.
- **Player groups**: held by the server for as long as the room lives. The
  creator invites players who are here; an invite arrives as a card at the
  top of the inbox with **Join** and **Not now**; only members receive the
  group's messages, a mute still holds, and anyone can leave. A player who
  joins sees messages from then on. Mixing the cast and players in one
  group is refused with a line saying why: roommates answer on one device
  and the other players would see half a conversation.

## 5. Rules the server keeps

Every message is zod-checked on arrival, tidied, refused for links, emails,
phone numbers and the word list, rate-held (`PHONE_CHAT.sendCooldownMs`,
burst cap), and carried only to people who may hear from the sender (mute,
reach). The sender's "Delivered" is the server's acknowledgement that it
handed the message to a live connection. Typing marks are thinned to one per
1.5 s. Tested in `apps/server/src/rooms/phoneRoom.test.ts`.

## 6. Daily streaks

Coordinator ruling, 14 December night: a **real-day** streak, with the day
decided by the **server**, never by the client's clock, stored server-side so
it survives a change of device and cannot be farmed.

- **What counts**: one real day of play — finishing a game day in the flat
  (the day recap) while signed in. Opening the app does not count.
- **The day**: the server's UTC date, shifted by the player's saved time
  zone offset (set once from the device, changeable at most once a week, so
  a clock trick cannot make two days out of one). The client never sends a
  date.
- **Rules**: one missed day is forgiven once a week (a "rest day", shown in
  the rules); two in a row resets the current count to zero. The best never
  goes down.
- **Storage** (written, **not applied** to the hosted project without the
  founder's word): `supabase/migrations/20261214230000_roomate_daily_streaks.sql`.
  `public.streaks` (profile id, current, best, last day kept, rest week, time
  zone minutes, day the zone last changed) and `public.streak_milestones`
  (profile id, milestone, reward, ledger id, granted at) with the primary key
  on (profile id, milestone). Both written only by the security-definer
  `keep_streak_day(p_zone_minutes)`, which reads the database's date, advances
  the streak and pays any milestone into `wallets` and `ledger` in one
  transaction. RLS: a player reads their own rows; writes are revoked outright.
  Proven on Postgres 16 by `tools/db/streaks.test.sql`.
- **Who calls it**: the browser, with the player's own token, when a game day
  in the flat ends (`hud/streak/useStreakKeeper.ts`). The gap this leaves is in
  `docs/DECISIONS.md` (14 December, night).
- **Milestones**: 3, 7, 14, 30, 60, 100 days. Amounts live in
  `packages/content`. Paid once (the unique key), and the celebration shows
  only after the function returns the ledger id.
- **Look** (Lane 25, `IDENTITY.md` §7): a 28 px chip on the status edge with
  `Flame` and the count; a thin ring in the place accent when the day is at
  risk; gold only on a milestone card, after the wallet confirms; a broken
  streak fades to zero with a kind line, never red.
- **Reminder**: in-game only (a notice in the evening when today is not
  kept yet), switchable off in Settings.
- **Offline or signed out**: the chip shows the last count the server sent,
  marked as not synced, and nothing is paid until the server has the day.

## 7. Notifications

One notice system for messages, invites, streaks, rewards and world
notices: a short toast and the phone buzz for arrivals (a world event, so it
may sound), never for a muted chat or the conversation already open, and a
history in the phone. No more than one toast at a time from the phone.

## 8. Next, in order

1. Player groups with invites (§4) — server and client.
2. Streaks (§6) and the notice history (§7).
3. Friends across flats: Supabase `direct_messages` with RLS (member-only
   read, sender-only insert through a function that runs the same filter),
   realtime presence from a heartbeat table. Needs the coordinator's word
   before a migration is applied to the live project.

## 9. Acceptance

- Send to an awake roommate: Delivered, Read, typing, an in-character reply;
  to an asleep one: Delivered and nothing until he wakes. (`phone.spec.ts`)
- Two players in one flat: a message reaches only its recipient, tidied;
  read and typing marks cross; a mute stops it; links are refused.
  (`phoneRoom.test.ts`)
- Conversations survive a reload; a send that was in flight at reload reads
  as failed with a retry, never as sent.
- No presence shown that the server or the flat did not report.
