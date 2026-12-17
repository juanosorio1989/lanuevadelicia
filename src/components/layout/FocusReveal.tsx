"use client";

import { useEffect } from "react";
import { revealDelta } from "@/lib/focus-reveal";

/**
 * WCAG 2.2 2.4.11 Focus Not Obscured: after keyboard focus moves, scroll just enough that the focused element
 * is not under a sticky or fixed bar. Bars opt in with `data-obscures="top" | "bottom"`; their heights are measured
 * when the frame runs, so nothing is hard-coded. `data-obscures="none"` (the skip link, which sits above the header)
 * only exempts an element from scrolling. `data-focus-box` marks the element a focus ring is drawn over (a card whose
 * small link is the focus target); it is measured instead of the target so the whole ring is revealed. Focus inside a bar or a dialog never scrolls the page.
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
        const delta = revealDelta((target.closest("[data-focus-box]") ?? target).getBoundingClientRect(), { top, bottom }, air);
        if (delta !== 0) window.scrollBy({ top: delta, behavior: "instant" });
      });
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  return null;
}
