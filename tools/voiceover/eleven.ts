/**
 * The pitch films' voice-over, made with ElevenLabs.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/voiceover/eleven.ts usage
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/voiceover/eleven.ts design <raccoon> <out-dir> <seed>
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/voiceover/eleven.ts create <raccoon> <generated-voice-id>
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/voiceover/eleven.ts takes <out-dir> [line-or-extra-id ...]
 *
 * No key is ever read, held or printed here. The network proxy adds the
 * account's key to every request to api.elevenlabs.io; the header sent from
 * here is a placeholder the proxy overwrites. Every call that spends
 * characters is logged with the account's own count, before and after, in
 * `tools/voiceover/runs.json`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VOICEOVER_VOICES,
  type VoiceoverVoiceName,
  type VoiceoverSettings,
} from '../../packages/content/src/index.ts';
import { AIRPORT_JOBS } from './airport.ts';
import { FILM2_LINES } from './film2.ts';
import { FILM1_LINES } from './film1.ts';
import { MEET_FILM_LINES } from './meet.ts';
import { FILM3_EXTRAS, FILM3_LINES } from './film3.ts';
import { EXTRAS, LINES, takeOf } from './script.ts';

const API = 'https://api.elevenlabs.io';
/** Replaced by the proxy with the account's key. Never a real key. */
const PLACEHOLDER = 'proxy-injected';
const RUNS = join(dirname(fileURLToPath(import.meta.url)), 'runs.json');

/** All voice work stays under this, by the account's own count: the plan's 40,000 a month, less a margin. */
const JOB_BUDGET = 38_000;

interface Run {
  readonly at: string;
  readonly what: string;
  readonly charactersBefore: number;
  readonly charactersAfter: number;
  readonly note?: string;
}

interface RunsFile {
  readonly plan: string;
  readonly budget: number;
  /**
   * The account's count when the job began. The account updates its count a
   * little after a call, so a run's own before and after can miss it; the
   * job's true use is always the account's count now less this.
   */
  readonly accountAtStart: number;
  runs: Run[];
}

function readRuns(): RunsFile {
  if (!existsSync(RUNS)) {
    return {
      plan: 'Starter, 40,000 characters a month',
      budget: JOB_BUDGET,
      accountAtStart: 0,
      runs: [],
    };
  }
  return JSON.parse(readFileSync(RUNS, 'utf8')) as RunsFile;
}

/** Tries a rate-limited request again this many times, waiting longer each time. */
const RETRIES = 5;

function wait(seconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}

