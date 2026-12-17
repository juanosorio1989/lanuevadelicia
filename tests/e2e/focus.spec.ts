import { test, expect, type Page } from "@playwright/test";

// WCAG 2.2 2.4.11 Focus Not Obscured: keyboard focus must not end up under the sticky header, the /menu/ toolbar
// or the mobile bottom bar. The helper finds the bars by header/test id, not by data-obscures, so it is independent
// of the markers under test.

/** Returns true when it asserted (false when focus is on an excluded element). */
async function check(page: Page): Promise<boolean> {
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const res = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const excluded = "header, [data-testid=menu-toolbar], [data-testid=bottom-bar], a[href=\"#main\"], dialog";
    if (!el || el === document.body || el.closest(excluded)) return null;
    const rect = el.getBoundingClientRect();
    let top = 0;
    for (const bar of document.querySelectorAll<HTMLElement>("header, [data-testid=menu-toolbar]")) {
      const r = bar.getBoundingClientRect();
      if (r.height > 0 && Math.abs(r.top - parseFloat(getComputedStyle(bar).top)) <= 1) top = Math.max(top, r.bottom);
    }
    let bottom = window.innerHeight;
    for (const bar of document.querySelectorAll<HTMLElement>("[data-testid=bottom-bar]")) {
      const r = bar.getBoundingClientRect();
      if (r.height > 0) bottom = Math.min(bottom, r.top);
    }
    return { top, bottom, rectTop: rect.top, rectBottom: rect.bottom, tag: el.outerHTML.slice(0, 80) };
  });
  if (!res) return false;
  expect(res.rectTop, res.tag).toBeGreaterThanOrEqual(res.top - 1);
  expect(res.rectBottom, res.tag).toBeLessThanOrEqual(res.bottom + 1);
  return true;
}

async function scrollDeep(page: Page) {
  await expect(page.getByRole("searchbox")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
  await page.waitForTimeout(300);
}

const setups: [string, (page: Page) => Promise<void>][] = [
  ["1280x800", (page) => page.setViewportSize({ width: 1280, height: 800 })],
  ["390x844", (page) => page.setViewportSize({ width: 390, height: 844 })],
  [
    "1280x800 20px root font",
    async (page) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.addInitScript(() =>
        document.addEventListener("DOMContentLoaded", () => {
          document.documentElement.style.fontSize = "20px";
        }),
      );
    },
  ],
];

for (const [name, setup] of setups) {
  test(`menu: Shift+Tab back through items stays clear of the sticky stack (${name})`, async ({ page }) => {
    await setup(page);
    await page.goto("/es/menu/");
    await scrollDeep(page);
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll<HTMLElement>("main [data-item] [data-quote-control] > button")].find(
        (b) => b.getBoundingClientRect().top > window.innerHeight / 2,
      );
      btn!.focus();
    });
    let asserted = 0;
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Shift+Tab");
      if (await check(page)) asserted++;
    }
    expect(asserted).toBeGreaterThan(2);
  });
}

test("home 390px: Tab forward stays clear of the bottom bar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es/");
  let asserted = 0;
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press("Tab");
    if (await check(page)) asserted++;
  }
  expect(asserted).toBeGreaterThan(2);
});

test("focus inside the toolbar does not move the page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es/menu/");
  await scrollDeep(page);
  await page.getByRole("searchbox").focus();
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const read = () =>
    page.evaluate(() => ({
      y: window.scrollY,
      h: document.querySelector("[data-testid=menu-toolbar]")!.getBoundingClientRect().height,
    }));
  const before = await read();
  await page.keyboard.press("Tab");
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const after = await read();
  // Focusing a chip collapses the swipe hint, so the toolbar shrinks and scroll anchoring shifts scrollY by that
  // much; nothing else may move the page.
  expect(Math.abs(before.y - after.y - (before.h - after.h))).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => !!document.activeElement?.closest("[data-testid=menu-toolbar]"))).toBe(true);
});

test("Tab inside the dish dialog does not move the page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es/menu/");
  await scrollDeep(page);
  await page.evaluate(() => {
    const a = [...document.querySelectorAll<HTMLElement>("main a[data-dish]")].find(
      (b) => b.getBoundingClientRect().top > 200,
    );
    a!.focus();
  });
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog[open]")).toBeVisible();
  const y = await page.evaluate(() => window.scrollY);
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Tab");
    await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
});

test("Shift+Tab onto the skip link does not move the page", async ({ page }) => {
  // The skip link is fixed over the header; it is exempt via data-obscures="none".
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/es/menu/");
  await scrollDeep(page);
  await page.evaluate(() => document.querySelector<HTMLElement>("header a")!.focus());
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const y = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("Shift+Tab");
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  expect(await page.evaluate(() => document.activeElement?.getAttribute("href"))).toBe("#main");
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
});

/**
 * Put the name link of a photo card just under the sticky stack (so the link itself is clear but the photo and the
 * ring's top are hidden), focus that card's button, Shift+Tab onto the link, and assert the whole card box is clear.
 */
