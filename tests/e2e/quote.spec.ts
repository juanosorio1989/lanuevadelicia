import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";

const enMessages = JSON.parse(readFileSync("messages/en.json", "utf8")) as { quote: { title: string } };

const KEY = "lnd-quote-v1";

async function gotoReady(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator("[data-quote-host][data-ready]")).toBeAttached();
}

const stored = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{"lines":[]}').lines as Record<string, unknown>[], KEY);

test.describe("no JS", () => {
  test.use({ javaScriptEnabled: false });
  test("add buttons hidden without JS", async ({ page }) => {
    await page.goto("/es/menu/");
    expect(await page.locator("[data-quote-add]").count()).toBeGreaterThan(0);
    await expect(page.locator("[data-quote-add]:visible")).toHaveCount(0);
  });
});

test("add plain item", async ({ page }) => {
  await gotoReady(page, "/es/menu/");
  const row = page.locator("[data-item]", { hasText: "Mini Bandeja Paisa" }).first();
  await row.locator("[data-quote-add]").click();
  await expect(page.locator("[data-quote-host] [role='status']")).toHaveText("Agregado: Mini Bandeja Paisa");
  const lines = await stored(page);
  expect(lines).toHaveLength(1);
  expect(lines[0]).toMatchObject({ itemId: "mini-bandeja-paisa", qty: 1 });
});

test("sopa grande adicional has no add button", async ({ page }) => {
  await gotoReady(page, "/es/menu/");
  const row = page.locator("[data-item]", { hasText: "Sopa grande adicional" }).first();
  await expect(row).toBeVisible();
  await expect(row.locator("[data-quote-add]")).toHaveCount(0);
});

test("add with choices", async ({ page }) => {
  await gotoReady(page, "/es/menu/");
  await page.locator("[data-quote-add='jugos-naturales']").click();
  const picker = page.locator("dialog[data-quote-picker][open]");
  await expect(picker).toBeVisible();
  await picker.getByLabel("En agua").check();
  await picker.getByLabel("Mango-guayaba").check();
  await picker.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(picker).toHaveCount(0);
  const lines = await stored(page);
  expect(lines).toEqual([{ itemId: "jugos-naturales", variant: "En agua", flavor: "Mango-guayaba", qty: 1 }]);
});

test("add from dish dialog", async ({ page }) => {
  await page.goto("/es/menu/");
  await expect(page.locator("dialog[data-ready]")).toBeAttached();
  await expect(page.locator("[data-quote-host][data-ready]")).toBeAttached();
  await page.locator("[data-item='card']").first().click();
  const dialog = page.locator("dialog[open]");
  await dialog.locator("[data-quote-add][data-quote-location='dish']").click();
  const picker = page.locator("dialog[data-quote-picker][open]");
  if (await picker.count()) await picker.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect.poll(async () => (await stored(page)).length).toBe(1);
});

const dishDialog = (page: Page) => page.locator("dialog:not([data-quote-picker])[open]");

async function openDish(page: Page, id: string) {
  await page.goto("/es/menu/");
  await expect(page.locator("dialog[data-ready]")).toBeAttached();
  await expect(page.locator("[data-quote-host][data-ready]")).toBeAttached();
  await page.locator(`a[data-dish='${id}']`).click();
  await expect(dishDialog(page)).toBeVisible();
}

test("dish dialog: plain add is announced inside the dialog", async ({ page }) => {
  await openDish(page, "chorizo-con-arepita");
  await dishDialog(page).locator("[data-quote-add]").click();
  await expect(dishDialog(page).locator("[role='status']")).toHaveText("Agregado: Chorizo con arepita");
  expect(await stored(page)).toMatchObject([{ itemId: "chorizo-con-arepita", qty: 1 }]);
});

test("dish dialog: picker opens over the dish dialog and the add is announced there", async ({ page }) => {
  await openDish(page, "mazamorra-con-panela");
  await dishDialog(page).locator("[data-quote-add]").click();
  const picker = page.locator("dialog[data-quote-picker][open]");
  await expect(picker).toBeVisible();
  await expect(dishDialog(page)).toHaveCount(1);
  await picker.getByLabel(/Con bocadillo/).check();
  await picker.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(picker).toHaveCount(0);
  expect(await stored(page)).toEqual([{ itemId: "mazamorra-con-panela", variant: "Con bocadillo", qty: 1 }]);
  await expect(dishDialog(page).locator("[role='status']")).toHaveText("Agregado: Mazamorra con panela");
});

// Quote button and panel (Task 4)
const PLAIN = { itemId: "mini-bandeja-paisa", qty: 1 };
const seed = (page: Page, lines: unknown[]) =>
  page.addInitScript(([k, l]) => localStorage.setItem(k as string, JSON.stringify({ version: 1, lines: l })), [KEY, lines] as const);
const panel = (page: Page) => page.locator("dialog[data-quote-panel][open]");

