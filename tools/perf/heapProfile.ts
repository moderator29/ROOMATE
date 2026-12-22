/** Reads a Chromium sampling heap profile into live bytes per function. Pure. */

interface HeapNode {
  readonly callFrame: {
    readonly functionName: string;
    readonly url: string;
    readonly lineNumber: number;
  };
  readonly selfSize: number;
  readonly children: readonly HeapNode[];
}

export interface HeapProfile {
  readonly head: HeapNode;
}

export interface HeapRow {
  readonly where: string;
  readonly bytes: number;
}

function placeOf({ callFrame }: HeapNode): string {
  const file = callFrame.url.split('?')[0]?.split('/').pop() ?? '';
  return `${file}:${callFrame.lineNumber + 1} ${callFrame.functionName || '(anonymous)'}`;
}

export function heapByFunction(
  profile: HeapProfile,
  top = 30,
): { readonly self: readonly HeapRow[]; readonly total: readonly HeapRow[] } {
  const self = new Map<string, number>();
  const total = new Map<string, number>();
  const visit = (node: HeapNode, above: ReadonlySet<string>): number => {
    const where = placeOf(node);
    const inside = new Set(above).add(where);
    let bytes = node.selfSize;
    for (const child of node.children) bytes += visit(child, inside);
    self.set(where, (self.get(where) ?? 0) + node.selfSize);
    /* A function under itself is already counted by the outer call. */
    if (!above.has(where)) total.set(where, (total.get(where) ?? 0) + bytes);
    return bytes;
  };
  visit(profile.head, new Set());
  const ranked = (map: ReadonlyMap<string, number>): readonly HeapRow[] =>
    [...map]
      .sort((a, b) => b[1] - a[1])
      .slice(0, top)
      .map(([where, bytes]) => ({ where, bytes }));
  return { self: ranked(self), total: ranked(total) };
}
