import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
import { mapsEmbedUrl, reviewsUrl, writeReviewUrl } from "../../src/lib/links";

const TUESDAY_NOON = new Date("2026-11-17T12:00:00-05:00");
const TUESDAY_LATE = new Date("2026-11-17T22:30:00-05:00");

test("H1 per locale", async ({ page }) => {
  await page.goto("/es/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("El sabor de Colombia, cerca de ti.");
  await page.goto("/en/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The authentic taste of Colombia, close to home.");
});

test("open status and today's special follow New York time (open)", async ({ page }) => {
  await page.clock.setFixedTime(TUESDAY_NOON);
  await page.goto("/es/");
  const status = page.getByTestId("open-status").first();
  await expect(status).toContainText("Abierto ahora");
  await expect(status).toContainText("9:00 p.m.");
  const today = page.getByTestId("today-special");
  await expect(today).toContainText("Ajiaco con arroz con pollo");
  await expect(today).toContainText("$13");
  await expect(today.getByRole("link")).toHaveAttribute("href", "/es/specials/");
});

test("open status reads closed late at night", async ({ page }) => {
  await page.clock.setFixedTime(TUESDAY_LATE);
  await page.goto("/es/");
  const status = page.getByTestId("open-status").first();
  await expect(status).toContainText("Cerrado");
  await expect(status).toContainText("9:00 a.m.");
});

test("favorites: 4 cards in featured order", async ({ page }) => {
  await page.goto("/es/");
  const cards = page.locator("#favorites li");
  await expect(cards).toHaveCount(4);
  await expect(cards.nth(0)).toContainText("Bandeja Paisa");
  await expect(cards.nth(1)).toContainText("Calentado");
  await expect(cards.nth(2)).toContainText("Arroz a la marinera");
  await expect(cards.nth(3)).toContainText("Picada doble");
  await expect(cards.nth(0)).toContainText("$23");
});

test("rating text and review links", async ({ page }) => {
  await page.goto("/es/");
  const band = page.getByTestId("reviews-band");
  await expect(band).toContainText("4.4");
  await expect(band).toContainText("450+");
  await expect(band.getByRole("link", { name: "Leer reseñas en Google" })).toHaveAttribute("href", reviewsUrl());
  await expect(band.getByRole("link", { name: "Dejar una reseña" })).toHaveAttribute("href", writeReviewUrl());
});

test("the map loads only after clicking", async ({ page }) => {
  await page.goto("/es/");
  const frame = page.locator('iframe[src*="google.com/maps"]');
  await expect(frame).toHaveCount(0);
  await page.getByRole("button", { name: "Ver mapa" }).click();
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute("src", mapsEmbedUrl());
  await expect(frame).toHaveAttribute("title", /.+/);
});

test("no placeholder in a production build", async ({ page }) => {
  await page.goto("/es/");
  await expect(page.locator("[data-placeholder]")).toHaveCount(0);
});

test("English home renders English copy", async ({ page }) => {
  await page.goto("/en/");
  await expect(page.getByRole("link", { name: "See the full menu" })).toHaveAttribute("href", "/en/menu/");
  await expect(page.getByTestId("reviews-band")).toContainText("on Google");
});

test.describe("JS disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("no status badge, no dish or price in the today block, links still work", async ({ page }) => {
    await page.goto("/es/");
    await expect(page.locator("main")).not.toContainText("Abierto");
    await expect(page.locator("main")).not.toContainText("Cerrado ·");
    await expect(page.getByTestId("open-status")).toHaveCount(0);
    const today = page.getByTestId("today-special");
    await expect(today).not.toContainText("$");
    await expect(today).not.toContainText("Ajiaco");
    await expect(today.getByRole("link")).toHaveAttribute("href", "/es/specials/");
    await expect(page.getByRole("link", { name: "Ver el menú completo" })).toHaveAttribute("href", "/es/menu/");
  });
});

test("home happy hour card shows its times, outside the hours table", async ({ page }) => {
  await page.goto("/es/");
  const card = page.getByTestId("happy-hour").first();
  await expect(card).toContainText("Happy hour");
  await expect(card).toContainText("cócteles a $8");
  await expect(card).toContainText("Lunes a viernes: 12:00 p.m. – 7:00 p.m.");
  await expect(card).toContainText("Sábado y domingo: 5:00 p.m. – 8:00 p.m.");
  await expect(page.locator("table").first()).not.toContainText("Happy hour");
});

test("320px: happy hour pill stays inside the card", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/es/");
  const card = page.getByTestId("happy-hour").first();
  await card.scrollIntoViewIfNeeded();
  const c = (await card.boundingBox())!;
  const p = (await card.locator("span.rounded-full").boundingBox())!;
  expect(p.x + p.width).toBeLessThanOrEqual(c.x + c.width);
});

