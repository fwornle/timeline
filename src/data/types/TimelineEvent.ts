export interface BaseTimelineEvent {
  id: string;
  timestamp: Date;
  type: 'git' | 'spec' | 'dolt';
  title: string;
  description?: string;
}

export interface GitTimelineEvent extends BaseTimelineEvent {
  type: 'git';
  commitHash: string;
  authorName: string;
  authorEmail: string;
  branch: string;
  files: Array<{
    path: string;
    changeType: 'added' | 'modified' | 'deleted';
  }>;
  stats?: {
    // Support both naming conventions
    filesAdded?: number;
    filesCreated?: number; // Alternative name used in server
    filesModified: number;
    filesDeleted: number;
    linesAdded: number;
    linesDeleted: number;
    linesDelta: number;
    totalFilesChanged?: number; // Additional field from server
  };
}

export interface SpecTimelineEvent extends BaseTimelineEvent {
  type: 'spec';
  specId: string;
  version: string;
  changes: Array<{
    field: string;
    oldValue: string | number | boolean | null;
    newValue: string | number | boolean | null;
  }>;
  stats?: {
    promptCount: number;
    filesCreated: number;
    filesModified: number;
    linesAdded: number;
    linesDeleted: number;
    linesDelta: number;
    toolInvocations: number;
    // Enhanced analytics fields
    toolTypes?: Record<string, number>;
    toolCategories?: {
      search: number;
      action: number;
      read: number;
      write: number;
    };
    toolSequence?: string[];
    toolPatterns?: {
      searchPhase: boolean;
      implementationPhase: boolean;
      debuggingPhase: boolean;
      verificationPhase: boolean;
    };
    workflowPatterns?: string[];
  };
  // Full content for detailed view
  fullPromptText?: string;
  fullResponseText?: string;
}

/** What a Dolt-source card shows: one knowledge item at its own date, or
 *  one KB commit that added none of them (housekeeping, insight updates). */
export type DoltKind = 'Observation' | 'Digest' | 'Insight' | 'Commit';

/** One card of the coding KB view (obs-api GET /history/knowledge and
 *  GET /history/events). */
export interface DoltTimelineEvent extends BaseTimelineEvent {
  type: 'dolt';
  kind: DoltKind;
  /** Item cards: the entity ids this one was built from — an observation's
   *  for a digest, a digest's for an insight. Empty for commits. */
  sources: string[];
  /** Digests placed at their sources' time: when the digest itself was
   *  written (its `timestamp` is the latest source observation's). */
  writtenAt?: Date;
  project?: string | null;
  agent?: string | null;
  quality?: string | null;
  /** Commit cards only. */
  commitHash?: string;
  /** Commit cards only: km-core, observation, consolidation, gap-miner, ... */
  committer?: string;
  /** Commit cards only: entity rows per diff type. */
  stats?: {
    entitiesAdded: number;
    entitiesModified: number;
    entitiesRemoved: number;
    entitiesTouched: number;
  };
}

export type TimelineEvent = GitTimelineEvent | SpecTimelineEvent | DoltTimelineEvent;

export interface TimelinePeriod {
  start: Date;
  end: Date;
  events: TimelineEvent[];
}
