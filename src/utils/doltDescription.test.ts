import { describe, it, expect } from 'vitest';
import { parseDescription, observationTitle } from './doltDescription';

describe('parseDescription', () => {
  it('parses observation fields (Intent/Approach/Artifacts/Result)', () => {
    const blocks = parseDescription([
      'Intent: Hide zero-token rows in the list.',
      'Approach: Filter in the page rendering.',
      'Artifacts: edited `src/pages/token-usage.tsx`',
      'Result: Verified on the dashboard.',
    ].join('\n'));
    expect(blocks).toEqual([
      { kind: 'field', label: 'Intent', text: 'Hide zero-token rows in the list.' },
      { kind: 'field', label: 'Approach', text: 'Filter in the page rendering.' },
      { kind: 'field', label: 'Artifacts', text: 'edited `src/pages/token-usage.tsx`' },
      { kind: 'field', label: 'Result', text: 'Verified on the dashboard.' },
    ]);
  });

  it('parses insight markdown (headings, bullets, paragraphs)', () => {
    const blocks = parseDescription([
      '## Purpose',
      'Shows token consumption per provider.',
      '',
      '## Architecture',
      '- Filters out zero-token entries',
      '- Keeps zero-cost rows',
      '',
      'A trailing paragraph.',
    ].join('\n'));
    expect(blocks).toEqual([
      { kind: 'heading', text: 'Purpose' },
      { kind: 'para', text: 'Shows token consumption per provider.' },
      { kind: 'heading', text: 'Architecture' },
      { kind: 'bullet', text: 'Filters out zero-token entries' },
      { kind: 'bullet', text: 'Keeps zero-cost rows' },
      { kind: 'para', text: 'A trailing paragraph.' },
    ]);
  });

  it('joins wrapped prose lines into one paragraph', () => {
    const blocks = parseDescription('Digests are prose.\nThey span lines.');
    expect(blocks).toEqual([{ kind: 'para', text: 'Digests are prose. They span lines.' }]);
  });

  it('returns no blocks for empty descriptions', () => {
    expect(parseDescription('')).toEqual([]);
  });
});

describe('observationTitle', () => {
  it('takes the full Intent line, not the truncated name', () => {
    const d = 'Intent: A long sentence that would be truncated in the entity name.\nApproach: Whatever.';
    expect(observationTitle(d)).toBe('A long sentence that would be truncated in the entity name.');
  });

  it('returns null without an Intent field', () => {
    expect(observationTitle('Approach: Something.')).toBeNull();
    expect(observationTitle(null)).toBeNull();
  });
});