async function shiftTabOntoCard(page: Page) {
  // The add-to-quote buttons are visibility:hidden until hydration.
  await page.locator("main [data-focus-box] [data-quote-control] > button").nth(2).waitFor({ state: "visible" });
  const ok = await page.evaluate(() => {
    let top = 0;
    for (const bar of document.querySelectorAll<HTMLElement>("header, [data-testid=menu-toolbar]")) {
      const r = bar.getBoundingClientRect();
      if (r.height > 0 && Math.abs(r.top - parseFloat(getComputedStyle(bar).top)) <= 1) top = Math.max(top, r.bottom);
    }
    const buttons = [...document.querySelectorAll<HTMLElement>("main [data-focus-box] [data-quote-control] > button")];
    const btn = buttons[Math.min(2, buttons.length - 1)];
    if (!btn) return false;
    const link = btn.closest("[data-focus-box]")!.querySelector("a")!;
    btn.scrollIntoView({ block: "center" });
    window.scrollBy(0, link.getBoundingClientRect().top - (top + 12));
    btn.focus({ preventScroll: true });
    return true;
  });
  expect(ok).toBe(true);
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  let found = false;
  for (let i = 0; i < 25 && !found; i++) {
    await page.keyboard.press("Shift+Tab");
    await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
    found = await page.evaluate(() => document.activeElement?.tagName === "A" && !!document.activeElement.closest("[data-focus-box]"));
  }
  expect(found, "a [data-focus-box] card link got focus within 25 presses").toBe(true);
  const res = await page.evaluate(() => {
    const box = document.activeElement!.closest("[data-focus-box]")!.getBoundingClientRect();
    let top = 0;
    for (const bar of document.querySelectorAll<HTMLElement>("header, [data-testid=menu-toolbar]")) {
      const r = bar.getBoundingClientRect();
      if (r.height > 0 && Math.abs(r.top - parseFloat(getComputedStyle(bar).top)) <= 1) top = Math.max(top, r.bottom);
    }
    return { top, boxTop: box.top };
  });
  expect(res.boxTop).toBeGreaterThanOrEqual(res.top - 1);
}

test("menu 1280: Shift+Tab onto a photo card reveals the whole card, not just the name link", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/es/menu/");
  await scrollDeep(page);
  await shiftTabOntoCard(page);
});

test("home 390: Shift+Tab onto a Favorites card reveals the whole card", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es/");
  await shiftTabOntoCard(page);
});

test("menu 1280: Tab to a neighbour already in mid-viewport does not scroll", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/es/menu/");
  await scrollDeep(page);
  await page.locator("main [data-item] [data-quote-control] > button").nth(5).waitFor({ state: "visible" });
  // Centre a button whose next focusable is also well inside the viewport, then focus it.
  const picked = await page.evaluate(() => {
    const focusables = [...document.querySelectorAll<HTMLElement>("main a[href], main button:not([hidden], [hidden] *)")];
    const buttons = focusables.filter((el) => el.matches("[data-item] [data-quote-control] > button"));
    for (const btn of buttons.slice(3, 40)) {
      btn.scrollIntoView({ block: "center" });
      const next = focusables[focusables.indexOf(btn) + 1];
      const clear = (el: Element) => {
        const r = el.getBoundingClientRect();
        return r.top > 260 && r.bottom < window.innerHeight - 60;
      };
      if (next && clear(btn) && clear(next)) {
        next.setAttribute("data-test-next", "");
        btn.focus({ preventScroll: true });
        return true;
      }
    }
    return false;
  });
  expect(picked, "found a button whose next focusable is also mid-viewport").toBe(true);
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const y = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("Tab");
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  expect(await page.evaluate(() => document.activeElement?.hasAttribute("data-test-next"))).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
});

test("menu 844x390 landscape: Tab from a card link onto its add-to-quote button keeps the button clear", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/es/menu/");
  await page.locator("main [data-focus-box] [data-quote-control] > button").nth(2).waitFor({ state: "visible" });
  const raf2 = () => page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const edges = () =>
    page.evaluate(() => {
      let top = 0;
      for (const bar of document.querySelectorAll<HTMLElement>("header, [data-testid=menu-toolbar]")) {
        const r = bar.getBoundingClientRect();
        if (r.height > 0 && Math.abs(r.top - parseFloat(getComputedStyle(bar).top)) <= 1) top = Math.max(top, r.bottom);
      }
      let bottom = window.innerHeight;
      for (const bar of document.querySelectorAll<HTMLElement>("[data-testid=bottom-bar]")) {
        const r = bar.getBoundingClientRect();
        if (r.height > 0) bottom = Math.min(bottom, r.top);
      }
      const a = document.activeElement!.getBoundingClientRect();
      return { top, bottom, rectTop: a.top, rectBottom: a.bottom };
    });
  // Put the third photo card's name link in the middle of the gap between the bars, then focus it.
  await page.evaluate(() => {
    const link = document.querySelectorAll<HTMLElement>("main [data-focus-box] a[data-dish]")[2];
    link.scrollIntoView({ block: "center" });
    link.focus({ preventScroll: true });
    link.closest("[data-focus-box]")!.querySelector("button")!.setAttribute("data-test-next", "");
  });
  await raf2();
  await page.keyboard.press("Tab");
  await raf2();
  expect(await page.evaluate(() => document.activeElement?.hasAttribute("data-test-next"))).toBe(true);
  const b = await edges();
  expect(b.rectTop).toBeGreaterThanOrEqual(b.top - 1);
  expect(b.rectBottom).toBeLessThanOrEqual(b.bottom + 1);
  await page.keyboard.press("Shift+Tab");
  await raf2();
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("A");
  const l = await edges();
  expect(l.rectTop).toBeGreaterThanOrEqual(l.top - 1);
  expect(l.rectBottom).toBeLessThanOrEqual(l.bottom + 1);
});
