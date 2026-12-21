import { describe, it, expect } from 'vitest';
import { doltLaneX, digestLinks, LANE_X } from './doltLayout';
import type { DoltTimelineEvent, TimelineEvent } from '../data/types/TimelineEvent';

const commit = (id: string, added: DoltTimelineEvent['added']): DoltTimelineEvent => ({
  id, type: 'dolt', timestamp: new Date(), title: id, commitHash: id, committer: 'test',
  stats: { entitiesAdded: added.length, entitiesModified: 0, entitiesRemoved: 0, entitiesTouched: added.length },
  kind: added[0]?.ontologyClass ?? null, added,
});

describe('doltLaneX', () => {
  it('puts observations left, digests right and the rest in the inner lanes', () => {
    expect(doltLaneX(commit('o', [{ id: 'x', ontologyClass: 'Observation' }]), 1)).toBe(LANE_X.observation);
    expect(doltLaneX(commit('d', [{ id: 'y', ontologyClass: 'Digest' }]), 0)).toBe(LANE_X.digest);
    expect(doltLaneX(commit('u', []), 0)).toBe(-LANE_X.inner);
    expect(doltLaneX(commit('u', []), 1)).toBe(LANE_X.inner);
  });
  it('keeps the plain alternation for non-Dolt events', () => {
    const git = { id: 'g', type: 'git', timestamp: new Date(), title: 'g' } as unknown as TimelineEvent;
    expect(doltLaneX(git, 0)).toBe(-LANE_X.inner);
  });
});

describe('digestLinks', () => {
  it('links the commits of an observation and of the digest built from it', () => {
    const events = [
      commit('c-obs1', [{ id: 'obs-1', ontologyClass: 'Observation' }]),
      commit('c-obs2', [{ id: 'obs-2', ontologyClass: 'Observation' }]),
      commit('c-dig', [{ id: 'dig', ontologyClass: 'Digest', derivedFrom: ['obs-1', 'obs-2', 'obs-out-of-range'] }]),
    ];
    expect(digestLinks(events)).toEqual([
      { from: 'c-obs1', to: 'c-dig' },
      { from: 'c-obs2', to: 'c-dig' },
    ]);
  });
  it('draws one link per commit pair even if several entities connect them', () => {
    const events = [
      commit('c-obs', [{ id: 'a', ontologyClass: 'Observation' }, { id: 'b', ontologyClass: 'Observation' }]),
      commit('c-dig', [{ id: 'dig', ontologyClass: 'Digest', derivedFrom: ['a', 'b'] }]),
    ];
    expect(digestLinks(events)).toEqual([{ from: 'c-obs', to: 'c-dig' }]);
  });
});
