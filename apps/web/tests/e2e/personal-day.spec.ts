import { test, expect } from "@playwright/test";
import { DICTS } from "./helpers";

for (const locale of ["en", "si"] as const) {
  test(`@mobile personal dashboard and derived handoff (${locale})`, async ({ page }) => {
    await page.goto("/" + locale);
    await page.evaluate(() => localStorage.setItem("ff_saved_profiles", JSON.stringify([
      { id: "sample", label: "Sample", bird: "cock", paksha: null,
        nakshatra_index: null, moon_rashi_index: null, created_at: new Date().toISOString() },
    ])));
    await page.reload();
    const dict = DICTS[locale];
    const panel = page.getByRole("region", { name: dict.personalDay.title });
    await panel.getByRole("combobox").selectOption("sample");
    await expect(panel.getByRole("heading", { level: 3 })).toContainText(dict.enums.birds.cock);
    await panel.getByRole("button", { name: dict.personalDay.rename }).click();
    await panel.getByRole("textbox").fill("Updated");
    await panel.getByRole("button", { name: dict.personalDay.save, exact: true }).click();
    await expect(panel.getByRole("combobox")).toContainText("Updated");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await panel.getByRole("button", { name: dict.horoscopeReport.openDailyGuide }).click();
    await expect(page).toHaveURL(new RegExp("/" + locale + "/daily-guide$"));
    await expect(page.locator("main")).toContainText(dict.enums.birds.cock);
  });
}

test("offline reload preserves a visited report page without caching its inputs", async ({ page, context }) => {
  await page.goto("/en/horoscope-report");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect(page.getByTestId("horoscope-report-controls")).toBeVisible();
  await page.locator('input[type="date"]').fill("1990-01-15");
  await context.setOffline(true);
  try {
    await page.reload();
    await expect(page.getByTestId("horoscope-report-controls")).toBeVisible();
    await expect(page.locator('input[type="date"]')).toHaveValue("");
    await expect(page.getByTestId("pwa-offline-status")).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
});
