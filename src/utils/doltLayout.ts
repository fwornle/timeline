/**
 * Lane layout and source links for the Dolt / KB view.
 *
 * Observations sit in the far-left lane and digests in the far-right one,
 * so the curved link from an observation to the digest built from it
 * always crosses the axis the same way. Insights sit beyond the digests
 * (a digest → insight link continues outward); commits that add none of
 * these alternate in the inner lanes.
 */
import type { TimelineEvent } from '../data/types/TimelineEvent';

export const LANE_X = {
  observation: -7,
  digest: 7,
  insight: 13,
  inner: 2.5,
} as const;

/** x position for an event (non-Dolt events keep the plain alternation). */
export function doltLaneX(event: TimelineEvent, sortedIndex: number): number {
  if (event.type === 'dolt') {
    if (event.kind === 'Observation') return LANE_X.observation;
    if (event.kind === 'Digest') return LANE_X.digest;
    if (event.kind === 'Insight') return LANE_X.insight;
  }
  return sortedIndex % 2 === 0 ? -LANE_X.inner : LANE_X.inner;
}

export interface SourceLink {
  /** Event id of the source card (observation, or digest for an insight). */
  from: string;
  /** Event id of the card built from it. */
  to: string;
  kind: 'Digest' | 'Insight';
}

/** One link per (source, built-from) pair whose source is loaded. */
export function sourceLinks(events: TimelineEvent[]): SourceLink[] {
  const ids = new Set(events.map((e) => e.id));
  const links: SourceLink[] = [];
  for (const e of events) {
    if (e.type !== 'dolt' || (e.kind !== 'Digest' && e.kind !== 'Insight')) continue;
    for (const s of new Set(e.sources)) {
      if (s !== e.id && ids.has(s)) links.push({ from: s, to: e.id, kind: e.kind });
    }
  }
  return links;
}
