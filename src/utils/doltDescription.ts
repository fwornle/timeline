/**
 * Parsing of knowledge-base entity descriptions into display blocks.
 *
 * Observations are "Intent: … / Approach: … / Artifacts: … / Result: …"
 * lines; insights are markdown (`## Purpose`, `- bullets`); digests are
 * plain prose.
 */

const KNOWN_LABELS = ['Intent', 'Approach', 'Artifacts', 'Result', 'Status', 'Outcome', 'Context'];
const LABEL_RE = new RegExp(`^(${KNOWN_LABELS.join('|')}):\\s*(.*)$`);

export type DescriptionBlock =
  | { kind: 'field'; label: string; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'bullet'; text: string }
  | { kind: 'para'; text: string };

export function parseDescription(desc: string): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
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

/** An observation's stored name is cut at ~80 characters; the full Intent
 *  line in the description is the readable title. */
export function observationTitle(description: string | null): string | null {
  if (!description) return null;
  const m = /^Intent:\s*(.+)$/m.exec(description);
  return m ? m[1] : null;
}
