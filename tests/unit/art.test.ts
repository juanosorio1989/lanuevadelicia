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
