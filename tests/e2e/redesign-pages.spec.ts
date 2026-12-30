import { test, expect, type Locator, type Page } from "@playwright/test";
import { stubTurnstile } from "./helpers";

// Colombia redesign, the interior pages (docs/superpowers/specs/2026-12-30-colombia-redesign-design/pages.md).

const CREAM = "rgb(255, 246, 228)";
const MANGO = "rgb(255, 185, 40)";
const GREEN = "rgb(23, 69, 47)";
const CHARCOAL = "rgb(42, 33, 24)";

const PAGES = ["specials", "our-story", "visit", "catering", "privacy"].flatMap((p) => [`/es/${p}/`, `/en/${p}/`]);

for (const path of [...PAGES, "/404.html"]) {
  test(`${path}: the h1 sits in the page header, on the sky`, async ({ page }) => {
    await stubTurnstile(page);
    await page.goto(path);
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

// Read from the static HTML: in the browser, prefetching the links of the header adds other pages' preloads.
// The 404 is part of every page's tree, so a preload there would reach all of them.
for (const path of ["/es/", "/en/", "/es/menu/", "/es/gallery/", ...PAGES, "/404.html"]) {
  // The gallery has no page header.
  const art = path === "/404.html" || path === "/es/gallery/" ? [] : /^\/(es|en)\/(our-story\/)?$/.test(path) ? ["town"] : ["hills"];
  test(`${path}: preloads ${art[0] ?? "no drawing"}${art.length ? " only" : ""}`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    const preloaded = [...html.matchAll(/<link rel="preload" href="\/art\/([a-z-]+)\.svg"/g)].map((m) => m[1]);
    expect(preloaded).toEqual(art);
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

// town.svg is 1600x700, at least 1000px wide, centered and standing on the header's bottom edge: the Nevado's snow
// starts 478 units above that edge and the sun's top is 692 units above it, 1468 to 1592 units from the left.
for (const width of [320, 390, 768, 1366, 1900]) {
  test(`our story ${width}px: one landscape, the header's town, with the title above the snow and the sun whole`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const locale of ["es", "en"]) {
      await page.goto(`/${locale}/our-story/`);
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const all = [...document.querySelectorAll("main div")];
        const art = (name: string) => all.filter((d) => getComputedStyle(d).backgroundImage.includes(name));
        const towns = art("town.svg");
        const box = towns[0].getBoundingClientRect();
        return {
          towns: towns.length,
          hills: art("hills.svg").length,
          rails: [...document.querySelectorAll("main div")].filter((d) => getComputedStyle(d).backgroundImage.includes("chambrana.svg")).length,
          top: box.top,
          bottom: box.bottom,
          width: box.width,
          titleTop: document.querySelector("h1")!.getBoundingClientRect().top,
          titleBottom: document.querySelector("h1")!.getBoundingClientRect().bottom,
          photoTop: document.querySelector("main img")!.getBoundingClientRect().top,
        };
      });
      expect([m.towns, m.hills, m.rails]).toEqual([1, 0, 0]);
      const scale = Math.max(m.width, 1000) / 1600;
      expect(m.titleTop).toBeGreaterThan(m.top);
      expect(m.titleBottom, locale).toBeLessThanOrEqual(m.bottom - 478 * scale);
      const sunLeft = (m.width - 1600 * scale) / 2 + 1468 * scale;
      if (sunLeft < m.width) expect(m.bottom - m.top, locale).toBeGreaterThanOrEqual(692 * scale);
      expect(m.photoTop).toBeGreaterThan(m.bottom);
    }
  });
}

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

test("specials: on a closed day (January 1) no card is marked, and the footer says the restaurant is closed", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-01T12:00:00-05:00"));
  await page.goto("/es/specials/");
  await expect(page.getByTestId("special-hours-footer")).toContainText("Viernes 1 de enero: cerrado");
  await expect(page.locator("#day-5")).not.toHaveAttribute("aria-current", /.*/);
  await expect(page.locator("#day-5 [data-today-badge]")).toBeHidden();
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
  for (const [width, height, locale] of [[320, 640, "es"], [320, 640, "en"], [390, 844, "es"], [390, 844, "en"], [430, 932, "es"], [767, 1024, "es"], [767, 1024, "en"]] as const) {
    test(`visit (${locale}) ${width}px ${notice ? "with" : "without"} the special hours notice: no layout shift`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.clock.setFixedTime(new Date(`${when}T12:00:00-05:00`));
      await layoutShift(page);
      await page.goto(`/${locale}/visit/`, { waitUntil: "networkidle" });
      await expect(page.locator("main").getByTestId("open-status")).toBeVisible();
      await expect(page.locator("main").getByTestId("special-hours")).toHaveCount(notice ? 1 : 0);
      if (notice) {
        // Next to the hours it corrects: after the table, before the happy hour card.
        const box = async (l: Locator) => (await l.boundingBox())!;
        const table = await box(page.locator("main table"));
        const special = await box(page.locator("main").getByTestId("special-hours"));
        const card = await box(page.locator("main").getByTestId("happy-hour"));
        expect(special.y).toBeGreaterThanOrEqual(table.y + table.height);
        expect(special.y + special.height).toBeLessThanOrEqual(card.y);
      }
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.05);
    });
  }
}

test("visit: without the notice there is no gap where it would be", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-05T12:00:00-05:00"));
  await page.goto("/es/visit/");
  await expect(page.locator("main").getByTestId("open-status")).toBeVisible();
  const table = (await page.locator("main table").boundingBox())!;
  const card = (await page.locator("main").getByTestId("happy-hour").boundingBox())!;
  expect(card.y - (table.y + table.height)).toBeLessThanOrEqual(24);
});
