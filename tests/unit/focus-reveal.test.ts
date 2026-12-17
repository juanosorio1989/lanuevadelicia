import { describe, expect, it } from "vitest";
import { revealDelta } from "@/lib/focus-reveal";

describe("revealDelta", () => {
  const edges = { top: 100, bottom: 700 };

  it("returns 0 when the target is inside the visible gap", () => {
    expect(revealDelta({ top: 200, bottom: 240 }, edges, 4)).toBe(0);
  });

  it("scrolls up when the target is under the top bar", () => {
    expect(revealDelta({ top: 50, bottom: 90 }, edges, 4)).toBe(-54);
  });

  it("scrolls down when the target is behind the bottom bar", () => {
    expect(revealDelta({ top: 680, bottom: 720 }, edges, 4)).toBe(24);
  });

  it("aligns the top when the target is taller than the gap", () => {
    expect(revealDelta({ top: 300, bottom: 1300 }, edges, 4)).toBe(196);
  });

  it("scrolls up for a tall target that starts under the top bar", () => {
    expect(revealDelta({ top: 50, bottom: 1300 }, edges, 4)).toBe(-54);
  });

  it("returns 0 with no bars", () => {
    expect(revealDelta({ top: 10, bottom: 50 }, { top: 0, bottom: 800 }, 4)).toBe(0);
  });
});
