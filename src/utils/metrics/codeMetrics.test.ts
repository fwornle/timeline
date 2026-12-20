import { describe, it, expect } from 'vitest';
import { calculateCodeMetrics } from './codeMetrics';
import type { GitTimelineEvent, DoltTimelineEvent, DoltKind } from '../../data/types/TimelineEvent';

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

const dolt = (date: string, kind: DoltKind): DoltTimelineEvent => ({
  id: `d-${date}-${kind}`,
  type: 'dolt',
  kind,
  timestamp: new Date(date),
  title: 'kb item',
  sources: [],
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

  it('counts observations, digests and insights per interval for dolt events', () => {
    const points = calculateCodeMetrics([
      dolt('2026-12-01T10:00:00Z', 'Observation'),
      dolt('2026-12-01T11:00:00Z', 'Observation'),
      dolt('2026-12-01T12:00:00Z', 'Digest'),
      dolt('2026-12-01T13:00:00Z', 'Commit'),
      dolt('2026-12-02T10:00:00Z', 'Insight'),
      dolt('2026-12-03T09:00:00Z', 'Observation'),
    ]);
    expect(points.length).toBe(3);
    for (const p of points) expect(p.source).toBe('dolt');

    // The 12-02 point contains the day-1 items.
    const day1 = points.find((p) => p.timestamp.toISOString().startsWith('2026-12-02'))!;
    expect([day1.linesAdded, day1.filesModified, day1.linesDeleted]).toEqual([2, 1, 0]);
    expect(day1.totalFiles).toBe(3);
    expect(day1.cumulativeLinesOfCode).toBe(3);
    expect(day1.commitCount).toBe(1); // only commits that add no item count as commits

    const day2 = points.find((p) => p.timestamp.toISOString().startsWith('2026-12-03'))!;
    expect([day2.linesAdded, day2.filesModified, day2.linesDeleted]).toEqual([0, 0, 1]);
    expect(day2.cumulativeLinesOfCode).toBe(4);
  });

  it('spans months of history in at most ~50 intervals, counting every item', () => {
    const events: DoltTimelineEvent[] = [];
    const start = Date.parse('2026-02-23T00:00:00Z');
    for (let d = 0; d < 300; d++) {
      for (let k = 0; k < 40; k++) events.push(dolt(new Date(start + d * 86400000 + k * 60000).toISOString(), 'Observation'));
    }
    const points = calculateCodeMetrics(events);
    expect(points.length).toBeLessThanOrEqual(52);
    expect(points[points.length - 1].cumulativeLinesOfCode).toBe(12000);
  });

  it('buckets a dense single day by the hour, each point containing its hour', () => {
    const points = calculateCodeMetrics([
      dolt('2026-12-19T09:10:00Z', 'Observation'),
      dolt('2026-12-19T09:50:00Z', 'Digest'),
      dolt('2026-12-19T11:20:00Z', 'Observation'),
    ]);
    expect(points.map((p) => p.timestamp.toISOString())).toEqual([
      '2026-12-19T10:00:00.000Z',
      '2026-12-19T11:00:00.000Z',
      '2026-12-19T12:00:00.000Z',
    ]);
    expect(points[0].totalFiles).toBe(2);
    expect(points[1].totalFiles).toBe(0);
    expect(points[2].totalFiles).toBe(1);
    expect(points[2].cumulativeLinesOfCode).toBe(3);
  });

  it('prefers the git series when both sources are present', () => {
    const points = calculateCodeMetrics([git('2026-12-01T10:00:00Z', 10, 0), dolt('2026-12-01T11:00:00Z', 'Observation')]);
    expect(points.every((p) => p.source === 'git')).toBe(true);
  });
});
