import type { DoltKind, DoltTimelineEvent } from '../types/TimelineEvent';
import { Logger } from '../../utils/logging/Logger';
import { TimelineAPIError, ServerError, NetworkError } from '../../utils/api/errors';

/** One row of obs-api GET /history/events. */
export interface HistoryEventRow {
  commit: string;
  committer: string;
  email: string;
  date: string;
  message: string;
  entitiesAdded: number;
  entitiesModified: number;
  entitiesRemoved: number;
  added?: Array<{ id: string; ontologyClass: string | null; derivedFrom?: string[] }>;
}

/** One row of obs-api GET /history/knowledge. */
export interface KnowledgeItemRow {
  id: string;
  kind: 'Observation' | 'Digest' | 'Insight';
  date: string;
  title: string;
  project: string | null;
  agent: string | null;
  quality: string | null;
  sources: string[];
}

interface Envelope<T> {
  success: boolean;
  data: T;
  error?: string;
}

/** Sanitized metadata of an entity (obs-api never sends raw messages). */
export interface DoltEntityInfo {
  agent?: string;
  project?: string;
  theme?: string;
  quality?: string;
  date?: string;
  filesTouched?: string[];
  sourceCount?: number;
  observationIds?: string[];
}

/** One entity row of obs-api GET /history/commit/:hash. */
export interface DoltCommitEntity {
  id: string;
  name: string | null;
  change: 'added' | 'modified' | 'removed';
  ontologyClass: string | null;
  description: string | null;
  info: DoltEntityInfo;
}

export interface DoltCommitDetail {
  commit: string;
  committer: string;
  email: string;
  date: string;
  message: string;
  entities: DoltCommitEntity[];
  relationsChanged: number;
  recordsChanged: number;
}

/** obs-api GET /history/entity/:id. */
export interface KnowledgeItemDetail extends KnowledgeItemRow {
  description: string | null;
  info: DoltEntityInfo;
  usedBy: Array<{ id: string; kind: string; title: string; date: string }>;
}

const ITEM_KINDS = new Set(['Observation', 'Digest', 'Insight']);

/**
 * The coding KB as timeline events, from obs-api (/history/*), never from
 * the database itself. Every observation, digest and insight is a card at
 * its own date; KB commits that add none of them (updates, housekeeping)
 * are cards of their own. `baseUrl` is '' when the page's own origin
 * proxies /history to obs-api (vite.config.ts).
 */
export class DoltRepositoryService {
  constructor(private readonly baseUrl: string = '', private readonly timeoutMs = 60000) {}

  /** `signal` cancels the request (a newer load replaced this one); it then
   *  rejects with an AbortError rather than a timeout. */
  private async getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    const cancel = () => controller.abort();
    signal?.addEventListener('abort', cancel);
    try {
      if (signal?.aborted) controller.abort();
      const res = await fetch(`${this.baseUrl}${path}`, { signal: controller.signal });
      if (res.status >= 500) throw new ServerError(`obs-api ${path}: ${res.status}`);
      if (!res.ok) throw new TimelineAPIError(`obs-api ${path}: ${res.status}`);
      const body = (await res.json()) as Envelope<T>;
      if (!body.success) throw new TimelineAPIError(body.error ?? `obs-api ${path} failed`);
      return body.data;
    } catch (error) {
      if (error instanceof TimelineAPIError) throw error;
      if (signal?.aborted) throw new DOMException('History load cancelled', 'AbortError');
      if (error instanceof Error && error.name === 'AbortError') {
        throw new TimelineAPIError(`Request timeout after ${this.timeoutMs}ms`);
      }
      throw new NetworkError('Unable to reach obs-api');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
  }

  /** Every observation, digest and insight, plus the KB commits that add
   *  none of them. The whole history is ~20k items (a few MB).
   *
   *  The items come back in ~2-3 s, the commits (~10 pages) take longer:
   *  `onItems` is called with the item cards as soon as they are there, so
   *  the timeline can show them while the commits are still loading. */
  async getHistory(
    opts: { from?: string; to?: string; maxCommits?: number; onItems?: (events: DoltTimelineEvent[]) => void; signal?: AbortSignal } = {},
  ): Promise<DoltTimelineEvent[]> {
    const q = new URLSearchParams();
    if (opts.from) q.set('from', opts.from);
    if (opts.to) q.set('to', opts.to);
    const commitsP = this.getCommits(opts);
    const items = placeDigests((await this.getJson<KnowledgeItemRow[]>(`/history/knowledge?${q}`, opts.signal)).map(itemToEvent));
    opts.onItems?.(items);
    const commits = await commitsP;
    const others = commits.filter((c) => !(c.added ?? []).some((a) => a.ontologyClass && ITEM_KINDS.has(a.ontologyClass)));
    Logger.info(Logger.Categories.DATA, 'Dolt history loaded', { items: items.length, commits: others.length });
    return [...items, ...others.map(toEvent)];
  }

