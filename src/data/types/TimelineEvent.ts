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

/** One commit of the coding KB's Dolt history (obs-api GET /history/events). */
export interface DoltTimelineEvent extends BaseTimelineEvent {
  type: 'dolt';
  commitHash: string;
  /** Dolt committer: km-core, observation, consolidation, gap-miner, ... */
  committer: string;
  /** Replaces git's lines added/deleted: entity rows per diff type. */
  stats: {
    entitiesAdded: number;
    entitiesModified: number;
    entitiesRemoved: number;
    entitiesTouched: number;
  };
  /** What the commit is about, for layout: the first added entity's class
   *  ('Observation', 'Digest', ...) or null for updates/removals. */
  kind: string | null;
  /** Entities this commit added. A Digest lists the observation entity ids
   *  it was built from (`derivedFrom`). */
  added: Array<{ id: string; ontologyClass: string | null; derivedFrom?: string[] }>;
}

export type TimelineEvent = GitTimelineEvent | SpecTimelineEvent | DoltTimelineEvent;

export interface TimelinePeriod {
  start: Date;
  end: Date;
  events: TimelineEvent[];
}
