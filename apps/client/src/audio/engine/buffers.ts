/**
 * Decoded audio, held once per file and shared by every voice that plays it.
 *
 * A file is fetched and decoded the first time anything asks for it, and
 * nothing waits on that: a bed that has not arrived simply fades in when it
 * lands. Decoded audio is big (32-bit float at the context's rate, so 16 s
 * of mono is about 3 MB whatever the file size), so the bank keeps a running
 * total and, past the tier's cap, lets go of the buffers that have gone
 * longest unused and are not playing. SOUND.md §11.
 */

interface Entry {
  buffer: AudioBuffer | null;
  loading: boolean;
  /** When a failed load may be tried again, in page seconds. */
  retryAt: number;
  lastUsed: number;
  /** Voices playing it now: a buffer in use is never evicted. */
  playing: number;
}

const RETRY_SECONDS = 30;

export class BufferBank {
  readonly #context: AudioContext;
  readonly #capBytes: number;
  readonly #entries = new Map<string, Entry>();
  #bytes = 0;

  constructor(context: AudioContext, capMegabytes: number) {
    this.#context = context;
    this.#capBytes = capMegabytes * 1024 * 1024;
  }

  /** The decoded buffer if it is here; asks for it if not. */
  get(url: string, now: number): AudioBuffer | null {
    const entry = this.#entries.get(url);
    if (entry === undefined) {
      this.#load(url, now);
      return null;
    }
    entry.lastUsed = now;
    if (entry.buffer === null && !entry.loading && now >= entry.retryAt) this.#load(url, now);
    return entry.buffer;
  }

  /** Mark a buffer as playing, or no longer playing. */
  hold(url: string, delta: 1 | -1): void {
    const entry = this.#entries.get(url);
    if (entry !== undefined) entry.playing = Math.max(0, entry.playing + delta);
  }

  get bytes(): number {
    return this.#bytes;
  }

  get decoded(): number {
    let count = 0;
    for (const entry of this.#entries.values()) if (entry.buffer !== null) count += 1;
    return count;
  }

  #load(url: string, now: number): void {
    const entry: Entry = this.#entries.get(url) ?? {
      buffer: null,
      loading: false,
      retryAt: 0,
      lastUsed: now,
      playing: 0,
    };
    entry.loading = true;
    this.#entries.set(url, entry);
    fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`audio ${String(response.status)}`);
        return response.arrayBuffer();
      })
      .then((data) => this.#context.decodeAudioData(data))
      .then((buffer) => {
        entry.buffer = buffer;
        entry.loading = false;
        this.#bytes += sizeOf(buffer);
        this.#evict();
      })
      .catch(() => {
        // A missing or broken file costs that sound, never the game. Try
        // again later: a phone that dropped off the network comes back.
        entry.loading = false;
        entry.retryAt = now + RETRY_SECONDS;
      });
  }

  #evict(): void {
    if (this.#bytes <= this.#capBytes) return;
    const idle = [...this.#entries.entries()]
      .filter(([, entry]) => entry.buffer !== null && entry.playing === 0)
      .sort(([, a], [, b]) => a.lastUsed - b.lastUsed);
    for (const [url, entry] of idle) {
      if (this.#bytes <= this.#capBytes) return;
      if (entry.buffer !== null) this.#bytes -= sizeOf(entry.buffer);
      this.#entries.delete(url);
    }
  }
}

function sizeOf(buffer: AudioBuffer): number {
  return buffer.length * buffer.numberOfChannels * 4;
}
