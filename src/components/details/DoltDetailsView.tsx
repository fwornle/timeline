import React, { useEffect, useMemo, useState } from 'react';
import type { DoltTimelineEvent, TimelineEvent } from '../../data/types/TimelineEvent';
import { parseDescription, observationTitle, type DescriptionBlock } from '../../utils/doltDescription';
import { DoltRepositoryService, type DoltCommitDetail, type DoltCommitEntity, type KnowledgeItemDetail } from '../../data/services/DoltRepositoryService';
import { useAppDispatch, useAppSelector } from '../../store';
import { jumpToEvent } from '../../store/intents/uiIntents';

const service = new DoltRepositoryService();

const C = {
  // Theme tokens from index.css: they flip with body.theme-dark.
  strong: 'var(--color-text-primary-light)',
  text: 'var(--color-text-primary-light)',
  muted: 'var(--color-text-muted-light)',
  faint: 'var(--color-primary-500)',
  border: 'var(--color-border-light)',
  panel: 'var(--color-surface-elevated-light)',
  added: '#34d399',
  modified: '#fbbf24',
  removed: '#f87171',
};

const CHANGE = {
  added: { label: 'Added', color: C.added },
  modified: { label: 'Changed', color: C.modified },
  removed: { label: 'Removed', color: C.removed },
} as const;

/** What each committer is, in words. */
const COMMITTER_LABEL: Record<string, string> = {
  observation: 'Observation captured',
  consolidation: 'Consolidation',
  'km-core': 'Store housekeeping',
  'gap-miner': 'Gap miner',
  'migrate-kb-to-dolt': 'Migration',
  'migrate-cold-store': 'Migration',
};

const KIND_COLOR: Record<string, string> = {
  Observation: '#34d399',
  Digest: '#c084fc',
  Insight: '#fbbf24',
};

/** `code` spans and **bold** inside a line. */
function inline(text: string): React.ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean).map((part, i) => {
    if (part.startsWith('`')) {
      return <code key={i} style={{ background: 'var(--color-code-bg-light)', padding: '1px 5px', borderRadius: 4, fontSize: '0.85em', wordBreak: 'break-all' }}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

const Description: React.FC<{ text: string }> = ({ text }) => {
  const blocks: DescriptionBlock[] = useMemo(() => parseDescription(text), [text]);
  return (
    <div style={{ fontSize: 13, lineHeight: 1.6, color: C.text }}>
      {blocks.map((b, i) => {
        if (b.kind === 'field') {
          return (
            <p key={i} style={{ margin: '0 0 10px' }}>
              <strong style={{ color: C.strong }}>{b.label}:</strong> {inline(b.text)}
            </p>
          );
        }
        if (b.kind === 'heading') {
          return <h5 key={i} style={{ margin: '14px 0 6px', fontSize: 13, fontWeight: 700, color: C.strong }}>{b.text}</h5>;
        }
        if (b.kind === 'bullet') {
          return <div key={i} style={{ margin: '0 0 4px', paddingLeft: 16, textIndent: -12 }}>• {inline(b.text)}</div>;
        }
        return <p key={i} style={{ margin: '0 0 10px' }}>{inline(b.text)}</p>;
      })}
    </div>
  );
};

const Pill: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = C.muted }) => (
  <span style={{ display: 'inline-block', fontSize: 11, padding: '1px 8px', borderRadius: 999, border: `1px solid ${color}55`, color, marginRight: 6 }}>
    {children}
  </span>
);

/** Linked knowledge items as buttons that jump to their cards. Ids that
 *  are not loaded (filtered by a date range) are named, not linked. */
const LinkList: React.FC<{
  label: string;
  testId: string;
  itemTestId: string;
  ids: string[];
  emptyText?: string;
}> = ({ label, testId, itemTestId, ids, emptyText }) => {
  const dispatch = useAppDispatch();
  const events = useAppSelector((st) => st.timeline.events);
  const byId = useMemo(() => new Map<string, TimelineEvent>(events.map((e) => [e.id, e])), [events]);
  if (ids.length === 0 && !emptyText) return null;
  return (
    <div data-testid={testId} style={{ marginTop: 14 }}>
      <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, fontWeight: 600 }}>{label}</div>
      {ids.length === 0 && <div style={{ fontSize: 12, color: C.faint }}>{emptyText}</div>}
      {ids.map((id) => {
        const e = byId.get(id);
        if (!e || e.type !== 'dolt') {
          return (
            <div key={id} style={{ fontSize: 12, color: C.faint, marginBottom: 4 }}>
              {id.slice(0, 8)}… <span style={{ fontStyle: 'italic' }}>(not loaded)</span>
            </div>
          );
        }
        const color = KIND_COLOR[e.kind] ?? '#60a5fa';
        return (
          <button
            key={id}
            type="button"
            data-testid={itemTestId}
            onClick={() => dispatch(jumpToEvent(e.id))}
            style={{ display: 'block', width: '100%', textAlign: 'left', background: `${color}14`, border: `1px solid ${color}59`, borderRadius: 6, padding: '6px 8px', marginBottom: 4, cursor: 'pointer', color: C.text, fontSize: 12 }}
          >
            <span style={{ color }}>{e.kind} → </span>
            {e.title.slice(0, 110)}
            <span style={{ color: C.faint }}> · {e.timestamp.toLocaleString()}</span>
          </button>
        );
      })}
    </div>
  );
};

