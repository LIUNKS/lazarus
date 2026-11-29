'use client';

// Recomputes the scroll triggers after a stage tab opens (13-stage-tabs, Requirement 6). A trigger inside a panel that
// was `display: none` had no real position; after the refresh it plays when it enters the viewport, or at once when its
// panel is already in view. Triggers with `once: true` that already fired keep their final state. Nothing here animates
// the tab change itself, so reduced motion needs no extra rule.
import { ScrollTrigger } from './gsap';

export function refreshMotion(): void {
  ScrollTrigger.refresh();
}
