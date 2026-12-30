// Section colors, cycled by index across favorite cards and menu categories (design-system.md).
export const SECTION_COLORS: readonly { main: string; trim: string }[] = [
  { main: "var(--color-blue-700)", trim: "var(--color-mango-400)" },
  { main: "var(--color-terra-700)", trim: "var(--color-leaf-700)" },
  { main: "var(--color-leaf-700)", trim: "var(--color-mango-400)" },
  { main: "var(--color-brown-800)", trim: "var(--color-terra-500)" },
];

export function sectionColor(index: number): { main: string; trim: string } {
  return SECTION_COLORS[index % SECTION_COLORS.length];
}