/** The loaded items built from `id` (digests of an observation, insights
 *  of a digest). */
function useUsedBy(id: string): string[] {
  const events = useAppSelector((st) => st.timeline.events);
  return useMemo(
    () => events.filter((e) => e.type === 'dolt' && e.sources.includes(id)).map((e) => e.id),
    [events, id],
  );
}

/** One observation, digest or insight: its full text, what it was built
 *  from and what was built from it. */
const KnowledgeItemView: React.FC<{ event: DoltTimelineEvent }> = ({ event }) => {
  const [detail, setDetail] = useState<KnowledgeItemDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const usedBy = useUsedBy(event.id);

  useEffect(() => {
    let live = true;
    setDetail(null);
    setError(null);
    service.getItem(event.id).then(
      (d) => live && setDetail(d),
      (e: Error) => live && setError(e.message),
    );
    return () => { live = false; };
  }, [event.id]);

  const color = KIND_COLOR[event.kind] ?? C.muted;
  const i = detail?.info ?? {};
  const meta = [event.project, event.agent, event.quality && `quality: ${event.quality}`].filter(Boolean).join(' · ');
  const sourceLabel = event.kind === 'Digest' ? 'BUILT FROM OBSERVATIONS' : 'BUILT FROM DIGESTS';
  const usedLabel = event.kind === 'Observation' ? 'DIGESTED INTO' : 'USED BY INSIGHTS';
  return (
    <div data-testid="dolt-details" style={{ padding: '24px 28px 40px 32px' }}>
      <div style={{ fontSize: 11, letterSpacing: 1, color, fontWeight: 700, marginBottom: 6 }}>
        KNOWLEDGE BASE · {event.kind.toUpperCase()}
      </div>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: C.strong, margin: '0 0 8px', lineHeight: 1.3, wordBreak: 'break-word' }}>
        {event.title}
      </h2>
      <div style={{ fontSize: 12, color: C.muted, marginBottom: 4 }}>
        {event.writtenAt
          ? <>Work ended {event.timestamp.toLocaleString()} · digest written {event.writtenAt.toLocaleString()}</>
          : event.timestamp.toLocaleString()}
      </div>
      {meta && <div style={{ fontSize: 12, color: C.faint, marginBottom: 16 }}>{meta}</div>}

      {error && <p style={{ color: C.removed, fontSize: 13 }}>{error}</p>}
      {!detail && !error && <p style={{ color: C.muted, fontSize: 13 }}>Loading…</p>}
      {detail?.description && <Description text={detail.description} />}
      {i.filesTouched && i.filesTouched.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, fontWeight: 600 }}>FILES</div>
          {i.filesTouched.map((f) => (
            <div key={f} style={{ fontSize: 12, fontFamily: 'ui-monospace, monospace', color: C.text, wordBreak: 'break-all', marginBottom: 2 }}>{f}</div>
          ))}
        </div>
      )}

      {event.kind !== 'Observation' && (
        <LinkList
          label={sourceLabel}
          testId="item-sources"
          itemTestId="item-source"
          ids={event.sources}
          emptyText={event.kind === 'Digest' && (i.observationIds?.length ?? 0) > 0
            ? `Cites ${i.observationIds!.length} observation id(s) that are not in the KB.`
            : 'No recorded sources.'}
        />
      )}
      {event.kind !== 'Insight' && (
        <LinkList
          label={usedLabel}
          testId="item-used-by"
          itemTestId="item-target"
          ids={usedBy}
          emptyText={event.kind === 'Observation' ? 'Not digested yet.' : 'No insight cites this digest.'}
        />
      )}

      <div style={{ marginTop: 24, paddingTop: 12, borderTop: `1px solid ${C.border}`, fontSize: 11, color: C.faint, fontFamily: 'ui-monospace, monospace' }}>
        {event.kind.toLowerCase()} {event.id}
      </div>
    </div>
  );
};

