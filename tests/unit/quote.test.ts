import { describe, it, expect } from "vitest";
import type { MenuItem } from "@/types/content";
import { menuItems } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import {
  computeQuote,
  formatCents,
  formatPercent,
  itemChoices,
  lineKey,
  normalizeLines,
  resolveLine,
  toCents,
  type QuoteLine,
} from "@/lib/quote";

const fake = (id: string, price: number): MenuItem => ({
  id,
  category: "pollo",
  name: { es: id, en: id },
  price,
});
const byId = (id: string): MenuItem => {
  const item = menuItems.find((i) => i.id === id);
  if (!item) throw new Error(`missing menu item ${id}`);
  return item;
};
const ceilDiv = (a: number, b: number) => Math.floor((a + b - 1) / b);

describe("restaurant pricing facts", () => {
  it("has the owner's rates and lead time", () => {
    expect(restaurant.pricing).toEqual({ salesTaxPer100k: 8875, cardSurchargePer100k: 4000, toGoFeeCents: 50 });
    expect(restaurant.cateringLeadDays).toBe(4);
  });
});

describe("computeQuote", () => {
  it("receipt rounding: $17.50 matches the register receipt of 2026-12-13", () => {
    const q = computeQuote([{ itemId: "receipt", qty: 1 }], [fake("receipt", 17.5)]);
    expect(q).toMatchObject({
      subtotalCents: 1750,
      taxCents: 156,
      cashTotalCents: 1906,
      cardSurchargeCents: 77,
      cardTotalCents: 1983,
    });
  });

  it("mini bandeja: menu price only, no to-go fee", () => {
    const q = computeQuote([{ itemId: "mini-bandeja-paisa", qty: 1 }]);
    expect(q).toMatchObject({
      units: 1,
      subtotalCents: 1700,
      taxCents: 151,
      cashTotalCents: 1851,
      cardSurchargeCents: 75,
      cardTotalCents: 1926,
    });
    expect(q.lines[0]).toMatchObject({ unitCents: 1700, totalCents: 1700, key: "mini-bandeja-paisa||" });
  });

  it("multi line", () => {
    const q = computeQuote([
      { itemId: "mini-bandeja-paisa", qty: 1 },
      { itemId: "jugos-naturales", variant: "En agua", flavor: "Mango-guayaba", qty: 3 },
    ]);
    expect(q).toMatchObject({
      units: 4,
      subtotalCents: 3500,
      taxCents: 311,
      cashTotalCents: 3811,
      cardSurchargeCents: 153,
      cardTotalCents: 3964,
    });
    expect(q.lines).toHaveLength(2);
    expect(q.lines[1]).toMatchObject({
      unitCents: 600,
      totalCents: 1800,
      variantLabel: { es: "En agua", en: "In water" },
      flavorLabel: { es: "Mango-guayaba", en: "Mango-guava" },
      key: "jugos-naturales|En agua|Mango-guayaba",
    });
  });

  it("exact tax is not bumped", () => {
    const q = computeQuote([{ itemId: "eight", qty: 1 }], [fake("eight", 8)]);
    expect(q).toMatchObject({
      subtotalCents: 800,
      taxCents: 71,
      cashTotalCents: 871,
      cardSurchargeCents: 35,
      cardTotalCents: 906,
    });
  });

  it("large cart keeps integer math exact", () => {
    const items = Array.from({ length: 60 }, (_, i) => fake(`fake-${i}`, 12.99));
    const q = computeQuote(
      items.map((i) => ({ itemId: i.id, qty: 99 })),
      items,
    );
    const subtotal = 60 * 99 * 1299;
    const tax = ceilDiv(subtotal * 8875, 100000);
    const cash = subtotal + tax;
    const surcharge = ceilDiv(cash * 4, 100);
    expect(q).toMatchObject({
      units: 60 * 99,
      subtotalCents: subtotal,
      taxCents: tax,
      cashTotalCents: cash,
      cardSurchargeCents: surcharge,
      cardTotalCents: cash + surcharge,
    });
    expect(Number.isSafeInteger(q.cardTotalCents)).toBe(true);
  });

  it("drops bad lines; only bad lines give zero totals", () => {
    const q = computeQuote([
      { itemId: "nope", qty: 1 },
      { itemId: "mini-bandeja-paisa", qty: 0 },
    ]);
    expect(q).toEqual({
      lines: [],
      units: 0,
      subtotalCents: 0,
      taxCents: 0,
      cashTotalCents: 0,
      cardSurchargeCents: 0,
      cardTotalCents: 0,
    });
  });

  it("does not merge duplicate lines", () => {
    const line = { itemId: "mini-bandeja-paisa", qty: 1 };
    expect(computeQuote([line, line]).lines).toHaveLength(2);
  });
});