  /** KB commits newest-first, 500 per request (the API maximum); the first
   *  page alone, then the rest PARALLEL pages at a time (sequentially it was
   *  ~2 s a page, ~20 s in all). Stops at the first short page. */
  private async getCommits(opts: { from?: string; to?: string; maxCommits?: number; signal?: AbortSignal }): Promise<HistoryEventRow[]> {
    const max = opts.maxCommits ?? 5000;
    const page = 500;
    const PARALLEL = 4;
    const fetchPage = (offset: number) => {
      const q = new URLSearchParams({ limit: String(Math.min(page, max - offset)), offset: String(offset) });
      if (opts.from) q.set('from', opts.from);
      if (opts.to) q.set('to', opts.to);
      return this.getJson<HistoryEventRow[]>(`/history/events?${q}`, opts.signal);
    };
    const rows: HistoryEventRow[] = [];
    const first = await fetchPage(0);
    rows.push(...first);
    if (first.length < page) return rows;
    for (let offset = page; offset < max; offset += page * PARALLEL) {
      const offsets: number[] = [];
      for (let o = offset; o < Math.min(max, offset + page * PARALLEL); o += page) offsets.push(o);
      const pages = await Promise.all(offsets.map(fetchPage));
      let done = false;
      for (const p of pages) {
        rows.push(...p);
        if (p.length < page) { done = true; break; }
      }
      if (done) break;
    }
    return rows;
  }

  async getCommit(hash: string): Promise<DoltCommitDetail> {
    return this.getJson<DoltCommitDetail>(`/history/commit/${encodeURIComponent(hash)}`);
  }

  async getItem(id: string): Promise<KnowledgeItemDetail> {
    return this.getJson<KnowledgeItemDetail>(`/history/entity/${encodeURIComponent(id)}`);
  }
}

/** A knowledge item → a card at the item's own date. */
export function itemToEvent(r: KnowledgeItemRow): DoltTimelineEvent {
  return {
    id: r.id,
    type: 'dolt',
    kind: r.kind,
    timestamp: new Date(r.date),
    title: r.title,
    sources: r.sources ?? [],
    project: r.project,
    agent: r.agent,
    quality: r.quality,
  };
}

/** "update: consolidation: 1× mergeAttributes [01a2…]" → "consolidation: mergeAttributes". */
export function commitTitle(message: string): string {
  const m = /^(?:\w+:\s*)?([\w-]+):\s*(?:\d+×\s*)?([^[\n]+?)\s*(?:\[[^\]]*\]?)?$/.exec(message.trim());
  return m ? `${m[1]}: ${m[2]}`.slice(0, 120) : message.slice(0, 120);
}

/** A KB commit → a card at the commit date. */
export function toEvent(r: HistoryEventRow): DoltTimelineEvent {
  const touched = r.entitiesAdded + r.entitiesModified + r.entitiesRemoved;
  return {
    id: r.commit,
    type: 'dolt',
    kind: 'Commit' as DoltKind,
    timestamp: new Date(r.date),
    title: commitTitle(r.message),
    description: r.message,
    sources: [],
    commitHash: r.commit,
    committer: r.committer,
    stats: {
      entitiesAdded: r.entitiesAdded,
      entitiesModified: r.entitiesModified,
      entitiesRemoved: r.entitiesRemoved,
      entitiesTouched: touched,
    },
  };
}

/** A digest is written up to days after the work it summarizes; placed at
 *  its write time, its source arrows would span far more than a screen.
 *  Each digest with loaded source observations moves to the latest of
 *  them (when the work ended); its write time is kept as `writtenAt`. */
export function placeDigests(events: DoltTimelineEvent[]): DoltTimelineEvent[] {
  const at = new Map<string, number>();
  for (const e of events) if (e.kind === 'Observation') at.set(e.id, e.timestamp.getTime());
  return events.map((e) => {
    if (e.kind !== 'Digest') return e;
    let last = -Infinity;
    for (const s of e.sources) {
      const t = at.get(s);
      if (t !== undefined && t > last) last = t;
    }
    if (!Number.isFinite(last)) return e;
    // One second after the last source, so the digest sorts after it.
    return { ...e, writtenAt: e.timestamp, timestamp: new Date(last + 1000) };
  });
}
