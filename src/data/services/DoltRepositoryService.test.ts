import { describe, it, expect } from 'vitest';
import { toEvent, itemToEvent, commitTitle, placeDigests } from './DoltRepositoryService';

const row = {
  commit: 'a'.repeat(32),
  committer: 'consolidation',
  email: '',
  date: '2026-12-19T07:00:00.000Z',
  message: 'update: consolidation: 1× mergeAttributes [01a29261-9f6d-7952-8131-8ecee6f8f048]',
  entitiesAdded: 2,
  entitiesModified: 1,
  entitiesRemoved: 1,
};

describe('toEvent', () => {
  it('maps a /history/events row to a commit card', () => {
    const e = toEvent(row);
    expect(e.type).toBe('dolt');
    expect(e.kind).toBe('Commit');
    expect(e.id).toBe(row.commit);
    expect(e.commitHash).toBe(row.commit);
    expect(e.committer).toBe('consolidation');
    expect(e.timestamp).toEqual(new Date(row.date));
    expect(e.title).toBe('consolidation: mergeAttributes');
    expect(e.description).toBe(row.message);
    expect(e.stats).toEqual({ entitiesAdded: 2, entitiesModified: 1, entitiesRemoved: 1, entitiesTouched: 4 });
  });
});

describe('itemToEvent', () => {
  it('maps a /history/knowledge row to a card at the item date', () => {
    const e = itemToEvent({
      id: 'd1', kind: 'Digest', date: '2026-04-22T06:39:20.137Z', title: 'Parser hardening',
      project: 'coding', agent: 'pi', quality: 'normal', sources: ['o1'],
    });
    expect(e).toMatchObject({ id: 'd1', type: 'dolt', kind: 'Digest', title: 'Parser hardening', sources: ['o1'], project: 'coding' });
    expect(e.timestamp.toISOString()).toBe('2026-04-22T06:39:20.137Z');
  });
});

describe('commitTitle', () => {
  it('shortens commit messages and keeps unknown shapes', () => {
    expect(commitTitle('km-core: pending writes before 01a27ded-8c39')).toBe('km-core: pending writes before 01a27ded-8c39');
    expect(commitTitle('update: LSL resolution [01a29240-0dcf]')).toBe('update: LSL resolution');
  });
});

describe('placeDigests', () => {
  const ev = (id: string, kind: 'Observation' | 'Digest', date: string, sources: string[] = []) =>
    itemToEvent({ id, kind, date, title: id, project: null, agent: null, quality: null, sources });
  it('moves a digest to just after its latest loaded source and keeps its write time', () => {
    const [, , d] = placeDigests([
      ev('o1', 'Observation', '2026-07-01T10:00:00Z'),
      ev('o2', 'Observation', '2026-07-01T11:00:00Z'),
      ev('d', 'Digest', '2026-07-05T09:00:00Z', ['o1', 'o2', 'missing']),
    ]);
    expect(d.timestamp.toISOString()).toBe('2026-07-01T11:00:01.000Z');
    expect(d.writtenAt?.toISOString()).toBe('2026-07-05T09:00:00.000Z');
  });
  it('leaves a digest without loaded sources at its write time', () => {
    const [d] = placeDigests([ev('d', 'Digest', '2026-07-05T09:00:00Z', ['missing'])]);
    expect(d.timestamp.toISOString()).toBe('2026-07-05T09:00:00.000Z');
    expect(d.writtenAt).toBeUndefined();
  });
});
