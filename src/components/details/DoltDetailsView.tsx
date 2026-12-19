import React, { useEffect, useMemo, useState } from 'react';
import type { DoltTimelineEvent } from '../../data/types/TimelineEvent';
import { DoltRepositoryService, type DoltCommitDetail, type DoltCommitEntity } from '../../data/services/DoltRepositoryService';

const service = new DoltRepositoryService();

const C = {
  text: '#e2e8f0',
  muted: '#94a3b8',
  faint: '#64748b',
  border: 'rgba(71, 85, 105, 0.5)',
  panel: 'rgba(30, 41, 59, 0.7)',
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
};

const KNOWN_LABELS = ['Intent', 'Approach', 'Artifacts', 'Result', 'Status', 'Outcome', 'Context'];
const LABEL_RE = new RegExp(`^(${KNOWN_LABELS.join('|')}):\\s*(.*)$`);

type Block =
  | { kind: 'field'; label: string; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'bullet'; text: string }
  | { kind: 'para'; text: string };

/** Observations are "Intent: … / Approach: … / Artifacts: … / Result: …";
 *  insights are markdown (`## Purpose`, `- bullets`); digests are prose. */
function parseDescription(desc: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length > 0) blocks.push({ kind: 'para', text: para.join(' ') });
    para = [];
  };
  for (const raw of desc.split('\n')) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    const field = LABEL_RE.exec(line);
    const heading = /^#{1,4}\s+(.*)$/.exec(line);
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    if (field) { flush(); blocks.push({ kind: 'field', label: field[1], text: field[2] }); }
    else if (heading) { flush(); blocks.push({ kind: 'heading', text: heading[1] }); }
    else if (bullet) { flush(); blocks.push({ kind: 'bullet', text: bullet[1] }); }
    else para.push(line);
  }
  flush();
  return blocks;
}

/** `code` spans and **bold** inside a line. */
function inline(text: string): React.ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean).map((part, i) => {
    if (part.startsWith('`')) {
      return <code key={i} style={{ background: 'rgba(15,23,42,0.8)', padding: '1px 5px', borderRadius: 4, fontSize: '0.85em', wordBreak: 'break-all' }}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

const Description: React.FC<{ text: string }> = ({ text }) => {
  const blocks = useMemo(() => parseDescription(text), [text]);
  return (
    <div style={{ fontSize: 13, lineHeight: 1.6, color: C.text }}>
      {blocks.map((b, i) => {
        if (b.kind === 'field') {
          return (
            <p key={i} style={{ margin: '0 0 10px' }}>
              <strong style={{ color: '#fff' }}>{b.label}:</strong> {inline(b.text)}
            </p>
          );
        }
        if (b.kind === 'heading') {
          return <h5 key={i} style={{ margin: '14px 0 6px', fontSize: 13, fontWeight: 700, color: '#fff' }}>{b.text}</h5>;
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
        <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 4, wordBreak: 'break-word' }}>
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
  if (e.ontologyClass === 'Observation' && e.description) {
    const m = /^Intent:\s*(.+)$/m.exec(e.description);
    if (m) return m[1];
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

const DoltDetailsView: React.FC<{ event: DoltTimelineEvent }> = ({ event }) => {
  const [detail, setDetail] = useState<DoltCommitDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setDetail(null);
    setError(null);
    service.getCommit(event.commitHash).then(
      (d) => live && setDetail(d),
      (e: Error) => live && setError(e.message),
    );
    return () => { live = false; };
  }, [event.commitHash]);

  const s = event.stats;
  const what = COMMITTER_LABEL[event.committer] ?? event.committer;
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
      <h2 style={{ fontSize: 18, fontWeight: 700, color: '#fff', margin: '0 0 8px', lineHeight: 1.3, wordBreak: 'break-word' }}>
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
      <div style={{ fontSize: 12, color: C.faint, marginBottom: 20, wordBreak: 'break-word' }}>{event.title}</div>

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

export default DoltDetailsView;
