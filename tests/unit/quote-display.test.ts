import { describe, it, expect } from "vitest";
import { menuItems } from "@/data/menu";
import { toAddable } from "@/lib/quote-display";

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