const EntityCard: React.FC<{ e: DoltCommitEntity }> = ({ e }) => {
  const [open, setOpen] = useState(false);
  const ch = CHANGE[e.change];
  const i = e.info;
  const meta = [i.agent, i.project, i.date].filter(Boolean).join(' · ');
  return (
    <div style={{ border: `1px solid ${C.border}`, borderLeft: `3px solid ${ch.color}`, borderRadius: 8, background: C.panel, padding: '12px 14px', marginBottom: 12 }}>
      <div style={{ marginBottom: 6 }}>
        <Pill color={ch.color}>{ch.label}</Pill>
        {e.ontologyClass && <Pill>{e.ontologyClass}</Pill>}
        {i.quality && <Pill>quality: {i.quality}</Pill>}
      </div>
      {e.ontologyClass !== 'Observation' && (
        <div style={{ fontSize: 14, fontWeight: 600, color: C.strong, marginBottom: 4, wordBreak: 'break-word' }}>
          {titleOf(e) ?? 'Untitled entity'}
        </div>
      )}
      {meta && <div style={{ fontSize: 11, color: C.faint, marginBottom: 8 }}>{meta}</div>}
      {e.description && <Description text={e.description} />}
      {i.filesTouched && i.filesTouched.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, fontWeight: 600 }}>FILES</div>
          {i.filesTouched.map((f) => (
            <div key={f} style={{ fontSize: 12, fontFamily: 'ui-monospace, monospace', color: C.text, wordBreak: 'break-all', marginBottom: 2 }}>{f}</div>
          ))}
        </div>
      )}
      {i.observationIds && i.observationIds.length > 0 && (
        <div style={{ marginTop: 8, fontSize: 12, color: C.muted }}>
          Consolidates {i.sourceCount ?? i.observationIds.length} observation{(i.sourceCount ?? i.observationIds.length) === 1 ? '' : 's'}
          <button type="button" onClick={() => setOpen(!open)} style={{ marginLeft: 8, background: 'none', border: 'none', color: '#60a5fa', cursor: 'pointer', fontSize: 12, padding: 0 }}>
            {open ? 'hide ids' : 'show ids'}
          </button>
          {open && i.observationIds.map((id) => (
            <div key={id} style={{ fontFamily: 'ui-monospace, monospace', fontSize: 11, color: C.faint }}>{id}</div>
          ))}
        </div>
      )}
    </div>
  );
};

/** An entity's readable title. Stored observation names are cut at 80
 *  characters, so an observation uses the full Intent line instead. */
