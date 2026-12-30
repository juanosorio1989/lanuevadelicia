import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MenuToolbar } from "@/components/menu/MenuToolbar";

const labels = { chips: "c", swipeHint: "s", search: "q", clear: "x", noResults: "n", noResultsCall: "n2", resultsOne: "1", resultsOther: "{count}" };

describe("MenuToolbar before hydration", () => {
  it("reserves a search box with the same shape as the real one", () => {
    const html = renderToStaticMarkup(<MenuToolbar chips={[]} labels={labels} phone={{ display: "1", href: "tel:1" }} />);
    expect(html).toMatch(/data-testid="menu-search-placeholder"[^>]*>\s*<div class="[^"]*rounded-control/);
    expect(html).not.toContain("rounded-full");
  });
});
