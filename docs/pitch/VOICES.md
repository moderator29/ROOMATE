# The raccoons' voices

Five raccoons have real voices, made with ElevenLabs on 15 December 2026. They are permanent: the pitch films use them now, and story mode will use them later. The game itself still uses its own babble, made in code (`packages/content/src/comedy/voices.ts`).

| Raccoon    | Voice in the account | What it sounds like                                          |
| ---------- | -------------------- | ------------------------------------------------------------ |
| Freeloader | ROOMATE Freeloader   | Young, nasal, unhurried, smug. Speed 0.9.                    |
| Gym Bro    | ROOMATE Gym Bro      | Deep (about 120 Hz), punchy, a breath between phrases. 1.05. |
| Bill-Payer | ROOMATE Bill-Payer   | Low, flat and clipped. Tired of all of you.                  |
| Boss       | ROOMATE Boss         | Warm, booming, grand, a little pompous.                      |
| Night Owl  | ROOMATE Night Owl    | Quick, bright, a little breathy. Tells every story at speed. |
| Boss Lady  | ROOMATE Boss Lady    | Commanding, crisp, clipped, about 205 Hz. Speed 1.05.        |

Everything about each voice is in `packages/content/src/comedy/voiceover.ts` (`VOICEOVER_VOICES`):

- the voice ID;
- the design prompt, preview text and seed;
- which preview was chosen, and why;
- the model, `eleven_v3`;
- the settings every line starts from.

## Making new lines in the same voices

1. **Write the lines** in a script file like `tools/voiceover/script.ts`. Give each line:
   - an ID;
   - the raccoon;
   - the words exactly as the bubble shows them;
   - a maximum length;
   - two or three takes, each the same words with different Eleven v3 audio tags in front, such as `[whispers]`, `[deadpan]`, `[shouting]`, `[sighs]`, `[laughs]`, `[chewing]`.

   Spell out numbers and times the way they are said: "At three AM?" for a bubble that reads "At 3am?".

2. **Generate the takes:**

   ```
   NODE_USE_ENV_PROXY=1 pnpm tsx tools/voiceover/eleven.ts takes <out-dir> [ids...]
   ```

   Never put a key anywhere. The cloud environment's network proxy adds the account's key to every request to `api.elevenlabs.io`; the tool sends only a placeholder.

   - The voice's stored settings are used, with the takes stepping stability through 0.45, 0.40 and 0.35 and style through 0.3, 0.4 and 0.5. Similarity stays at 0.75 and speaker boost stays on.
   - Speed is 0.9 for the Freeloader, 1.05 for the Gym Bro and 1.0 for the rest.
   - Every call is logged with the account's character count in `tools/voiceover/runs.json`. The plan is Starter, 40,000 characters a month.

3. **Pick a take.** Choose the one that:
   - fits the slot once the silence is trimmed;
   - transcribes to exactly the bubble's words (ElevenLabs speech to text; it costs no characters);
   - is the most comic;
   - has no artefacts on the spectrogram.

   Write the pick and the reason in `tools/voiceover/picks.json`. Copy the chosen take to `assets/library/voiceover/<id>.mp3`, and add its row to `ASSETS.csv`.

4. **Put it in a film:**

   ```
   pnpm audio:film apartment --voiceover
   ```

   - The lines replace the babble, start as each bubble appears and are cleaned and levelled the same way.
   - The tool prints each line's length against its slot, and warns when one runs into the next.
   - The video is never re-encoded.

## Designing a sixth voice

```
NODE_USE_ENV_PROXY=1 pnpm tsx tools/voiceover/eleven.ts design <raccoon> <out-dir> <seed>
NODE_USE_ENV_PROXY=1 pnpm tsx tools/voiceover/eleven.ts create <raccoon> <generated-voice-id>
```

First add the raccoon to `VOICEOVER_VOICES`, with the description and the preview text. Then:

- Make three or more designs with different seeds and measure the previews: pitch, pace, brightness and noise in the pauses. Check the transcript, and look at the spectrogram.
- Saying "loud" or "energetic" makes the designs shout high. Describe the register you want ("deep bass voice, low pitch"), and let the line tags make him loud.
- A seed brings a design back close to the same voice, but not exactly. The voice ID is what keeps a voice.
