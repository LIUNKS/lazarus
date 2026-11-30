import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const { NavLink } = await import('./nav-link');

// SiteHeader is an async Server Component that reads the session, so it is checked from its source (no header test
// existed before 12-grimoire-and-curse-guidance).
const source = readFileSync(new URL('./site-header.tsx', import.meta.url), 'utf8');
const nav = source.slice(source.indexOf('<nav aria-label="Primary"'), source.indexOf('</nav>'));

describe('R3 navigation', () => {
  it('R3.1 has no Morgue link in the primary navigation (Requirement 3)', () => {
    expect(nav).not.toMatch(/>\s*Morgue\s*</);
    expect(nav).not.toContain('<NavLink href="/">');
  });

  it('R3.2 shows the Grimoire link first, to every viewer, then the Member links (Requirement 3)', () => {
    const links = [...nav.matchAll(/<NavLink href="([^"]+)">([^<]+)<\/NavLink>/g)].map((match) => [match[1], match[2]]);
    expect(links).toEqual([
      ['/grimoire', 'Grimoire'],
      ['/crypt', 'Crypt'],
      ['/import', 'Import'],
    ]);
    // The Grimoire link comes before the viewer check, so a Visitor sees it too.
    expect(nav.indexOf('href="/grimoire"')).toBeLessThan(nav.indexOf('{viewer ?'));
    expect(nav.indexOf('{viewer ?')).toBeLessThan(nav.indexOf('href="/crypt"'));
  });

  it('R3.3 keeps the logo link on / with the accessible name "Lazarus, The Morgue" (Requirement 3)', () => {
    expect(source).toMatch(/<Link href="\/" aria-label="Lazarus, The Morgue"/);
    // The name contains the visible text "Lazarus" (WCAG 2.5.3).
    expect(source).toContain('>Lazarus</span>');
  });

  it('R3.4 marks the Grimoire link as the current page on /grimoire only (Requirement 3)', () => {
    pathname = '/grimoire';
    expect(renderToStaticMarkup(<NavLink href="/grimoire">Grimoire</NavLink>)).toContain('aria-current="page"');
    pathname = '/crypt';
    expect(renderToStaticMarkup(<NavLink href="/grimoire">Grimoire</NavLink>)).not.toContain('aria-current');
  });
});
