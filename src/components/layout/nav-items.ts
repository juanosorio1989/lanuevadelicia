/** `xlOnly` items are hidden in the desktop header below 1280px (no room at 1024px); mobile nav and footer always list them. */
export const NAV_ITEMS = [
  { key: "homeLink", href: "" },
  { key: "menu", href: "/menu" },
  { key: "specials", href: "/specials" },
  { key: "catering", href: "/catering", xlOnly: true },
  { key: "story", href: "/our-story" },
  { key: "visit", href: "/visit" },
] as const;

export type NavLabelKey = (typeof NAV_ITEMS)[number]["key"] | "main" | "openMenu" | "closeMenu";
export type NavLabels = Record<NavLabelKey, string>;
