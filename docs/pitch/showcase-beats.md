# The Flat 3B showcase: beats, lines and clips

The scene that answers ROOMATE's review (DECISIONS, 15 December: apartment showcase first; 3am thief centrepiece). It is one complete Flat 3B, three raccoons living in it, played or watched. It is built in the game itself, never as a film set. Film 1's morning act is this scene filmed.

Lane B builds the flat, the light, the views and the staging. Lane C builds the clips, faces and voices. This page is the contract between the two lanes.

## The cast

| Role                  | Raccoon                                                     | Why him or her                                          |
| --------------------- | ----------------------------------------------------------- | ------------------------------------------------------- |
| The player            | Night Owl by default; whoever the player picked             | Up at every wrong hour, so the 3am raid is in character |
| The owner of the food | Gym Bro                                                     | His labelled protein is in the fridge, so he walks in   |
| The third roommate    | Freeloader by default, Boss Lady once her model is approved | He eats and denies; she calls the meeting               |

The Boss Lady has no approved model yet. Until she has one, the rig draws her on the stand-in body (`STAND_IN_MODEL`), never a capsule. She stays out of the showcase until Lane C's model lands, so the showcase never shows a borrowed body. Her lines are written and voiced now, in her own female voice, separate from the Boss.

## The calm, then the chaos

The motto is the scene's shape: _slow is smooth, smooth is fast, but living with these raccoons is never smooth._

**The calm:**

- Every camera move eases on Lane H's `smooth` curve.
- Room-to-room moves are unhurried glides, never cuts.
- The light is warm and still.
- The ambience is the fridge hum, the kettle and birds outside.

**The chaos:** each comedy beat breaks the calm on the `chaos` curve:

- a snap push-in on a face;
- a held still beat;
- the "Never smooth." stamp in brand type.

The calm then returns.

## Act one: the morning (loop, about 70 s; `film1Morning.ts`)

Light: morning sun low through the window view. Long soft shadows across the boards, contact shadows under every object, and the under-cabinet strips on. The window shows the modern duplex lane (view 1).

| #   | Beat                 | Who                    | What the player sees                                                                                                                            | Comedy library |
| --- | -------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| M1  | The alarm            | Night Owl in bed       | His alarm rings and rings. A muffled shout comes through the wall.                                                                              | #123           |
| M2  | The bathroom queue   | Night Owl, Gym Bro     | Night Owl reaches the bathroom door; Gym Bro is at the mirror, flexing. "I was just getting ready." Night Owl waits, tail flicking.             | #37            |
| M3  | The group chat       | Night Owl on a chair   | He opens the phone. "Who ate my yoghurt?" The thread fills. He types "Not me. I was asleep. Allegedly."                                         | #6             |
| M4  | The fridge argument  | Freeloader, Gym Bro    | Freeloader is caught at the counter with the yoghurt pot. "Evidence. I'm destroying it." Gym Bro points; they argue nose to nose at the fridge. | #34            |
| M5  | Eating at the island | Freeloader             | He eats at the island while the other two talk over him. He is not part of this conversation.                                                   | #34            |
| M6  | One spoon            | Freeloader, Bill-Payer | He washes one spoon. "You washed one spoon." "The rest were already clean. Spiritually."                                                        | #38            |
| M7  | The ripple           | All                    | The punchline lands, and each listener reacts in turn, in under a second: a head turn, a face, a mark.                                          | CH-16          |
| M8  | Sofa and phone       | Night Owl on the sofa  | He scrolls, then looks up at the chaos and gives a deadpan to camera.                                                                           | CH-17          |

Expression close-ups land on M2, M4 and M6. The HUD fades for each close-up and comes back after it.

## Act two: the 3am kitchen thief (the centrepiece)

Light: 3am. Cool moonlight comes through the window view (the dusk villas, view 3, at night: lit soffits and dark gardens). One warm lamp is left on in the living room. The fridge door, when open, washes the faces from below in cold white, and the light goes out as the door closes.

The bit is `midnight-thief` in `packages/content/src/comedy/wave1.ts`. It runs on the sim's real comedy engine (`packages/sim/src/comedy/`): who is cast, what is said and what it changes are all decided there. Nothing in the showcase is faked.

### The set-up

| #   | Beat                                          | Who     | Clip or face           |
| --- | --------------------------------------------- | ------- | ---------------------- |
| T1  | Sneaks down the corridor in the dark          | Player  | `sneak`                |
| T2  | Opens the fridge; its light comes on his face | Player  | `reach`, face `hungry` |
| T3  | Eats; sauce on his face                       | Player  | `eat`, face `happy`    |
| T4  | Gym Bro in the corridor doorway               | Gym Bro | enters, face `angry`   |
| T5  | Freeze. Sting. A still beat.                  | Player  | freeze, face `caught`  |
| T6  | Hides the sandwich behind his back            | Player  | `hide`                 |
| T7  | "That was mine. It had my name on it."        | Gym Bro | `point`                |

### The five answers

These are context buttons on the right edge. They are silent: the feedback is visual only (hover, pressed, a small press animation, disabled). The world's own sounds play when the thing happens.