async function call(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<Response> {
  let response: Response | null = null;
  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    response = await fetch(`${API}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        'xi-api-key': PLACEHOLDER,
        ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
    if (response.status !== 429) break;
    await wait(5 * 2 ** attempt);
  }
  if (response === null) throw new Error(`${path}: no response`);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `${init.method ?? 'GET'} ${path}: ${String(response.status)} ${text.slice(0, 400)}`,
    );
  }
  return response;
}

async function usedCharacters(): Promise<number> {
  const response = await call('/v1/user/subscription');
  const body = (await response.json()) as { character_count: number };
  return body.character_count;
}

/** Spends characters, with the account's count logged either side. */
async function spending<T>(what: string, run: () => Promise<T>, note?: () => string): Promise<T> {
  const runs = readRuns();
  const before = await usedCharacters();
  if (before - runs.accountAtStart >= runs.budget) {
    throw new Error(`the job's ${String(runs.budget)} characters are spent`);
  }
  console.log(`account before: ${String(before)}`);
  const result = await run();
  const after = await usedCharacters();
  runs.runs.push({
    at: new Date().toISOString(),
    what,
    charactersBefore: before,
    charactersAfter: after,
    ...(note === undefined ? {} : { note: note() }),
  });
  writeFileSync(RUNS, `${JSON.stringify(runs, null, 2)}\n`);
  console.log(`${what}: ${String(after - before)} characters, account now ${String(after)}`);
  return result;
}

function cast(name: string | undefined): VoiceoverVoiceName {
  if (name !== undefined && name in VOICEOVER_VOICES) return name as VoiceoverVoiceName;
  throw new Error(`which voice? one of ${Object.keys(VOICEOVER_VOICES).join(', ')}`);
}

async function design(who: VoiceoverVoiceName, out: string, seed: number): Promise<void> {
  const { design: brief } = VOICEOVER_VOICES[who];
  mkdirSync(out, { recursive: true });
  const body = await spending(`design ${who} seed ${String(seed)}`, async () => {
    const response = await call('/v1/text-to-voice/design?output_format=mp3_44100_128', {
      method: 'POST',
      body: {
        voice_description: brief.description,
        text: brief.previewText,
        model_id: brief.model,
        guidance_scale: brief.guidanceScale,
        seed,
      },
    });
    return (await response.json()) as {
      previews: { audio_base_64: string; generated_voice_id: string; duration_secs: number }[];
    };
  });
  body.previews.forEach((preview, i) => {
    const file = join(out, `${who}-s${String(seed)}-${String(i + 1)}.mp3`);
    writeFileSync(file, Buffer.from(preview.audio_base_64, 'base64'));
    console.log(`${file}  ${preview.duration_secs.toFixed(1)} s  ${preview.generated_voice_id}`);
  });
  /* The preview ids, to create the chosen one from: not secrets, but short-lived. */
  writeFileSync(
    join(out, `${who}-s${String(seed)}.json`),
    `${JSON.stringify(
      body.previews.map((preview, i) => ({
        preview: i + 1,
        generatedVoiceId: preview.generated_voice_id,
        seconds: preview.duration_secs,
      })),
      null,
      2,
    )}\n`,
  );
}

async function create(who: VoiceoverVoiceName, generated: string): Promise<void> {
  const voice = VOICEOVER_VOICES[who];
  const response = await call('/v1/text-to-voice', {
    method: 'POST',
    body: {
      voice_name: voice.name,
      voice_description: voice.design.description,
      generated_voice_id: generated,
      labels: { project: 'ROOMATE', voice: who },
    },
  });
  const body = (await response.json()) as { voice_id: string };
  console.log(`${voice.name}: ${body.voice_id}`);
}

/** Takes step through the ranges: steadier and plainer first, then looser and more styled. */
const TAKE_STABILITY = [0.45, 0.4, 0.35] as const;
const TAKE_STYLE = [0.3, 0.4, 0.5] as const;

/** The voice's own settings, with this take's place in the ranges, and its own speed if it has one. */
function settings(who: VoiceoverVoiceName, take: number, speed?: number): VoiceoverSettings {
  const base = VOICEOVER_VOICES[who].settings;
  return {
    ...base,
    stability: TAKE_STABILITY[take % 3] ?? base.stability,
    style: TAKE_STYLE[take % 3] ?? base.style,
    ...(speed === undefined ? {} : { speed }),
  };
}

/** Makes every take not already in `out`, so a line can gain takes without paying for its old ones. */
async function takes(out: string, only: readonly string[]): Promise<void> {
  mkdirSync(out, { recursive: true });
  const jobs = [
    ...LINES,
    ...EXTRAS,
    ...FILM2_LINES,
    ...FILM1_LINES,
    ...MEET_FILM_LINES,
    ...FILM3_LINES,
    ...FILM3_EXTRAS,
    ...AIRPORT_JOBS,
  ].filter((job) => only.length === 0 || only.includes(job.id));
  const fileOf = (id: string, take: number): string =>
    join(out, `${id}-take${String(take + 1)}.mp3`);
  const todo = jobs.flatMap((job) =>
    job.takes
      .map((take, i) => ({ ...takeOf(take), i, job }))
      .filter(({ i }) => !existsSync(fileOf(job.id, i))),
  );
  if (todo.length === 0) return;
  /* The count is asked for once either side of the batch: several films share the account's rate. */
  let failed: unknown;
  const made: string[] = [];
  let sent = 0;
  await spending(
    `takes ${todo.map(({ job }) => job.id).join(' ')}`,
    async () => {
      for (const { text, speed, i, job } of todo) {
        const voice = VOICEOVER_VOICES[job.who];
        try {
          const response = await call(
            `/v1/text-to-speech/${voice.voiceId}?output_format=mp3_44100_128`,
            {
              method: 'POST',
              body: {
                text,
                model_id: voice.ttsModel,
                voice_settings: settings(job.who, i, speed),
                seed: 1400 + i,
              },
            },
          );
          writeFileSync(fileOf(job.id, i), Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          failed = error;
          return;
        }
        made.push(`${job.id}-${String(i + 1)}`);
        sent += text.length;
        console.log(`${fileOf(job.id, i)}  ${String(text.length)} characters`);
      }
    },
    () => `made ${made.join(', ')}: ${String(sent)} characters of text`,
  );
  if (failed !== undefined) throw failed instanceof Error ? failed : new Error(String(failed));
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  switch (command) {
    case 'usage': {
      const runs = readRuns();
      const used = await usedCharacters();
      console.log(`account: ${String(used)} used; this job: ${String(used - runs.accountAtStart)}`);
      return;
    }
    case 'design':
      return design(cast(rest[0]), rest[1] ?? 'voiceover-design', Number(rest[2] ?? '1'));
    case 'create':
      if (rest[1] === undefined) throw new Error('create <raccoon> <generated-voice-id>');
      return create(cast(rest[0]), rest[1]);
    case 'takes':
      return takes(rest[0] ?? 'voiceover-takes', rest.slice(1));
    default:
      throw new Error(
        'usage: usage | design <raccoon> <out> | create <raccoon> <id> | takes <out> [ids]',
      );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
