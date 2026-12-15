import { beforeEach, describe, expect, it, vi } from "vitest";

function stubEnv() {
  const map = new Map<string, string>();
  const ls = {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
  const win = new EventTarget();
  vi.stubGlobal("localStorage", ls);
  vi.stubGlobal("window", win);
  return { map, win };
}

async function load() {
  vi.resetModules();
  return await import("@/lib/quote-store");
}

let env: ReturnType<typeof stubEnv>;
beforeEach(() => {
  env = stubEnv();
});

describe("parseStored", () => {
  it("returns [] for null, bad JSON and wrong version", async () => {
    const s = await load();
    expect(s.parseStored(null)).toEqual([]);
    expect(s.parseStored("{")).toEqual([]);
    expect(s.parseStored(JSON.stringify({ version: 2, lines: [{ itemId: "a", qty: 1 }] }))).toEqual([]);
  });
  it("keeps only valid entries", async () => {
    const s = await load();
    const raw = JSON.stringify({
      version: 1,
      lines: [
        { itemId: "a", qty: 2 },
        { itemId: 5, qty: 1 },
        { itemId: "b", qty: 0 },
        { itemId: "c", qty: 100 },
        { itemId: "d", qty: 1.5 },
        { itemId: "e", variant: "x", flavor: "y", qty: 99 },
        null,
      ],
    });
    expect(s.parseStored(raw)).toEqual([
      { itemId: "a", qty: 2 },
      { itemId: "e", variant: "x", flavor: "y", qty: 99 },
    ]);
  });
});

describe("store", () => {
  it("merges the same choices and splits different flavors", async () => {
    const s = await load();
    s.addLine({ itemId: "a" });
    s.addLine({ itemId: "a" });
    expect(s.getLines()).toEqual([{ itemId: "a", qty: 2 }]);
    s.addLine({ itemId: "a", flavor: "f" });
    expect(s.getLines()).toHaveLength(2);
  });
  it("caps qty at 99", async () => {
    const s = await load();
    s.addLine({ itemId: "a" }, 98);
    s.addLine({ itemId: "a" }, 5);
    expect(s.getLines()[0].qty).toBe(99);
  });
  it("setQty removes at 0, caps at 99, and persists", async () => {
    const s = await load();
    s.addLine({ itemId: "a" });
    const key = "a||";
    s.setQty(key, 500);
    expect(s.getLines()[0].qty).toBe(99);
    expect(JSON.parse(env.map.get(s.QUOTE_STORAGE_KEY)!)).toEqual({
      version: 1,
      lines: [{ itemId: "a", qty: 99 }],
    });
    s.setQty(key, 0);
    expect(s.getLines()).toEqual([]);
  });
  it("setQty normalizes NaN and fractions", async () => {
    const s = await load();
    s.addLine({ itemId: "a" });
    s.setQty("a||", 2.5);
    expect(s.getLines()[0].qty).toBe(2);
    s.setQty("a||", NaN);
    expect(s.getLines()).toEqual([]);
  });
  it("addLine ignores non-positive or NaN increments", async () => {
    const s = await load();
    s.addLine({ itemId: "a" }, 0);
    s.addLine({ itemId: "a" }, NaN);
    s.addLine({ itemId: "a" }, -3);
    expect(s.getLines()).toEqual([]);
    s.addLine({ itemId: "a" }, 2);
    s.addLine({ itemId: "a" }, 0);
    s.addLine({ itemId: "a" }, -3);
    expect(s.getLines()).toEqual([{ itemId: "a", qty: 2 }]);
  });
  it("replaceLines and clearLines", async () => {
    const s = await load();
    s.replaceLines([{ itemId: "a", qty: 1 }]);
    expect(s.getLines()).toEqual([{ itemId: "a", qty: 1 }]);
    s.clearLines();
    expect(s.getLines()).toEqual([]);
  });
  it("reacts to storage events", async () => {
    const s = await load();
    const cb = vi.fn();
    const off = s.subscribe(cb);
    env.map.set(s.QUOTE_STORAGE_KEY, JSON.stringify({ version: 1, lines: [{ itemId: "z", qty: 3 }] }));
    env.win.dispatchEvent(Object.assign(new Event("storage"), { key: s.QUOTE_STORAGE_KEY }));
    expect(cb).toHaveBeenCalled();
    expect(s.getLines()).toEqual([{ itemId: "z", qty: 3 }]);
    off();
  });
  it("returns the same reference until a change", async () => {
    const s = await load();
    const a = s.getLines();
    expect(s.getLines()).toBe(a);
    s.addLine({ itemId: "a" });
    const b = s.getLines();
    expect(b).not.toBe(a);
    expect(s.getLines()).toBe(b);
  });
  it("keeps memory state when storage throws", async () => {
    const s = await load();
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("no");
      },
      setItem: () => {
        throw new Error("no");
      },
    });
    s.addLine({ itemId: "a" });
    expect(s.getLines()).toEqual([{ itemId: "a", qty: 1 }]);
  });
});
