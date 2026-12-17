import { test, expect, type Page, type Route } from "@playwright/test";
import { stubTurnstile } from "./helpers";

type TsWin = { __turnstileOptions: { callback: (v: string) => void; "error-callback": () => void } };
type Captured = { body: Record<string, unknown> };

async function setup(page: Page, respond: (route: Route) => Promise<void> | void = (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' })) {
  const calls: Captured[] = [];
  await stubTurnstile(page);
  await page.route("**/api/catering", async (route) => {
    calls.push({ body: route.request().postDataJSON() });
    await respond(route);
  });
  return calls;
}

async function fill(page: Page, es = true) {
  const L = es
    ? { name: "Nombre", phone: "Teléfono", date: "Fecha para recoger", msg: "¿Qué necesitas?", send: "Enviar" }
    : { name: "Name", phone: "Phone", date: "Pickup date", msg: "What do you need?", send: "Send" };
  await page.getByLabel(L.name, { exact: true }).fill("Ana Pérez");
  await page.getByLabel(L.phone, { exact: true }).fill("718-555-0100");
  const min = await page.getByLabel(L.date, { exact: true }).getAttribute("min");
  expect(min).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await page.getByLabel(L.date, { exact: true }).fill(min!);
  await page.getByLabel(L.msg, { exact: true }).fill("Bandejas para 20 personas");
  return { send: page.getByRole("button", { name: L.send, exact: true }), min: min! };
}

test("success", async ({ page }) => {
  const calls = await setup(page);
  await page.goto("/es/catering/");
  const { send, min } = await fill(page);
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.getByText("Recibimos tu consulta. Te contactamos pronto.")).toBeVisible();
  expect(calls).toHaveLength(1);
  expect(calls[0].body).toEqual({
    name: "Ana Pérez",
    phone: "718-555-0100",
    pickupDate: min,
    message: "Bandejas para 20 personas",
    locale: "es",
    website: "",
    turnstileToken: "test-token",
  });
});

test("with quote", async ({ page }) => {
  const calls = await setup(page);
  await page.goto("/es/menu/");
  await expect(page.locator("[data-quote-host][data-ready]")).toBeAttached();
  await page.locator("[data-item]", { hasText: "Mini Bandeja Paisa" }).first().locator("[data-quote-control] > button[data-quote-add]").click();
  await page.goto("/es/catering/");
  await expect(page.getByLabel("Adjuntar mi cotización")).toBeChecked();
  await expect(page.getByText("$19.26").first()).toBeVisible();
  const { send } = await fill(page);
  await send.click();
  await expect(page.getByText("Recibimos tu consulta. Te contactamos pronto.")).toBeVisible();
  expect(calls[0].body.lines).toEqual([{ itemId: "mini-bandeja-paisa", qty: 1 }]);

  // Unchecked: no lines.
  await page.reload();
  await page.getByLabel("Adjuntar mi cotización").uncheck();
  const again = await fill(page);
  await again.send.click();
  await expect(page.getByText("Recibimos tu consulta. Te contactamos pronto.")).toBeVisible();
  expect(calls).toHaveLength(2);
  expect(calls[1].body).not.toHaveProperty("lines");
});

test("error", async ({ page }) => {
  await setup(page, (r) => r.fulfill({ status: 502, contentType: "application/json", body: '{"ok":false,"error":"send"}' }));
  await page.goto("/es/catering/");
  const { send } = await fill(page);
  await send.click();
  const alert = page.locator("p[role=alert]");
  await expect(alert).toContainText("No se pudo enviar. Llámanos al");
  await expect(alert.getByRole("link", { name: /718/ })).toHaveAttribute("href", /^tel:/);
  await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Ana Pérez");
  await expect(page.getByLabel("¿Qué necesitas?", { exact: true })).toHaveValue("Bandejas para 20 personas");
  await expect(send).toBeEnabled();
  await expect(alert).toContainText("No se pudo enviar");
});

test("date error", async ({ page }) => {
  await setup(page, (r) => r.fulfill({ status: 400, contentType: "application/json", body: '{"ok":false,"error":"tooSoon"}' }));
  await page.goto("/es/catering/");
  const { send } = await fill(page);
  await send.click();
  await expect(page.getByText("Elige una fecha con al menos 4 días de anticipación, en un día que abrimos.")).toBeVisible();
  await expect(page.locator("p[role=alert]").filter({ hasText: "No se pudo enviar" })).toHaveCount(0);
});

test("tooFar and format errors show the generic error with the phone", async ({ page }) => {
  await setup(page, (r) => r.fulfill({ status: 400, contentType: "application/json", body: '{"ok":false,"error":"tooFar"}' }));
  await page.goto("/es/catering/");
  const { send } = await fill(page);
  await send.click();
  const alert = page.locator("p[role=alert]");
  await expect(alert).toContainText("No se pudo enviar. Llámanos al");
  await expect(alert.getByRole("link", { name: /718/ })).toHaveAttribute("href", /^tel:/);
  await expect(page.getByText("Elige una fecha con al menos")).toHaveCount(0);
  await expect(send).toBeEnabled();
  await expect(alert).toContainText("No se pudo enviar");
});

test("date input has a max one year ahead", async ({ page }) => {
  await setup(page);
  await page.goto("/es/catering/");
  const max = await page.getByLabel("Fecha para recoger", { exact: true }).getAttribute("max");
  expect(max).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test("Turnstile failing to load shows the phone", async ({ page }) => {
  await page.route("https://challenges.cloudflare.com/**", (route) => route.abort());
  await page.goto("/es/catering/");
  const alert = page.locator("p[role=alert]");
  await expect(alert).toContainText("No se pudo enviar. Llámanos al");
  await expect(alert.getByRole("link", { name: /718/ })).toHaveAttribute("href", /^tel:/);
});

test("failure message clears when Turnstile recovers", async ({ page }) => {
  await setup(page);
  await page.goto("/es/catering/");
  const alert = page.locator("p[role=alert]");
  await page.waitForFunction(() => Boolean((window as unknown as TsWin).__turnstileOptions));
  await expect(page.getByRole("button", { name: "Enviar", exact: true })).toBeEnabled();
  await page.evaluate(() => (window as unknown as TsWin).__turnstileOptions["error-callback"]());
  await expect(alert).toContainText("No se pudo enviar. Llámanos al");
  await page.evaluate(() => (window as unknown as TsWin).__turnstileOptions.callback("test-token"));
  await expect(alert).toHaveCount(0);
});

test("double submit sends one request", async ({ page }) => {
  const calls = await setup(page, async (r) => {
    await new Promise((res) => setTimeout(res, 1000));
    await r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
  });
  await page.goto("/es/catering/");
  const { send } = await fill(page);
  await send.dblclick();
  await expect(page.getByText("Recibimos tu consulta. Te contactamos pronto.")).toBeVisible();
  expect(calls).toHaveLength(1);
});

test("en labels", async ({ page }) => {
  await setup(page);
  await page.goto("/en/catering/");
  await expect(page.getByLabel("Name", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Email (optional)", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Pickup date", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send", exact: true })).toBeVisible();
});

test.describe("no JS", () => {
  test.use({ javaScriptEnabled: false });
  test("contact only", async ({ page }) => {
    await page.goto("/es/catering/");
    await expect(page.getByTestId("catering-contact")).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
  });
});
