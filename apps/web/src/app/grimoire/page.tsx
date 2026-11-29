import type { ReactNode } from 'react';
import { SeverityGlyph } from '@/components/stages/severity-glyph';
import {
  CORPSE_STATUSES,
  CURSE_TYPES,
  curseTypeAnchor,
  LAB_STATES,
  PLACES,
  RESURRECTION_TERMS,
  SEVERITIES,
  severityAnchor,
  type TermEntry,
} from '@/lib/glossary/terms';
import { curseLabel, severityLabel } from '@/lib/stages/scanner-view';

// A static dictionary (12-grimoire-and-curse-guidance, Requirement 2). It reads no database and calls no LLM, so
// Visitors and Members see the same page.
export const metadata = { title: 'The Grimoire' };

const TERM = 'scroll-mt-20 font-semibold text-foreground';
const DEFINITION = 'mt-1 text-muted-foreground';
const LINK = 'underline underline-offset-4 hover:text-foreground';

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="panel space-y-4 px-5 py-5 sm:px-6">
      <h2 id={id} className="text-2xl font-semibold tracking-wide">
        {title}
      </h2>
      <dl className="space-y-4 text-sm leading-relaxed">{children}</dl>
    </section>
  );
}

function Terms({ entries }: { entries: readonly TermEntry[] }) {
  return entries.map((entry) => (
    <div key={entry.anchor}>
      <dt id={entry.anchor} className={TERM}>
        {entry.term}
      </dt>
      <dd className={DEFINITION}>{entry.definition}</dd>
    </div>
  ));
}

export default function GrimoirePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-4xl font-bold tracking-wide sm:text-5xl">The Grimoire</h1>
        <p className="text-muted-foreground">The words, symbols, and states that Lazarus shows, and what each one means.</p>
      </header>

      <Section id="grimoire-places" title="Places">
        <Terms entries={PLACES} />
      </Section>

      <Section id="grimoire-resurrection" title="The resurrection">
        <Terms entries={RESURRECTION_TERMS} />
      </Section>

      <Section id="grimoire-severities" title="Severities">
        {SEVERITIES.map((entry) => (
          <div key={entry.anchor}>
            <dt id={entry.anchor} className={`${TERM} flex items-center gap-2`}>
              <span aria-hidden="true" className="text-curse-text">
                <SeverityGlyph severity={entry.severity} className="size-4" />
              </span>
              {entry.label}
              <span className="font-normal text-muted-foreground">({entry.rank})</span>
            </dt>
            <dd className={DEFINITION}>
              <p>{entry.meaning}</p>
              <p className="mt-1">
                Curse types:{' '}
                {entry.curseTypes.map((curseType, index) => (
                  <span key={curseType}>
                    {index > 0 ? ', ' : null}
                    <a href={`#${curseTypeAnchor(curseType)}`} className={LINK}>
                      {curseLabel(curseType)}
                    </a>
                  </span>
                ))}
                .
              </p>
            </dd>
          </div>
        ))}
      </Section>

      <Section id="grimoire-curse-types" title="Curse types">
        {CURSE_TYPES.map((entry) => (
          <div key={entry.anchor}>
            <dt id={entry.anchor} className={`${TERM} flex flex-wrap items-center gap-2`}>
              {entry.label}
              <code className="rounded-sm bg-secondary px-1.5 py-0.5 font-mono text-xs font-normal text-secondary-foreground">{entry.curseType}</code>
            </dt>
            <dd className={`${DEFINITION} space-y-1`}>
              <p>
                Severity:{' '}
                <a href={`#${severityAnchor(entry.severity)}`} className={LINK}>
                  {severityLabel(entry.severity)}
                </a>
              </p>
              <p>{entry.description}</p>
              <p>
                <span className="font-medium text-foreground">Exorcism strategy: </span>
                {entry.strategy}
              </p>
            </dd>
          </div>
        ))}
      </Section>

      <Section id="grimoire-statuses" title="Corpse statuses">
        <Terms entries={CORPSE_STATUSES} />
      </Section>

      <Section id="grimoire-lab-states" title="Laboratory states">
        <Terms entries={LAB_STATES} />
      </Section>
    </div>
  );
}
