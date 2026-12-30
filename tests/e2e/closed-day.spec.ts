import { test, expect, type Page } from "@playwright/test";

// Today's special on a closed day (January 1, 2027), and the days around it. New York time.
const at = (iso: string) => new Date(`${iso}-05:00`);

const LOCALES = {
  es: {
    neutral: "Especial del día",
    teaser: "Cada día tiene su especial",
    thursday: "Mondongo con chuleta de cerdo",
    saturday: "Sancocho de gallina con gallina guisada",
  },
  en: {
    neutral: "Special of the day",
    teaser: "Every day has its own special",
    thursday: "Tripe soup with pork chop",
    saturday: "Hen sancocho with stewed hen",
  },
} as const;

const special = (page: Page) => page.getByTestId("today-special");
const marked = (page: Page) => page.locator("section[id^='day-'][aria-current='date']");
const badges = (page: Page) => page.locator("[data-today-badge]:not([hidden])");
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

async function expectNeutral(page: Page, locale: keyof typeof LOCALES) {
  const block = special(page);
  await expect(block.getByRole("heading")).toHaveText(LOCALES[locale].teaser);
  await expect(block).toContainText(LOCALES[locale].neutral);
  await expect(block).not.toContainText("$");
  await expect(block.locator("img")).toHaveCount(0);
  await expect(block.getByRole("link")).toHaveAttribute("href", `/${locale}/specials/`);
}

async function expectDish(page: Page, dish: string) {
  await expect(special(page).getByRole("heading")).toHaveText(dish);
  await expect(special(page)).toContainText("$");
  await expect(special(page).locator("img")).toHaveCount(1);
}

async function expectMarked(page: Page, day: number) {
  await expect(marked(page)).toHaveCount(1);
  await expect(page.locator(`#day-${day}`)).toHaveAttribute("aria-current", "date");
  await expect(badges(page)).toHaveCount(1);
  await expect(page.locator(`#day-${day} [data-today-badge]`)).toBeVisible();
}

async function expectNoneMarked(page: Page) {
  await expect(marked(page)).toHaveCount(0);
  await expect(badges(page)).toHaveCount(0);
}

for (const locale of ["es", "en"] as const) {
  const t = LOCALES[locale];

  test(`${locale} home: the special on Dec 31 and Jan 2, the neutral teaser on Jan 1`, async ({ page }) => {
    await page.clock.setFixedTime(at("2026-12-31T12:00:00"));
    await page.goto(`/${locale}/`);
    await expectDish(page, t.thursday);

    await page.clock.setFixedTime(at("2027-01-01T12:00:00"));
    await page.goto(`/${locale}/`);
    // The footer notice appears at hydration.
    await expect(page.getByTestId("special-hours-footer")).toBeVisible();
    await expectNeutral(page, locale);

    await page.clock.setFixedTime(at("2027-01-02T12:00:00"));
    await page.goto(`/${locale}/`);
    await expectDish(page, t.saturday);
  });

  for (const [date, day] of [["2026-12-31", 4], ["2027-01-02", 6]] as const) {
    test(`${locale} specials: ${date} marks its weekday and scrolls to it`, async ({ page }) => {
      await page.clock.setFixedTime(at(`${date}T12:00:00`));
      await page.goto(`/${locale}/specials/`);
      await expectMarked(page, day);
      await expect.poll(() => scrollY(page)).toBeGreaterThan(0);
      await expect(page.locator(`#day-${day}`)).toBeInViewport();
    });
  }

  test(`${locale} specials: on Jan 1 nothing is marked and the page does not scroll`, async ({ page }) => {
    await page.clock.setFixedTime(at("2027-01-01T12:00:00"));
    await page.goto(`/${locale}/specials/`, { waitUntil: "networkidle" });
    await expect(page.getByTestId("special-hours-footer")).toBeVisible();
    await page.waitForTimeout(300);
    await expectNoneMarked(page);
    expect(await scrollY(page)).toBe(0);
  });

  test(`${locale} home: an open tab follows midnight into the closed day and back`, async ({ page }) => {
    await page.clock.install({ time: at("2026-12-31T23:58:00") });
    await page.goto(`/${locale}/`);
    await expectDish(page, t.thursday);
    await page.clock.fastForward("03:00");
    await expectNeutral(page, locale);
    await page.clock.fastForward("24:00:00");
    await expectDish(page, t.saturday);
  });

  test(`${locale} specials: an open tab unmarks at midnight and marks the next day without scrolling`, async ({ page }) => {
    await page.clock.install({ time: at("2026-12-31T23:58:00") });
    await page.goto(`/${locale}/specials/`);
    await expectMarked(page, 4);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.clock.fastForward("03:00");
    await expectNoneMarked(page);
    await page.clock.fastForward("24:00:00");
    await expectMarked(page, 6);
    expect(await scrollY(page)).toBe(0);
  });

  // The first load was on the closed day: leaving it is not a first load.
  test(`${locale} specials: loaded on Jan 1, Jan 2 is marked without moving the page`, async ({ page }) => {
    await page.clock.install({ time: at("2027-01-01T23:58:00") });
    await page.goto(`/${locale}/specials/`, { waitUntil: "networkidle" });
    await expect(page.getByTestId("special-hours-footer")).toBeVisible();
    await expectNoneMarked(page);
    await page.clock.fastForward("03:00");
    await expectMarked(page, 6);
    expect(await scrollY(page)).toBe(0);
  });
}
