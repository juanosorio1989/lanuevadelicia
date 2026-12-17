import { describe, it, expect } from "vitest";
import type { MenuItem } from "@/types/content";
import { menuItems } from "@/data/menu";
import { isAddable, toAddable } from "@/lib/quote-display";

const find = (id: string) => menuItems.find((i) => i.id === id)!;

describe("toAddable", () => {
  it("lists the own price first and the priced option next (mazamorra)", () => {
    const a = toAddable(find("mazamorra-con-panela"), "es");
    expect(a.id).toBe("mazamorra-con-panela");
    expect(a.variants.map((v) => v.price)).toEqual(["$8.00", "$8.50"]);
    expect(a.variants[0].key).toBeUndefined();
    expect(a.variants[1].key).toBe("Con bocadillo");
    expect(a.variants[1].label).toBe("Con bocadillo");
    expect(a.flavors).toEqual([]);
  });

  it("splits variants and flavors (juices) and localizes names", () => {
    const es = toAddable(find("jugos-naturales"), "es");
    const en = toAddable(find("jugos-naturales"), "en");
    expect(es.name).toBe("Jugos naturales");
    expect(en.name).toBe("Fresh juices");
    expect(es.variants).toHaveLength(2);
    expect(es.flavors).toHaveLength(5);
    expect(es.variants.map((v) => v.label)).toEqual(["En leche", "En agua"]);
    expect(en.variants.map((v) => v.label)).toEqual(["In milk", "In water"]);
    expect(en.variants.map((v) => v.key)).toEqual(["En leche", "En agua"]);
    expect(en.flavors[1]).toEqual({ key: "Mango-guayaba", label: "Mango-guava" });
  });
});

describe("isAddable", () => {
  it("is false for an item with quote: false", () => {
    const item: MenuItem = { id: "x", category: "pollo", name: { es: "x", en: "x" }, price: 6, quote: false };
    expect(isAddable(item)).toBe(false);
  });

  it("is false for sopa grande adicional (owner, 2026-12-16)", () => {
    expect(isAddable(find("sopa-grande-adicional"))).toBe(false);
  });
});
