/**
 * A small typed client for the Meshy API v2.
 *
 * Docs read on 5 December 2026: https://docs.meshy.ai/llms.txt
 * Every create returns a task object; results are read from the Tasks routes
 * and live in `output`. The API key is never logged.
 */

const API_BASE = 'https://api.meshy.ai/openapi/v2';

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'SUCCEEDED' | 'FAILED' | 'CANCELED';

export interface TaskError {
  readonly type: string;
  readonly code: string | null;
  readonly message: string;
}

export interface MeshyTask<TOutput = unknown> {
  readonly id: string;
  readonly type: string;
  readonly status: TaskStatus;
  readonly progress: number;
  readonly output: TOutput | null;
  readonly task_error?: TaskError | null;
}

export interface ImageTo3dOutput {
  readonly model_urls: { readonly glb?: string };
  readonly thumbnail_url?: string;
  readonly target_polycount?: number;
}

export interface RiggingCheckOutput {
  readonly riggable?: boolean;
  readonly animation_type?: string;
  readonly [key: string]: unknown;
}

export interface RiggingOutput {
  readonly [key: string]: unknown;
}

export interface AnimationOutput {
  readonly animation_glb_url: string | null;
  readonly animation_fbx_url: string | null;
}

export class MeshyError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null,
  ) {
    super(message);
    this.name = 'MeshyError';
  }
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export class MeshyClient {
  readonly #key: string;

  constructor(apiKey: string) {
    if (!apiKey) throw new Error('MESHY_API_KEY is empty. Put it in .env or the environment.');
    this.#key = apiKey;
  }

  /**
   * One Meshy request.
   *
   * Retries are for reads only. A POST to Meshy spends credits, and a network
   * error or a 5xx can arrive *after* Meshy accepted the task, so retrying one
   * can pay twice for work the budget guard never sees. Writes therefore get a
   * single attempt and the caller decides what to do: see `createTask`.
   */
  async #request(path: string, init?: RequestInit): Promise<Response> {
    const isWrite = (init?.method ?? 'GET').toUpperCase() !== 'GET';
    const maxAttempts = isWrite ? 1 : 5;
    let lastError: unknown;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      let res: Response;
      try {
        res = await fetch(path.startsWith('https://') ? path : `${API_BASE}${path}`, {
          ...init,
          headers: {
            Authorization: `Bearer ${this.#key}`,
            'Content-Type': 'application/json',
            ...(init?.headers ?? {}),
          },
        });
      } catch (err) {
        lastError = err;
        if (isWrite) break;
        await sleep(2000 * (attempt + 1));
        continue;
      }

      if (res.ok) return res;

      const retryAfter = Number(res.headers.get('Retry-After') ?? '0');
      if (!isWrite && (res.status === 429 || res.status >= 500)) {
        await sleep(retryAfter > 0 ? retryAfter * 1000 : 3000 * (attempt + 1));
        continue;
      }

      const body: unknown = await res.json().catch(() => ({}));
      const { message, code } = asErrorBody(body);
      throw new MeshyError(message ?? `HTTP ${res.status} on ${path}`, res.status, code);
    }
    throw new MeshyError(
      `Meshy request to ${path} failed after ${maxAttempts} attempt(s): ${String(lastError)}`,
      0,
      isWrite ? 'write-not-retried' : null,
    );
  }

  async getBalance(): Promise<number> {
    const res = await this.#request('/balance');
    const body = (await res.json()) as { balance?: number };
    return body.balance ?? 0;
  }

  /** Creates a task and returns its id. Each call spends credits. */
  async createTask(endpoint: string, payload: Record<string, unknown>): Promise<string> {
    const res = await this.#request(endpoint, { method: 'POST', body: JSON.stringify(payload) });
    /* v2 routes answer with the task; the v1 image routes with `{ result: id }`. */
    const body = (await res.json()) as { readonly id?: string; readonly result?: string };
    const id = body.id ?? body.result;
    if (id === undefined) throw new MeshyError(`No task id from ${endpoint}`, res.status, null);
    return id;
  }

  /**
   * A task on a route of its own, for the v1 image routes, whose tasks are
   * not on the v2 `/tasks` route. `url` is the full address of the task.
   */
  async getTaskAt<T>(url: string): Promise<T> {
    const res = await this.#request(url);
    return (await res.json()) as T;
  }

  async getTask<T>(id: string): Promise<MeshyTask<T>> {
    const res = await this.#request(`/tasks/${id}`);
    return (await res.json()) as MeshyTask<T>;
  }

  /**
   * Polls a task until it reaches a final status, honouring Retry-After.
   * `onProgress` lets the caller show movement without spamming the log.
   */
  async waitForTask<T>(
    id: string,
    onProgress?: (task: MeshyTask<T>) => void,
    timeoutMs = 45 * 60 * 1000,
  ): Promise<MeshyTask<T>> {
    const startedAt = Date.now();
    for (;;) {
      const task = await this.getTask<T>(id);
      onProgress?.(task);
      if (task.status === 'SUCCEEDED') return task;
      if (task.status === 'FAILED' || task.status === 'CANCELED') {
        const reason = task.task_error?.message ?? 'no reason given';
        throw new MeshyError(
          `Task ${id} ${task.status}: ${reason}`,
          0,
          task.task_error?.code ?? null,
        );
      }
      if (Date.now() - startedAt > timeoutMs) {
        throw new MeshyError(`Task ${id} still ${task.status} after ${timeoutMs}ms`, 0, 'timeout');
      }
      await sleep(5000);
    }
  }
}

function asErrorBody(body: unknown): { message: string | undefined; code: string | null } {
  if (typeof body === 'object' && body !== null) {
    const o = body as Record<string, unknown>;
    return {
      message: typeof o['message'] === 'string' ? o['message'] : undefined,
      code: typeof o['code'] === 'string' ? o['code'] : null,
    };
  }
  return { message: undefined, code: null };
}
