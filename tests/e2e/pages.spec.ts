import { test, expect } from "@playwright/test";
import es from "../../messages/es.json";
import { telHref } from "../../src/lib/links";
import { stubTurnstile } from "./helpers";

const STORY_ES =
  "La Nueva Delicia lleva más de tres décadas sirviendo comida colombiana en el corazón de Queens. Nuestras raíces están en Caldas, en el Eje Cafetero, y se sienten en cada plato: recetas caseras, ingredientes frescos y todo preparado en su punto. Nuestro equipo atiende con cariño, porque lo que más nos importa es que cada persona que entra se sienta como en casa.";

test("our story (es): approved text, expectations, CTAs, no owner or nationality wording", async ({ page }) => {
  await page.goto("/es/our-story/");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveText(es.home.story.title);
  const text = await page.locator("main").innerText();
  expect(text.replace(/\s+/g, " ")).toContain(STORY_ES);
  expect(text).toContain("Más de 30 años de sabor colombiano en Jackson Heights.");
  for (const item of ["Comida casera", "Ingredientes frescos", "Atención cálida"]) {
    expect(text).toContain(item);
  }
  expect(text).not.toMatch(/colombian(o|a)s? (team|equipo)|equipo colombiano|dueñ/i);
  await expect(page.locator("main").getByRole("link", { name: "Cómo llegar" })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Ver menú" })).toHaveAttribute("href", "/es/menu/");
});

test("gallery: groups, dialog opens with alt text, Escape closes and focus returns", async ({ page }) => {
  await page.goto("/es/gallery/");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Comida" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bebidas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "El restaurante" })).toBeVisible();
  const thumb = page.locator("main ul a").first();
  await thumb.waitFor();
  const alt = await thumb.locator("img").getAttribute("alt");
  expect(alt).toBeTruthy();
  await thumb.click();
  const dialog = page.locator("dialog[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("img")).toHaveAttribute("alt", alt!);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(thumb).toBeFocused();
});

test("gallery thumbnails are plain links to the image with JS off", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("http://localhost:4173/es/gallery/");
  const href = await page.locator("main ul a").first().getAttribute("href");
  expect(href).toMatch(/^\/images\/.+\.jpg$/);
  await ctx.close();
});

test("visit (en): phone order copy", async ({ page }) => {
  await page.goto("/en/visit/");
  const order = page.locator("main").getByTestId("phone-order");
  await expect(order).toContainText("Order by phone");
  await expect(order).toContainText("Call (718) 672-3456 for pickup or delivery.");
  await expect(order).toContainText("Delivery: up to 1 mile at no extra charge; 1 to 1.5 miles, extra charge. Beyond 1.5 miles, order on:");
  for (const app of ["Uber Eats", "DoorDash", "Grubhub"]) {
    await expect(order.getByRole("link", { name: app })).toBeVisible();
  }
});

test("visit (en): reservations, happy hour card, no closed note", async ({ page }) => {
  await page.goto("/en/visit/");
  await expect(page.locator("main").getByTestId("phone-order")).toContainText("Reservations: call (718) 672-3456.");
  const card = page.locator("main").getByTestId("happy-hour");
  await expect(card).toContainText("cocktails $8");
  await expect(card).toContainText("12:00 PM – 7:00 PM");
  await expect(page.locator("main")).not.toContainText("Closed on");
});

test("open status is closed on January 1", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-01T12:00:00-05:00"));
  await page.goto("/es/visit/");
  await expect(page.getByTestId("open-status").first()).toHaveText("Cerrado · abre mañana a las 9:00 a.m.");
});

test("New Year hours: early close and notice on December 31", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00-05:00"));
  await page.goto("/es/visit/");
  await expect(page.getByTestId("open-status").first()).toContainText("5:00 p.m.");
  const notice = page.locator("main").getByTestId("special-hours");
  await expect(notice).toContainText("Horario especial");
  await expect(notice.getByRole("listitem")).toHaveText(
    ["Jueves 31 de diciembre: 9:00 a.m. – 5:00 p.m. Happy hour: 12:00 p.m. – 4:00 p.m.", "Viernes 1 de enero: cerrado"],
    { useInnerText: true },
  );
});

test("New Year hours: footer notice on every page on December 31", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00-05:00"));
  await page.goto("/es/menu/");
  const notice = page.locator("footer").getByTestId("special-hours-footer");
  await expect(notice).toContainText("Horario especial");
  await expect(notice.getByRole("listitem")).toHaveText(
    ["Jueves 31 de diciembre: 9:00 a.m. – 5:00 p.m. Happy hour: 12:00 p.m. – 4:00 p.m.", "Viernes 1 de enero: cerrado"],
    { useInnerText: true },
  );
});

test("New Year notice disappears after the dates pass", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-02T12:00:00-05:00"));
  await page.goto("/es/visit/");
  await expect(page.getByTestId("open-status").first()).toBeVisible();
  await expect(page.getByTestId("special-hours")).toHaveCount(0);
  await expect(page.getByTestId("special-hours-footer")).toHaveCount(0);
  await page.goto("/es/menu/");
  await expect(page.locator("footer")).toContainText("9:00 a.m.");
  await expect(page.getByTestId("special-hours-footer")).toHaveCount(0);
});

