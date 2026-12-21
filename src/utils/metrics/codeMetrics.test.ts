import { describe, it, expect } from 'vitest';
import { calculateCodeMetrics } from './codeMetrics';
import type { GitTimelineEvent, DoltTimelineEvent } from '../../data/types/TimelineEvent';

// The metric points are bucketed on local midnight; pin the timezone so
// the assertions are deterministic.
process.env.TZ = 'UTC';

const git = (date: string, added: number, deleted: number): GitTimelineEvent => ({
  id: `g-${date}`,
  type: 'git',
  timestamp: new Date(date),
  title: 'git commit',
  stats: { linesAdded: added, linesDeleted: deleted, filesModified: 0, filesAdded: 0, filesDeleted: 0, linesDelta: added - deleted },
} as GitTimelineEvent);

const dolt = (date: string, added: number, modified: number, removed: number): DoltTimelineEvent => ({
  id: `d-${date}`,
  type: 'dolt',
  timestamp: new Date(date),
  title: 'kb commit',
  commitHash: 'a'.repeat(32),
  committer: 'observation',
  stats: { entitiesAdded: added, entitiesModified: modified, entitiesRemoved: removed, entitiesTouched: added + modified + removed },
  kind: null,
  added: [],
});

describe('calculateCodeMetrics', () => {
  it('returns no points without events', () => {
    expect(calculateCodeMetrics([])).toEqual([]);
  });

  it('computes the git series as before', () => {
    // A day's events are counted on the following day's point.
    const points = calculateCodeMetrics([
      git('2026-12-01T10:00:00Z', 40, 10),
      git('2026-12-01T12:00:00Z', 5, 0),
      git('2026-12-02T10:00:00Z', 0, 0),
    ]);
    expect(points.length).toBe(2);
    expect(points[0].source).toBe('git');
    expect(points[0].commitCount).toBe(0);
    const last = points[points.length - 1];
    expect(last.commitCount).toBe(2);
    expect(last.cumulativeLinesOfCode).toBe(35);
  });

  it('computes entity-change series for dolt events', () => {
    const points = calculateCodeMetrics([
      dolt('2026-12-01T10:00:00Z', 2, 1, 0),
      dolt('2026-12-01T12:00:00Z', 0, 0, 1),
      dolt('2026-12-02T10:00:00Z', 3, 2, 0),
      dolt('2026-12-03T09:00:00Z', 0, 0, 0),
    ]);
    expect(points.length).toBe(3);
    for (const p of points) expect(p.source).toBe('dolt');

    // The 12-02 point contains both day-1 commits.
    const day1 = points.find((p) => p.timestamp.toISOString().startsWith('2026-12-02'));
    expect(day1).toBeDefined();
    expect(day1!.commitCount).toBe(2);
    expect(day1!.cumulativeLinesOfCode).toBe(4);
    expect(day1!.totalFiles).toBe(4);
    expect(day1!.linesAdded).toBe(2);
    expect(day1!.filesModified).toBe(1);
    expect(day1!.linesDeleted).toBe(1);

    // The 12-03 point shows the day-2 commit alone.
    const day2 = points.find((p) => p.timestamp.toISOString().startsWith('2026-12-03'));
    expect(day2).toBeDefined();
    expect(day2!.totalFiles).toBe(5);
    expect(day2!.cumulativeLinesOfCode).toBe(9);
    expect(day2!.commitCount).toBe(3);
  });

  it('buckets a dense single day by the hour, each point containing its hour', () => {
    const points = calculateCodeMetrics([
      dolt('2026-12-19T09:10:00Z', 1, 0, 0),
      dolt('2026-12-19T09:50:00Z', 0, 1, 0),
      dolt('2026-12-19T11:20:00Z', 2, 0, 0),
    ]);
    expect(points.map((p) => p.timestamp.toISOString())).toEqual([
      '2026-12-19T10:00:00.000Z',
      '2026-12-19T11:00:00.000Z',
      '2026-12-19T12:00:00.000Z',
    ]);
    expect(points[0].totalFiles).toBe(2);
    expect(points[1].totalFiles).toBe(0);
    expect(points[2].totalFiles).toBe(2);
    expect(points[2].commitCount).toBe(3);
  });

  it('prefers the git series when both sources are present', () => {
    const points = calculateCodeMetrics([git('2026-12-01T10:00:00Z', 10, 0), dolt('2026-12-01T11:00:00Z', 1, 0, 0)]);
    expect(points.every((p) => p.source === 'git')).toBe(true);
  });
});
