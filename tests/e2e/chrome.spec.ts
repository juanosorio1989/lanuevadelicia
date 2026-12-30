import { test, expect } from "@playwright/test";
import sharp from "sharp";
import { directionsUrl, telHref } from "../../src/lib/links";
import { restaurant } from "../../src/data/restaurant";

const mobilePages: [string, "es" | "en"][] = [
  ["/es/", "es"],
  ["/es/menu/", "es"],
  ["/en/visit/", "en"],
];

test.describe("mobile 390x844", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const [path, locale] of mobilePages) {
    test(`bottom bar on ${path}`, async ({ page }) => {
      await page.goto(path);
      const bar = page.getByTestId("bottom-bar");
      await expect(bar).toBeVisible();
      await expect(bar.locator("> *")).toHaveCount(4);
      await expect(page.getByTestId("bottom-bar-directions")).toHaveAttribute("href", directionsUrl());
      await expect(page.getByTestId("bottom-bar-call")).toHaveAttribute("href", telHref());
      await expect(page.getByTestId("bottom-bar-menu")).toHaveAttribute("href", `/${locale}/menu/`);
      const barHeight = (await bar.boundingBox())!.height;
      const padding = await page.evaluate(() => parseFloat(getComputedStyle(document.body).paddingBottom));
      expect(padding).toBeGreaterThanOrEqual(barHeight);
    });
  }

  test("header has no phone or directions link on mobile", async ({ page }) => {
    await page.goto("/es/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "Cómo llegar" })).toBeHidden();
    await expect(header.getByRole("link", { name: restaurant.phone.display })).toBeHidden();
  });

  test("menu button opens the nav dialog; Escape closes it and returns focus", async ({ page }) => {
    await page.goto("/es/");
    const button = page.getByTestId("menu-button");
    await button.click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Especiales" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test("the mobile panel starts with Inicio", async ({ page }) => {
    await page.goto("/es/menu/");
    await page.getByTestId("menu-button").click();
    const first = page.locator("dialog[open] nav a").first();
    await expect(first).toHaveText("Inicio");
    await expect(first).toHaveAttribute("href", "/es/");
  });

  test("clicking a link in the open dialog closes it", async ({ page }) => {
    await page.goto("/es/");
    await page.getByTestId("menu-button").click();
    await page.locator("dialog[open]").getByRole("link", { name: "Visítanos" }).click();
    await expect(page).toHaveURL(/\/es\/visit\/$/);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });
});

test.describe("mobile without JS", () => {
  test.use({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });

  test("footer nav reaches every section as plain links", async ({ page }) => {
    await page.goto("/es/");
    await page.getByRole("contentinfo").getByRole("link", { name: "Especiales" }).click();
    await expect(page).toHaveURL(/\/es\/specials\/$/);
    for (const [name, path] of [["Nuestra historia", "our-story"], ["Visítanos", "visit"]]) {
      await expect(page.getByRole("contentinfo").getByRole("link", { name })).toHaveAttribute("href", `/es/${path}/`);
    }
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Galería" })).toHaveCount(0);
  });
});

test.describe("home link in the nav", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("desktop nav starts with Inicio; current only on the home page", async ({ page }) => {
    await page.goto("/es/menu/");
    const first = page.getByRole("banner").getByRole("navigation").getByRole("link").first();
    await expect(first).toHaveText("Inicio");
    await expect(first).toHaveAttribute("href", "/es/");
    await expect(first).not.toHaveAttribute("aria-current", /.*/);
    await page.goto("/es/");
    await expect(page.getByRole("banner").getByRole("navigation").getByRole("link").first()).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("footer site nav has Home in English", async ({ page }) => {
    await page.goto("/en/");
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Home", exact: true })).toHaveAttribute(
      "href",
      "/en/",
    );
  });
});

test.describe("desktop 1280x800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("bottom bar hidden; header has phone and directions", async ({ page }) => {
    await page.goto("/es/");
    await expect(page.getByTestId("bottom-bar")).toBeHidden();
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: restaurant.phone.display })).toHaveAttribute("href", telHref());
    await expect(header.getByRole("link", { name: "Cómo llegar" })).toHaveAttribute("href", directionsUrl());
  });
});

test("language switch keeps the page", async ({ page }) => {
  await page.goto("/es/menu/");
  await page.getByTestId("lang-switch").getByRole("link", { name: "EN" }).click();
  await expect(page).toHaveURL(/\/en\/menu\/$/);
  await page.goto("/es/");
  await page.getByTestId("lang-switch").getByRole("link", { name: "EN" }).click();
  await expect(page).toHaveURL(/\/en\/$/);
  await page.goto("/en/gallery/");
  await page.getByTestId("lang-switch").getByRole("link", { name: "ES" }).click();
  await expect(page).toHaveURL(/\/es\/gallery\/$/);
});

