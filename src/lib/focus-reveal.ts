/** Viewport px: the lowest bottom of the top bars and the highest top of the bottom bars. */
export type Edges = { top: number; bottom: number };

/**
 * How far to `window.scrollBy` (top delta) so a focused element is not hidden by sticky bars.
 * Negative scrolls up, 0 leaves the page alone. `air` is extra breathing room in px.
 * An element taller than the visible gap is aligned to the top edge.
 */
export function revealDelta(target: { top: number; bottom: number }, edges: Edges, air: number): number {
  const top = edges.top + air;
  const bottom = edges.bottom - air;
  if (target.top < top) return target.top - top;
  if (target.bottom > bottom) return Math.min(target.bottom - bottom, target.top - top);
  return 0;
}
