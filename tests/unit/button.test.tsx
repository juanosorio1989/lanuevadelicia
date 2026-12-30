import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button, type ButtonVariant } from "@/components/ui/Button";

function classes(variant: ButtonVariant, className?: string): string[] {
  const html = renderToStaticMarkup(<Button variant={variant} href="/x" className={className}>Go</Button>);
  return /class="([^"]*)"/.exec(html)![1].split(/\s+/);
}

const all = ["primary", "outline", "on-dark", "accent", "light"] as const;

describe("Button focus ring", () => {
  it.each(all)("%s shows the outline only on focus-visible", (variant) => {
    const cls = classes(variant);
    expect(cls).toContain("focus-visible:outline-2");
    const bare = cls.filter((c) => /(^|:)outline/.test(c) && !c.startsWith("focus-visible:"));
    expect(bare).toEqual([]);
  });

  it.each(all)("%s lets a ring color in className replace its own", (variant) => {
    const rings = classes(variant, "focus-visible:outline-cream-50").filter((c) =>
      /^focus-visible:outline-(?!2$|offset-|solid$)/.test(c),
    );
    expect(rings).toEqual(["focus-visible:outline-cream-50"]);
  });
});

describe("Button shape and variants", () => {
  it.each(all)("%s is a rounded control that lifts on hover only with motion allowed", (variant) => {
    const cls = classes(variant);
    expect(cls).toContain("rounded-control");
    expect(cls).not.toContain("rounded-full");
    expect(cls).toContain("motion-safe:hover:-translate-y-0.5");
    expect(cls).toContain("min-h-11");
  });

  it("accent is mango with charcoal text and a charcoal ring", () => {
    expect(classes("accent")).toEqual(
      expect.arrayContaining(["bg-mango-400", "text-charcoal-900", "focus-visible:outline-charcoal-900"]),
    );
  });

  it("light is white with green text and a green ring", () => {
    expect(classes("light")).toEqual(
      expect.arrayContaining(["bg-white", "text-green-900", "focus-visible:outline-green-900"]),
    );
  });
});