| Answer                  | Button                             | What happens                                                                                                     | What it changes, through the sim                                                                                                              |
| ----------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Apologise and return it | Say sorry and hand it back         | "Sorry. I will replace it tomorrow." The sauce is wiped off.                                                     | Needs: sheepish. Bonds mended by 2.                                                                                                           |
| Invent an excuse        | Make up an excuse                  | "I am only testing your food. Safety first." / "At this hour?" / "Food poisoning does not respect office hours." | Rolled against the room. Landed: warmth +1, trust −2. Flopped: "You have sauce all over your face.", bonds soured, nickname "The Night Chef". |
| Blame a roommate        | Blame a flatmate                   | He points at the third roommate: "I caught them. I was confiscating it."                                         | Landed: the owner's trust in the third roommate falls. Flopped: "I have been asleep for hours.", a facepalm, a grudge.                        |
| Run with the food       | Run for it with the sandwich       | He bolts for his room. Gym Bro gives chase, slips on the boards and gets up.                                     | Culprit hunger +12, owner sanity −6, a grudge.                                                                                                |
| Offer to cook breakfast | Cook everyone breakfast to make up | "Breakfast. For everyone. On me." He cooks at the hob.                                                           | A real recipe (`morning-mash`) is cooked from the fridge's real stock. Bonds mended by 8; the owner is fond of him.                           |

The line "At 3am?" is written "At this hour?" because the line rules (`comedy.test.ts`) allow no figures on screen.

### How the other two react, by personality

The reactions come from `packages/content/src/comedy/reactions.ts`, from who is really in the room.

| Raccoon    | Base reaction                                                 | After "own it"                         | After "amends"                              |
| ---------- | ------------------------------------------------------------- | -------------------------------------- | ------------------------------------------- |
| Boss Lady  | Blows a whistle: "Emergency house meeting. Living room. Now." | "Honesty. Noted. Still on the rota."   | "Breakfast is not a bribe. Pass the toast." |
| Freeloader | Mouth full: "Mmf. Was not me. Mmf." (sweat mark)              | —                                      | —                                           |
| Gym Bro    | Arms crossed: "Compensation. In protein. Today."              | —                                      | —                                           |
| Bill-Payer | Facepalm, whisper: "Right. I am buying a lock."               | "Thank you for saying so. Replace it." | —                                           |
| Night Owl  | "I was up anyway. Saw nothing."                               | —                                      | —                                           |

The ripple carries on into the flat itself:

- the Boss Lady's rota goes up on the wall;
- the Bill-Payer's lock is a real purchase through the sim's economy, and then a real fridge lock;
- the next morning's callback: "Morning. Hungry, are we?"

## Clips Lane C needs (checklist)

The idle, walk, run, sit and lie clips exist. The showcase also needs these:

- [ ] `sneak` read clearly at night (low, tiptoe, tail up).
- [ ] `reach` into the fridge, `eat` from the hand, and `hide` behind the back.
- [ ] `point`, `cross-arms`, `facepalm`, and `blow-whistle` (Boss Lady).
- [ ] The `slip`, `fall` and `getUp` chain on wooden boards.
- [ ] `cook` at the hob.
- [ ] Faces: `hungry`, `caught`, `guilty`, `chewing`, `angry`, `smug`, and deadpan to camera.
- [ ] Listeners track the speaker (CH-05), and the ripple order is a head turn, then a face, then a mark (CH-16).

## Voices Lane C records (ElevenLabs)

| ID    | Raccoon            | Line                                          | Delivery              | Max length |
| ----- | ------------------ | --------------------------------------------- | --------------------- | ---------- |
| SH-01 | Gym Bro            | That was mine. It had my name on it.          | Wounded, loud         | 2.4 s      |
| SH-02 | Player (Night Owl) | Sorry. I will replace it tomorrow.            | Small, sheepish       | 2.2 s      |
| SH-03 | Player (Night Owl) | I am only testing your food. Safety first.    | Too calm              | 2.5 s      |
| SH-04 | Gym Bro            | At this hour?                                 | Flat disbelief        | 1.0 s      |
| SH-05 | Player (Night Owl) | Food poisoning does not respect office hours. | Deadpan, certain      | 2.6 s      |
| SH-06 | Gym Bro            | You have sauce all over your face.            | Pointing, triumphant  | 2.0 s      |
| SH-07 | Player (Night Owl) | I caught them. I was confiscating it.         | Quick, too quick      | 2.2 s      |
| SH-08 | Freeloader         | I have been asleep for hours.                 | Offended yawn         | 1.8 s      |
| SH-09 | Player (Night Owl) | Breakfast. For everyone. On me.               | Grand                 | 2.0 s      |
| SH-10 | Boss Lady          | Emergency house meeting. Living room. Now.    | Whistle, then command | 2.6 s      |
| SH-11 | Boss Lady          | Honesty. Noted. Still on the rota.            | Clipboard dry         | 2.2 s      |
| SH-12 | Boss Lady          | Breakfast is not a bribe. Pass the toast.     | Softening             | 2.4 s      |
| SH-13 | Freeloader         | Mmf. Was not me. Mmf.                         | Mouth full            | 1.8 s      |
| SH-14 | Gym Bro            | Compensation. In protein. Today.              | Arms crossed, slow    | 2.2 s      |
| SH-15 | Gym Bro            | Morning. Hungry, are we?                      | Next day, knowing     | 1.8 s      |

The player's lines are recorded for each playable raccoon. Night Owl's are the film takes.

## What the player can do in it

- **Walk in and play:** the loop runs whether the player joins or not. Walking into a beat's room joins it: the player is the third roommate, and at 3am he is the one caught.
- **Watch:** a "Watch the flat" toggle hands the camera to the director, which eases between rooms on `smooth`.
- **Context buttons:** every interactable has a clear button on the right edge (open the fridge, sit, wash up, knock on the bathroom door, scroll the phone). They are silent, with hover, pressed and disabled states.