test("home visit block has the phone-order block", async ({ page }) => {
  const cases = [
    { path: "/es/", title: "Pide por teléfono", range: "hasta 1 milla sin recargo", old: "¿Prefieres a domicilio?" },
    { path: "/en/", title: "Order by phone", range: "up to 1 mile at no extra charge", old: "Prefer delivery?" },
  ];
  for (const c of cases) {
    await page.goto(c.path);
    const order = page.getByTestId("phone-order");
    await expect(order).toBeVisible();
    await expect(order).toContainText(c.title);
    await expect(order).toContainText(c.range);
    for (const app of ["Uber Eats", "DoorDash", "Grubhub"]) {
      await expect(order.getByRole("link", { name: app })).toBeVisible();
    }
    await expect(order).not.toContainText(c.old);
  }
});

test("390px: happy hour card is separated from the directions button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/es/");
  await expect(page.locator("main")).not.toContainText("Cerrado el");
  const card = page.getByTestId("happy-hour").first();
  const link = card.locator("xpath=following::a[normalize-space()='Cómo llegar'][1]");
  await link.scrollIntoViewIfNeeded();
  const n = (await card.boundingBox())!;
  const l = (await link.boundingBox())!;
  expect(l.y - (n.y + n.height)).toBeGreaterThanOrEqual(8);
});

