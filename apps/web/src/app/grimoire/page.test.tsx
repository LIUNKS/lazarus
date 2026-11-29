import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CORPSE_STATUSES, CURSE_TYPES, LAB_STATES, PLACES, RESURRECTION_TERMS, SEVERITIES } from '@/lib/glossary/terms';
import { containsForbiddenTerm } from '@/lib/stages/wording';
import GrimoirePage, { metadata } from './page';

const html = renderToStaticMarkup(<GrimoirePage />);
const text = html.replace(/<[^>]+>/g, ' ');

describe('R2 the Grimoire', () => {
  it('R2.6 sets the document title (Requirement 2)', () => {
    expect(metadata).toEqual({ title: 'The Grimoire' });
  });

  it('R2.2 shows the heading, one introduction, and the six sections in order (Requirement 2)', () => {
    expect(html).toContain('<h1 class="text-4xl font-bold tracking-wide sm:text-5xl">The Grimoire</h1>');
    const headings = [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((match) => match[1]);
    expect(headings).toEqual(['Places', 'The resurrection', 'Severities', 'Curse types', 'Corpse statuses', 'Laboratory states']);
  });

  it('R2.3 renders each section as a description list with an anchor on each term (Requirement 2)', () => {
    expect((html.match(/<dl /g) ?? []).length).toBe(6);
    for (const entry of [...PLACES, ...RESURRECTION_TERMS, ...SEVERITIES, ...CURSE_TYPES, ...CORPSE_STATUSES, ...LAB_STATES]) {
      expect(html, entry.anchor).toMatch(new RegExp(`<dt id="${entry.anchor}" class="[^"]*scroll-mt-20`));
    }
    expect((html.match(/<dt /g) ?? []).length).toBe((html.match(/<dd /g) ?? []).length);
  });

  it('R2.4 shows each severity with a decorative glyph, label, rank, meaning, and links to its curse types (Requirement 2)', () => {
    for (const entry of SEVERITIES) {
      const block = html.slice(html.indexOf(`<dt id="${entry.anchor}"`), html.indexOf('</dd>', html.indexOf(`<dt id="${entry.anchor}"`)));
      expect(block).toContain('<span aria-hidden="true"');
      expect(block).toContain(entry.label);
      expect(block).toContain(entry.rank);
      expect(block).toContain(entry.meaning);
      for (const curseType of entry.curseTypes) expect(block).toContain(`href="#${CURSE_TYPES.find((item) => item.curseType === curseType)!.anchor}"`);
    }
  });

  it('R2.5 R1.7 shows each curse type with its technical name in code type, label, severity, description, and strategy (Requirement 2)', () => {
    for (const entry of CURSE_TYPES) {
      const start = html.indexOf(`<dt id="${entry.anchor}"`);
      const block = html.slice(start, html.indexOf('</dd>', start));
      expect(block).toContain(`>${entry.curseType}</code>`);
      expect(block).toContain(entry.label);
      expect(block).toContain(entry.severity === 'BLOOD_CURSE' ? 'BLOOD CURSE' : entry.severity);
      expect(block).toContain(entry.description);
      expect(block).toContain('Exorcism strategy: ');
      expect(block).toContain(entry.strategy);
    }
  });

  it('R2.1 reads no database and calls no LLM (Requirement 2)', () => {
    const source = readFileSync(new URL('./page.tsx', import.meta.url), 'utf8');
    expect(source).not.toMatch(/supabase|@\/lib\/data\/(?!types)|@\/lib\/llm|@\/lib\/pipeline|server-only|cookies|headers\(/);
    expect(source).not.toContain('export const dynamic');
  });

  it('R1.6 contains no Forbidden_Term (Requirement 1)', () => {
    expect(containsForbiddenTerm(text)).toBe(false);
  });
});
