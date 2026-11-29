import Link from 'next/link';
import { SeverityGlyph } from '@/components/stages/severity-glyph';
import { CURSE_TYPES, SEVERITIES } from '@/lib/glossary/terms';

/**
 * What the glyphs and severities of the Hex Scanner mean (12-grimoire-and-curse-guidance, Requirement 5). A native
 * details element, closed by default, so it works without JavaScript. The texts come from the Glossary_Module.
 */
export function SeverityLegend() {
  const labelOf = (curseType: string) => CURSE_TYPES.find((entry) => entry.curseType === curseType)?.label ?? curseType;
  return (
    <details data-reveal className="panel px-5 py-3 text-sm">
      <summary className="cursor-pointer font-medium">What the symbols mean</summary>
      <ul className="mt-3 space-y-3">
        {SEVERITIES.map((entry) => (
          <li key={entry.severity} className="space-y-1">
            <p className="flex flex-wrap items-center gap-2">
              <span aria-hidden="true" className="text-curse-text">
                <SeverityGlyph severity={entry.severity} className="size-4" />
              </span>
              <span className="font-medium">{entry.label}</span>
              <span className="text-muted-foreground">({entry.rank})</span>
            </p>
            <p className="leading-relaxed text-muted-foreground">{entry.meaning}</p>
            <p className="text-muted-foreground">Curse types: {entry.curseTypes.map(labelOf).join(', ')}.</p>
          </li>
        ))}
      </ul>
      <p className="mt-3">
        <Link href="/grimoire" className="underline underline-offset-4">
          All terms in the Grimoire
        </Link>
      </p>
    </details>
  );
}
