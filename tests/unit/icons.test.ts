import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(join(process.cwd(), file));

describe("generated icons", () => {
  // favicon.ico is a 22-byte ICO header followed by one PNG.
  it.each([
    ["src/app/icon.png", 0],
    ["src/app/apple-icon.png", 0],
    ["public/favicon.ico", 22],
  ])("%s sits on green-900", async (file, offset) => {
    const { data } = await sharp(read(file).subarray(offset)).raw().toBuffer({ resolveWithObject: true });
    expect([...data.subarray(0, 3)]).toEqual([0x17, 0x45, 0x2f]);
  });
});
