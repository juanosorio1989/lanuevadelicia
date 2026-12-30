import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Chambrana } from "@/components/layout/Chambrana";
import { PageHeader } from "@/components/layout/PageHeader";

describe("Chambrana", () => {
  const html = renderToStaticMarkup(<Chambrana />);

  it("is a decorative 22px strip repeating the rail tile", () => {
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("h-[22px]");
    expect(html).toContain("/art/chambrana.svg");
    expect(html).toContain("repeat-x");
    expect(html).toContain("auto_22px");
  });
});

describe("PageHeader", () => {
  it("renders the title as the h1, then the lead and children", () => {
    const html = renderToStaticMarkup(
      <PageHeader title="Menu" lead="Fresh every day">
        <a href="#x">Go</a>
      </PageHeader>,
    );
    expect(html).toMatch(/<h1[^>]*>Menu<\/h1>.*Fresh every day.*href="#x"/);
  });

  it("omits the lead when there is none", () => {
    expect(renderToStaticMarkup(<PageHeader title="Menu" />)).not.toContain("<p");
  });

  it("draws the hills as an aria-hidden background, with no image element", () => {
    const html = renderToStaticMarkup(<PageHeader title="Menu" />);
    expect(html).toMatch(/<div aria-hidden="true" class="[^"]*\/art\/hills\.svg/);
    expect(html).not.toContain("<img");
  });
});