test("footer shows the facts and the delivery apps", async ({ page }) => {
  await page.goto("/es/");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText("93-16B 37th Ave");
  await expect(footer).toContainText("(718) 672-3456");
  await expect(footer).not.toContainText("Cerrado el");
  await expect(footer).toContainText("@lanuevadeliciarestaurante");
  for (const d of restaurant.delivery) {
    const link = footer.getByRole("link", { name: d.label });
    await expect(link).toHaveAttribute("href", d.url);
    await expect(link).toHaveAttribute("target", "_blank");
  }
});

test("footer has no closed-date note in English", async ({ page }) => {
  await page.goto("/en/");
  await expect(page.getByRole("contentinfo")).not.toContainText("Closed on");
});

test("the skip link is first and moves focus to #main", async ({ page }) => {
  await page.goto("/es/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test.describe("header logo and wrapping across widths", () => {
  for (const locale of ["es", "en"] as const) {
    for (const width of [320, 768, 1024, 1280, 1440]) {
      test(`${locale} ${width}px: logo keeps its width, header items do not wrap`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}/`);
        const header = page.getByRole("banner");
        const logo = header.locator("a").first().locator("img");
        await expect(logo).toBeVisible();
        expect((await logo.boundingBox())!.width).toBeGreaterThanOrEqual(40);
        if (width >= 1024) {
          const phone = header.getByRole("link", { name: restaurant.phone.display });
          await expect(phone).toBeVisible();
          // min-h-11 is 44px; a wrapped phone number would be at least two 20px lines plus padding.
          expect((await phone.boundingBox())!.height).toBeLessThanOrEqual(48);
          // Measure the text, not the box: a two-line label still fits inside min-h-11.
          const oneLine = async () =>
            header.getByRole("navigation").first().locator("a").evaluateAll((links) =>
              links.map((a) => {
                const r = document.createRange();
                r.selectNodeContents(a);
                return r.getBoundingClientRect().height;
              }),
            );
          for (const h of await oneLine()) expect(h).toBeLessThanOrEqual(24);
          await page.mouse.move(640, 400);
          await page.mouse.wheel(0, 300);
          await expect(page.locator("header[data-scrolled]")).toHaveCount(1);
          for (const h of await oneLine()) expect(h).toBeLessThanOrEqual(24);
          expect((await phone.boundingBox())!.height).toBeLessThanOrEqual(48);
        } else {
          await expect(page.getByTestId("menu-button")).toBeVisible();
          await expect(page.getByTestId("bottom-bar")).toBeVisible();
        }
      });
    }
  }
});

for (const [width, height, expected] of [[390, 844, 64], [1280, 800, 80]] as const) {
  test(`logo is ${expected}px at ${width}px wide, 40px after scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/es/");
    const header = page.getByRole("banner");
    const logo = header.locator("a").first().locator("img");
    await expect(logo).toBeVisible();
    await expect.poll(async () => Math.round((await logo.boundingBox())!.height)).toBe(expected);
    await page.mouse.wheel(0, 800);
    await expect(header).toHaveAttribute("data-scrolled", "");
    await expect.poll(async () => Math.round((await logo.boundingBox())!.height)).toBe(40);
  });
}

test.describe("header scroll state does not flicker", () => {
  for (const [width, height] of [[390, 844], [1280, 800]] as const) {
    for (const delta of [30, 60, 100]) {
      test(`${width}px, wheel ${delta}px on /es/menu/: data-scrolled changes ${delta === 100 ? "exactly once and ends set" : "at most once"}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto("/es/menu/");
        await page.evaluate(() => {
          const header = document.querySelector("header")!;
          (window as unknown as { __toggles: number }).__toggles = 0;
          new MutationObserver((records) => {
            for (const r of records) if (r.attributeName === "data-scrolled") (window as unknown as { __toggles: number }).__toggles++;
          }).observe(header, { attributes: true });
        });
        await page.mouse.move(200, 400);
        await page.mouse.wheel(0, delta);
        await page.waitForTimeout(1000);
        const toggles = await page.evaluate(() => (window as unknown as { __toggles: number }).__toggles);
        if (delta === 100) {
          expect(toggles).toBe(1);
          await expect(page.getByRole("banner")).toHaveAttribute("data-scrolled", "");
        } else {
          expect(toggles).toBeLessThanOrEqual(1);
        }
      });
    }
  }
});

test.describe("footer at tablet width", () => {
  for (const [locale, label] of [["es", "Pide a domicilio"], ["en", "Order delivery"]] as const) {
    test(`${locale} 768px: Instagram handle does not overlap the delivery column`, async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 800 });
      await page.goto(`/${locale}/`);
      const footer = page.getByRole("contentinfo");
      const handle = await footer.getByRole("link", { name: restaurant.instagram.handle }).boundingBox();
      const delivery = await footer.getByText(label, { exact: true }).locator("..").boundingBox();
      expect(handle).not.toBeNull();
      expect(delivery).not.toBeNull();
      const overlaps =
        handle!.x < delivery!.x + delivery!.width &&
        delivery!.x < handle!.x + handle!.width &&
        handle!.y < delivery!.y + delivery!.height &&
        delivery!.y < handle!.y + handle!.height;
      expect(overlaps).toBe(false);
      const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      expect(noScroll).toBe(true);
    });
  }
});

test("gallery is hidden from navigation in both languages", async ({ page }) => {
  for (const locale of ["es", "en"]) {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/${locale}/`);
      if (width === 390) {
        await page.getByTestId("menu-button").click();
        await expect(page.locator("dialog[open]")).toBeVisible();
      }
      await expect(page.locator('a[href*="/gallery/"]')).toHaveCount(0);
    }
  }
});

test.describe("redesign chrome", () => {
  const MANGO = "rgb(255, 185, 40)";

  for (const [width, height] of [[390, 844], [1280, 800]] as const) {
    test(`${width}px: the chambrana strip sits under the header and scrolls away with the page`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/es/");
      const strip = page.locator("header + div[aria-hidden='true']");
      const header = (await page.getByRole("banner").boundingBox())!;
      const box = (await strip.boundingBox())!;
      expect(box.height).toBe(22);
      expect(box.width).toBe(width);
      expect(box.y).toBeCloseTo(header.y + header.height, 0);
      await expect(strip).toHaveCSS("position", "static");
      await expect(strip).toHaveCSS("background-image", /\/art\/chambrana\.svg/);
      await page.evaluate(() => window.scrollTo(0, 600));
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(600);
      await expect(strip).not.toBeInViewport();
      await expect.poll(async () => (await page.getByRole("banner").boundingBox())!.y).toBe(0);
    });
  }

  test("directions is mango and the current nav item has a mango underline", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/es/menu/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "Cómo llegar" })).toHaveCSS("background-color", MANGO);
    const active = header.getByRole("navigation").locator('a[aria-current="page"]');
    await expect(active).toHaveCSS("text-decoration-line", "underline");
    await expect(active).toHaveCSS("text-decoration-color", MANGO);
    await expect(active).toHaveCSS("text-decoration-thickness", "3px");
    await expect(active).toHaveCSS("font-weight", "700");
  });

  test("the mobile nav has a chambrana strip under the close button", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/es/");
    await page.getByTestId("menu-button").click();
    const dialog = page.locator("dialog[open]");
    const strip = dialog.locator("div[aria-hidden='true']");
    const close = (await dialog.getByRole("button", { name: "Cerrar menú" }).boundingBox())!;
    const box = (await strip.boundingBox())!;
    expect(box.height).toBe(22);
    expect(box.y).toBeGreaterThanOrEqual(close.y + close.height);
    expect((await dialog.locator("nav").boundingBox())!.y).toBeGreaterThanOrEqual(box.y + box.height);
  });

  test("390px: night color, not cream, between the footer and the bottom bar", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/es/");
    // Client blocks mount after load and make the page grow, so wait for them, then scroll to the very end.
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("open-status")).toBeVisible();
    await expect.poll(() => page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      return document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
    })).toBeLessThan(1);
    const end = await page.evaluate(() => {
      const footer = document.querySelector("footer")!.getBoundingClientRect();
      const bar = document.querySelector("[data-testid=bottom-bar]")!.getBoundingClientRect();
      const padding = parseFloat(getComputedStyle(document.body).paddingBottom);
      return { footerBottom: footer.bottom, barTop: bar.top, height: window.innerHeight, padding };
    });
    // The paint adds no scroll height: the page still ends at the body padding.
    expect(end.height - end.footerBottom).toBeCloseTo(end.padding, 0);
    const shot = await page.screenshot();
    const { data } = await sharp(shot)
      .extract({ left: 0, top: Math.round(end.barTop) - 3, width: 1, height: 1 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect([data[0], data[1], data[2]]).toEqual([0x12, 0x2b, 0x2b]);
  });

  for (const [width, height, townHeight] of [[390, 844, 190], [1280, 800, 264]] as const) {
    test(`${width}px: the night town stands on the footer`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      // An open day: on a closed one the home shows no flyer.
      await page.clock.setFixedTime(new Date("2026-11-17T12:00:00-05:00"));
      await page.goto("/es/");
      const town = page.getByRole("contentinfo").locator("> div[aria-hidden='true']");
      await expect(town).toHaveCSS("background-image", /\/art\/town-night\.svg/);
      // Hydration adds today's flyer above the footer: wait for it, or it moves the footer between the two boxes.
      await expect(page.getByTestId("today-special").locator("img")).toBeAttached();
      const box = (await town.boundingBox())!;
      expect(box.width).toBe(width);
      expect(box.height).toBeCloseTo(townHeight, 0);
      expect(box.y).toBeCloseTo((await page.getByRole("contentinfo").boundingBox())!.y, 0);
    });
  }
});
