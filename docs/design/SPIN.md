# Who you are is dealt to you: the character spin

Proposal, 10 December 2026. Written for the founder to rule on. Nothing here
is built.

His instruction, in his own words: _"the player is the character too so if I'm
character the boss that means I'm the boss"_, the game _"should auto pick it
for users"_, there is _"a spin for it"_, _"only 1 times for each account"_,
you _"can spin later to if user want to change character"_, make it _"hard to
pick easy ones"_, each character has _"what they do"_ and _"different balance
like account balance"_, make it _"never able to rig"_, and picking your own
should be a paid thing that for now shows as not yet available, while any
player can still _"view all characters move them sides ways looks but can't
pick anyone"_.

---

## 1. Why this is the right instinct for this game

Most games open by asking who you want to be. This one shouldn't, and the
reason is the premise: **you do not choose your flat-share.** You answer an
advert, you take the room that is going, and you live with what you find.
A game about surviving other people should start by handing you a life rather
than letting you shop for one.

It also fixes a problem the picker has today. Nineteen characters on a
carousel is a menu, and a menu invites optimisation: a new player reads the
taglines, guesses which is strongest, and picks that. Being _given_ The
Freeloader and having to make rent anyway is a better first hour than
choosing The Boss because he sounded best. The constraint is the comedy.

So: keep it. The rest of this document is about making it fair, making it
feel good, and keeping it legal in the places this game will launch.

## 2. The one thing that must not happen: rarity must not mean power

He asked for rare characters and for different starting balances. Both are
good. But if the rare character also starts richer and plays easier, three
bad things follow at once:

1. **The game becomes unfair by luck.** A player who spins a common character
   is playing a worse game than their friend, forever, through no choice of
   their own. They will feel it within a day.
2. **Paid picking becomes pay-to-win.** The moment money buys the strongest
   character, every review says so, and they are right.
3. **It is the wrong kind of game.** Nothing else in ROOMATE works this way.
   The needs, the bonds and the rent are all about coping, not about stats.

**The fix is simple and it costs nothing: rarity buys _distinctiveness_, not
advantage.** Every character is winnable and every character is funny. What
changes is the _shape_ of your problem, not its difficulty.

Worked through the existing roster:

| Character        | Starts with                | Starts owing                                                                         | The life it gives you                                              |
| ---------------- | -------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| The Boss         | The most Coin in the flat  | Everyone expects him to cover things; bonds start cold because nobody likes the boss | Rich and resented. Easy money, hard people.                        |
| The Bill-Payer   | Steady Coin, good standing | The bills are _his_ name                                                             | Comfortable and responsible. The flat leans on him.                |
| The Freeloader   | Almost nothing             | Nothing at all                                                                       | Broke and free. Nobody expects anything, so nothing is a betrayal. |
| The Night Owl    | Middling                   | Out of step with the flat's hours                                                    | Lives when others sleep. Quiet shifts, lonely days.                |
| The Crypto Degen | Wildly uneven              | His own past decisions                                                               | Feast and famine, self-inflicted.                                  |

The Boss being rare is right — not because he is strongest, but because he is
the most _wanted_, and being him is its own trap. That is a far better reason
to be rare, and it is honest.

**The test to hold this to:** for every character, name the thing that is
harder about being them. If you cannot, it is a reward and not a role, and
the rarity is unfair.

## 3. Never able to rig: how to actually prove it

"Never able to rig" deserves more than a promise in a FAQ. It can be proved,
and the proof is cheap.

**Before you spin**, the server:

1. draws a secret value for your account;
2. publishes `commit = hash(secret)` to the client and stores it.

You now hold a fingerprint of an answer that already exists and cannot change.

**When you spin**, the outcome is a pure function of three things:
`outcome = pick(secret, yourOwnInput, accountId)` — where `yourOwnInput` is a
value your device contributes. Neither side alone decides it.

**After you spin**, the server reveals `secret`. Anyone can check that
`hash(secret)` equals the `commit` they were given first, and recompute
`pick(...)` to the same character.

That gives four guarantees worth stating plainly in the game:

- The server cannot change the answer after seeing your spin: it committed first.
- The server cannot tailor your answer to you: your own input is in it.
- You cannot grind for a better answer: the commitment is per account.
- Anyone can check the maths themselves.

