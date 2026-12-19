import type { DoltTimelineEvent } from '../types/TimelineEvent';
import { Logger } from '../../utils/logging/Logger';
import { TimelineAPIError, ServerError, NetworkError } from '../../utils/api/errors';

/** One row of obs-api GET /history/events. */
interface HistoryEventRow {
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

interface HistoryEventsResponse {
  success: boolean;
  data: HistoryEventRow[];
  error?: string;
}

/** One entity row of obs-api GET /history/commit/:hash. */
export interface DoltCommitEntity {
  id: string;
  name: string | null;
  change: 'added' | 'modified' | 'removed';
  ontologyClass: string | null;
  description: string | null;
  info: {
    agent?: string;
    project?: string;
    theme?: string;
    quality?: string;
    date?: string;
    filesTouched?: string[];
    sourceCount?: number;
    observationIds?: string[];
  };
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

/**
 * The Dolt counterpart of GitRepositoryService: a commit of the coding KB
 * becomes a timeline event. The data comes from obs-api (/history/*), never
 * from the database itself. `baseUrl` is '' when the page's own origin
 * proxies /history to obs-api (vite.config.ts).
 */
export class DoltRepositoryService {
  constructor(private readonly baseUrl: string = '', private readonly timeoutMs = 15000) {}

  private async getJson<T>(path: string): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${this.baseUrl}${path}`, { signal: controller.signal });
      if (res.status >= 500) throw new ServerError(`obs-api ${path}: ${res.status}`);
      if (!res.ok) throw new TimelineAPIError(`obs-api ${path}: ${res.status}`);
      return (await res.json()) as T;
    } catch (error) {
      if (error instanceof TimelineAPIError) throw error;
      if (error instanceof Error && error.name === 'AbortError') {
        throw new TimelineAPIError(`Request timeout after ${this.timeoutMs}ms`);
      }
      throw new NetworkError('Unable to reach obs-api');
    } finally {
      clearTimeout(timer);
    }
  }

  /** Commits newest-first from obs-api, mapped to timeline events. Pages
   *  through the log (500 per request, the API maximum) until `maxCommits`
   *  or the end of the range. Defaults to the last 72 hours: a digest is
   *  written up to ~48 h after its observations, so a shorter window would
   *  cut most digest→observation links. */
  async getHistory(opts: { from?: string; to?: string; maxCommits?: number } = {}): Promise<DoltTimelineEvent[]> {
    const from = opts.from ?? new Date(Date.now() - 72 * 3600 * 1000).toISOString();
    const max = opts.maxCommits ?? 3000;
    const page = 500;
    const rows: HistoryEventRow[] = [];
    for (let offset = 0; offset < max; offset += page) {
      const q = new URLSearchParams({ from, limit: String(Math.min(page, max - offset)), offset: String(offset) });
      if (opts.to) q.set('to', opts.to);
      const body = await this.getJson<HistoryEventsResponse>(`/history/events?${q}`);
      if (!body.success) throw new TimelineAPIError(body.error ?? 'history request failed');
      rows.push(...body.data);
      if (body.data.length < page) break;
    }
    Logger.info(Logger.Categories.DATA, 'Dolt history loaded', { commits: rows.length, from });
    return rows.map(toEvent);
  }

  async getCommit(hash: string): Promise<DoltCommitDetail> {
    const body = await this.getJson<{ success: boolean; data: DoltCommitDetail; error?: string }>(
      `/history/commit/${encodeURIComponent(hash)}`,
    );
    if (!body.success) throw new TimelineAPIError(body.error ?? 'commit request failed');
    return body.data;
  }
}

export function toEvent(r: HistoryEventRow): DoltTimelineEvent {
  const touched = r.entitiesAdded + r.entitiesModified + r.entitiesRemoved;
  return {
    id: r.commit,
    type: 'dolt',
    timestamp: new Date(r.date),
    title: r.message,
    commitHash: r.commit,
    committer: r.committer,
    stats: {
      entitiesAdded: r.entitiesAdded,
      entitiesModified: r.entitiesModified,
      entitiesRemoved: r.entitiesRemoved,
      entitiesTouched: touched,
    },
    kind: r.added?.[0]?.ontologyClass ?? null,
    added: r.added ?? [],
  };
}
