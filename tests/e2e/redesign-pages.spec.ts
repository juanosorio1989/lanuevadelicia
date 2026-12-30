import { test, expect, type Page } from "@playwright/test";
import { stubTurnstile } from "./helpers";

// Colombia redesign, the interior pages (docs/superpowers/specs/2026-12-30-colombia-redesign-design/pages.md).

const CREAM = "rgb(255, 246, 228)";
const MANGO = "rgb(255, 185, 40)";
const GREEN = "rgb(23, 69, 47)";
const CHARCOAL = "rgb(42, 33, 24)";

const PAGES = ["specials", "our-story", "visit", "catering", "privacy"].flatMap((p) => [`/es/${p}/`, `/en/${p}/`]);

for (const path of [...PAGES, "/404.html"]) {
  test(`${path}: the h1 sits in the page header, on the sky, with the hills preloaded`, async ({ page }) => {
    await stubTurnstile(page);
    await page.goto(path);
    await expect(page.locator('head link[rel="preload"][href="/art/hills.svg"]')).toHaveCount(1);
    const sky = await page.locator("h1").evaluate((h1) => {
      for (let el: Element | null = h1; el; el = el.parentElement) {
        const image = getComputedStyle(el).backgroundImage;
        if (image.includes("linear-gradient")) return image;
      }
      return "";
    });
    expect(sky).toContain("rgb(169, 220, 238)");
  });
}

test("404: the chambrana strip is above the header, the links are rounded controls, no uppercase label", async ({ page }) => {
  await page.goto("/404.html");
  const strip = await page.evaluate(() => {
    const el = [...document.querySelectorAll("div")].find((d) => getComputedStyle(d).backgroundImage.includes("chambrana.svg"));
    return el ? { top: el.getBoundingClientRect().top, h1: document.querySelector("h1")!.getBoundingClientRect().top } : null;
  });
  expect(strip).not.toBeNull();
  expect(strip!.top).toBeLessThan(strip!.h1);
  for (const link of await page.locator("main a").all()) await expect(link).toHaveCSS("border-radius", "12px");
  await expect(page.getByText("404", { exact: true })).toHaveCSS("text-transform", "none");
});

test("catering: fields and the send button are rounded controls", async ({ page }) => {
  await stubTurnstile(page);
  await page.goto("/es/catering/");
  await expect(page.getByRole("button", { name: "Enviar", exact: true })).toHaveCSS("border-radius", "12px");
  for (const label of ["Nombre", "¿Qué necesitas?"]) {
    await expect(page.getByLabel(label, { exact: true })).toHaveCSS("border-radius", "12px");
    await expect(page.getByLabel(label, { exact: true })).toHaveCSS("background-color", "rgb(255, 255, 255)");
  }
});

test("our story: the town landscape is under the header and is fetched with the document", async ({ page }) => {
  await page.goto("/es/our-story/");
  await expect(page.locator('head link[rel="preload"][href="/art/town.svg"]')).toHaveCount(1);
  const order = await page.evaluate(() => {
    const town = [...document.querySelectorAll("main div")].find((d) => getComputedStyle(d).backgroundImage.includes("town.svg"));
    if (!town) return null;
    const r = town.getBoundingClientRect();
    return { h1: document.querySelector("h1")!.getBoundingClientRect().bottom, top: r.top, height: r.height, text: document.querySelector("main img")!.getBoundingClientRect().top };
  });
  expect(order).not.toBeNull();
  expect(order!.height).toBeGreaterThan(200);
  expect(order!.top).toBeGreaterThan(order!.h1);
  expect(order!.text).toBeGreaterThanOrEqual(order!.top + order!.height);
});

test("our story: keyboard focus on the green call to action has a cream ring", async ({ page }) => {
  await page.goto("/es/our-story/");
  const links = page.locator("section[aria-labelledby=story-cta] a");
  await links.first().focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(links.first()).toBeFocused();
  await expect(links.first()).toHaveCSS("outline-color", CREAM);
});

// 2026-11-16 is a Monday in New York; each following day is the next weekday.
for (let weekday = 1; weekday <= 7; weekday++) {
  test(`specials: weekday ${weekday} is today's card, mango, with only green or charcoal text`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(`2026-11-${15 + weekday}T12:00:00-05:00`));
    await page.goto("/es/specials/");
    const card = page.locator(`#day-${weekday}`);
    await expect(card).toHaveAttribute("aria-current", "date");
    await expect(page.locator("[aria-current='date']")).toHaveCount(1);
    await expect(card).toHaveCSS("background-color", MANGO);
    await expect(card.locator("[data-today-badge]")).toBeVisible();
    const colors = await card.evaluate((el) =>
      [...el.querySelectorAll("h2, p, [data-today-badge]")].map((n) => getComputedStyle(n).color),
    );
    expect(colors.length).toBeGreaterThanOrEqual(3);
    for (const color of colors) expect([GREEN, CHARCOAL]).toContain(color);
    const other = page.locator(`#day-${(weekday % 7) + 1}`);
    await expect(other).not.toHaveCSS("background-color", MANGO);
  });
}

test("specials: on a closed day (January 1) that weekday is still marked, and the footer says the restaurant is closed", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-01T12:00:00-05:00"));
  await page.goto("/es/specials/");
  await expect(page.locator("#day-5")).toHaveAttribute("aria-current", "date");
  await expect(page.getByTestId("special-hours-footer")).toContainText("Viernes 1 de enero: cerrado");
});

test("specials: flyers are framed", async ({ page }) => {
  await page.goto("/es/specials/");
  for (let d = 1; d <= 7; d++) await expect(page.locator(`#day-${d} img`)).toHaveCSS("border-top-width", "9px");
});

const layoutShift = async (page: Page) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  // The open status and the notice appear at hydration: hold the scripts so the page paints first.
  await page.route("**/*.js", async (route) => {
    await new Promise((r) => setTimeout(r, 800));
    await route.continue();
  });
};

for (const [when, notice] of [["2026-12-31", true], ["2027-01-05", false]] as const) {
  for (const [width, height, locale] of [[320, 640, "es"], [320, 640, "en"], [390, 844, "es"], [390, 844, "en"], [430, 932, "es"]] as const) {
    test(`visit (${locale}) ${width}px ${notice ? "with" : "without"} the special hours notice: no layout shift`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.clock.setFixedTime(new Date(`${when}T12:00:00-05:00`));
      await layoutShift(page);
      await page.goto(`/${locale}/visit/`, { waitUntil: "networkidle" });
      await expect(page.locator("main").getByTestId("open-status")).toBeVisible();
      await expect(page.locator("main").getByTestId("special-hours")).toHaveCount(notice ? 1 : 0);
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.05);
    });
  }
}

test("visit: without the notice there is no gap where it would be", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-05T12:00:00-05:00"));
  await page.goto("/es/visit/");
  await expect(page.locator("main").getByTestId("open-status")).toBeVisible();
  const card = (await page.locator("main").getByTestId("happy-hour").boundingBox())!;
  const next = (await page.locator("main").getByRole("link", { name: "Cómo llegar" }).boundingBox())!;
  expect(next.y - (card.y + card.height)).toBeLessThanOrEqual(24);
});
