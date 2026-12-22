import { describe, expect, it } from 'vitest';
import { HolderSearch } from './heapHolders.ts';

/** root > cache > context, and a weak hold on a second context that nothing keeps. */
const SNAPSHOT = JSON.stringify({
  snapshot: {
    meta: {
      node_fields: ['type', 'name', 'edge_count'],
      node_types: [['object'], 'string', 'number'],
      edge_fields: ['type', 'name_or_index', 'to_node'],
      edge_types: [['property', 'weak'], 'string_or_number', 'node'],
    },
  },
  nodes: [0, 0, 2, 0, 1, 1, 0, 2, 0, 0, 2, 0],
  edges: [0, 3, 3, 1, 3, 9, 0, 4, 6],
  strings: ['root', 'Cache', 'Context', 'cache', 'gl'],
});

describe('who holds an object', () => {
  it('names the chain, and leaves out what only a weak hold points at', () => {
    const search = new HolderSearch();
    search.write(SNAPSHOT.slice(0, 40));
    search.write(SNAPSHOT.slice(40));
    expect(search.pathsTo('Context', 8)).toEqual(['gl of Cache < cache of root']);
  });
});
