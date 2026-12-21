/**
 * Lane layout and digest→observation links for the Dolt / KB history view.
 *
 * Observations sit left of the axis and digests right of it, so the
 * curved links from an observation to the digest built from it always
 * cross the axis in the same direction. All other commits (insight
 * updates, housekeeping) alternate in the inner lanes as before.
 */
import type { TimelineEvent, DoltTimelineEvent } from '../data/types/TimelineEvent';

export const LANE_X = {
  observation: -6,
  digest: 6,
  inner: 3,
} as const;

/** x position for an event, or null to keep the default alternation. */
export function doltLaneX(event: TimelineEvent, sortedIndex: number): number {
  if (event.type !== 'dolt') return sortedIndex % 2 === 0 ? -LANE_X.inner : LANE_X.inner;
  if (event.kind === 'Observation') return LANE_X.observation;
  if (event.kind === 'Digest') return LANE_X.digest;
  return sortedIndex % 2 === 0 ? -LANE_X.inner : LANE_X.inner;
}

export interface DigestLink {
  /** Event (commit) id of the observation card. */
  from: string;
  /** Event (commit) id of the digest card. */
  to: string;
}

/** Links from each observation's commit to the commit of every digest
 *  built from it. Links whose observation is outside the loaded range
 *  are dropped: there is no card to draw them from. */
export function digestLinks(events: TimelineEvent[]): DigestLink[] {
  const commitOfEntity = new Map<string, string>();
  for (const e of events) {
    if (e.type !== 'dolt') continue;
    for (const a of e.added) if (a.ontologyClass === 'Observation') commitOfEntity.set(a.id, e.id);
  }
  const links: DigestLink[] = [];
  const seen = new Set<string>();
  for (const e of events) {
    if (e.type !== 'dolt') continue;
    for (const a of (e as DoltTimelineEvent).added) {
      if (a.ontologyClass !== 'Digest') continue;
      for (const obs of a.derivedFrom ?? []) {
        const from = commitOfEntity.get(obs);
        if (!from || from === e.id) continue;
        const key = `${from}>${e.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        links.push({ from, to: e.id });
      }
    }
  }
  return links;
}
