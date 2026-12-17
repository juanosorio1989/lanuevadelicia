"use client";

import { useEffect } from "react";
import { revealDelta } from "@/lib/focus-reveal";

/**
 * WCAG 2.2 2.4.11 Focus Not Obscured: after keyboard focus moves, scroll just enough that the focused element
 * is not under a sticky or fixed bar. Bars opt in with `data-obscures="top" | "bottom"`; their heights are measured
 * when the frame runs, so nothing is hard-coded. `data-obscures="none"` (the skip link, which sits above the header)
 * only exempts an element from scrolling. `data-focus-box` marks the element a focus ring is drawn over (a card), and `data-focus-ring` marks
 * the link that draws it; that link is measured as the whole box (when the box fits between the bars) so the whole
 * ring is revealed. Other focusables in the card measure themselves. Focus inside a bar or a dialog never scrolls the page.
 */
export function FocusReveal(): null {
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      try {
        if (!target.matches(":focus-visible")) return;
      } catch {
        return; // Browsers without :focus-visible throw a SyntaxError; they keep native behavior.
      }
      if (target.closest("[data-obscures], dialog")) return;
      requestAnimationFrame(() => {
        if (document.activeElement !== target) return;
        let top = 0;
        for (const bar of document.querySelectorAll<HTMLElement>('[data-obscures="top"]')) {
          const r = bar.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          // Stuck only: a bar scrolled away with the page is not covering anything.
          if (Math.abs(r.top - parseFloat(getComputedStyle(bar).top)) <= 1) top = Math.max(top, r.bottom);
        }
        let bottom = window.innerHeight;
        for (const bar of document.querySelectorAll<HTMLElement>('[data-obscures="bottom"]')) {
          const r = bar.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          bottom = Math.min(bottom, r.top);
        }
        const air = 0.25 * parseFloat(getComputedStyle(document.documentElement).fontSize);
        // Only the element that draws the ring (`data-focus-ring`) is measured as its card box, and only when the
        // box fits between the bars; otherwise the target itself is measured.
        let rect = target.getBoundingClientRect();
        const box = target.matches("[data-focus-ring]") ? target.closest("[data-focus-box]") : null;
        if (box) {
          const b = box.getBoundingClientRect();
          if (b.height <= bottom - top - 2 * air) rect = b;
        }
        const delta = revealDelta(rect, { top, bottom }, air);
        if (delta !== 0) window.scrollBy({ top: delta, behavior: "instant" });
      });
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  return null;
}
