import { describe, it, expect } from 'vitest';
import { doltLaneX, sourceLinks, LANE_X } from './doltLayout';
import type { DoltKind, DoltTimelineEvent, TimelineEvent } from '../data/types/TimelineEvent';

const item = (id: string, kind: DoltKind, sources: string[] = []): DoltTimelineEvent => ({
  id, type: 'dolt', kind, timestamp: new Date(), title: id, sources,
});

describe('doltLaneX', () => {
  it('puts observations far left, digests far right, insights beyond them, commits inside', () => {
    expect(doltLaneX(item('o', 'Observation'), 1)).toBe(LANE_X.observation);
    expect(doltLaneX(item('d', 'Digest'), 0)).toBe(LANE_X.digest);
    expect(doltLaneX(item('i', 'Insight'), 0)).toBe(LANE_X.insight);
    expect(doltLaneX(item('c', 'Commit'), 0)).toBe(-LANE_X.inner);
    expect(doltLaneX(item('c', 'Commit'), 1)).toBe(LANE_X.inner);
  });
  it('keeps the plain alternation for non-Dolt events', () => {
    const git = { id: 'g', type: 'git', timestamp: new Date(), title: 'g' } as unknown as TimelineEvent;
    expect(doltLaneX(git, 0)).toBe(-LANE_X.inner);
  });
});

describe('sourceLinks', () => {
  it('links each loaded source to the digest or insight built from it', () => {
    const events = [
      item('obs-1', 'Observation'),
      item('obs-2', 'Observation'),
      item('dig', 'Digest', ['obs-1', 'obs-2', 'obs-not-loaded', 'obs-1']),
      item('ins', 'Insight', ['dig']),
    ];
    expect(sourceLinks(events)).toEqual([
      { from: 'obs-1', to: 'dig', kind: 'Digest' },
      { from: 'obs-2', to: 'dig', kind: 'Digest' },
      { from: 'dig', to: 'ins', kind: 'Insight' },
    ]);
  });
});