Two more things belong with it, and the second is not optional:

- **The odds are published in the game, in plain words**, on the spin screen
  itself and not buried.
- **The outcome is decided and committed before a single frame of animation
  plays.** The wheel does not choose. It is showing you something already
  true. Any design where the animation appears to decide is a lie about the
  system, and `docs/FEEL.md` §10 says nothing may lie.

The pick itself lives in `packages/sim` as a pure function over a seed, which
is exactly the shape that package already demands — no clock, no
`Math.random`. It is testable, and the test is the proof.

## 4. Where money is allowed to go, and where it must not

This is the part that carries real-world risk, so it gets a clear line.

**Random is always free. Paid is always exactly what you chose.**

- **Spin: free.** The first one, and every later one.
- **Pick a specific character: paid.** You see the name, you see the price,
  you get that character. No chance involved.

Why the line matters: a paid draw with a random outcome is a loot box.
Several countries restrict or ban them outright, several more require the
odds to be published, and the app stores have their own rules on top. This
game is stated to launch globally. Taking payment only for a _named,
guaranteed_ character keeps us entirely outside all of that, and it is also
simply a fairer deal — the player gets precisely what they paid for.

This also matches what he actually described: picking your own is the paid
thing. So the rule costs us nothing we wanted.

**Re-spinning.** It should stay free, but it must not be free of
consequence, or the spin means nothing and everyone rerolls to The Boss in
ten minutes. The cost should be paid in the fiction, not at the till. The
strongest option, and the one that fits the premise best:

> **You re-spin by moving out.** A new character is a new tenancy. You keep
> your account, your Coin and the things you own, and you give up the
> standing you built with the people in that flat — those bonds belong to the
> raccoon who made them, not to you.

That is a real price, it is thematic, it is explained in one sentence, and no
money changes hands. A plain cooldown would also work but teaches nothing.

## 5. What it should feel like, and the one thing to avoid

A spinning wheel of faces is the obvious build, and it is the wrong one. It
reads as a casino, it borrows an aesthetic the rest of this game does not
have, and it makes the money question above look worse than it is.

**The better frame is already in the premise: you are being given a room.**

A suggested shape, landscape, 844x390, no middle of the screen used:

1. **The advert.** A room is going in flat 3B. One line, the game's own voice.
2. **The keys.** You take them. This is the moment you act, and the moment
   your own input enters the draw.
3. **The door.** It opens on the flat. Someone is already standing there.
4. **It is you.** The camera settles on your raccoon, front on, head up, and
   the card names who you are and what that will mean — including the hard
   part, stated honestly, because section 2 says every role has one.
5. **The roster, after.** The full cast, side-scrolling, where you can turn
   each one and read them. Yours is marked. The rest show a price.

Nobody loses here, which matters: the reveal is not a win or a miss, it is a
life starting. That is the warm, funny register the rest of the game is in,
and it keeps the whole thing clear of the slot-machine feeling.

## 6. Viewing the cast without being able to take them

He is right that this should exist, and it is good for the game: seeing
nineteen distinct lives is what makes yours feel like one of many rather than
the only one. Side-scrolling, each one turnable, tagline and life-shape
readable, yours marked as yours.

**One conflict to flag.** He asked that picking show _"coming soon"_.
`CLAUDE.md` §6 forbids exactly that phrase: _"No lorem ipsum, 'Coming soon'
filler, test strings or debug text in any screen a player can see."_ His
intent is sound — the state is real, not filler, because the feature is
genuinely coming and genuinely paid. So the state gets built properly, with
the price shown and the game's own voice on it, rather than the banned words.
If he wants the literal phrase, he can overrule his own rule and say so.

## 7. What this needs from him

1. **Rarity buys distinctiveness, not power** (§2). This is the
   recommendation I would most like a yes or no on.
2. **Random free, paid deterministic** (§4). Also strongly recommended, and
   it is the one with legal weight behind it.
3. **Re-spin costs your standing, not money** (§4) — or name a different price.
4. **The room-and-keys framing instead of a wheel** (§5).
5. **Prices per character**, if he wants them set now.
6. Whether he overrules §6 and wants the literal phrase.
