import { expect, test } from "@playwright/test";
import { DICTS } from "./helpers";

for (const locale of ["en", "si"] as const) {
  test(`@mobile timeline, side-by-side charts and print output in ${locale}`, async ({ page }) => {
    const { birthTimeline: c, sensitivity: s } = DICTS[locale];
    await page.goto(`/${locale}/birth-chart`);
    await expect(page.getByText(/Asia\/Colombo/).first()).toBeVisible();
    await page.locator('input[type="date"]').fill("1952-01-28");
    await page.locator('input[type="time"]').fill("17:45");
    await page.getByRole("button", { name: s.action }).click();
    const timeline = page.getByTestId("birth-timeline");
    const slider = timeline.getByRole("slider");
    await expect(slider).toHaveValue("17");
    await slider.press("Home");
    await expect(slider).toHaveValue("-30");
    await timeline.getByRole("button", { name: c.reset }).click();
    const compare = timeline.getByRole("button", { name: c.compare });
    await expect(compare).toBeDisabled();
    await timeline.getByRole("button", { name: new RegExp("^" + s.nakshatra + " ·") }).click();
    await compare.click();
    const table = page.getByTestId("chart-comparison");
    await expect(table.locator("tbody tr")).toHaveCount(12);
    await expect(table.locator("tbody tr").nth(2).locator("td")).toHaveText(["4", "1"]);
    await timeline.locator("summary").click();
    await expect(timeline.locator("details table")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.emulateMedia({ media: "print" });
    await expect(page.getByTestId("birth-chart-controls")).toBeHidden();
    const sheet = page.locator("body > .birth-print");
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText("18:01:");
    await expect(sheet.locator("tbody tr")).toHaveCount(12);
    await expect(sheet.locator("button, input")).toHaveCount(0);
    const pdf = await page.pdf({ format: "A4" });
    expect(pdf.length).toBeGreaterThan(5000);
    await page.emulateMedia({ media: "screen" });
    await slider.press("ArrowLeft");
    await expect(table).toHaveCount(0);
    await expect(sheet.locator("table")).toHaveCount(0);
  });
}
