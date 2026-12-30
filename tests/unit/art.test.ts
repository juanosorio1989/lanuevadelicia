import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));
const artDir = join(root, "public/art");
const FILES = {
  "chambrana.svg": { width: 96, height: 30, maxGzip: 12 },
  "coffee.svg": { width: 560, height: 420, maxGzip: 12 },
  "flowers.svg": { width: 600, height: 110, maxGzip: 12 },
  "hills.svg": { width: 1600, height: 240, maxGzip: 12 },
  "town-night.svg": { width: 1600, height: 330, maxGzip: 12 },
  "town.svg": { width: 1600, height: 700, maxGzip: 22 },
};

let generated: string;
beforeAll(() => {
  generated = mkdtempSync(join(tmpdir(), "lnd-art-"));
  execFileSync(process.execPath, [join(root, "scripts/build-art.mjs"), generated]);
});
afterAll(() => rmSync(generated, { recursive: true, force: true }));

describe("drawings", () => {
  it("are exactly the six files", () => {
    expect(readdirSync(artDir).sort()).toEqual(Object.keys(FILES));
    expect(readdirSync(generated).sort()).toEqual(Object.keys(FILES));
  });

  describe.each(Object.entries(FILES))("%s", (name, { width, height, maxGzip }) => {
    const svg = () => readFileSync(join(artDir, name), "utf8");

    it("is what the generator writes, byte for byte", () => {
      expect(readFileSync(join(generated, name)).equals(readFileSync(join(artDir, name)))).toBe(true);
    });

    it("parses and has a viewBox", async () => {
      expect(svg()).toContain(`viewBox="0 0 ${width} ${height}"`);
      await expect(sharp(Buffer.from(svg())).metadata()).resolves.toMatchObject({ width, height });
      await expect(sharp(Buffer.from(svg())).stats()).resolves.toBeDefined();
    });

    it("has unique ids and no dangling reference", () => {
      const ids = [...svg().matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
      for (const [, ref] of svg().matchAll(/(?:href="#|url\(#)([^")]+)/g)) expect(ids).toContain(ref);
    });

    it("has no text, script or external reference", () => {
      const body = svg().replace('xmlns="http://www.w3.org/2000/svg"', "");
      for (const banned of ["<text", "<script", "http"]) expect(body).not.toContain(banned);
    });

    it("rounds coordinates to one decimal", () => {
      expect(svg()).not.toMatch(/\d\.\d{2,}|\de-?\d+[ "]/);
    });

    it(`is at most ${maxGzip} KB gzipped`, () => {
      expect(gzipSync(svg()).length).toBeLessThanOrEqual(maxGzip * 1024);
    });
  });
});

describe("hills.svg palms and ridge", () => {
  const svg = () => readFileSync(join(artDir, "hills.svg"), "utf8");
  // A trunk is a vertical stroke in the trunk color: M{x} {base}V{crown}.
  const trunks = () =>
    [...svg().matchAll(/<path d="M([\d.]+) ([\d.]+)V(-?[\d.]+)" stroke="#efe9d6"/g)].map((m) => ({
      x: Number(m[1]),
      base: Number(m[2]),
      crown: Number(m[3]),
    }));

  it("runs every trunk past the bottom edge", () => {
    expect(trunks()).toHaveLength(9);
    for (const t of trunks()) expect(t.base, `palm at x=${t.x}`).toBeGreaterThanOrEqual(240);
  });

  it("keeps the crowns where they were, with a taller palm at x=104", () => {
    expect(Object.fromEntries(trunks().map((t) => [t.x, t.crown]))).toEqual({
      850: 146.5, 890: 130.5, 935: 158.5, 48: 166, 104: 160, 1450: 51, 1520: 79.5, 1572: 35, 1392: 114,
    });
  });

  it("cuts no crown at the top", () => {
    // Fronds are two quadratic curves: "M{x} {y0}Q{cx} {c1} {X} {Y}Q{cx} {c2} {x} {y0}".
    const fronds = [
      ...svg().matchAll(/<path d="M[\d.]+ (-?[\d.]+)Q[\d.]+ (-?[\d.]+) [\d.]+ (-?[\d.]+)Q[\d.]+ (-?[\d.]+) [\d.]+ -?[\d.]+" fill=/g),
    ];
    expect(fronds).toHaveLength(90);
    // The lowest y a quadratic curve reaches (not its control point).
    const top = (a: number, c: number, b: number) => (c < a && c < b ? (a * b - c * c) / (a - 2 * c + b) : Math.min(a, b));
    for (const [, ...ys] of fronds) {
      const [y0, c1, y1, c2] = ys.map(Number);
      expect(Math.min(top(y0, c1, y1), top(y1, c2, y0))).toBeGreaterThanOrEqual(0);
    }
  });

  it("has no corner in the far ridge at x=720", () => {
    expect(svg()).toContain("T720 345Q900 315 1080 350");
    expect(readFileSync(join(artDir, "town.svg"), "utf8")).toContain("T720 345Q900 290 1080 350");
  });
});
