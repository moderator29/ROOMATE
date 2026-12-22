import { describe, expect, it } from 'vitest';
import { heapByFunction, type HeapProfile } from './heapProfile.ts';
import { SnapshotSummary } from './heapSnapshot.ts';

const SNAPSHOT = JSON.stringify({
  snapshot: {
    meta: {
      node_fields: ['type', 'name', 'id', 'self_size', 'edge_count'],
      node_types: [['hidden', 'object', 'string'], 'string', 'number', 'number', 'number'],
    },
  },
  nodes: [1, 1, 10, 40, 0, 2, 2, 11, 7, 0, 1, 1, 12, 60, 0, 2, 0, 13, 5, 0],
  edges: [1, 2, 3, 4],
  strings: ['a, "quoted" ] name', 'Matrix4', 'hello'],
});

describe('SnapshotSummary', () => {
  it('adds up by constructor, however the stream is cut', () => {
    for (const size of [1, 7, 64, SNAPSHOT.length]) {
      const summary = new SnapshotSummary();
      for (let i = 0; i < SNAPSHOT.length; i += size) summary.write(SNAPSHOT.slice(i, i + size));
      expect(summary.largest(5)).toEqual([
        { name: 'object Matrix4', count: 2, bytes: 100 },
        { name: '(string)', count: 2, bytes: 12 },
      ]);
    }
  });

  it('says so when the stream stopped short', () => {
    const summary = new SnapshotSummary();
    summary.write(SNAPSHOT.slice(0, 200));
    expect(() => summary.largest(5)).toThrow('ended early');
  });
});

describe('heapByFunction', () => {
  it('charges a function that calls itself once', () => {
    const node = (
      functionName: string,
      selfSize: number,
      children: HeapProfile['head'][] = [],
    ) => ({
      callFrame: { functionName, url: 'http://x/src/a.ts?t=1', lineNumber: 4 },
      selfSize,
      children,
    });
    const { self, total } = heapByFunction({
      head: node('walk', 10, [node('walk', 5), node('b', 1)]),
    });
    expect(self[0]).toEqual({ where: 'a.ts:5 walk', bytes: 15 });
    expect(total[0]).toEqual({ where: 'a.ts:5 walk', bytes: 16 });
  });
});
