import { describe, expect, it } from "vitest";
import { itemQty, minusAction, type QuoteLine } from "@/lib/quote-line";

const two: QuoteLine[] = [
  { itemId: "a", qty: 1 },
  { itemId: "a", variant: "x", qty: 2 },
  { itemId: "b", qty: 5 },
];

describe("itemQty", () => {
  it("is 0 for an empty list", () => {
    expect(itemQty([], "a")).toBe(0);
  });
  it("sums the qty of the item's lines only", () => {
    expect(itemQty(two, "a")).toBe(3);
  });
});

describe("minusAction", () => {
  it("is none for an absent item", () => {
    expect(minusAction(two, "z")).toEqual({ kind: "none" });
  });
  it("decrements a single line", () => {
    expect(minusAction([{ itemId: "a", qty: 2 }], "a")).toEqual({ kind: "set", key: "a||", qty: 1 });
  });
  it("reaches 0 (remove) for a single line of qty 1", () => {
    expect(minusAction([{ itemId: "a", variant: "en agua", qty: 1 }], "a")).toEqual({
      kind: "set",
      key: "a|en agua|",
      qty: 0,
    });
  });
  it("opens the panel for two or more lines", () => {
    expect(minusAction(two, "a")).toEqual({ kind: "panel" });
  });
});
