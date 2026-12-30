import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

// Token values from docs/superpowers/specs/2026-12-30-colombia-redesign-design/design-system.md.
const colors = {
  "green-900": "#17452F",
  "cream-50": "#FFF6E4",
  "sand-100": "#F6E3BA",
  "terra-500": "#D8432A",
  "terra-700": "#B5371B",
  "charcoal-900": "#2A2118",
  "muted-600": "#5A5048",
  star: "#FFB928",
  "mango-400": "#FFB928",
  "blue-700": "#17599C",
  "leaf-700": "#276B3B",
  "brown-800": "#6B3A1C",
  "night-950": "#122B2B",
  "status-open": "#6FCF7F",
} as const;

type Color = keyof typeof colors | "white";

function token(name: Color): string {
  if (name === "white") return "#FFFFFF";
  const match = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(css);
  if (!match) throw new Error(`missing token --color-${name}`);
  return match[1].toUpperCase();
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Color, b: Color): number {
  const [hi, lo] = [luminance(token(a)), luminance(token(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("design tokens", () => {
  it.each(Object.entries(colors))("--color-%s is %s", (name, hex) => {
    expect(token(name as Color)).toBe(hex);
  });

  it.each([
    ["--font-display", "var(--font-bricolage), system-ui, sans-serif"],
    ["--text-hero", "clamp(2.6rem, 5.7vw, 5.1rem)"],
    ["--text-hero--line-height", "1.02"],
    ["--text-page", "clamp(2.1rem, 4.6vw, 3.6rem)"],
    ["--text-page--line-height", "1.05"],
    ["--text-section", "clamp(1.75rem, 3.9vw, 3.1rem)"],
    ["--text-section--line-height", "1.05"],
    ["--radius-control", "12px"],
    ["--radius-card", "0px"],
    ["--radius-band", "0px"],
  ])("%s is %s", (name, value) => {
    expect(css).toContain(`${name}: ${value};`);
  });

  it("styles h1 to h3 with the display weight, tracking and balance", () => {
    const rule = /h1, h2, h3 \{([^}]*)\}/.exec(css)![1];
    expect(rule).toContain("font-weight: 800;");
    expect(rule).toContain("letter-spacing: -0.025em;");
    expect(rule).toContain("text-wrap: balance;");
  });

  it.each<[Color, Color]>([
    ["terra-700", "cream-50"],
    ["terra-700", "sand-100"],
    ["white", "terra-700"],
    ["blue-700", "cream-50"],
    ["leaf-700", "cream-50"],
    ["green-900", "cream-50"],
    ["charcoal-900", "cream-50"],
    ["muted-600", "cream-50"],
    ["green-900", "mango-400"],
    ["charcoal-900", "mango-400"],
    ["mango-400", "green-900"],
    ["mango-400", "night-950"],
    ["cream-50", "green-900"],
    ["cream-50", "night-950"],
    ["green-900", "white"],
    ["white", "blue-700"],
    ["white", "leaf-700"],
    ["white", "brown-800"],
  ])("%s on %s is at least 4.5:1", (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  // Mango on blue is only allowed at 24px or larger.
  it("mango-400 on blue-700 is at least 3:1", () => {
    expect(contrast("mango-400", "blue-700")).toBeGreaterThanOrEqual(3);
  });
});
