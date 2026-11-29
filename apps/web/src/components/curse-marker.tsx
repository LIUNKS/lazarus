'use client';

// The control in the margin of a cursed source line (12-grimoire-and-curse-guidance, Requirement 4). It gets plain data
// from the server-rendered CodeView and imports only types from the stage modules, so no scanner code reaches the client.
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { SeverityGlyph } from '@/components/stages/severity-glyph';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { LineMarker } from '@/lib/stages/line-markers';

const HOVER_QUERY = '(hover: hover) and (pointer: fine)';
const OPEN_DELAY_MS = 200;
const CLOSE_DELAY_MS = 150;

type OpenedBy = 'press' | 'hover';

// At most one Curse_Popover is open at a time: opening one closes the previous one.
let openMarker: { close: () => void } | null = null;

export function CurseMarker({ marker, label }: { marker: LineMarker; label: string }) {
  const [open, setOpen] = useState(false);
  const [openedBy, setOpenedBy] = useState<OpenedBy>('press');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const state = useRef<{ open: boolean; openedBy: OpenedBy }>({ open: false, openedBy: 'press' });
  // The identity of this marker in the at-most-one-open rule.
  const self = useRef<{ close: () => void }>({ close: () => undefined });
  // True while the popover closes because the reader followed one of its in-page links. Focus then stays where the link
  // took it: returning it to the marker would scroll the page back to the source line.
  const navigating = useRef(false);

  const clearTimer = useCallback(() => {
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
    }
  }, []);

  const close = useCallback(() => {
    state.current.open = false;
    setOpen(false);
    if (openMarker === self.current) openMarker = null;
  }, []);

  useEffect(() => {
    const me = self.current;
    me.close = close;
    // An unmounted marker leaves the at-most-one-open rule.
    return () => {
      if (openMarker === me) openMarker = null;
    };
  }, [close]);

  const show = useCallback(
    (by: OpenedBy) => {
      if (openMarker !== null && openMarker !== self.current) openMarker.close();
      openMarker = self.current;
      state.current = { open: true, openedBy: by };
      setOpenedBy(by);
      setOpen(true);
    },
    [],
  );

  const scheduleClose = useCallback(() => {
    clearTimer();
    timer.current = window.setTimeout(close, CLOSE_DELAY_MS);
  }, [clearTimer, close]);

  // Hover opens the popover only on a device with a fine pointer that can hover (a mouse or a trackpad).
  useEffect(() => {
    const line = triggerRef.current?.closest('li');
    if (!line || typeof window.matchMedia !== 'function' || !window.matchMedia(HOVER_QUERY).matches) return;
    const enter = () => {
      clearTimer();
      if (state.current.open) return;
      timer.current = window.setTimeout(() => show('hover'), OPEN_DELAY_MS);
    };
    const leave = () => {
      clearTimer();
      if (state.current.open && state.current.openedBy === 'hover') scheduleClose();
    };
    line.addEventListener('pointerenter', enter);
    line.addEventListener('pointerleave', leave);
    return () => {
      line.removeEventListener('pointerenter', enter);
      line.removeEventListener('pointerleave', leave);
      clearTimer();
    };
  }, [clearTimer, scheduleClose, show]);

  const onOpenChange = (next: boolean) => {
    clearTimer();
    if (next) show('press');
    else close();
  };

  // A press on a popover that hover opened keeps it open and makes it a pressed one.
  const onTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (state.current.open && state.current.openedBy === 'hover') {
      event.preventDefault();
      clearTimer();
      state.current.openedBy = 'press';
      setOpenedBy('press');
    }
  };

  const hovered = openedBy === 'hover';

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          aria-label={label}
          onClick={onTriggerClick}
          className="flex h-6 w-7 items-center justify-center rounded-sm text-curse-text hover:bg-curse/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <SeverityGlyph severity={marker.severity} className="size-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        className="max-w-sm space-y-4 font-sans text-sm"
        onPointerEnter={clearTimer}
        onPointerLeave={() => {
          if (state.current.openedBy === 'hover') scheduleClose();
        }}
        onOpenAutoFocus={(event) => {
          if (hovered) event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          if (hovered || navigating.current) event.preventDefault();
          navigating.current = false;
        }}
      >
        <CurseMarkerDetails
          marker={marker}
          onNavigate={() => {
            navigating.current = true;
            close();
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

/** The curses of one line, as plain text and links. Stored text is rendered as text children only, never as markup. */
export function CurseMarkerDetails({ marker, onNavigate }: { marker: LineMarker; onNavigate?: () => void }) {
  return (
    <>
      <p className="text-xs text-muted-foreground">Line {marker.line}</p>
      {marker.items.map((item) => (
        <div key={item.id} className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{item.label}</span>
            <Badge className="bg-curse text-curse-foreground">
              <SeverityGlyph severity={item.severity} />
              {item.severityLabel}
            </Badge>
          </div>
          <p className="leading-relaxed">{item.description}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <a href={`#curse-${item.id}`} className="underline underline-offset-4" onClick={onNavigate}>
              Details in the Hex Scanner
            </a>
            <a href={item.grimoireHref} className="underline underline-offset-4">
              {item.label} in the Grimoire
            </a>
          </p>
        </div>
      ))}
    </>
  );
}