test.describe("redesign home", () => {
  const LEAF = "rgb(39, 107, 59)";
  const CREAM = "rgb(255, 246, 228)";
  const photo = "main > section:first-of-type img";

  // True when the point at the photo's center hits the photo itself, so nothing covers it.
  const centerIsPhoto = (page: Page) =>
    page.locator(photo).evaluate((img) => {
      const r = img.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === img;
    });

  test("greeting in both languages", async ({ page }) => {
    await page.goto("/es/");
    await expect(page.getByText("Sigue, estás en tu casa.", { exact: true })).toBeVisible();
    await page.goto("/en/");
    await expect(page.getByText("Come in, you're home.", { exact: true })).toBeVisible();
  });

  for (const [width, height] of [[390, 844], [1366, 768]] as const) {
    test(`${width}px: the hero photo is visible and the shutters open off it`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/es/");
      await expect(page.locator(photo)).toBeVisible();
      await expect(page.locator(photo)).toBeInViewport({ ratio: 0.5 });
      await expect.poll(() => centerIsPhoto(page)).toBe(true);
    });

    test(`${width}px: with reduced motion the shutters are open from the start`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height });
      await page.goto("/es/");
      await expect(page.locator(photo)).toBeVisible();
      // No polling: they must not be closed even during the animation's delay.
      expect(await centerIsPhoto(page)).toBe(true);
    });
  }

  // Wider than the column, the town keeps scaling: the bottom padding must too, or the ridge and roofs reach the text.
  for (const locale of ["es", "en"]) {
    test(`2560px /${locale}/: the status and rating lines contrast 4.5:1 with the drawing behind them`, async ({ page }) => {
      await page.clock.setFixedTime(TUESDAY_NOON);
      await page.setViewportSize({ width: 2560, height: 1440 });
      await page.goto(`/${locale}/`);
      const hero = page.locator("main > section:first-of-type");
      const lines = [hero.getByTestId("open-status"), hero.getByText(/4\.4/)];
      for (const line of lines) await expect(line).toBeVisible();

      const texts = await Promise.all(
        lines.map((line) =>
          line.evaluate((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const { x, y, width, height } = range.getBoundingClientRect();
            const canvas = document.createElement("canvas").getContext("2d")!;
            canvas.fillStyle = getComputedStyle(el).color;
            canvas.fillRect(0, 0, 1, 1);
            const color = [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
            return { color, box: { x: Math.floor(x), y: Math.floor(y), width: Math.ceil(width), height: Math.ceil(height) } };
          }),
        ),
      );
      // Only what is behind the text: the lines themselves are hidden for the shot.
      for (const line of lines) await line.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
      await page.evaluate(async () => {
        const town = new Image();
        town.src = "/art/town.svg";
        await town.decode();
      });
      const shot = await page.screenshot();

      const luminance = (rgb: number[]) => {
        const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      for (const [i, { color, box }] of texts.entries()) {
        const { data, info } = await sharp(shot)
          .extract({ left: box.x, top: box.y, width: box.width, height: box.height })
          .raw()
          .toBuffer({ resolveWithObject: true });
        let worst = 21;
        for (let p = 0; p < data.length; p += info.channels) {
          const [light, dark] = [luminance([data[p], data[p + 1], data[p + 2]]), luminance(color)].sort((a, b) => b - a);
          worst = Math.min(worst, (light + 0.05) / (dark + 0.05));
        }
        expect(worst, `line ${i + 1}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  test("the town drawing is fetched with the document, not after the CSS", async ({ page }) => {
    await page.goto("/es/");
    await expect(page.locator('head link[rel="preload"][href="/art/town.svg"]')).toHaveCount(1);
  });

  test("320px: no horizontal scroll", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const locale of ["es", "en"]) {
      await page.goto(`/${locale}/`);
      await expect(page.getByTestId("open-status")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
  });

  test("the open dot is leaf green on the light backgrounds of home and visit", async ({ page }) => {
    await page.clock.setFixedTime(TUESDAY_NOON);
    for (const path of ["/es/", "/es/visit/"]) {
      await page.goto(path);
      const dot = page.getByTestId("open-status").first().locator("span");
      await expect(dot).toHaveCSS("background-color", LEAF);
    }
  });

  test("the status dot has a cream halo, and is terra when closing soon", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-11-17T20:45:00-05:00"));
    await page.goto("/es/");
    const status = page.getByTestId("open-status").first();
    await expect(status).toContainText("Cierra pronto");
    const dot = status.locator("span");
    await expect(dot).toHaveCSS("background-color", "rgb(181, 55, 27)");
    await expect(dot).toHaveCSS("box-shadow", new RegExp(CREAM.replace(/[()]/g, "\\$&")));
  });

  test("the rating reads once, as the band's heading", async ({ page }) => {
    for (const [path, heading] of [
      ["/es/", "4.4 en Google · 450+ reseñas"],
      ["/en/", "4.4 on Google · 450+ reviews"],
    ]) {
      await page.goto(path);
      const band = page.getByTestId("reviews-band");
      await expect(band.locator("h2")).toHaveText(heading);
      expect((await band.innerText()).split("4.4")).toHaveLength(2);
      await expect(band.locator("h2").getByRole("img")).toHaveText("4.4");
    }
  });

  test("1366px: the favorites list's focus ring is drawn over the cards", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/es/");
    await page.getByRole("link", { name: "Ver el menú completo" }).focus();
    await page.keyboard.press("Tab");
    const list = page.locator("#favorites");
    await expect(list).toBeFocused();
    const box = (await list.boundingBox())!;
    const shot = await page.screenshot();
    // Left edge, halfway down the first card: the ring's green, then its white inner line.
    const pixel = async (x: number) => {
      const { data } = await sharp(shot)
        .extract({ left: Math.round(x), top: Math.round(box.y + box.height / 2), width: 1, height: 1 })
        .raw()
        .toBuffer({ resolveWithObject: true });
      return [data[0], data[1], data[2]];
    };
    expect(await pixel(box.x + 1)).toEqual([0x17, 0x45, 0x2f]);
    expect(await pixel(box.x + 4)).toEqual([0xff, 0xff, 0xff]);
  });

  test("390px /en/: the late display font does not shift the page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/*.woff2", async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    });
    await page.addInitScript(() => {
      const w = window as unknown as { __cls: number };
      w.__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto("/en/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.01);
  });

  for (const width of [320, 390, 760, 768, 1366]) {
    test(`${width}px: the map card is sky and hills, with its text above the ridges`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const [path, view] of [["/es/", "Ver mapa"], ["/en/", "View map"], ["/es/visit/", "Ver mapa"], ["/en/visit/", "View map"]]) {
        await page.goto(path);
        const button = page.getByRole("button", { name: view });
        const card = button.locator("..");
        await expect(card).toHaveCSS("background-image", /hills\.svg.*linear-gradient/);
        await expect(card).toHaveCSS("color", "rgb(23, 69, 47)");
        // Never narrower than the card (no cut-off hills between 672 and 767px) nor than the drawing at 96px high.
        await expect(card).toHaveCSS("background-size", /^max\(100%, 640px\)/);
        const fits = await card.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const parts = [...el.children].map((c) => c.getBoundingClientRect());
          // The drawing is 96px tall and its highest ridge stands 65% of that above the bottom edge.
          return parts.every((r) => r.top >= box.top && r.bottom <= box.bottom - 63);
        });
        expect(fits, path).toBe(true);
      }
    });
  }

  test("the big rating number carries the stars' accessible name", async ({ page }) => {
    await page.goto("/es/");
    const rating = page.getByTestId("reviews-band").getByRole("img", { name: "4.4 de 5 estrellas" });
    await expect(rating).toHaveText("4.4");
  });

  test("keyboard focus on a card's quote button has a cream ring on the colored plinth", async ({ page }) => {
    await page.goto("/es/");
    await expect(page.locator("[data-quote-host][data-ready]")).toBeAttached();
    const add = page.locator("#favorites [data-quote-control] > button").first();
    await page.locator("#favorites a[data-dish]").first().focus();
    await page.keyboard.press("Tab");
    await expect(add).toBeFocused();
    await expect(add).toHaveCSS("outline-color", CREAM);
  });
});
