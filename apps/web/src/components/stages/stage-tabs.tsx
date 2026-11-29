'use client';

// The tombstone stepper as a tab list (13-stage-tabs). Before the script runs, or without JavaScript, it is a plain
// `nav` of links to the sections and every panel is shown (Plain_Mode). After the mount effect it follows the WAI-ARIA
// tabs pattern and shows one panel (Enhanced_Mode). The selection lives in the URL fragment.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { refreshMotion } from '@/animations/refresh-motion';
import { HexScannerIcon, LaboratoryIcon, SeanceIcon } from '@/components/icons';
import type { StageSummary } from '@/lib/stages/controls';
import { DEFAULT_TAB, nextTabIndex, panelId, STAGE_TAB_IDS, tabForHash, tabId, type StageTabId } from '@/lib/stages/tabs';
import { cn } from '@/lib/utils';

const ICONS = {
  'hex-scanner': <HexScannerIcon className="size-7 sm:size-[34px] text-curse-text" />,
  'seance-chamber': <SeanceIcon className="size-7 sm:size-[34px] text-spectral" />,
  laboratory: <LaboratoryIcon className="size-7 sm:size-[34px] text-verified" />,
} satisfies Record<StageTabId, ReactNode>;

/** Without scripting the `hidden` panels are shown again, so no content depends on the script. */
const NOSCRIPT_STYLE = '[data-stage-panel][hidden]{display:block}';

/** The fragment as an external store: it changes on back and forward, on a followed link, and on an edited URL. */
function subscribeToFragment(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  window.addEventListener('popstate', onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
    window.removeEventListener('popstate', onChange);
  };
}
const fragment = () => window.location.hash;
const noFragment = () => '';
const subscribeToNothing = () => () => undefined;
const onClient = () => true;
const onServer = () => false;

export function StageTabs({ summaries, panels }: { summaries: readonly StageSummary[]; panels: Record<StageTabId, ReactNode> }) {
  // The server snapshots (no fragment, not enhanced) are also used while hydrating, so the first client render matches
  // the server HTML; React then renders again with the client values, which is the entry into Enhanced_Mode.
  const hash = useSyncExternalStore(subscribeToFragment, fragment, noFragment);
  const enhanced = useSyncExternalStore(subscribeToNothing, onClient, onServer);
  // The last stage a fragment selected. A fragment that says nothing about the stage keeps it (Requirement 2.3).
  const [kept, setKept] = useState<StageTabId>(DEFAULT_TAB);
  const fromHash = tabForHash(hash);
  if (fromHash !== null && fromHash !== kept) setKept(fromHash);
  const selected = fromHash ?? kept;
  const tabs = useRef<Partial<Record<StageTabId, HTMLAnchorElement | null>>>({});
  const firstRender = useRef(true);

  const select = useCallback((id: StageTabId) => {
    // Replace the fragment without a history entry and without scrolling (Requirement 2 criterion 2). replaceState fires
    // no event, so the state update renders again and the fragment is read anew.
    if (window.location.hash !== `#${id}`) window.history.replaceState(window.history.state, '', `#${id}`);
    setKept(id);
  }, []);

  // A panel that was display: none gets the real positions of its scroll animations once it is shown.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const frame = window.requestAnimationFrame(refreshMotion);
    return () => window.cancelAnimationFrame(frame);
  }, [selected]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>, id: StageTabId) => {
    // A modified click keeps the browser behavior (new tab, new window, ...).
    if (!enhanced || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLAnchorElement>, index: number) => {
    if (!enhanced) return;
    if (event.key === ' ') {
      // A link does not react to Space by itself; a tab does.
      event.preventDefault();
      select(STAGE_TAB_IDS[index] ?? DEFAULT_TAB);
      return;
    }
    const next = nextTabIndex(event.key, index, STAGE_TAB_IDS.length);
    if (next === null) return;
    event.preventDefault();
    const id = STAGE_TAB_IDS[next] ?? DEFAULT_TAB;
    select(id);
    tabs.current[id]?.focus();
  };

  // The furthest stage that has started is the current step of the stepper (Plain_Mode only: tabs use aria-selected).
  const current = summaries.findLastIndex((summary) => summary.state !== 'Not started');

  return (
    <div className="space-y-10">
      <nav aria-label="Resurrection stages">
        <ol role={enhanced ? 'tablist' : undefined} aria-label={enhanced ? 'Resurrection stages' : undefined} className="grid grid-cols-3 gap-2 sm:gap-5">
          {summaries.map((summary, index) => {
            const verified = summary.id === 'laboratory' && summary.state === 'Verified';
            const isSelected = summary.id === selected;
            return (
              <li key={summary.id} role={enhanced ? 'presentation' : undefined}>
                <a
                  ref={(element) => {
                    tabs.current[summary.id] = element;
                  }}
                  id={tabId(summary.id)}
                  href={`#${summary.id}`}
                  role={enhanced ? 'tab' : undefined}
                  aria-selected={enhanced ? isSelected : undefined}
                  aria-controls={enhanced ? panelId(summary.id) : undefined}
                  tabIndex={enhanced ? (isSelected ? 0 : -1) : undefined}
                  aria-current={!enhanced && index === current ? 'step' : undefined}
                  data-selected={enhanced && isSelected ? '' : undefined}
                  onClick={(event) => onClick(event, summary.id)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className={cn(
                    'flex flex-col items-center min-h-11 gap-1.5 rounded-t-[60px] rounded-b-sm border border-b-[3px] px-1.5 pt-4 pb-3 sm:gap-2.5 sm:rounded-t-[120px] sm:rounded-b-md sm:px-5 sm:pt-7 sm:pb-5 text-center transition-colors hover:bg-secondary',
                    verified
                      ? 'border-verified bg-linear-to-b from-verified/15 to-card to-70% glow-verified'
                      : enhanced && isSelected
                        ? 'border-foreground bg-secondary'
                        : 'border-border bg-card',
                    // A verified Laboratory keeps its glow; when it is selected, a light inner ring marks the selection.
                    verified && enhanced && isSelected ? 'ring-2 ring-foreground ring-inset' : undefined,
                  )}
                >
                  {ICONS[summary.id]}
                  <span className="block font-serif text-sm leading-tight font-semibold sm:text-lg">{summary.name}</span>
                  <span className={cn('block text-xs sm:text-sm', verified ? 'font-medium text-verified' : 'text-muted-foreground')}>
                    {summary.state}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
      <noscript>
        <style>{NOSCRIPT_STYLE}</style>
      </noscript>
      {STAGE_TAB_IDS.map((id) => (
        <div
          key={id}
          id={panelId(id)}
          data-stage-panel
          role={enhanced ? 'tabpanel' : undefined}
          aria-labelledby={enhanced ? tabId(id) : undefined}
          hidden={id !== selected}
          className="space-y-10"
        >
          {panels[id]}
        </div>
      ))}
    </div>
  );
}
