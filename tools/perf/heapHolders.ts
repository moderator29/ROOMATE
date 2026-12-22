/**
 * Reads a Chromium heap snapshot and says what keeps something in memory:
 * the shortest chain of owners from a root to each object of one name. Pure.
 */

interface Snapshot {
  readonly snapshot: {
    readonly meta: {
      readonly node_fields: readonly string[];
      readonly node_types: readonly (string | readonly string[])[];
      readonly edge_fields: readonly string[];
      readonly edge_types: readonly (string | readonly string[])[];
    };
  };
  readonly nodes: readonly number[];
  readonly edges: readonly number[];
  readonly strings: readonly string[];
}

const listOf = (types: string | readonly string[] | undefined): readonly string[] =>
  typeof types === 'object' ? types : [];

export class HolderSearch {
  private readonly chunks: string[] = [];

  write(chunk: string): void {
    this.chunks.push(chunk);
  }

  /** One line for each object called `name`: what holds it, nearest holder first. */
  pathsTo(name: string, longest: number): readonly string[] {
    const { snapshot, nodes, edges, strings } = JSON.parse(this.chunks.join('')) as Snapshot;
    const { meta } = snapshot;
    const width = meta.node_fields.length;
    const edgeWidth = meta.edge_fields.length;
    const nameAt = meta.node_fields.indexOf('name');
    const edgesAt = meta.node_fields.indexOf('edge_count');
    const kinds = listOf(meta.edge_types[0]);
    const count = nodes.length / width;
    const called = (node: number): string => strings[nodes[node * width + nameAt] ?? 0] ?? '';

    const first = new Uint32Array(count + 1);
    for (let i = 0; i < count; i += 1) {
      first[i + 1] = (first[i] ?? 0) + (nodes[i * width + edgesAt] ?? 0);
    }
    const holder = new Int32Array(count).fill(-1);
    const by = new Int32Array(count).fill(-1);
    const queue = new Uint32Array(count);
    let end = 1;
    for (let at = 0; at < end; at += 1) {
      const from = queue[at] ?? 0;
      for (let e = first[from] ?? 0; e < (first[from + 1] ?? 0); e += 1) {
        if (kinds[edges[e * edgeWidth] ?? 0] === 'weak') continue;
        const to = (edges[e * edgeWidth + 2] ?? 0) / width;
        if (to === 0 || holder[to] !== -1) continue;
        holder[to] = from;
        by[to] = e;
        queue[end] = to;
        end += 1;
      }
    }

    const lines: string[] = [];
    for (let i = 0; i < count; i += 1) {
      if (called(i) !== name || holder[i] === -1) continue;
      const steps: string[] = [];
      for (let at = i; at > 0 && steps.length < longest; at = holder[at] ?? 0) {
        const e = (by[at] ?? 0) * edgeWidth;
        const label = edges[e + 1] ?? 0;
        const kind = kinds[edges[e] ?? 0];
        const how = kind === 'element' || kind === 'hidden' ? `[${label}]` : (strings[label] ?? '');
        steps.push(`${how} of ${called(holder[at] ?? 0).slice(0, 40)}`);
      }
      lines.push(steps.join(' < '));
    }
    return lines;
  }
}
