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
      const btn = [...document.querySelectorAll<HTMLElement>("main [data-item] button")].find(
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