test("visit (es): address, hours, breakfast, happy hour, delivery, events, no transit", async ({ page }) => {
  await page.goto("/es/visit/");
  await expect(page.locator("h1")).toHaveCount(1);
  const main = page.locator("main");
  await expect(main).toContainText("93-16B 37th Ave, Jackson Heights, NY 11372");
  const table = main.locator("table");
  await expect(table).toContainText("9:00 a.m. – 9:00 p.m.");
  await expect(table).toContainText("9:00 a.m. – 10:00 p.m.");
  await expect(table).toContainText("Desayunos");
  await expect(main.getByTestId("happy-hour")).toContainText("Happy hour");
  await expect(main.locator("table caption")).toHaveCount(0);
  await expect(main.getByRole("heading", { name: "Horario" })).toHaveCount(1);
  await expect(main.getByRole("table", { name: "Horario" })).toBeVisible();
  for (const app of ["Uber Eats", "DoorDash", "Grubhub"]) {
    const link = main.getByRole("link", { name: app });
    await expect(link).toBeVisible();
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await expect(main).toContainText("¿Evento o grupo grande? Llámanos.");
  const order = main.getByTestId("phone-order");
  await expect(order).toContainText("Pide por teléfono");
  await expect(order).toContainText("Llámanos al (718) 672-3456 para recoger o para domicilio.");
  await expect(order).toContainText("Domicilio: hasta 1 milla sin recargo; de 1 a 1.5 millas, con recargo. A más de 1.5 millas, pide por:");
  await expect(order.getByRole("link", { name: "(718) 672-3456" }).first()).toHaveAttribute("href", telHref());
  await expect(order).toContainText("Reservas: llámanos al (718) 672-3456.");
  await expect(main).not.toContainText("Cerrado el");
  await expect(main).not.toContainText("festivos");
  await expect(main).not.toContainText("cargo extra");
  expect(await main.innerText()).not.toMatch(/metro|subway|bus\b|tren|train|\b7\b line/i);
  await expect(main.getByRole("button", { name: "Ver mapa" })).toBeVisible();
});

for (const [locale, title] of [["es", "Privacidad"], ["en", "Privacy"]] as const) {
  test(`privacy (${locale}) mentions Google Analytics and the contact email`, async ({ page }) => {
    await page.goto(`/${locale}/privacy/`);
    await expect(page.locator("h1")).toHaveText(title);
    const text = await page.locator("main").innerText();
    expect(text).toContain("Google Analytics");
    expect(text).toContain("info@lanuevadelicia.com");
  });
}

test("404 is styled, bilingual and its 4 links point to menu and visit", async ({ request, page }) => {
  const res = await request.get("/es/nope/");
  expect(res.status()).toBe(404);
  await page.goto("/404.html");
  await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  for (const href of ["/es/menu/", "/es/visit/", "/en/menu/", "/en/visit/"]) {
    await expect(page.locator(`main a[href="${href}"]`)).toBeVisible();
  }
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).not.toBe("rgba(0, 0, 0, 0)");
  expect(bg).not.toBe("rgb(255, 255, 255)");
});

test("hours table has a caption naming it on the home page", async ({ page }) => {
  for (const [locale, title] of [["es", "Horario"], ["en", "Opening hours"]] as const) {
    await page.goto(`/${locale}/`);
    await expect(page.locator("table").first().locator("caption")).toHaveText(title);
  }
});

for (const [locale, title, pickup, days] of [
  ["es", "Catering y pedidos grandes", "Solo para recoger", "4 días"],
  ["en", "Catering and large orders", "Pickup at the restaurant only", "4 days"],
] as const) {
  test(`catering (${locale}): intro, lead time, phone and email`, async ({ page }) => {
    await stubTurnstile(page);
    await page.goto(`/${locale}/catering/`);
    await expect(page.locator("h1")).toHaveText(title);
    const main = page.locator("main");
    await expect(main).toContainText(pickup);
    await expect(main).toContainText(days);
    await expect(main.locator("a[href^='tel:']").first()).toHaveAttribute("href", telHref());
    await expect(main.locator("a[href='mailto:info@lanuevadelicia.com']")).toBeVisible();
  });
}

test("catering: nav link at 1280px, header does not overflow at 1024px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/es/");
  await expect(page.getByRole("banner").getByRole("link", { name: "Catering" })).toHaveAttribute("href", "/es/catering/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto("/es/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole("banner").getByRole("link", { name: "Catering" })).toBeHidden();
});

test("visit: events line links to the catering page", async ({ page }) => {
  await page.goto("/es/visit/");
  await expect(page.locator("main").getByRole("link", { name: "Catering y pedidos grandes" })).toHaveAttribute("href", "/es/catering/");
});

test("sitemap lists the catering pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/es/catering/");
  expect(xml).toContain("/en/catering/");
});

for (const locale of ["es", "en"] as const) {
  test(`privacy (${locale}) explains the quote cart and the catering form`, async ({ page }) => {
    await page.goto(`/${locale}/privacy/`);
    const text = await page.locator("main").innerText();
    expect(text).toContain("Resend");
    expect(text).toContain("Turnstile");
  });
}
