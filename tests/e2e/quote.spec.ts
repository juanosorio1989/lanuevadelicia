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
  await row.locator("[data-quote-add]").first().click();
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
  await page.locator("[data-quote-add='jugos-naturales']").first().click();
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
    await page.locator("[data-item]", { hasText: "Mini Bandeja Paisa" }).first().locator("[data-quote-add]").first().click();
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
    await page.locator("[data-item]", { hasText: "Mini Bandeja Paisa" }).first().locator("[data-quote-add]").first().click();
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

// Stepper on menu and home dishes already in the quote
test.describe("stepper", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  const control = (page: Page, id: string) => page.locator(`[data-quote-control="${id}"]`).first();
  const status = (page: Page) => page.locator("[data-quote-host] [role='status']");

  test("stepper has the same size as Agregar (row and photo card)", async ({ page }) => {
    await gotoReady(page, "/es/menu/");
    for (const kind of ["row", "card"]) {
      const c = page.locator(`[data-item='${kind}'] [data-quote-control]`).first();
      const add = c.locator("button[data-quote-add]", { hasText: "Agregar" });
      await expect(add).toBeVisible();
      const before = (await add.boundingBox())!;
      await add.click();
      const picker = page.locator("dialog[data-quote-picker][open]");
      if (await picker.count()) {
        await picker.locator("input[type=radio]").first().check();
        await picker.getByRole("button", { name: "Agregar", exact: true }).click();
      }
      const stepper = c.locator("[data-quote-stepper]");
      await expect(stepper).toBeVisible();
      const after = (await stepper.boundingBox())!;
      expect(Math.abs(after.width - before.width)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(0.5);
    }
  });

  test("plain item: add, plus, minus back to Agregar", async ({ page }) => {
    await gotoReady(page, "/es/menu/");
    const c = control(page, "mini-bandeja-paisa");
    await c.locator("button[data-quote-add]").first().click();
    const stepper = c.locator("[data-quote-stepper]");
    await expect(stepper).toBeVisible();
    await expect(stepper.locator("[data-quote-count]")).toHaveText("1");
    await expect(c.locator("button[data-quote-add]", { hasText: "Agregar" })).toBeHidden();
    const plus = stepper.locator("button[data-quote-add]");
    await expect(plus).toBeFocused();
    await plus.click();
    await expect(stepper.locator("[data-quote-count]")).toHaveText("2");
    await expect(page.locator("[data-quote-button]:visible").first()).toContainText("2");
    const minus = stepper.locator("button[data-quote-minus]");
    await minus.click();
    await minus.click();
    const add = c.locator("button[data-quote-add]", { hasText: "Agregar" });
    await expect(add).toBeVisible();
    await expect(add).toBeFocused();
    await expect(stepper).toBeHidden();
    await expect(status(page)).toHaveText("Quitado: Mini Bandeja Paisa");
  });

  async function addJugo(page: Page, size: string) {
    await page.locator("[data-quote-add='jugos-naturales']").first().click();
    const picker = page.locator("dialog[data-quote-picker][open]");
    await expect(picker).toBeVisible();
    await picker.getByLabel(size).check();
    await picker.getByRole("button", { name: "Agregar", exact: true }).click();
    await expect(picker).toHaveCount(0);
  }

  test("two lines: minus opens the panel", async ({ page }) => {
    await gotoReady(page, "/es/menu/");
    await addJugo(page, "En agua");
    const stepper = control(page, "jugos-naturales").locator("[data-quote-stepper]");
    await expect(stepper).toBeVisible();
    // The picker's opener ("Agregar") was swapped out: focus lands on the stepper's "+".
    await expect(stepper.locator("button[data-quote-add]")).toBeFocused();
    // With the stepper showing, "+" opens the picker again for another line.
    await stepper.locator("button[data-quote-add]").click();
    const picker = page.locator("dialog[data-quote-picker][open]");
    await picker.getByLabel("En leche").check();
    await picker.getByRole("button", { name: "Agregar", exact: true }).click();
    await expect(picker).toHaveCount(0);
    await expect(stepper.locator("[data-quote-count]")).toHaveText("2");
    await expect(stepper.locator("button[data-quote-add]")).toBeFocused();
    await stepper.locator("button[data-quote-minus]").click();
    await expect(panel(page)).toBeVisible();
    expect(await stored(page)).toHaveLength(2);
  });

  test("minus to the panel, emptied there: focus returns to Agregar", async ({ page }) => {
    await gotoReady(page, "/es/menu/");
    await addJugo(page, "En agua");
    const c = control(page, "jugos-naturales");
    await c.locator("button[data-quote-add]").last().click();
    const picker = page.locator("dialog[data-quote-picker][open]");
    await picker.getByLabel("En leche").check();
    await picker.getByRole("button", { name: "Agregar", exact: true }).click();
    await expect(picker).toHaveCount(0);
    await c.locator("button[data-quote-minus]").click();
    await expect(panel(page)).toBeVisible();
    await panel(page).getByRole("button", { name: "Quitar todo" }).click();
    await panel(page).getByRole("button", { name: "Cerrar" }).first().click();
    await expect(panel(page)).toHaveCount(0);
    const add = c.locator("button[data-quote-add]", { hasText: "Agregar" });
    await expect(add).toBeVisible();
    await expect(add).toBeFocused();
  });

  test("another tab adds the focused item: focus follows to the plus", async ({ page }) => {
    await gotoReady(page, "/es/menu/");
    const c = control(page, "mini-bandeja-paisa");
    const add = c.locator("button[data-quote-add]", { hasText: "Agregar" });
    await add.focus();
    await page.evaluate((k) => {
      localStorage.setItem(k, JSON.stringify({ version: 1, lines: [{ itemId: "mini-bandeja-paisa", qty: 1 }] }));
      window.dispatchEvent(new StorageEvent("storage", { key: k }));
    }, KEY);
    await expect(c.locator("[data-quote-count]")).toHaveText("1");
    await expect(c.locator("[data-quote-stepper] button[data-quote-add]")).toBeFocused();
  });

  test("one option line: minus removes it", async ({ page }) => {
    await gotoReady(page, "/es/menu/");
    await addJugo(page, "En agua");
    const c = control(page, "jugos-naturales");
    await c.locator("button[data-quote-minus]").click();
    await expect(c.locator("button[data-quote-add]", { hasText: "Agregar" })).toBeVisible();
    expect(await stored(page)).toEqual([]);
  });

  test("follows the cart", async ({ page }) => {
    await gotoReady(page, "/es/menu/");
    const c = control(page, "mini-bandeja-paisa");
    await c.locator("button[data-quote-add]", { hasText: "Agregar" }).click();
    await page.locator("[data-quote-button]:visible").first().click();
    await panel(page).getByRole("button", { name: /Uno más de/ }).click();
    await panel(page).getByRole("button", { name: "Cerrar" }).first().click();
    await expect(panel(page)).toHaveCount(0);
    await expect(c.locator("[data-quote-count]")).toHaveText("2");
    await page.locator("[data-quote-button]:visible").first().click();
    await panel(page).getByRole("button", { name: "Quitar todo" }).click();
    await panel(page).getByRole("button", { name: "Cerrar" }).first().click();
    await expect(c.locator("button[data-quote-add]", { hasText: "Agregar" })).toBeVisible();
    await c.locator("button[data-quote-add]", { hasText: "Agregar" }).click();
    await page.reload();
    await expect(page.locator("[data-quote-host][data-ready]")).toBeAttached();
    await expect(control(page, "mini-bandeja-paisa").locator("[data-quote-count]")).toHaveText("1");
  });

  test("home Favorites", async ({ page }) => {
    await gotoReady(page, "/es/");
    const card = page.locator("#favorites [data-quote-control]").first();
    await card.locator("button[data-quote-add]", { hasText: "Agregar" }).click();
    await expect(card.locator("[data-quote-count]")).toHaveText("1");
  });

  test.describe("320px", () => {
    test.use({ viewport: { width: 320, height: 640 } });
    test("rows: no overflow, name does not overlap the stepper", async ({ page }) => {
      await gotoReady(page, "/es/menu/");
      const rows = page.locator("[data-item='row']:has([data-quote-control])");
      for (let i = 0; i < 3; i++) {
        const row = rows.nth(i);
        await row.scrollIntoViewIfNeeded();
        await row.locator("button[data-quote-add]", { hasText: "Agregar" }).click();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      for (let i = 0; i < 3; i++) {
        const row = rows.nth(i);
        const a = (await row.locator("h3, h4").first().boundingBox())!;
        const b = (await row.locator("[data-quote-stepper]").boundingBox())!;
        const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
        expect(overlap, `row ${i}`).toBe(false);
      }
    });
  });

  test.describe("dish dialog", () => {
    const dlg = (page: Page) => page.locator("dialog:not([data-quote-picker]):not([data-quote-panel])[open]");
    async function openDish(page: Page, url: string, id: string) {
      await page.goto(url);
      await expect(page.locator("dialog[data-ready]")).toBeAttached();
      await expect(page.locator("[data-quote-host][data-ready]")).toBeAttached();
      await page.locator(`a[data-dish='${id}']`).click();
      await expect(dlg(page)).toBeVisible();
    }

    test("add shows the stepper and keeps focus", async ({ page }) => {
      await openDish(page, "/es/", "picada-doble");
      const d = dlg(page);
      await d.locator("button[data-quote-add]", { hasText: "Agregar" }).click();
      const stepper = d.locator("[data-quote-stepper]");
      await expect(stepper).toBeVisible();
      await expect(stepper.locator("[data-quote-count]")).toHaveText("1");
      await expect(stepper.locator("button[data-quote-add]")).toBeFocused();
      await d.getByRole("button", { name: "Cerrar" }).click();
      await expect(control(page, "picada-doble").locator("[data-quote-count]")).toHaveText("1");
    });

    test("two lines, minus opens the panel over the dialog", async ({ page }) => {
      await openDish(page, "/es/menu/", "chuleta-de-cerdo-a-la-parrilla-o-empanizada");
      const d = dlg(page);
      const picker = page.locator("dialog[data-quote-picker][open]");
      await d.locator("button[data-quote-add]", { hasText: "Agregar" }).click();
      await picker.getByLabel(/parrilla/i).check();
      await picker.getByRole("button", { name: "Agregar", exact: true }).click();
      await expect(picker).toHaveCount(0);
      await expect(d.locator("[data-quote-stepper] button[data-quote-add]")).toBeFocused();
      await d.locator("[data-quote-stepper] button[data-quote-add]").click();
      await picker.getByLabel(/Empanizada/i).check();
      await picker.getByRole("button", { name: "Agregar", exact: true }).click();
      await expect(picker).toHaveCount(0);
      await expect(d.locator("[data-quote-count]")).toHaveText("2");
      await d.locator("button[data-quote-minus]").click();
      await expect(panel(page)).toBeVisible();
      await expect(panel(page).locator("[data-quote-line]")).toHaveCount(2);
      await panel(page).getByRole("button", { name: /^Uno menos de/ }).first().click();
      await expect(panel(page).locator("[data-quote-line]")).toHaveCount(1);
      await panel(page).getByRole("button", { name: "Cerrar" }).first().click();
      await expect(panel(page)).toHaveCount(0);
      await expect(d.locator("[data-quote-count]")).toHaveText("1");
    });

    test("two lines, emptied in the panel: focus lands on Agregar", async ({ page }) => {
      await openDish(page, "/es/menu/", "chuleta-de-cerdo-a-la-parrilla-o-empanizada");
      const d = dlg(page);
      const picker = page.locator("dialog[data-quote-picker][open]");
      await d.locator("button[data-quote-add]", { hasText: "Agregar" }).click();
      await picker.getByLabel(/parrilla/i).check();
      await picker.getByRole("button", { name: "Agregar", exact: true }).click();
      await d.locator("[data-quote-stepper] button[data-quote-add]").click();
      await picker.getByLabel(/Empanizada/i).check();
      await picker.getByRole("button", { name: "Agregar", exact: true }).click();
      await expect(picker).toHaveCount(0);
      await d.locator("button[data-quote-minus]").click();
      await panel(page).getByRole("button", { name: "Quitar todo" }).click();
      await panel(page).getByRole("button", { name: "Cerrar" }).first().click();
      await expect(panel(page)).toHaveCount(0);
      const add = d.locator("button[data-quote-add]", { hasText: "Agregar" });
      await expect(add).toBeVisible();
      await expect(add).toBeFocused();
    });

    test("last minus returns to Agregar with focus", async ({ page }) => {
      await openDish(page, "/es/menu/", "chorizo-con-arepita");
      const d = dlg(page);
      await d.locator("button[data-quote-add]", { hasText: "Agregar" }).click();
      await expect(d.locator("[data-quote-stepper] button[data-quote-add]")).toBeFocused();
      await d.locator("button[data-quote-minus]").click();
      const add = d.locator("button[data-quote-add]", { hasText: "Agregar" });
      await expect(add).toBeVisible();
      await expect(add).toBeFocused();
      await expect(d.locator("[data-quote-stepper]")).toHaveCount(0);
    });
  });

  test("en labels", async ({ page }) => {
    await gotoReady(page, "/en/menu/");
    const row = page.locator("[data-item='row']:has([data-quote-control])").first();
    await row.locator("button[data-quote-add]").first().click();
    const stepper = row.locator("[data-quote-stepper]");
    const plus = stepper.locator("button[data-quote-add]");
    await expect(plus).toHaveAttribute("aria-label", /^One more .+/);
    const name = ((await plus.getAttribute("aria-label")) ?? "").replace(/^One more /, "");
    await expect(stepper).toHaveAttribute("aria-label", `${name}: 1 in your quote`);
  });
});
