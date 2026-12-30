import { describe, expect, it } from "vitest";
import { SECTION_COLORS, sectionColor } from "@/lib/palette";

const pair = (main: string, trim: string) => ({ main: `var(--color-${main})`, trim: `var(--color-${trim})` });

describe("section colors", () => {
  it("lists the four main and trim pairs in order", () => {
    expect(SECTION_COLORS).toEqual([
      pair("blue-700", "mango-400"),
      pair("terra-700", "leaf-700"),
      pair("leaf-700", "mango-400"),
      pair("brown-800", "terra-500"),
    ]);
  });

  it("cycles by index", () => {
    expect([0, 1, 2, 3, 4, 5, 8].map(sectionColor)).toEqual(
      [0, 1, 2, 3, 0, 1, 0].map((i) => SECTION_COLORS[i]),
    );
  });
});
