import { describe, it, expect } from 'vitest';
import { toEvent } from './DoltRepositoryService';

const row = {
  commit: 'a'.repeat(32),
  committer: 'observation',
  email: '',
  date: '2026-12-19T07:00:00.000Z',
  message: 'add: observation "Intent: …"',
  entitiesAdded: 2,
  entitiesModified: 1,
  entitiesRemoved: 1,
};

describe('toEvent', () => {
  it('maps a /history/events row to a DoltTimelineEvent', () => {
    const e = toEvent(row);
    expect(e.type).toBe('dolt');
    expect(e.id).toBe(row.commit);
    expect(e.commitHash).toBe(row.commit);
    expect(e.committer).toBe('observation');
    expect(e.timestamp).toEqual(new Date(row.date));
    expect(e.title).toBe(row.message);
    expect(e.stats).toEqual({ entitiesAdded: 2, entitiesModified: 1, entitiesRemoved: 1, entitiesTouched: 4 });
  });

  it('sums zero stats for commits without entity changes', () => {
    const e = toEvent({ ...row, entitiesAdded: 0, entitiesModified: 0, entitiesRemoved: 0 });
    expect(e.stats.entitiesTouched).toBe(0);
  });
});