test.describe("quote panel desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("panel totals", async ({ page }) => {
    await gotoReady(page, "/es/menu/");
    await page.locator("[data-item]", { hasText: "Mini Bandeja Paisa" }).first().locator("[data-quote-add]").click();
    const btn = page.getByRole("banner").locator("[data-quote-button]");
    await expect(btn).toContainText("1");
    await btn.click();
    await expect(panel(page)).toBeVisible();
    await expect(panel(page)).toContainText("$17.00");
    await expect(panel(page)).toContainText("$1.51");
    await expect(panel(page)).toContainText("$18.51");
    await expect(panel(page)).toContainText("$19.26");
    await expect(panel(page)).toContainText("$0.50");
  });

  test("quantity", async ({ page }) => {
    await seed(page, [PLAIN]);
    await gotoReady(page, "/es/");
    await page.getByRole("banner").locator("[data-quote-button]").click();
    await panel(page).getByRole("button", { name: /Uno más de/ }).click();
    await expect(panel(page)).toContainText("$34.00");
    await panel(page).getByRole("button", { name: /Uno menos de/ }).click();
    await panel(page).getByRole("button", { name: /Uno menos de/ }).click();
    await expect(panel(page)).toContainText("Tu cotización está vacía.");
    await expect(panel(page).getByRole("link", { name: "Ver el menú" })).toBeVisible();
  });

  test("remove one line, then remove all", async ({ page }) => {
    await seed(page, [PLAIN, { itemId: "chorizo-con-arepita", qty: 1 }]);
    await gotoReady(page, "/es/");
    await page.getByRole("banner").locator("[data-quote-button]").click();
    await expect(panel(page).locator("[data-quote-line]")).toHaveCount(2);
    await panel(page).getByRole("button", { name: "Quitar Chorizo con arepita" }).click();
    await expect(panel(page).locator("[data-quote-line]")).toHaveCount(1);
    await panel(page).getByRole("button", { name: "Quitar todo" }).click();
    await expect(panel(page)).toContainText("Tu cotización está vacía.");
    expect(await stored(page)).toEqual([]);
  });

  test("persists", async ({ page }) => {
    await gotoReady(page, "/es/menu/");
    await page.locator("[data-item]", { hasText: "Mini Bandeja Paisa" }).first().locator("[data-quote-add]").click();
    const btn = page.getByRole("banner").locator("[data-quote-button]");
    await expect(btn).toContainText("1");
    await expect(btn).toHaveAccessibleName("Tu cotización, 1 producto");
    await page.reload();
    await expect(btn).toContainText("1");
  });

  test("stale line is pruned", async ({ page }) => {
    await seed(page, [PLAIN, { itemId: "no-such", qty: 1 }]);
    await gotoReady(page, "/es/");
    await page.getByRole("banner").locator("[data-quote-button]").click();
    await expect(panel(page).locator("[data-quote-line]")).toHaveCount(1);
    await expect.poll(async () => (await stored(page)).length).toBe(1);
  });

  test("keyboard", async ({ page }) => {
    await seed(page, [PLAIN]);
    await gotoReady(page, "/es/");
    const btn = page.getByRole("banner").locator("[data-quote-button]");
    await btn.focus();
    await page.keyboard.press("Enter");
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    await expect(btn).toBeFocused();
  });

  test("en labels", async ({ page }) => {
    await seed(page, [PLAIN]);
    await gotoReady(page, "/en/");
    const btn = page.getByRole("banner").locator("[data-quote-button]");
    await expect(btn).toHaveAttribute("aria-label", /^Your quote/);
    await btn.click();
    await expect(panel(page)).toContainText("To-go orders have an extra $0.50 per item.");
    await expect(panel(page).getByRole("link", { name: "Call to order now" })).toBeVisible();
  });
});

test.describe("quote panel mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test("bottom bar has 4 cells and opens the panel", async ({ page }) => {
    await gotoReady(page, "/es/");
    const bar = page.getByTestId("bottom-bar");
    await expect(bar.locator("> *")).toHaveCount(4);
    await bar.locator("[data-quote-button]").click();
    await expect(panel(page)).toBeVisible();
    await expect(panel(page)).toContainText("Tu cotización está vacía.");
  });
});

for (const width of [1024, 1280, 1440]) {
  for (const path of ["/es/", "/en/"]) {
    test.describe(`header at ${width}px ${path}`, () => {
      test.use({ viewport: { width, height: 800 } });
      test("no overflow, controls visible and not overlapping the nav", async ({ page }) => {
        await seed(page, [PLAIN]);
        await gotoReady(page, path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        const header = page.getByRole("banner");
        const nav = header.getByRole("navigation").first();
        const controls = [
          header.getByTestId("lang-switch"),
          header.locator("[data-quote-button]"),
          header.locator("a[href^='tel:']"),
          header.locator("a[href*='google.com/maps'], a[href*='maps']").first(),
        ];
        const boxes = [];
        for (const c of controls) {
          await expect(c).toBeVisible();
          expect(await c.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
          boxes.push((await c.boundingBox())!);
        }
        boxes.push((await nav.boundingBox())!);
        for (let i = 0; i < boxes.length; i++)
          for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i], b = boxes[j];
            const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
            expect(overlap, `boxes ${i} and ${j} overlap`).toBe(false);
          }
        const quote = header.locator("[data-quote-button]");
        await expect(quote).toHaveText(/^\d*$/);
        const label = path === "/es/" ? /^Tu cotización/ : new RegExp("^" + enMessages.quote.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        await expect(quote).toHaveAttribute("aria-label", label);
      });
    });
  }
}