function titleOf(e: DoltCommitEntity): string | null {
  if (e.ontologyClass === 'Observation') {
    return observationTitle(e.description) ?? (e.name ? e.name.replace(/^Intent:\s*/, '') : null);
  }
  return e.name ? e.name.replace(/^Intent:\s*/, '') : null;
}

/** Human headline for a commit: what the first entity is, not the hash. */
function headline(event: DoltTimelineEvent, detail: DoltCommitDetail | null): string {
  const first = detail?.entities[0];
  const t = first ? titleOf(first) : null;
  if (t) {
    const more = detail!.entities.length - 1;
    return more > 0 ? `${t} (+${more} more)` : t;
  }
  return event.title;
}

/** One KB commit that added no knowledge item: its entity diff. */
const CommitView: React.FC<{ event: DoltTimelineEvent }> = ({ event }) => {
  const [detail, setDetail] = useState<DoltCommitDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setDetail(null);
    setError(null);
    service.getCommit(event.commitHash ?? event.id).then(
      (d) => live && setDetail(d),
      (e: Error) => live && setError(e.message),
    );
    return () => { live = false; };
  }, [event.commitHash]);

  const s = event.stats ?? { entitiesAdded: 0, entitiesModified: 0, entitiesRemoved: 0, entitiesTouched: 0 };
  const committer = event.committer ?? 'km-core';
  const what = COMMITTER_LABEL[committer] ?? committer;
  const counts = [
    s.entitiesAdded > 0 && `${s.entitiesAdded} added`,
    s.entitiesModified > 0 && `${s.entitiesModified} changed`,
    s.entitiesRemoved > 0 && `${s.entitiesRemoved} removed`,
  ].filter(Boolean).join(' · ') || 'No entity changes';

  return (
    <div data-testid="dolt-details" style={{ padding: '24px 28px 40px 32px' }}>
      <div style={{ fontSize: 11, letterSpacing: 1, color: C.muted, fontWeight: 700, marginBottom: 6 }}>
        KNOWLEDGE BASE · {what.toUpperCase()}
      </div>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: C.strong, margin: '0 0 8px', lineHeight: 1.3, wordBreak: 'break-word' }}>
        {headline(event, detail)}
      </h2>
      <div style={{ fontSize: 12, color: C.muted, marginBottom: 4 }}>
        {event.timestamp.toLocaleString()} · {counts}
      </div>
      {detail && (detail.relationsChanged > 0 || detail.recordsChanged > 0) && (
        <div style={{ fontSize: 12, color: C.faint, marginBottom: 4 }}>
          Also {detail.relationsChanged} relation{detail.relationsChanged === 1 ? '' : 's'} and {detail.recordsChanged} record{detail.recordsChanged === 1 ? '' : 's'} changed
        </div>
      )}
      <div style={{ fontSize: 12, color: C.faint, marginBottom: 20, wordBreak: 'break-word' }}>{event.description ?? event.title}</div>

      {error && <p style={{ color: C.removed, fontSize: 13 }}>{error}</p>}
      {!detail && !error && <p style={{ color: C.muted, fontSize: 13 }}>Loading…</p>}
      {detail && detail.entities.length === 0 && (
        <p style={{ color: C.muted, fontSize: 13 }}>This commit changed no entities (store housekeeping).</p>
      )}
      {detail?.entities.slice(0, 50).map((e) => <EntityCard key={`${e.change}-${e.id}`} e={e} />)}
      {detail && detail.entities.length > 50 && (
        <p style={{ fontSize: 12, color: C.faint }}>+{detail.entities.length - 50} more entities not shown</p>
      )}

      <div style={{ marginTop: 24, paddingTop: 12, borderTop: `1px solid ${C.border}`, fontSize: 11, color: C.faint, fontFamily: 'ui-monospace, monospace' }}>
        commit {event.commitHash}
      </div>
    </div>
  );
};

const DoltDetailsView: React.FC<{ event: DoltTimelineEvent }> = ({ event }) =>
  event.kind === 'Commit' ? <CommitView event={event} /> : <KnowledgeItemView event={event} />;

export default DoltDetailsView;
