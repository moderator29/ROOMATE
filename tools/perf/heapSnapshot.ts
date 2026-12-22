/**
 * Sums a Chromium heap snapshot by constructor as it streams in. Pure.
 *
 * A street's snapshot is longer than the longest string Node can hold, so it
 * is never joined up: the numbers of the `nodes` list are read as they
 * arrive, the edges are skipped, and only the names are kept as text.
 */

export interface ConstructorRow {
  /** The node's kind and name: `object Matrix4`, `native system / JSArrayBufferData`. */
  readonly name: string;
  readonly count: number;
  readonly bytes: number;
}

interface Header {
  readonly snapshot: {
    readonly meta: {
      readonly node_fields: readonly string[];
      readonly node_types: readonly (string | readonly string[])[];
    };
  };
}

const NODES = '"nodes":[';
const STRINGS = '"strings":[';
/** Kinds whose own name is their contents, or says nothing: counted by kind alone. */
const BY_KIND = new Set(['string', 'concatenated string', 'sliced string', 'number', 'code']);

export class SnapshotSummary {
  private stage: 'header' | 'nodes' | 'edges' | 'strings' = 'header';
  private text = '';
  private fields = { width: 0, type: 0, name: 0, size: 0 };
  private kinds: readonly string[] = [];
  private field = 0;
  private digits = 0;
  private started = false;
  private row = { type: 0, name: 0, size: 0 };
  /** By kind and name index: how many, how many bytes. */
  private readonly sums = new Map<string, { count: number; bytes: number }>();

  write(chunk: string): void {
    if (this.stage === 'nodes') this.readNodes(chunk, 0);
    else {
      this.text += chunk;
      if (this.stage === 'header') this.readHeader();
      else if (this.stage === 'edges') this.skipEdges();
    }
  }

  /** The largest constructors, once every chunk has been written. */
  largest(top: number): readonly ConstructorRow[] {
    if (this.stage !== 'strings') throw new Error('The heap snapshot ended early.');
    const names = JSON.parse(this.text.slice(0, this.text.lastIndexOf(']') + 1)) as string[];
    const rows = new Map<string, { count: number; bytes: number }>();
    for (const [key, sum] of this.sums) {
      const [type = 0, name = 0] = key.split(' ').map(Number);
      const kind = this.kinds[type] ?? 'unknown';
      const label = BY_KIND.has(kind) ? `(${kind})` : `${kind} ${(names[name] ?? '').slice(0, 80)}`;
      const row = rows.get(label) ?? { count: 0, bytes: 0 };
      row.count += sum.count;
      row.bytes += sum.bytes;
      rows.set(label, row);
    }
    return [...rows]
      .map(([name, row]) => ({ name, ...row }))
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, top);
  }

  private readHeader(): void {
    const at = this.text.indexOf(NODES);
    if (at === -1) return;
    const head = this.text.slice(0, at).trimEnd().replace(/,$/, '');
    const { meta } = (JSON.parse(`${head}}`) as Header).snapshot;
    const place = (name: string): number => meta.node_fields.indexOf(name);
    this.fields = {
      width: meta.node_fields.length,
      type: place('type'),
      name: place('name'),
      size: place('self_size'),
    };
    const kinds = meta.node_types[this.fields.type];
    this.kinds = Array.isArray(kinds) ? (kinds as readonly string[]) : [];
    const rest = this.text;
    this.text = '';
    this.stage = 'nodes';
    this.readNodes(rest, at + NODES.length);
  }

  private readNodes(chunk: string, from: number): void {
    for (let i = from; i < chunk.length; i += 1) {
      const code = chunk.charCodeAt(i);
      if (code >= 48 && code <= 57) {
        this.digits = this.digits * 10 + code - 48;
        this.started = true;
        continue;
      }
      if (this.started) this.take(this.digits);
      this.digits = 0;
      this.started = false;
      if (code === 93) {
        this.stage = 'edges';
        this.text = chunk.slice(i + 1);
        this.skipEdges();
        return;
      }
    }
  }

  private take(value: number): void {
    const { width, type, name, size } = this.fields;
    if (this.field === type) this.row.type = value;
    else if (this.field === name) this.row.name = value;
    else if (this.field === size) this.row.size = value;
    this.field += 1;
    if (this.field < width) return;
    this.field = 0;
    const key = `${this.row.type} ${this.row.name}`;
    const sum = this.sums.get(key);
    if (sum === undefined) this.sums.set(key, { count: 1, bytes: this.row.size });
    else {
      sum.count += 1;
      sum.bytes += this.row.size;
    }
  }

  private skipEdges(): void {
    const at = this.text.indexOf(STRINGS);
    if (at === -1) {
      this.text = this.text.slice(-STRINGS.length);
      return;
    }
    this.text = this.text.slice(at + STRINGS.length - 1);
    this.stage = 'strings';
  }
}
