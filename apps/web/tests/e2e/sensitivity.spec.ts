import { expect, test } from "@playwright/test";
import { DICTS } from "./helpers";

for (const locale of ["en", "si"] as const) {
  test(`birth-time uncertainty and edit reset in ${locale}`, async ({ page }) => {
    const copy = DICTS[locale].sensitivity;
    await page.goto(`/${locale}/birth-chart`);
    await expect(page.getByText(/Asia\/Colombo/).first()).toBeVisible();
    await page.locator('input[type="date"]').fill("1952-01-28");
    const time = page.locator('input[type="time"]');
    await time.fill("17:45");
    await page.getByRole("button", { name: copy.action }).click();
    const star = page.getByTestId("interval-nakshatra");
    await expect(star).toContainText(copy.changes);
    await expect(star).toContainText("1952-01-28 18:01:");
    await expect(page.getByTestId("interval-pada")).toContainText(copy.changes);
    await expect(page.getByTestId("interval-lagna")).toBeVisible();
    await page.getByRole("button", { name: `±5 ${copy.minutes}` }).click();
    await expect(star).toContainText(copy.stable);
    await time.fill("18:03");
    await expect(star).toHaveCount(0);
    await expect(page.getByRole("button", { name: copy.action })).toBeVisible();
  });
}