describe("resolveLine", () => {
  it("every quotable menu item resolves with its first variant and first flavor", () => {
    for (const item of menuItems.filter((i) => i.quote !== false)) {
      const { variants, flavors } = itemChoices(item);
      const line = resolveLine({ itemId: item.id, variant: variants[0]?.key, flavor: flavors[0]?.key, qty: 1 });
      expect(line, item.id).not.toBeNull();
      expect(line!.unitCents, item.id).toBeGreaterThan(0);
    }
  });

  it("uses the item's own price when no variant is given", () => {
    expect(resolveLine({ itemId: "mazamorra-con-panela", qty: 2 })).toMatchObject({ unitCents: 800, totalCents: 1600 });
    expect(resolveLine({ itemId: "mazamorra-con-panela", variant: "Con bocadillo", qty: 1 })).toMatchObject({
      unitCents: 850,
      variantLabel: { es: "Con bocadillo", en: "With guava paste" },
    });
  });

  it("does not pass unknown input fields through", () => {
    const input = { itemId: "mini-bandeja-paisa", qty: 1, price: 1 } as QuoteLine;
    const line = resolveLine(input);
    expect(line).not.toBeNull();
    expect(line).not.toHaveProperty("price");
    expect(line!.unitCents).toBe(1700);
  });

  it.each([
    ["unknown id", { itemId: "nope", qty: 1 }],
    ["qty 0", { itemId: "mini-bandeja-paisa", qty: 0 }],
    ["qty 100", { itemId: "mini-bandeja-paisa", qty: 100 }],
    ["qty 1.5", { itemId: "mini-bandeja-paisa", qty: 1.5 }],
    ["jugos without flavor", { itemId: "jugos-naturales", variant: "En agua", qty: 1 }],
    ["jugos without variant", { itemId: "jugos-naturales", flavor: "Mango-guayaba", qty: 1 }],
    ["unknown variant", { itemId: "jugos-naturales", variant: "En vino", flavor: "Mango-guayaba", qty: 1 }],
    ["unknown flavor", { itemId: "jugos-naturales", variant: "En agua", flavor: "Fresa", qty: 1 }],
    ["flavor given as variant", { itemId: "jugos-naturales", variant: "Mango-guayaba", flavor: "Mango-guayaba", qty: 1 }],
    ["flavor on mini-bandeja", { itemId: "mini-bandeja-paisa", flavor: "Mango-guayaba", qty: 1 }],
  ])("rejects %s", (_name, line) => {
    expect(resolveLine(line)).toBeNull();
  });
});

describe("itemChoices", () => {
  it("mazamorra: own price then the priced option, no flavors", () => {
    const c = itemChoices(byId("mazamorra-con-panela"));
    expect(c.variants).toEqual([
      { cents: 800 },
      { key: "Con bocadillo", label: { es: "Con bocadillo", en: "With guava paste" }, cents: 850 },
    ]);
    expect(c.flavors).toEqual([]);
  });

  it("jugos: two priced variants and five flavors", () => {
    const c = itemChoices(byId("jugos-naturales"));
    expect(c.variants.map((v) => [v.key, v.cents])).toEqual([
      ["En leche", 700],
      ["En agua", 600],
    ]);
    expect(c.flavors).toHaveLength(5);
    expect(c.flavors[0]).toEqual({ key: "Papaya-guanábana", label: { es: "Papaya-guanábana", en: "Papaya-soursop" } });
  });

  it("mini bandeja: one variant, no flavors", () => {
    expect(itemChoices(byId("mini-bandeja-paisa"))).toEqual({ variants: [{ cents: 1700 }], flavors: [] });
  });
});

describe("helpers", () => {
  it("lineKey", () => {
    expect(lineKey({ itemId: "a" })).toBe("a||");
    expect(lineKey({ itemId: "a", variant: "v", flavor: "f" })).toBe("a|v|f");
  });

  it("toCents avoids float drift", () => {
    expect(toCents(12.99)).toBe(1299);
    expect(toCents(8.5)).toBe(850);
    expect(toCents(17)).toBe(1700);
  });

  it("formatCents", () => {
    expect(formatCents(1750)).toBe("$17.50");
    expect(formatCents(600)).toBe("$6.00");
    expect(formatCents(0)).toBe("$0.00");
    expect(formatCents(123456)).toBe("$1,234.56");
    expect(formatCents(100000000)).toBe("$1,000,000.00");
  });

  it("formatPercent", () => {
    expect(formatPercent(8875)).toBe("8.875%");
    expect(formatPercent(4000)).toBe("4%");
    expect(formatPercent(restaurant.pricing.salesTaxPer100k)).toBe("8.875%");
    expect(formatPercent(restaurant.pricing.cardSurchargePer100k)).toBe("4%");
  });
});

describe("normalizeLines", () => {
  it("merges lines with the same key, clamps to 99 and drops invalid lines", () => {
    const out = normalizeLines([
      { itemId: "mini-bandeja-paisa", qty: 60 },
      { itemId: "no-such", qty: 1 },
      { itemId: "mini-bandeja-paisa", qty: 60 },
    ]);
    expect(out).toEqual([{ itemId: "mini-bandeja-paisa", qty: 99 }]);
  });
  it("keeps variant and flavor and omits undefined keys", () => {
    const out = normalizeLines([{ itemId: "jugos-naturales", variant: "En agua", flavor: "Mango-guayaba", qty: 2 }]);
    expect(out).toEqual([{ itemId: "jugos-naturales", variant: "En agua", flavor: "Mango-guayaba", qty: 2 }]);
    expect(Object.keys(normalizeLines([{ itemId: "mini-bandeja-paisa", qty: 1 }])[0])).toEqual(["itemId", "qty"]);
  });
});

describe("quote: false items", () => {
  const items: MenuItem[] = [fake("normal", 10), { ...fake("excluded", 6), quote: false }];

  it("resolveLine returns null", () => {
    expect(resolveLine({ itemId: "excluded", qty: 1 }, items)).toBeNull();
  });

  it("computeQuote keeps only the normal line", () => {
    const q = computeQuote(
      [
        { itemId: "excluded", qty: 1 },
        { itemId: "normal", qty: 1 },
      ],
      items,
    );
    expect(q.lines.map((l) => l.itemId)).toEqual(["normal"]);
    expect(q.subtotalCents).toBe(1000);
  });

  it("normalizeLines drops it", () => {
    expect(
      normalizeLines(
        [
          { itemId: "excluded", qty: 2 },
          { itemId: "normal", qty: 1 },
        ],
        items,
      ),
    ).toEqual([{ itemId: "normal", qty: 1 }]);
  });
});
